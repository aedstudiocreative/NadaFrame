import {
  AspectRatioPreset,
  AudioTrimState,
  ExportConfig,
  FitMode,
  TextOverlaySettings,
  VisualFilterValues,
  VisualizerPreset,
  VisualizerSettings,
} from '../types/studio';
import { compositeFrame } from './compositor';

export interface ExportJobParams {
  audioBuffer: AudioBuffer;
  trim: AudioTrimState;
  aspect: AspectRatioPreset;
  exportConfig: ExportConfig;
  mediaImages: HTMLImageElement[];
  videoElement: HTMLVideoElement | null;
  activeMediaType: 'image' | 'video';
  slideshowEnabled: boolean;
  slideDuration: number;
  fitMode: FitMode;
  kenBurns: boolean;
  filter: VisualFilterValues;
  visualizerPreset: VisualizerPreset;
  visualizerSettings: VisualizerSettings;
  textOverlay: TextOverlaySettings;
  trackTitle: string;
  trackArtist: string;
  onProgress: (ratio: number, elapsed: number, total: number) => void;
  abortSignal: AbortSignal;
}

export function getSupportedMimeType(preferred: 'webm' | 'mp4'): string {
  const candidates =
    preferred === 'mp4'
      ? [
          'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
          'video/mp4',
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm',
        ]
      : [
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm',
          'video/mp4',
        ];
  for (const mime of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return 'video/webm';
}

export async function exportVideoWithAudio(params: ExportJobParams): Promise<{ blob: Blob; ext: string }> {
  const {
    audioBuffer,
    trim,
    aspect,
    exportConfig,
    mediaImages,
    videoElement,
    activeMediaType,
    slideshowEnabled,
    slideDuration,
    fitMode,
    kenBurns,
    filter,
    visualizerPreset,
    visualizerSettings,
    textOverlay,
    trackTitle,
    trackArtist,
    onProgress,
    abortSignal,
  } = params;

  const scaleFactor = exportConfig.resolution === '1080p' ? 1 : 2 / 3;
  const width = Math.round((aspect.width * scaleFactor) / 2) * 2;
  const height = Math.round((aspect.height * scaleFactor) / 2) * 2;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas tidak tersedia di browser ini.');
  }

  const rate = Math.min(2, Math.max(0.5, trim.playbackRate || 1));
  const rawTrimDuration = Math.max(0.5, trim.end - trim.start);
  const clipDuration = rawTrimDuration / rate;

  // Set up fresh AudioContext strictly for capturing edited audio into MediaRecorder
  const audioCtx = new AudioContext();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume().catch(() => {});
  }
  const source = audioCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.playbackRate.value = rate;

  const bassFilter = audioCtx.createBiquadFilter();
  bassFilter.type = 'lowshelf';
  bassFilter.frequency.value = 180;
  bassFilter.gain.value = trim.bassGain || 0;

  const trebleFilter = audioCtx.createBiquadFilter();
  trebleFilter.type = 'highshelf';
  trebleFilter.frequency.value = 3800;
  trebleFilter.gain.value = trim.trebleGain || 0;

  const gainNode = audioCtx.createGain();
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = visualizerSettings.smoothing;

  const dest = audioCtx.createMediaStreamDestination();

  source.connect(bassFilter);
  bassFilter.connect(trebleFilter);
  trebleFilter.connect(gainNode);
  gainNode.connect(analyser);
  analyser.connect(dest);

  const now = audioCtx.currentTime;
  const targetVol = Math.max(0.001, trim.volume);
  const fadeInEnd = Math.min(clipDuration * 0.5, trim.fadeIn);
  const fadeOutStart = Math.max(fadeInEnd, clipDuration - Math.min(clipDuration * 0.5, trim.fadeOut));

  if (fadeInEnd > 0.05) {
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(targetVol, now + fadeInEnd);
  } else {
    gainNode.gain.setValueAtTime(targetVol, now);
  }
  if (trim.fadeOut > 0.05) {
    gainNode.gain.setValueAtTime(targetVol, now + fadeOutStart);
    gainNode.gain.linearRampToValueAtTime(0.001, now + clipDuration);
  }

  if (typeof MediaRecorder === 'undefined') {
    audioCtx.close().catch(() => {});
    throw new Error('Browser ini belum mendukung perekaman video (MediaRecorder).');
  }

  const canvasStream = canvas.captureStream(exportConfig.fps);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const preferredMime = getSupportedMimeType(exportConfig.format);
  const mimeSupported = MediaRecorder.isTypeSupported(preferredMime);
  const mimeType = mimeSupported ? preferredMime : '';
  const ext = (mimeType || preferredMime).includes('mp4') ? 'mp4' : 'webm';
  const videoBitsPerSecond = exportConfig.resolution === '1080p' ? 8_000_000 : 4_500_000;

  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond,
    audioBitsPerSecond: 192_000,
    ...(mimeSupported ? { mimeType } : {}),
  };

  const recorder = new MediaRecorder(combinedStream, recorderOptions);
  const resolvedMime = mimeType || recorder.mimeType || 'video/webm';

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const freqData = new Uint8Array(analyser.frequencyBinCount);
  const timeData = new Uint8Array(analyser.frequencyBinCount);

  let rafId = 0;
  let stopped = false;
  let settled = false;

  // Prepare video element playback if video media is active
  if (activeMediaType === 'video' && videoElement) {
    try {
      videoElement.loop = true;
      videoElement.currentTime = 0;
      await videoElement.play();
    } catch {
      // Ignore autoplay errors silently during capture
    }
  }

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      if (settled) return;
      settled = true;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // already stopping
        }
      }
      cleanup();
      reject(new Error('Ekspor dibatalkan oleh pengguna.'));
    };

    const cleanup = () => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(rafId);
      abortSignal.removeEventListener('abort', onAbort);
      try {
        source.stop();
      } catch {
        // already stopped
      }
      if (activeMediaType === 'video' && videoElement) {
        try {
          videoElement.pause();
        } catch {
          // ignore
        }
      }
      audioCtx.close().catch(() => {});
      canvasStream.getTracks().forEach((t) => t.stop());
    };

    if (abortSignal.aborted) {
      onAbort();
      return;
    }
    abortSignal.addEventListener('abort', onAbort, { once: true });

    recorder.onstop = () => {
      if (settled) return;
      settled = true;
      cleanup();
      const blob = new Blob(chunks, { type: resolvedMime });
      resolve({ blob, ext });
    };

    recorder.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Gagal merekam video. Coba format WebM.'));
    };

    recorder.start(250);
    source.start(now, trim.start, rawTrimDuration);

    const startWall = performance.now();

    const renderLoop = () => {
      if (stopped) return;
      const elapsed = (performance.now() - startWall) / 1000;
      const clamped = Math.min(clipDuration, elapsed);

      analyser.getByteFrequencyData(freqData);
      analyser.getByteTimeDomainData(timeData);

      let bassSum = 0;
      for (let i = 0; i < 8; i++) bassSum += freqData[i];
      const bassLevel = Math.min(1, bassSum / (8 * 255));

      // Media selection (with slideshow crossfade if multiple photos)
      let primary: HTMLImageElement | HTMLVideoElement | null = null;
      let nextImg: HTMLImageElement | null = null;
      let crossfade = 0;

      if (activeMediaType === 'video' && videoElement) {
        primary = videoElement;
      } else if (mediaImages.length > 0) {
        if (slideshowEnabled && mediaImages.length > 1) {
          const per = Math.max(2, slideDuration);
          const idx = Math.floor(clamped / per) % mediaImages.length;
          const nextIdx = (idx + 1) % mediaImages.length;
          const localT = clamped % per;
          primary = mediaImages[idx];
          if (localT > per - 0.8) {
            nextImg = mediaImages[nextIdx];
            crossfade = (localT - (per - 0.8)) / 0.8;
          }
        } else {
          primary = mediaImages[0];
        }
      }

      compositeFrame({
        ctx,
        width,
        height,
        mediaSource: primary,
        mediaNextSource: nextImg,
        crossfade,
        fitMode,
        kenBurns,
        filter,
        visualizerPreset,
        visualizerSettings,
        textOverlay,
        freqData,
        timeData,
        time: elapsed,
        trackTitle,
        trackArtist,
        currentTime: clamped,
        duration: clipDuration,
        bassLevel,
      });

      onProgress(Math.min(1, clamped / clipDuration), clamped, clipDuration);

      if (elapsed >= clipDuration) {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        return;
      }

      rafId = requestAnimationFrame(renderLoop);
    };

    renderLoop();
  });
}
