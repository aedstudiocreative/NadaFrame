/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Film,
  Grid2X2,
  Loader2,
  Music2,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { ExitConfirmModal } from './components/ExitConfirmModal';
import { ExportModal } from './components/ExportModal';
import { SplashScreenOverlay } from './components/SplashScreenOverlay';
import { TopBar } from './components/TopBar';
import { UpdateModal } from './components/UpdateModal';
import { VisualizerGalleryModal } from './components/VisualizerGalleryModal';
import { VisualizerMiniCanvas } from './components/VisualizerMiniCanvas';
import { WaveformTrimmer } from './components/WaveformTrimmer';
import { AppUpdateInfo, checkForApkUpdate } from './utils/appUpdater';
import {
  exitNativeApp,
  hideNativeSplash,
  openExternalUrl,
  saveBlobFile,
  shareFileUri,
  subscribeNativeBackButton,
} from './utils/nativeBridge';
import {
  ASPECT_RATIOS,
  COLOR_PALETTES,
  DEMO_TRACKS,
  FILTER_PRESETS,
  OVERLAY_EFFECTS,
  STARTER_MEDIA,
} from './data/presets';
import { TOTAL_VISUALIZERS, VISUALIZER_PRESETS } from './data/visualizers';
import { compositeFrame } from './engine/compositor';
import {
  extractWaveformPeaks,
  formatTimecode,
  getOrCreateDemoAudioBuffer,
  renderEditedAudioToWavBlob,
} from './engine/demoAudio';
import { exportVideoWithAudio } from './engine/videoExporter';
import { generateDemoSpectrum } from './engine/visualizerRenderer';
import {
  AspectRatioId,
  AudioTrack,
  AudioTrimState,
  EqPresetId,
  ExportConfig,
  FitMode,
  MediaItem,
  TextOverlaySettings,
  VisualFilterValues,
  VisualizerBlendMode,
  VisualizerPreset,
  VisualizerSettings,
  WorkspaceTab,
} from './types/studio';

const DEFAULT_FILTER: VisualFilterValues = {
  presetId: 'original',
  brightness: 100,
  contrast: 100,
  saturate: 100,
  warmth: 0,
  blur: 0,
  sepia: 0,
  hueRotate: 0,
  vignette: 20,
  grain: 8,
  overlayEffect: 'none',
};

const EQ_PRESETS: { id: EqPresetId; label: string; bass: number; treble: number }[] = [
  { id: 'normal', label: 'Normal', bass: 0, treble: 0 },
  { id: 'bass', label: 'Bass Boost', bass: 7, treble: 1 },
  { id: 'vocal', label: 'Vokal Jernih', bass: -2, treble: 5 },
  { id: 'lofi', label: 'Lo-Fi', bass: 4, treble: -7 },
  { id: 'bright', label: 'Terang', bass: 1, treble: 7 },
];

const INITIAL_VIZ_PRESET = VISUALIZER_PRESETS[0];

const SliderField: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, step = 1, unit = '', onChange }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <span className="text-[#171512] dark:text-[#e6e1d7] font-medium">{label}</span>
      <span className="font-mono tabular-nums text-[#6b655d] dark:text-[#9e988e]">
        {Number.isInteger(step) ? value : value.toFixed(2)}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="studio-slider"
    />
  </div>
);

export default function App() {
  // Navigation & UI state (simple bottom nav!)
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('audio');
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false);
  const [showAdvancedViz, setShowAdvancedViz] = useState(false);
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const [showAudioEq, setShowAudioEq] = useState(true);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem('nadaframe-theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [lightMode, setLightMode] = useState<boolean>(() => {
    if (typeof navigator === 'undefined') return false;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    return (typeof mem === 'number' && mem <= 4) || isMobile;
  });

  // Sync light/dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('nadaframe-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  // Media State
  const [mediaList, setMediaList] = useState<MediaItem[]>(STARTER_MEDIA);
  const [activeMediaId, setActiveMediaId] = useState<string>(STARTER_MEDIA[0].id);
  const [aspectId, setAspectId] = useState<AspectRatioId>('9:16');
  const [fitMode, setFitMode] = useState<FitMode>('cover');
  const [kenBurns, setKenBurns] = useState(true);
  const [slideshowEnabled, setSlideshowEnabled] = useState(false);
  const [slideDuration, setSlideDuration] = useState(4);

  // Audio State (including editable titles & artists!)
  const [demoTracks, setDemoTracks] = useState<AudioTrack[]>(DEMO_TRACKS);
  const [uploadedTracks, setUploadedTracks] = useState<AudioTrack[]>([]);
  const [currentTrack, setCurrentTrack] = useState<AudioTrack>(DEMO_TRACKS[0]);
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [editTitleDraft, setEditTitleDraft] = useState('');
  const [editArtistDraft, setEditArtistDraft] = useState('');
  const [isExportingWav, setIsExportingWav] = useState(false);
  const [audioPeaks, setAudioPeaks] = useState<number[]>(() =>
    Array.from({ length: 96 }, (_, i) => 0.22 + 0.58 * Math.abs(Math.sin(i * 0.28)))
  );
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [trim, setTrim] = useState<AudioTrimState>({
    start: 0,
    end: DEMO_TRACKS[0].duration,
    fadeIn: 0.4,
    fadeOut: 0.8,
    volume: 1,
    loop: true,
    videoVolume: 0,
    playbackRate: 1,
    bassGain: 0,
    trebleGain: 0,
    eqPreset: 'normal',
  });

  // Visualizer State
  const [visualizerSettings, setVisualizerSettings] = useState<VisualizerSettings>({
    presetId: INITIAL_VIZ_PRESET.id,
    enabled: true,
    primaryColor: INITIAL_VIZ_PRESET.defaultPrimary,
    secondaryColor: INITIAL_VIZ_PRESET.defaultSecondary,
    opacity: 0.96,
    scale: 1,
    posX: 0.5,
    posY: 0.74,
    sensitivity: 1.15,
    smoothing: 0.78,
    thickness: 1.05,
    glow: 10,
    blendMode: 'source-over',
    beatReactBg: true,
    beatZoomAmount: 0.04,
    mirror: false,
  });

  // Filter & Text State
  const [filter, setFilter] = useState<VisualFilterValues>(DEFAULT_FILTER);
  const [textOverlay, setTextOverlay] = useState<TextOverlaySettings>({
    enabled: true,
    title: DEMO_TRACKS[0].name,
    subtitle: DEMO_TRACKS[0].artist,
    fontFamily: 'serif',
    fontSize: 42,
    color: '#FFFFFF',
    align: 'center',
    posY: 0.18,
    shadow: true,
    backdropBlur: false,
  });

  // Dragging
  const [isDraggingViz, setIsDraggingViz] = useState(false);
  const [isDragOverMedia, setIsDragOverMedia] = useState(false);
  const [isDragOverAudio, setIsDragOverAudio] = useState(false);

  // Export Modal State
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [exportConfig, setExportConfig] = useState<ExportConfig>({
    resolution: '720p',
    fps: 30,
    format: 'mp4',
  });
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportElapsed, setExportElapsed] = useState(0);
  const [exportTotal, setExportTotal] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportDownloadUrl, setExportDownloadUrl] = useState<string | null>(null);
  const [exportDownloadExt, setExportDownloadExt] = useState('mp4');
  const [exportVideoBlob, setExportVideoBlob] = useState<Blob | null>(null);
  const [isSavingExport, setIsSavingExport] = useState(false);
  const [savedExportLocation, setSavedExportLocation] = useState<string | null>(null);
  const [savedExportUri, setSavedExportUri] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<{ message: string; uri?: string } | null>(null);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);
  const [availableUpdate, setAvailableUpdate] = useState<AppUpdateInfo | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  // Refs
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  // Audio Engine Refs (with Bass & Treble EQ BiquadFilterNodes!)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const bassFilterRef = useRef<BiquadFilterNode | null>(null);
  const trebleFilterRef = useRef<BiquadFilterNode | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const playStartCtxTimeRef = useRef(0);
  const playStartOffsetRef = useRef(0);
  const playStartRateRef = useRef(1);
  const isPlayingRef = useRef(false);
  const currentTimeRef = useRef(0);
  const needsRedrawRef = useRef(true);

  const renderStateRef = useRef({
    mediaList,
    activeMediaId,
    aspectId,
    fitMode,
    kenBurns,
    slideshowEnabled,
    slideDuration,
    filter,
    visualizerSettings,
    textOverlay,
    currentTrack,
    trim,
    lightMode,
    isGalleryModalOpen,
    isExportOpen,
  });

  useEffect(() => {
    renderStateRef.current = {
      mediaList,
      activeMediaId,
      aspectId,
      fitMode,
      kenBurns,
      slideshowEnabled,
      slideDuration,
      filter,
      visualizerSettings,
      textOverlay,
      currentTrack,
      trim,
      lightMode,
      isGalleryModalOpen,
      isExportOpen,
    };
    needsRedrawRef.current = true;
  }, [
    mediaList,
    activeMediaId,
    aspectId,
    fitMode,
    kenBurns,
    slideshowEnabled,
    slideDuration,
    filter,
    visualizerSettings,
    textOverlay,
    currentTrack,
    trim,
    lightMode,
    isGalleryModalOpen,
    isExportOpen,
  ]);

  // Dedicated audio-node sync effects so dragging unrelated sliders never interrupts active fade ramps
  useEffect(() => {
    if (analyserRef.current) {
      analyserRef.current.smoothingTimeConstant = visualizerSettings.smoothing;
    }
  }, [visualizerSettings.smoothing]);

  useEffect(() => {
    if (videoElRef.current) {
      videoElRef.current.volume = trim.videoVolume;
    }
  }, [trim.videoVolume]);

  useEffect(() => {
    if (audioCtxRef.current && gainRef.current && isPlayingRef.current) {
      gainRef.current.gain.setTargetAtTime(trim.volume, audioCtxRef.current.currentTime, 0.04);
    }
  }, [trim.volume]);

  useEffect(() => {
    if (audioCtxRef.current && bassFilterRef.current) {
      bassFilterRef.current.gain.setTargetAtTime(trim.bassGain, audioCtxRef.current.currentTime, 0.04);
    }
  }, [trim.bassGain]);

  useEffect(() => {
    if (audioCtxRef.current && trebleFilterRef.current) {
      trebleFilterRef.current.gain.setTargetAtTime(
        trim.trebleGain,
        audioCtxRef.current.currentTime,
        0.04
      );
    }
  }, [trim.trebleGain]);

  // Revoke any active export blob URL on unmount to free RAM on mobile devices
  const exportUrlRef = useRef<string | null>(null);
  useEffect(() => {
    exportUrlRef.current = exportDownloadUrl;
  }, [exportDownloadUrl]);
  useEffect(() => {
    return () => {
      if (exportUrlRef.current && exportUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(exportUrlRef.current);
      }
      exportAbortRef.current?.abort();
    };
  }, []);

  // Hide native splash screen smoothly after app initializes and silently check for APK updates
  useEffect(() => {
    hideNativeSplash(1100);
    checkForApkUpdate().then((info) => {
      if (info) setAvailableUpdate(info);
    });
  }, []);

  // Back-to-exit handler shared by Android hardware/gesture back button and mobile Web history
  const backStateRef = useRef({
    isExitConfirmOpen,
    availableUpdate,
    isGalleryModalOpen,
    isExportOpen,
    isExporting,
  });
  useEffect(() => {
    backStateRef.current = {
      isExitConfirmOpen,
      availableUpdate,
      isGalleryModalOpen,
      isExportOpen,
      isExporting,
    };
  }, [isExitConfirmOpen, availableUpdate, isGalleryModalOpen, isExportOpen, isExporting]);

  useEffect(() => {
    const handleBack = () => {
      const s = backStateRef.current;
      if (s.isExitConfirmOpen) {
        setIsExitConfirmOpen(false);
        return;
      }
      if (s.availableUpdate) {
        setAvailableUpdate(null);
        return;
      }
      if (s.isGalleryModalOpen) {
        setIsGalleryModalOpen(false);
        return;
      }
      if (s.isExportOpen) {
        if (!s.isExporting) setIsExportOpen(false);
        return;
      }
      setIsExitConfirmOpen(true);
    };

    const unsubNative = subscribeNativeBackButton(handleBack);

    // Web/PWA history guard so pressing Back opens confirmation modal cleanly
    const onPopState = () => {
      handleBack();
      window.history.pushState({ nadaframeGuard: true }, '');
    };
    window.history.pushState({ nadaframeGuard: true }, '');
    window.addEventListener('popstate', onPopState);

    return () => {
      unsubNative();
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const showToast = useCallback((message: string, uri?: string) => {
    setSaveToast({ message, uri });
    setTimeout(() => {
      setSaveToast((curr) => (curr?.message === message ? null : curr));
    }, 5500);
  }, []);

  const aspect = useMemo(
    () => ASPECT_RATIOS.find((a) => a.id === aspectId) || ASPECT_RATIOS[0],
    [aspectId]
  );

  const selectedVizPreset = useMemo(
    () =>
      VISUALIZER_PRESETS.find((p) => p.id === visualizerSettings.presetId) ||
      VISUALIZER_PRESETS[0],
    [visualizerSettings.presetId]
  );

  const activeMedia = useMemo(
    () => mediaList.find((m) => m.id === activeMediaId) || mediaList[0],
    [mediaList, activeMediaId]
  );

  const quickVizPicks = useMemo(
    () =>
      VISUALIZER_PRESETS.filter((p) =>
        ['tr-01', 'tr-02', 'rt-01', 'rt-04', 'sp-01', 'rd-03', 'wv-01', 'pl-01'].includes(p.id)
      ),
    []
  );

  // Lazy image preloading (only active or slideshow images)
  useEffect(() => {
    const targets = slideshowEnabled
      ? mediaList.filter((m) => m.type === 'image')
      : mediaList.filter((m) => m.id === activeMediaId && m.type === 'image');

    targets.forEach((m) => {
      if (!loadedImagesRef.current.has(m.id)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.decoding = 'async';
        img.src = m.url;
        img.onload = () => {
          loadedImagesRef.current.set(m.id, img);
          needsRedrawRef.current = true;
        };
      }
    });

    const keepIds = new Set(targets.map((t) => t.id));
    loadedImagesRef.current.forEach((_, id) => {
      if (!keepIds.has(id)) loadedImagesRef.current.delete(id);
    });
  }, [mediaList, activeMediaId, slideshowEnabled]);

  // Video element sync
  useEffect(() => {
    if (activeMedia?.type === 'video') {
      if (!videoElRef.current) {
        const v = document.createElement('video');
        v.crossOrigin = 'anonymous';
        v.loop = true;
        v.playsInline = true;
        videoElRef.current = v;
      }
      if (videoElRef.current.src !== activeMedia.url) {
        videoElRef.current.src = activeMedia.url;
        videoElRef.current.load();
      }
      videoElRef.current.volume = trim.videoVolume;
      if (isPlayingRef.current) videoElRef.current.play().catch(() => {});
    } else if (videoElRef.current) {
      videoElRef.current.pause();
    }
  }, [activeMedia, trim.videoVolume]);

  const stopAudioSource = useCallback(() => {
    if (sourceRef.current) {
      try {
        sourceRef.current.onended = null;
        sourceRef.current.stop();
      } catch {
        // stopped
      }
      sourceRef.current = null;
    }
    if (videoElRef.current) videoElRef.current.pause();
    isPlayingRef.current = false;
    setIsPlaying(false);
  }, []);

  const ensureAudioGraph = useCallback(() => {
    if (!audioCtxRef.current) {
      const ctx = new AudioContext();
      const bass = ctx.createBiquadFilter();
      bass.type = 'lowshelf';
      bass.frequency.value = 180;
      bass.gain.value = renderStateRef.current.trim.bassGain;

      const treble = ctx.createBiquadFilter();
      treble.type = 'highshelf';
      treble.frequency.value = 3800;
      treble.gain.value = renderStateRef.current.trim.trebleGain;

      const gain = ctx.createGain();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = renderStateRef.current.visualizerSettings.smoothing;

      bass.connect(treble);
      treble.connect(gain);
      gain.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      bassFilterRef.current = bass;
      trebleFilterRef.current = treble;
      gainRef.current = gain;
      analyserRef.current = analyser;
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const startPlaybackFrom = useCallback(
    (offsetSec: number, overrideRate?: number) => {
      const buffer = audioBufferRef.current;
      if (!buffer) return;
      const ctx = ensureAudioGraph();
      stopAudioSource();

      const { trim: t } = renderStateRef.current;
      const rate = Math.min(2, Math.max(0.5, overrideRate ?? (t.playbackRate || 1)));
      const safeStart = Math.min(t.end - 0.1, Math.max(t.start, offsetSec));
      const rawRemaining = Math.max(0.1, t.end - safeStart);
      const wallRemaining = rawRemaining / rate;

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = rate;
      src.connect(bassFilterRef.current!);

      const now = ctx.currentTime;
      const targetVol = Math.max(0.001, t.volume);
      const gainParam = gainRef.current!.gain;
      gainParam.cancelScheduledValues(now);

      const nearStart = safeStart - t.start < 0.25;
      if (nearStart && t.fadeIn > 0.05) {
        gainParam.setValueAtTime(0.001, now);
        gainParam.linearRampToValueAtTime(targetVol, now + Math.min(wallRemaining * 0.5, t.fadeIn));
      } else {
        gainParam.setValueAtTime(targetVol, now);
      }
      if (t.fadeOut > 0.05 && wallRemaining > t.fadeOut) {
        gainParam.setValueAtTime(targetVol, now + wallRemaining - t.fadeOut);
        gainParam.linearRampToValueAtTime(0.001, now + wallRemaining);
      }

      src.onended = () => {
        if (!isPlayingRef.current) return;
        const latestTrim = renderStateRef.current.trim;
        if (latestTrim.loop) {
          startPlaybackFrom(latestTrim.start);
        } else {
          stopAudioSource();
          currentTimeRef.current = latestTrim.start;
          setCurrentTime(latestTrim.start);
        }
      };

      playStartCtxTimeRef.current = now;
      playStartOffsetRef.current = safeStart;
      playStartRateRef.current = rate;
      currentTimeRef.current = safeStart;
      setCurrentTime(safeStart);

      src.start(now, safeStart, rawRemaining);
      sourceRef.current = src;
      isPlayingRef.current = true;
      setIsPlaying(true);

      if (
        renderStateRef.current.mediaList.find((m) => m.id === renderStateRef.current.activeMediaId)
          ?.type === 'video' &&
        videoElRef.current
      ) {
        videoElRef.current.play().catch(() => {});
      }
    },
    [ensureAudioGraph, stopAudioSource]
  );

  // Load audio buffer when switching track
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsLoadingAudio(true);
      setAudioError(null);
      stopAudioSource();
      try {
        let buffer: AudioBuffer;
        if (currentTrack.isDemo) {
          buffer = await getOrCreateDemoAudioBuffer(currentTrack);
        } else if (currentTrack.url) {
          const resp = await fetch(currentTrack.url);
          const arr = await resp.arrayBuffer();
          const tmpCtx = ensureAudioGraph();
          buffer = await tmpCtx.decodeAudioData(arr);
        } else {
          return;
        }
        if (cancelled) return;
        audioBufferRef.current = buffer;
        setAudioPeaks(extractWaveformPeaks(buffer, 96));
        setCurrentTrack((prev) =>
          prev.id === currentTrack.id && Math.abs(prev.duration - buffer.duration) > 0.2
            ? { ...prev, duration: buffer.duration }
            : prev
        );
        setTrim((prev) => ({
          ...prev,
          start: 0,
          end: buffer.duration,
        }));
        currentTimeRef.current = 0;
        setCurrentTime(0);
      } catch (err) {
        console.error('Gagal memuat audio:', err);
        if (!cancelled) {
          setAudioError(
            'Format audio tidak dapat dibaca di browser ini. Coba gunakan file MP3, WAV, atau M4A.'
          );
        }
      } finally {
        if (!cancelled) setIsLoadingAudio(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [currentTrack.id, currentTrack.isDemo, currentTrack.url, ensureAudioGraph, stopAudioSource]);

  const handleTogglePlay = useCallback(() => {
    if (isPlayingRef.current) {
      stopAudioSource();
    } else {
      const startPos =
        currentTimeRef.current >= trim.end - 0.1 || currentTimeRef.current < trim.start
          ? trim.start
          : currentTimeRef.current;
      startPlaybackFrom(startPos);
    }
  }, [startPlaybackFrom, stopAudioSource, trim.end, trim.start]);

  const handleSeek = useCallback(
    (timeSec: number) => {
      currentTimeRef.current = timeSec;
      setCurrentTime(timeSec);
      if (isPlayingRef.current) startPlaybackFrom(timeSec);
    },
    [startPlaybackFrom]
  );

  // Change playback speed while seamlessly restarting if playing
  const handleChangeSpeed = (nextRate: number) => {
    const clamped = Math.min(2, Math.max(0.5, Number(nextRate.toFixed(2))));
    setTrim((prev) => ({ ...prev, playbackRate: clamped }));
    if (isPlayingRef.current) {
      startPlaybackFrom(currentTimeRef.current, clamped);
    }
  };

  // Spacebar play/pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space' && !isExportOpen) {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'Escape') {
        setIsGalleryModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, isExportOpen]);

  // Adaptive low-RAM Live Canvas Loop
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const demoFreq = new Uint8Array(256);
    const demoTime = new Uint8Array(256);
    let rafId = 0;
    let lastFrameTime = 0;
    let lastUiUpdate = 0;
    const startWall = performance.now();

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);

      const st = renderStateRef.current;
      if (document.hidden || st.isGalleryModalOpen || st.isExportOpen) {
        return;
      }

      const playing = isPlayingRef.current;
      const minInterval = playing
        ? st.lightMode
          ? 50
          : 33
        : st.lightMode
        ? needsRedrawRef.current
          ? 0
          : 900
        : 100;

      if (!needsRedrawRef.current && now - lastFrameTime < minInterval) {
        return;
      }
      lastFrameTime = now;
      needsRedrawRef.current = false;

      const ar = ASPECT_RATIOS.find((a) => a.id === st.aspectId) || ASPECT_RATIOS[0];
      const maxLong = st.lightMode ? 500 : 720;
      const scaleDown = Math.min(1, maxLong / Math.max(ar.width, ar.height));
      const targetW = Math.max(240, Math.round((ar.width * scaleDown) / 2) * 2);
      const targetH = Math.max(240, Math.round((ar.height * scaleDown) / 2) * 2);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const tWall = (now - startWall) / 1000;
      let freqData: Uint8Array = demoFreq;
      let timeData: Uint8Array = demoTime;
      let bassLevel = 0.2;

      if (playing && audioCtxRef.current && analyserRef.current) {
        const elapsed =
          playStartOffsetRef.current +
          (audioCtxRef.current.currentTime - playStartCtxTimeRef.current) * playStartRateRef.current;
        currentTimeRef.current = Math.min(st.trim.end, Math.max(st.trim.start, elapsed));
        if (now - lastUiUpdate > 120) {
          setCurrentTime(currentTimeRef.current);
          lastUiUpdate = now;
        }
        analyserRef.current.getByteFrequencyData(demoFreq);
        analyserRef.current.getByteTimeDomainData(demoTime);
        freqData = demoFreq;
        timeData = demoTime;
        let bSum = 0;
        for (let i = 0; i < 8; i++) bSum += freqData[i];
        bassLevel = Math.min(1, bSum / (8 * 255));
      } else {
        bassLevel = generateDemoSpectrum(demoFreq, demoTime, tWall * 0.85, 1) * 0.72;
      }

      const activeItem = st.mediaList.find((m) => m.id === st.activeMediaId) || st.mediaList[0];
      let mediaSource: HTMLImageElement | HTMLVideoElement | null = null;
      let mediaNextSource: HTMLImageElement | null = null;
      let crossfade = 0;

      if (activeItem?.type === 'video' && videoElRef.current) {
        mediaSource = videoElRef.current;
      } else {
        const images = st.mediaList.filter((m) => m.type === 'image');
        if (st.slideshowEnabled && images.length > 1) {
          const per = Math.max(2, st.slideDuration);
          const clock = playing ? currentTimeRef.current : tWall;
          const idx = Math.floor(clock / per) % images.length;
          const nextIdx = (idx + 1) % images.length;
          const localT = clock % per;
          mediaSource = loadedImagesRef.current.get(images[idx].id) || null;
          if (localT > per - 0.8) {
            mediaNextSource = loadedImagesRef.current.get(images[nextIdx].id) || null;
            crossfade = (localT - (per - 0.8)) / 0.8;
          }
        } else if (activeItem) {
          mediaSource = loadedImagesRef.current.get(activeItem.id) || null;
        }
      }

      const vizPreset =
        VISUALIZER_PRESETS.find((p) => p.id === st.visualizerSettings.presetId) ||
        VISUALIZER_PRESETS[0];

      compositeFrame({
        ctx,
        width: targetW,
        height: targetH,
        mediaSource,
        mediaNextSource,
        crossfade,
        fitMode: st.fitMode,
        kenBurns: st.kenBurns,
        filter: st.filter,
        visualizerPreset: vizPreset,
        visualizerSettings: st.visualizerSettings,
        textOverlay: st.textOverlay,
        freqData,
        timeData,
        time: playing ? currentTimeRef.current : tWall,
        trackTitle: st.currentTrack.name,
        trackArtist: st.currentTrack.artist,
        currentTime: currentTimeRef.current,
        duration: st.currentTrack.duration,
        bassLevel,
        lightMode: st.lightMode,
      });
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Upload handlers
  const handleUploadMedia = useCallback((files: FileList) => {
    const newItems: MediaItem[] = [];
    Array.from(files)
      .slice(0, 25)
      .forEach((file) => {
        const isVideo = file.type.startsWith('video/');
        const isImage = file.type.startsWith('image/');
        if (!isVideo && !isImage) return;
        newItems.push({
          id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name.replace(/\.[^/.]+$/, ''),
          type: isVideo ? 'video' : 'image',
          url: URL.createObjectURL(file),
        });
      });
    if (newItems.length > 0) {
      setMediaList((prev) => [...newItems, ...prev].slice(0, 25));
      setActiveMediaId(newItems[0].id);
      if (newItems.filter((i) => i.type === 'image').length > 1) {
        setSlideshowEnabled(true);
      }
    }
  }, []);

  const handleUploadAudio = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.[^/.]+$/, '');
    const newTrack: AudioTrack = {
      id: `audio-${Date.now()}`,
      name: cleanName,
      artist: 'Audio Unggahan',
      url,
      duration: 30,
      isDemo: false,
    };
    setUploadedTracks((prev) => [newTrack, ...prev]);
    setCurrentTrack(newTrack);
    setTextOverlay((prev) => ({
      ...prev,
      title: cleanName,
      subtitle: 'Audio Unggahan',
    }));
    // Open title editor right away so user can easily rename uploaded audio!
    setEditingTrackId(newTrack.id);
    setEditTitleDraft(cleanName);
    setEditArtistDraft('Audio Unggahan');
  }, []);

  const handleStartEditTrack = (track: AudioTrack) => {
    setEditingTrackId(track.id);
    setEditTitleDraft(track.name);
    setEditArtistDraft(track.artist);
  };

  const handleSaveTrackMeta = () => {
    if (!editingTrackId) return;
    const newName = editTitleDraft.trim() || 'Tanpa Judul';
    const newArtist = editArtistDraft.trim() || 'Artis';

    setUploadedTracks((prev) =>
      prev.map((t) => (t.id === editingTrackId ? { ...t, name: newName, artist: newArtist } : t))
    );
    setDemoTracks((prev) =>
      prev.map((t) => (t.id === editingTrackId ? { ...t, name: newName, artist: newArtist } : t))
    );
    if (currentTrack.id === editingTrackId) {
      setCurrentTrack((prev) => ({ ...prev, name: newName, artist: newArtist }));
      setTextOverlay((prev) => ({ ...prev, title: newName, subtitle: newArtist }));
    }
    setEditingTrackId(null);
  };

  const handleDeleteUploadedTrack = (track: AudioTrack) => {
    if (track.url && track.url.startsWith('blob:')) {
      URL.revokeObjectURL(track.url);
    }
    const remaining = uploadedTracks.filter((t) => t.id !== track.id);
    setUploadedTracks(remaining);
    if (editingTrackId === track.id) setEditingTrackId(null);
    if (currentTrack.id === track.id) {
      const fallback = remaining[0] || demoTracks[0];
      setCurrentTrack(fallback);
      setTextOverlay((prev) => ({ ...prev, title: fallback.name, subtitle: fallback.artist }));
    }
  };

  const handleDownloadEditedWav = async () => {
    if (!audioBufferRef.current || isExportingWav) return;
    setIsExportingWav(true);
    setAudioError(null);
    try {
      const wavBlob = await renderEditedAudioToWavBlob(audioBufferRef.current, {
        start: trim.start,
        end: trim.end,
        fadeIn: trim.fadeIn,
        fadeOut: trim.fadeOut,
        volume: trim.volume,
        playbackRate: trim.playbackRate,
        bassGain: trim.bassGain,
        trebleGain: trim.trebleGain,
      });
      const safeName = currentTrack.name.replace(/[^a-zA-Z0-9-_ ]/g, '').trim() || 'audio-edit';
      const saved = await saveBlobFile(wavBlob, `${safeName}.wav`);
      showToast(
        saved.method === 'native'
          ? `Audio tersimpan di ${saved.location}`
          : `Audio diunduh: ${saved.location}`,
        saved.uri
      );
    } catch (err) {
      console.error('Gagal mengekspor WAV:', err);
      setAudioError('Gagal mengekspor audio WAV. Coba potong durasi lebih pendek.');
    } finally {
      setIsExportingWav(false);
    }
  };

  const handleRemoveMedia = useCallback(
    (id: string) => {
      setMediaList((prev) => {
        const target = prev.find((m) => m.id === id);
        if (target && !target.isStarter && target.url.startsWith('blob:')) {
          URL.revokeObjectURL(target.url);
        }
        loadedImagesRef.current.delete(id);
        const next = prev.filter((m) => m.id !== id);
        if (activeMediaId === id && next.length > 0) setActiveMediaId(next[0].id);
        return next;
      });
    },
    [activeMediaId]
  );

  const updateVizPosFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.min(0.92, Math.max(0.08, (e.clientX - rect.left) / rect.width));
    const ny = Math.min(0.92, Math.max(0.08, (e.clientY - rect.top) / rect.height));
    setVisualizerSettings((prev) => ({ ...prev, posX: nx, posY: ny }));
  };

  const handleSelectVisualizerPreset = useCallback((preset: VisualizerPreset) => {
    setVisualizerSettings((prev) => ({
      ...prev,
      presetId: preset.id,
      enabled: true,
      primaryColor: preset.defaultPrimary,
      secondaryColor: preset.defaultSecondary,
      posX: 0.5,
      posY: preset.defaultPosY,
      scale: preset.defaultScale,
    }));
  }, []);

  const handleSelectTrack = useCallback((track: AudioTrack) => {
    setCurrentTrack(track);
    setTextOverlay((prev) => ({
      ...prev,
      title: track.name,
      subtitle: track.artist,
    }));
  }, []);

  const openExportModal = () => {
    if (exportDownloadUrl && exportDownloadUrl.startsWith('blob:')) {
      URL.revokeObjectURL(exportDownloadUrl);
    }
    setExportDownloadUrl(null);
    setExportVideoBlob(null);
    setSavedExportLocation(null);
    setSavedExportUri(null);
    setExportError(null);
    setIsExportOpen(true);
  };

  const handleStartExport = async () => {
    if (!audioBufferRef.current) return;
    stopAudioSource();
    setExportError(null);
    setExportDownloadUrl(null);
    setExportProgress(0);
    setExportElapsed(0);
    const total = Math.max(0.5, (trim.end - trim.start) / Math.max(0.5, trim.playbackRate || 1));
    setExportTotal(total);
    setIsExporting(true);

    const abort = new AbortController();
    exportAbortRef.current = abort;

    try {
      const images: HTMLImageElement[] = [];
      mediaList
        .filter((m) => m.type === 'image')
        .forEach((m) => {
          const el = loadedImagesRef.current.get(m.id);
          if (el) images.push(el);
        });
      const activeImg = loadedImagesRef.current.get(activeMediaId);
      if (!slideshowEnabled && activeImg) {
        images.length = 0;
        images.push(activeImg);
      }

      const { blob, ext } = await exportVideoWithAudio({
        audioBuffer: audioBufferRef.current,
        trim,
        aspect,
        exportConfig,
        mediaImages: images,
        videoElement: videoElRef.current,
        activeMediaType: activeMedia?.type || 'image',
        slideshowEnabled,
        slideDuration,
        fitMode,
        kenBurns,
        filter,
        visualizerPreset: selectedVizPreset,
        visualizerSettings,
        textOverlay,
        trackTitle: currentTrack.name,
        trackArtist: currentTrack.artist,
        onProgress: (ratio, elapsed, tot) => {
          setExportProgress(ratio);
          setExportElapsed(elapsed);
          setExportTotal(tot);
        },
        abortSignal: abort.signal,
      });

      const url = URL.createObjectURL(blob);
      setExportVideoBlob(blob);
      setExportDownloadUrl(url);
      setExportDownloadExt(ext);
      setSavedExportLocation(null);
      setSavedExportUri(null);
    } catch (err) {
      if ((err as Error).message !== 'Ekspor dibatalkan oleh pengguna.') {
        setExportError((err as Error).message || 'Terjadi kesalahan saat membuat video.');
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveExportedVideo = async () => {
    if (!exportVideoBlob || isSavingExport) return;
    setIsSavingExport(true);
    setExportError(null);
    try {
      const safeName = `nadaframe-${Date.now()}.${exportDownloadExt}`;
      const saved = await saveBlobFile(exportVideoBlob, safeName);
      setSavedExportLocation(saved.location);
      setSavedExportUri(saved.uri || null);
      showToast(
        saved.method === 'native'
          ? `Video tersimpan di ${saved.location}`
          : `Video diunduh: ${saved.location}`,
        saved.uri
      );
    } catch (err) {
      setExportError((err as Error).message || 'Gagal menyimpan video ke perangkat.');
    } finally {
      setIsSavingExport(false);
    }
  };

  const handleDownloadPng = () => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        const saved = await saveBlobFile(blob, `nadaframe-cover-${Date.now()}.png`);
        showToast(
          saved.method === 'native'
            ? `Cover tersimpan di ${saved.location}`
            : `Cover diunduh: ${saved.location}`,
          saved.uri
        );
      } catch (err) {
        setAudioError((err as Error).message || 'Gagal menyimpan gambar cover.');
      }
    }, 'image/png');
  };

  const sampleFilterUrl = activeMedia?.type === 'image' ? activeMedia.url : STARTER_MEDIA[0].url;
  const clipDuration = Math.max(
    0.5,
    (trim.end - trim.start) / Math.max(0.5, trim.playbackRate || 1)
  );
  const allImages = mediaList.filter((m) => m.type === 'image');

  return (
    <div className="min-h-screen flex flex-col text-[#171512] dark:text-[#f5f2eb] pb-16 transition-colors">
      <TopBar
        lightMode={lightMode}
        isDark={isDark}
        onToggleLightMode={() => setLightMode((v) => !v)}
        onToggleTheme={() => setIsDark((v) => !v)}
      />

      {/* Hidden File Inputs */}
      <input
        ref={mediaInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            handleUploadMedia(e.target.files);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            handleUploadAudio(f);
            e.target.value = '';
          }
        }}
      />

      <main className="flex-1 flex flex-col max-w-5xl w-full mx-auto px-4 pt-4 pb-0">
        {audioError && (
          <div className="mb-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-red-700 dark:text-red-300">
            <span>{audioError}</span>
            <button
              type="button"
              onClick={() => setAudioError(null)}
              className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* ==================== ALWAYS-VISIBLE COMPACT PREVIEW ==================== */}
          <section className="lg:col-span-5 lg:sticky lg:top-20 order-1 lg:order-2">
            <div className="surface-3d rounded-2xl border border-[#e5e0d6] dark:border-[#2a2824] bg-white dark:bg-[#181715] p-3 space-y-2.5 transition-colors">
              <div className="stage-3d-frame rounded-xl bg-[#0e0d0c] p-2.5 flex items-center justify-center">
                <div
                  className="relative w-full overflow-hidden rounded-lg mx-auto"
                  style={{
                    aspectRatio: `${aspect.width} / ${aspect.height}`,
                    maxHeight: aspect.ratio < 0.8 ? '320px' : '270px',
                    maxWidth: aspect.ratio < 0.8 ? '190px' : '100%',
                  }}
                >
                  <canvas
                    ref={previewCanvasRef}
                    onPointerDown={(e) => {
                      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                      setIsDraggingViz(true);
                      updateVizPosFromPointer(e);
                    }}
                    onPointerMove={(e) => {
                      if (!isDraggingViz) return;
                      updateVizPosFromPointer(e);
                    }}
                    onPointerUp={() => setIsDraggingViz(false)}
                    onPointerCancel={() => setIsDraggingViz(false)}
                    className={`block w-full h-full object-contain touch-none ${
                      isDraggingViz ? 'cursor-grabbing' : 'cursor-grab'
                    }`}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  disabled={isLoadingAudio}
                  className="btn-3d-ink flex-1 py-2.5 px-3 rounded-xl bg-[#171512] dark:bg-[#f5f2eb] hover:opacity-95 disabled:opacity-50 text-white dark:text-[#12110f] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      Jeda
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Putar
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={openExportModal}
                  className="btn-3d-amber py-2.5 px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-[#12110f] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Film className="w-3.5 h-3.5" />
                  Ekspor
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="btn-3d p-2.5 rounded-xl border border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] hover:bg-[#efeae0] dark:hover:bg-[#23211d] text-[#171512] dark:text-[#e6e1d7] cursor-pointer shrink-0"
                  title="Simpan cover PNG"
                  aria-label="Simpan cover PNG"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between px-1 text-[11px] font-mono tabular-nums text-[#6b655d] dark:text-[#9e988e]">
                <span className="truncate max-w-[65%]">{currentTrack.name}</span>
                <span>
                  {formatTimecode(currentTime)} / {formatTimecode(currentTrack.duration)}
                </span>
              </div>
            </div>
          </section>

          {/* ==================== FOCUSED SINGLE ACTIVE PANEL ==================== */}
          <section className="lg:col-span-7 order-2 lg:order-1">
            <div className="surface-3d rounded-2xl border border-[#e5e0d6] dark:border-[#2a2824] bg-white dark:bg-[#181715] p-4 sm:p-5 space-y-4 transition-colors">
              {/* -------- TAB 1: MEDIA -------- */}
              {activeTab === 'media' && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-3d-title text-base font-extrabold text-[#171512] dark:text-[#f5f2eb] tracking-tight">
                        Foto &amp; Video
                      </h2>
                      <p className="text-xs text-[#6b655d] dark:text-[#9e988e]">
                        Pilih hingga 25 foto atau 1 video latar
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => mediaInputRef.current?.click()}
                      className="btn-3d-ink inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#171512] dark:bg-[#f5f2eb] hover:opacity-95 text-white dark:text-[#12110f] text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Unggah
                    </button>
                  </div>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragOverMedia(true);
                    }}
                    onDragLeave={() => setIsDragOverMedia(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragOverMedia(false);
                      if (e.dataTransfer.files?.length) handleUploadMedia(e.dataTransfer.files);
                    }}
                    onClick={() => mediaInputRef.current?.click()}
                    className={`rounded-xl border-2 border-dashed p-4 text-center cursor-pointer transition-colors ${
                      isDragOverMedia
                        ? 'border-amber-600 dark:border-amber-400 bg-amber-600/8'
                        : 'border-[#d8d2c6] dark:border-[#33302a] hover:border-amber-600 dark:hover:border-amber-400 bg-[#faf8f4] dark:bg-[#12110f]'
                    }`}
                  >
                    <Upload className="w-5 h-5 text-amber-600 dark:text-amber-400 mx-auto mb-1" />
                    <div className="text-xs font-semibold text-[#171512] dark:text-[#e6e1d7]">
                      Tambah Foto / Video (JPG, PNG, MP4, WebM)
                    </div>
                  </div>

                  <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {mediaList.map((m) => {
                      const active = m.id === activeMediaId;
                      return (
                        <div
                          key={m.id}
                          onClick={() => setActiveMediaId(m.id)}
                          className={`card-3d relative w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                            active ? 'border-amber-600 dark:border-amber-400' : 'border-[#e5e0d6] dark:border-[#2a2824]'
                          }`}
                        >
                          {m.type === 'video' ? (
                            <video src={m.url} className="w-full h-full object-cover" muted />
                          ) : (
                            <img
                              src={m.url}
                              alt={m.name}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )}
                          {active && (
                            <div className="absolute top-1 left-1 w-4 h-4 rounded-full bg-amber-600 dark:bg-amber-500 flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 text-white dark:text-[#12110f] stroke-[3]" />
                            </div>
                          )}
                          {mediaList.length > 1 && !STARTER_MEDIA.some((s) => s.id === m.id) && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveMedia(m.id);
                              }}
                              className="absolute top-1 right-1 p-1 rounded bg-black/70 text-white hover:bg-red-600 cursor-pointer"
                              aria-label={`Hapus ${m.name}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#ece7dd] dark:border-[#262420]">
                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-[#171512] dark:text-[#e6e1d7]">Rasio</span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {ASPECT_RATIOS.map((ar) => (
                          <button
                            key={ar.id}
                            type="button"
                            onClick={() => setAspectId(ar.id)}
                            className={`py-1.5 rounded-lg border text-xs font-mono font-semibold cursor-pointer transition-colors ${
                              aspectId === ar.id
                                ? 'border-amber-600 dark:border-amber-400 bg-amber-600/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                : 'border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] text-[#6b655d] dark:text-[#a69f94]'
                            }`}
                          >
                            {ar.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-[#171512] dark:text-[#e6e1d7]">Posisi</span>
                      <div className="grid grid-cols-1 gap-1.5">
                        {(
                          [
                            { id: 'cover', label: 'Penuh' },
                            { id: 'contain', label: 'Pas' },
                            { id: 'blur-bg', label: 'Blur BG' },
                          ] as { id: FitMode; label: string }[]
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setFitMode(m.id)}
                            className={`py-1 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                              fitMode === m.id
                                ? 'border-amber-600 dark:border-amber-400 bg-amber-600/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                : 'border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] text-[#6b655d] dark:text-[#a69f94]'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-[#171512] dark:text-[#e6e1d7] pt-1">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={kenBurns}
                        onChange={(e) => setKenBurns(e.target.checked)}
                        className="accent-amber-600 dark:accent-amber-500 w-4 h-4 cursor-pointer"
                      />
                      <span>Zoom Halus</span>
                    </label>
                    {allImages.length > 1 && (
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={slideshowEnabled}
                          onChange={(e) => setSlideshowEnabled(e.target.checked)}
                          className="accent-amber-600 dark:accent-amber-500 w-4 h-4 cursor-pointer"
                        />
                        <span>Slideshow ({allImages.length} foto)</span>
                      </label>
                    )}
                  </div>

                  {slideshowEnabled && allImages.length > 1 && (
                    <SliderField
                      label="Durasi per Foto"
                      value={slideDuration}
                      min={2}
                      max={10}
                      unit=" dtk"
                      onChange={setSlideDuration}
                    />
                  )}
                  {activeMedia?.type === 'video' && (
                    <SliderField
                      label="Volume Asli Video"
                      value={Math.round(trim.videoVolume * 100)}
                      min={0}
                      max={100}
                      step={5}
                      unit="%"
                      onChange={(v) => setTrim((prev) => ({ ...prev, videoVolume: v / 100 }))}
                    />
                  )}
                </>
              )}

              {/* -------- TAB 2: AUDIO (UPLOAD + EDIT JUDUL + TRIM + SPEED + EQ + WAV) -------- */}
              {activeTab === 'audio' && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-3d-title text-base font-extrabold text-[#171512] dark:text-[#f5f2eb] tracking-tight">
                        Musik &amp; Edit Audio
                      </h2>
                      <p className="text-xs text-[#6b655d] dark:text-[#9e988e]">
                        Unggah, potong, ubah judul, atur kecepatan &amp; EQ
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => audioInputRef.current?.click()}
                      className="btn-3d-amber inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-[#12110f] text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      <Music2 className="w-3.5 h-3.5" />
                      Unggah
                    </button>
                  </div>

                  {/* Active Track Title / Artist Inline Editor */}
                  <div className="surface-3d-inset rounded-xl border border-[#e5e0d6] dark:border-[#2a2824] bg-[#faf8f4] dark:bg-[#12110f] p-3 space-y-2.5">
                    {editingTrackId === currentTrack.id ? (
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[#171512] dark:text-[#f5f2eb]">
                          Edit Judul &amp; Nama Artis
                        </div>
                        <input
                          type="text"
                          value={editTitleDraft}
                          onChange={(e) => setEditTitleDraft(e.target.value)}
                          placeholder="Judul lagu..."
                          className="w-full px-3 py-2 rounded-lg border border-[#d8d2c6] dark:border-[#33302a] bg-white dark:bg-[#1a1816] text-sm text-[#171512] dark:text-[#f5f2eb] focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                        />
                        <input
                          type="text"
                          value={editArtistDraft}
                          onChange={(e) => setEditArtistDraft(e.target.value)}
                          placeholder="Nama artis..."
                          className="w-full px-3 py-2 rounded-lg border border-[#d8d2c6] dark:border-[#33302a] bg-white dark:bg-[#1a1816] text-sm text-[#171512] dark:text-[#f5f2eb] focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleSaveTrackMeta}
                            className="btn-3d-ink flex-1 py-2 rounded-lg bg-[#171512] dark:bg-[#f5f2eb] hover:opacity-95 text-white dark:text-[#12110f] text-xs font-semibold cursor-pointer"
                          >
                            Simpan Judul
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTrackId(null)}
                            className="px-3 py-2 rounded-lg border border-[#d8d2c6] dark:border-[#33302a] bg-white dark:bg-[#1a1816] text-xs font-medium text-[#6b655d] dark:text-[#a69f94] cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#171512] dark:text-[#f5f2eb] truncate">
                            {currentTrack.name}
                          </div>
                          <div className="text-xs text-[#6b655d] dark:text-[#9e988e] truncate">
                            {currentTrack.artist} · {formatTimecode(currentTrack.duration)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleStartEditTrack(currentTrack)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#e5e0d6] dark:border-[#2e2c27] bg-white dark:bg-[#1a1816] hover:border-amber-600 dark:hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-400 text-xs font-medium text-[#171512] dark:text-[#e6e1d7] cursor-pointer shrink-0 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit Judul
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Waveform Trimmer */}
                  <WaveformTrimmer
                    track={currentTrack}
                    peaks={audioPeaks}
                    trim={trim}
                    currentTime={currentTime}
                    isPlaying={isPlaying}
                    isLoadingAudio={isLoadingAudio}
                    onTogglePlay={handleTogglePlay}
                    onSeek={handleSeek}
                    onChangeTrim={(patch) => setTrim((prev) => ({ ...prev, ...patch }))}
                    onResetTrim={() =>
                      setTrim((prev) => ({
                        ...prev,
                        start: 0,
                        end: currentTrack.duration,
                        fadeIn: 0.4,
                        fadeOut: 0.8,
                        playbackRate: 1,
                        bassGain: 0,
                        trebleGain: 0,
                        eqPreset: 'normal',
                      }))
                    }
                  />

                  {/* Audio Edit Tools: Speed, Fade, EQ, Download WAV */}
                  <div className="border-t border-[#ece7dd] dark:border-[#262420] pt-3 space-y-3">
                    <button
                      type="button"
                      onClick={() => setShowAudioEq((v) => !v)}
                      className="w-full flex items-center justify-between text-xs font-bold text-[#171512] dark:text-[#f5f2eb] cursor-pointer"
                    >
                      <span>Editor Audio (Kecepatan, Fade &amp; EQ)</span>
                      {showAudioEq ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {showAudioEq && (
                      <div className="space-y-3.5 pt-1">
                        {/* Speed buttons + slider */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#171512] dark:text-[#e6e1d7]">
                              Kecepatan Audio
                            </span>
                            <span className="font-mono tabular-nums text-[#6b655d] dark:text-[#9e988e]">
                              {trim.playbackRate.toFixed(2)}×
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {[0.75, 1, 1.25, 1.5].map((sp) => (
                              <button
                                key={sp}
                                type="button"
                                onClick={() => handleChangeSpeed(sp)}
                                className={`py-1.5 rounded-lg border text-xs font-mono font-semibold cursor-pointer transition-colors ${
                                  Math.abs(trim.playbackRate - sp) < 0.02
                                    ? 'border-amber-600 dark:border-amber-400 bg-amber-600/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                    : 'border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] text-[#6b655d] dark:text-[#a69f94]'
                                }`}
                              >
                                {sp}×
                              </button>
                            ))}
                          </div>
                          <input
                            type="range"
                            min={0.5}
                            max={2.0}
                            step={0.05}
                            value={trim.playbackRate}
                            onChange={(e) => handleChangeSpeed(parseFloat(e.target.value))}
                            className="studio-slider"
                            aria-label="Kecepatan audio"
                          />
                        </div>

                        {/* EQ Preset Pills */}
                        <div className="space-y-2">
                          <span className="text-xs font-medium text-[#171512] dark:text-[#e6e1d7]">
                            Karakter Suara (EQ)
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {EQ_PRESETS.map((eq) => (
                              <button
                                key={eq.id}
                                type="button"
                                onClick={() =>
                                  setTrim((prev) => ({
                                    ...prev,
                                    eqPreset: eq.id,
                                    bassGain: eq.bass,
                                    trebleGain: eq.treble,
                                  }))
                                }
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                                  trim.eqPreset === eq.id
                                    ? 'border-amber-600 dark:border-amber-400 bg-amber-600/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                    : 'border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] text-[#6b655d] dark:text-[#a69f94]'
                                }`}
                              >
                                {eq.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <SliderField
                            label="Bass"
                            value={trim.bassGain}
                            min={-12}
                            max={12}
                            unit=" dB"
                            onChange={(v) =>
                              setTrim((prev) => ({ ...prev, bassGain: v, eqPreset: 'normal' }))
                            }
                          />
                          <SliderField
                            label="Treble"
                            value={trim.trebleGain}
                            min={-12}
                            max={12}
                            unit=" dB"
                            onChange={(v) =>
                              setTrim((prev) => ({ ...prev, trebleGain: v, eqPreset: 'normal' }))
                            }
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <SliderField
                            label="Fade In"
                            value={trim.fadeIn}
                            min={0}
                            max={5}
                            step={0.1}
                            unit=" dtk"
                            onChange={(v) => setTrim((prev) => ({ ...prev, fadeIn: v }))}
                          />
                          <SliderField
                            label="Fade Out"
                            value={trim.fadeOut}
                            min={0}
                            max={5}
                            step={0.1}
                            unit=" dtk"
                            onChange={(v) => setTrim((prev) => ({ ...prev, fadeOut: v }))}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={handleDownloadEditedWav}
                          disabled={isExportingWav || isLoadingAudio}
                          className="w-full py-2.5 px-3 rounded-xl border border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] hover:bg-[#efeae0] dark:hover:bg-[#23211d] disabled:opacity-50 text-[#171512] dark:text-[#e6e1d7] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                          {isExportingWav ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Memproses Audio...
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              Unduh Audio Hasil Edit (.WAV)
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Dropzone + Track Library (Uploaded + Demo) */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragOverAudio(true);
                    }}
                    onDragLeave={() => setIsDragOverAudio(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragOverAudio(false);
                      const f = e.dataTransfer.files?.[0];
                      if (f && f.type.startsWith('audio/')) handleUploadAudio(f);
                    }}
                    className={`space-y-2 pt-2 border-t border-[#ece7dd] dark:border-[#262420] rounded-xl ${
                      isDragOverAudio ? 'ring-2 ring-amber-500 p-2' : ''
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#171512] dark:text-[#e6e1d7]">
                      Daftar Lagu
                    </div>
                    <div className="space-y-1.5">
                      {[...uploadedTracks, ...demoTracks].map((t) => {
                        const active = t.id === currentTrack.id;
                        const isUploaded = !t.isDemo;
                        return (
                          <div
                            key={t.id}
                            onClick={() => handleSelectTrack(t)}
                            className={`card-3d px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer ${
                              active
                                ? 'border-amber-600 dark:border-amber-400 bg-amber-600/8 dark:bg-amber-500/12'
                                : 'border-[#e5e0d6] dark:border-[#2a2824] bg-white dark:bg-[#1a1816] hover:border-[#cfc8bb] dark:hover:border-[#3f3b34]'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-[#171512] dark:text-[#f5f2eb] truncate">
                                {t.name}
                              </div>
                              <div className="text-[11px] text-[#6b655d] dark:text-[#9e988e] truncate">
                                {t.artist} · {formatTimecode(t.duration)}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectTrack(t);
                                  handleStartEditTrack(t);
                                }}
                                className="p-1.5 rounded-lg text-[#8c857b] hover:text-[#171512] dark:hover:text-[#f5f2eb] hover:bg-[#f0ece4] dark:hover:bg-[#2a2824] cursor-pointer"
                                title="Edit judul lagu"
                                aria-label="Edit judul lagu"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {isUploaded && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteUploadedTrack(t);
                                  }}
                                  className="p-1.5 rounded-lg text-[#8c857b] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                                  title="Hapus audio unggahan"
                                  aria-label="Hapus audio unggahan"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* -------- TAB 3: VISUALIZER -------- */}
              {activeTab === 'visualizer' && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-3d-title text-base font-extrabold text-[#171512] dark:text-[#f5f2eb] tracking-tight">
                        {TOTAL_VISUALIZERS} Visualizer
                      </h2>
                      <p className="text-xs text-[#6b655d] dark:text-[#9e988e] truncate">
                        {selectedVizPreset.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsGalleryModalOpen(true)}
                      className="btn-3d-amber inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-[#12110f] text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      <Grid2X2 className="w-3.5 h-3.5" />
                      Semua {TOTAL_VISUALIZERS}
                    </button>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#171512] dark:text-[#e6e1d7] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visualizerSettings.enabled}
                      onChange={(e) =>
                        setVisualizerSettings((prev) => ({ ...prev, enabled: e.target.checked }))
                      }
                      className="accent-amber-600 dark:accent-amber-500 w-4 h-4 cursor-pointer"
                    />
                    <span>Tampilkan Visualizer di Video</span>
                  </label>

                  <div className="grid grid-cols-4 gap-2">
                    {quickVizPicks.map((p, idx) => {
                      const active = p.id === selectedVizPreset.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectVisualizerPreset(p)}
                          title={p.name}
                          className={`card-3d rounded-xl overflow-hidden border cursor-pointer ${
                            active
                              ? 'border-amber-600 dark:border-amber-400 ring-2 ring-amber-500/25'
                              : 'border-[#e5e0d6] dark:border-[#2a2824] hover:border-amber-500/60'
                          }`}
                        >
                          <div className="aspect-[16/11] bg-[#0e0d0c]">
                            <VisualizerMiniCanvas
                              preset={p}
                              width={112}
                              height={76}
                              animate={false}
                              seed={idx + 3}
                            />
                          </div>
                          <div className="px-1 py-1 bg-white dark:bg-[#1a1816] text-[10px] font-medium text-[#171512] dark:text-[#e6e1d7] truncate text-center">
                            {p.name.split(' ')[0]}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-[#171512] dark:text-[#e6e1d7]">
                      Palet Warna
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {COLOR_PALETTES.map((pal) => (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() =>
                            setVisualizerSettings((prev) => ({
                              ...prev,
                              primaryColor: pal.primary,
                              secondaryColor: pal.secondary,
                            }))
                          }
                          title={pal.name}
                          className="w-8 h-8 rounded-lg border border-[#d8d2c6] dark:border-[#33302a] cursor-pointer hover:scale-105 transition-transform"
                          style={{
                            background: `linear-gradient(135deg, ${pal.primary} 50%, ${pal.secondary} 50%)`,
                          }}
                          aria-label={pal.name}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-[#ece7dd] dark:border-[#262420] pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAdvancedViz((v) => !v)}
                      className="w-full flex items-center justify-between text-xs font-semibold text-[#6b655d] dark:text-[#a69f94] hover:text-[#171512] dark:hover:text-[#f5f2eb] cursor-pointer py-1"
                    >
                      <span>Pengaturan Lanjutan</span>
                      {showAdvancedViz ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                    {showAdvancedViz && (
                      <div className="space-y-3 pt-3">
                        <div className="grid grid-cols-2 gap-2">
                          <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#faf8f4] dark:bg-[#12110f] border border-[#e5e0d6] dark:border-[#2a2824] text-xs text-[#171512] dark:text-[#e6e1d7] cursor-pointer">
                            <span>Utama</span>
                            <input
                              type="color"
                              value={visualizerSettings.primaryColor}
                              onChange={(e) =>
                                setVisualizerSettings((prev) => ({
                                  ...prev,
                                  primaryColor: e.target.value,
                                }))
                              }
                              className="w-6 h-5 cursor-pointer bg-transparent border-0"
                            />
                          </label>
                          <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#faf8f4] dark:bg-[#12110f] border border-[#e5e0d6] dark:border-[#2a2824] text-xs text-[#171512] dark:text-[#e6e1d7] cursor-pointer">
                            <span>Kedua</span>
                            <input
                              type="color"
                              value={visualizerSettings.secondaryColor}
                              onChange={(e) =>
                                setVisualizerSettings((prev) => ({
                                  ...prev,
                                  secondaryColor: e.target.value,
                                }))
                              }
                              className="w-6 h-5 cursor-pointer bg-transparent border-0"
                            />
                          </label>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { label: 'Atas', y: 0.25 },
                            { label: 'Tengah', y: 0.5 },
                            { label: 'Bawah', y: 0.76 },
                          ].map((pos) => (
                            <button
                              key={pos.label}
                              type="button"
                              onClick={() =>
                                setVisualizerSettings((prev) => ({
                                  ...prev,
                                  posX: 0.5,
                                  posY: pos.y,
                                }))
                              }
                              className="py-1.5 rounded-lg border border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] text-xs font-medium text-[#171512] dark:text-[#e6e1d7] cursor-pointer"
                            >
                              {pos.label}
                            </button>
                          ))}
                        </div>
                        <SliderField
                          label="Skala"
                          value={visualizerSettings.scale}
                          min={0.4}
                          max={1.8}
                          step={0.05}
                          unit="×"
                          onChange={(v) => setVisualizerSettings((prev) => ({ ...prev, scale: v }))}
                        />
                        <SliderField
                          label="Sensitivitas Beat"
                          value={visualizerSettings.sensitivity}
                          min={0.5}
                          max={2.4}
                          step={0.05}
                          unit="×"
                          onChange={(v) =>
                            setVisualizerSettings((prev) => ({ ...prev, sensitivity: v }))
                          }
                        />
                        <SliderField
                          label="Ketebalan"
                          value={visualizerSettings.thickness}
                          min={0.5}
                          max={2.2}
                          step={0.05}
                          unit="×"
                          onChange={(v) =>
                            setVisualizerSettings((prev) => ({ ...prev, thickness: v }))
                          }
                        />
                        <SliderField
                          label="Efek Glow"
                          value={visualizerSettings.glow}
                          min={0}
                          max={30}
                          onChange={(v) => setVisualizerSettings((prev) => ({ ...prev, glow: v }))}
                        />
                        <SliderField
                          label="Opasitas"
                          value={Math.round(visualizerSettings.opacity * 100)}
                          min={15}
                          max={100}
                          unit="%"
                          onChange={(v) =>
                            setVisualizerSettings((prev) => ({ ...prev, opacity: v / 100 }))
                          }
                        />
                        <div className="grid grid-cols-4 gap-1.5">
                          {(
                            [
                              { id: 'source-over', label: 'Normal' },
                              { id: 'screen', label: 'Screen' },
                              { id: 'lighter', label: 'Neon' },
                              { id: 'overlay', label: 'Overlay' },
                            ] as { id: VisualizerBlendMode; label: string }[]
                          ).map((bm) => (
                            <button
                              key={bm.id}
                              type="button"
                              onClick={() =>
                                setVisualizerSettings((prev) => ({ ...prev, blendMode: bm.id }))
                              }
                              className={`py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                                visualizerSettings.blendMode === bm.id
                                  ? 'border-amber-600 dark:border-amber-400 bg-amber-600/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  : 'border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] text-[#6b655d] dark:text-[#a69f94]'
                              }`}
                            >
                              {bm.label}
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-4 text-xs text-[#171512] dark:text-[#e6e1d7]">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={visualizerSettings.mirror}
                              onChange={(e) =>
                                setVisualizerSettings((prev) => ({
                                  ...prev,
                                  mirror: e.target.checked,
                                }))
                              }
                              className="accent-amber-600 dark:accent-amber-500 w-4 h-4 cursor-pointer"
                            />
                            <span>Cerminkan</span>
                          </label>
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={visualizerSettings.beatReactBg}
                              onChange={(e) =>
                                setVisualizerSettings((prev) => ({
                                  ...prev,
                                  beatReactBg: e.target.checked,
                                }))
                              }
                              className="accent-amber-600 dark:accent-amber-500 w-4 h-4 cursor-pointer"
                            />
                            <span>Zoom Beat</span>
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* -------- TAB 4: FILTER -------- */}
              {activeTab === 'filter' && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-3d-title text-base font-extrabold text-[#171512] dark:text-[#f5f2eb] tracking-tight">
                      Filter Visual
                    </h2>
                    <button
                      type="button"
                      onClick={() => setFilter(DEFAULT_FILTER)}
                      className="text-xs font-medium text-[#6b655d] dark:text-[#9e988e] hover:text-[#171512] dark:hover:text-[#f5f2eb] underline cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {FILTER_PRESETS.map((fp) => {
                      const active = filter.presetId === fp.id;
                      const cssFilter = `brightness(${fp.values.brightness}%) contrast(${fp.values.contrast}%) saturate(${fp.values.saturate}%) sepia(${fp.values.sepia}%) hue-rotate(${fp.values.hueRotate}deg)`;
                      return (
                        <button
                          key={fp.id}
                          type="button"
                          onClick={() =>
                            setFilter((prev) => ({ ...prev, presetId: fp.id, ...fp.values }))
                          }
                          className={`card-3d rounded-xl overflow-hidden border text-center cursor-pointer ${
                            active
                              ? 'border-amber-600 dark:border-amber-400 ring-2 ring-amber-500/25'
                              : 'border-[#e5e0d6] dark:border-[#2a2824] hover:border-amber-500/60'
                          }`}
                        >
                          <div className="aspect-[4/3] bg-[#ebe6dc] dark:bg-[#23211d] overflow-hidden">
                            <img
                              src={sampleFilterUrl}
                              alt={fp.name}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                              style={{ filter: cssFilter }}
                            />
                          </div>
                          <div className="px-1 py-1 bg-white dark:bg-[#1a1816] text-[10px] font-medium text-[#171512] dark:text-[#e6e1d7] truncate">
                            {fp.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-[#171512] dark:text-[#e6e1d7]">
                      Efek Overlay
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {OVERLAY_EFFECTS.map((ov) => (
                        <button
                          key={ov.id}
                          type="button"
                          onClick={() => setFilter((prev) => ({ ...prev, overlayEffect: ov.id }))}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                            filter.overlayEffect === ov.id
                              ? 'border-amber-600 dark:border-amber-400 bg-amber-600/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] text-[#6b655d] dark:text-[#a69f94]'
                          }`}
                        >
                          {ov.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-[#ece7dd] dark:border-[#262420] pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAdvancedFilter((v) => !v)}
                      className="w-full flex items-center justify-between text-xs font-semibold text-[#6b655d] dark:text-[#a69f94] hover:text-[#171512] dark:hover:text-[#f5f2eb] cursor-pointer py-1"
                    >
                      <span>Atur Warna Manual</span>
                      {showAdvancedFilter ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                    {showAdvancedFilter && (
                      <div className="space-y-3 pt-3">
                        <SliderField
                          label="Kecerahan"
                          value={filter.brightness}
                          min={50}
                          max={150}
                          unit="%"
                          onChange={(v) => setFilter((prev) => ({ ...prev, brightness: v }))}
                        />
                        <SliderField
                          label="Kontras"
                          value={filter.contrast}
                          min={50}
                          max={160}
                          unit="%"
                          onChange={(v) => setFilter((prev) => ({ ...prev, contrast: v }))}
                        />
                        <SliderField
                          label="Saturasi"
                          value={filter.saturate}
                          min={0}
                          max={200}
                          unit="%"
                          onChange={(v) => setFilter((prev) => ({ ...prev, saturate: v }))}
                        />
                        <SliderField
                          label="Kehangatan"
                          value={filter.warmth}
                          min={-50}
                          max={50}
                          onChange={(v) => setFilter((prev) => ({ ...prev, warmth: v }))}
                        />
                        <SliderField
                          label="Vignette"
                          value={filter.vignette}
                          min={0}
                          max={100}
                          unit="%"
                          onChange={(v) => setFilter((prev) => ({ ...prev, vignette: v }))}
                        />
                        <SliderField
                          label="Grain Film"
                          value={filter.grain}
                          min={0}
                          max={100}
                          unit="%"
                          onChange={(v) => setFilter((prev) => ({ ...prev, grain: v }))}
                        />
                        <SliderField
                          label="Blur"
                          value={filter.blur}
                          min={0}
                          max={16}
                          step={0.5}
                          unit=" px"
                          onChange={(v) => setFilter((prev) => ({ ...prev, blur: v }))}
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* -------- TAB 5: TEKS -------- */}
              {activeTab === 'text' && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-3d-title text-base font-extrabold text-[#171512] dark:text-[#f5f2eb] tracking-tight">
                      Teks &amp; Judul
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setTextOverlay((prev) => ({
                          ...prev,
                          enabled: true,
                          title: currentTrack.name,
                          subtitle: currentTrack.artist,
                        }))
                      }
                      className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                    >
                      Samakan dgn Lagu
                    </button>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#171512] dark:text-[#e6e1d7] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={textOverlay.enabled}
                      onChange={(e) =>
                        setTextOverlay((prev) => ({ ...prev, enabled: e.target.checked }))
                      }
                      className="accent-amber-600 dark:accent-amber-500 w-4 h-4 cursor-pointer"
                    />
                    <span>Tampilkan Teks di Video</span>
                  </label>

                  <div className="space-y-2.5">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-[#6b655d] dark:text-[#a69f94]">
                        Judul Utama
                      </label>
                      <input
                        type="text"
                        value={textOverlay.title}
                        onChange={(e) =>
                          setTextOverlay((prev) => ({ ...prev, title: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] text-sm text-[#171512] dark:text-[#f5f2eb] focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-[#6b655d] dark:text-[#a69f94]">
                        Subjudul / Artis
                      </label>
                      <input
                        type="text"
                        value={textOverlay.subtitle}
                        onChange={(e) =>
                          setTextOverlay((prev) => ({ ...prev, subtitle: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] text-sm text-[#171512] dark:text-[#f5f2eb] focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'sans', label: 'Modern' },
                        { id: 'serif', label: 'Editorial' },
                        { id: 'mono', label: 'Mono' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTextOverlay((prev) => ({ ...prev, fontFamily: f.id }))}
                        className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                          textOverlay.fontFamily === f.id
                            ? 'border-amber-600 dark:border-amber-400 bg-amber-600/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] text-[#6b655d] dark:text-[#a69f94]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <SliderField
                      label="Ukuran"
                      value={textOverlay.fontSize}
                      min={20}
                      max={72}
                      unit=" px"
                      onChange={(v) => setTextOverlay((prev) => ({ ...prev, fontSize: v }))}
                    />
                    <SliderField
                      label="Posisi"
                      value={Math.round(textOverlay.posY * 100)}
                      min={10}
                      max={88}
                      unit="%"
                      onChange={(v) => setTextOverlay((prev) => ({ ...prev, posY: v / 100 }))}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs text-[#171512] dark:text-[#e6e1d7] cursor-pointer">
                      <span>Warna</span>
                      <input
                        type="color"
                        value={textOverlay.color}
                        onChange={(e) =>
                          setTextOverlay((prev) => ({ ...prev, color: e.target.value }))
                        }
                        className="w-6 h-5 cursor-pointer bg-transparent border-0"
                      />
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs text-[#171512] dark:text-[#e6e1d7] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={textOverlay.backdropBlur}
                        onChange={(e) =>
                          setTextOverlay((prev) => ({ ...prev, backdropBlur: e.target.checked }))
                        }
                        className="accent-amber-600 dark:accent-amber-500 w-4 h-4 cursor-pointer"
                      />
                      <span>Latar Kotak</span>
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={openExportModal}
                    className="btn-3d-amber w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-[#12110f] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Film className="w-4 h-4" />
                    Buat Video Sekarang
                  </button>
                </>
              )}
            </div>
          </section>
        </div>

        {/* Automatic Copyright Footer styled identically to the 3D NadaFrame title */}
        <footer className="mt-auto pt-4 pb-2 text-center select-none">
          <p className="font-display text-3d-title text-sm font-extrabold tracking-tight text-[#171512] dark:text-[#f5f2eb]">
            @ {new Date().getFullYear()} | Aed{' '}
            <span className="text-amber-600 dark:text-amber-400">Studio Creative</span>
          </p>
        </footer>
      </main>

      {/* Fixed Simple Bottom Navigation */}
      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />

      {/* Save Toast (Web & Android APK) */}
      {saveToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] max-w-[92vw] w-fit rounded-xl border border-emerald-300 dark:border-emerald-800 bg-white/95 dark:bg-[#181715]/95 backdrop-blur-md shadow-xl px-3.5 py-2.5 flex items-center gap-3 text-xs text-[#171512] dark:text-[#f5f2eb]">
          <span className="font-medium truncate">{saveToast.message}</span>
          {saveToast.uri && (
            <button
              type="button"
              onClick={() => {
                if (saveToast.uri) {
                  shareFileUri(saveToast.uri, currentTrack.name).catch(() => {});
                }
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-600 dark:bg-amber-500 text-white dark:text-[#12110f] font-semibold shrink-0 cursor-pointer"
            >
              Bagikan
            </button>
          )}
        </div>
      )}

      {/* Modals */}
      <VisualizerGalleryModal
        isOpen={isGalleryModalOpen}
        selectedPresetId={visualizerSettings.presetId}
        onSelect={handleSelectVisualizerPreset}
        onClose={() => setIsGalleryModalOpen(false)}
      />

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        aspect={aspect}
        clipDuration={clipDuration}
        config={exportConfig}
        onChangeConfig={(patch) => setExportConfig((prev) => ({ ...prev, ...patch }))}
        isExporting={isExporting}
        progress={exportProgress}
        elapsedSec={exportElapsed}
        totalSec={exportTotal}
        errorMsg={exportError}
        downloadUrl={exportDownloadUrl}
        downloadExt={exportDownloadExt}
        isSaving={isSavingExport}
        savedLocation={savedExportLocation}
        canShareSaved={Boolean(savedExportUri)}
        onSaveVideo={handleSaveExportedVideo}
        onShareSaved={() => {
          if (savedExportUri) {
            shareFileUri(savedExportUri, currentTrack.name).catch(() => {});
          }
        }}
        onStartExport={handleStartExport}
        onCancelExport={() => {
          exportAbortRef.current?.abort();
          setIsExporting(false);
        }}
        onDownloadPng={handleDownloadPng}
      />

      <ExitConfirmModal
        isOpen={isExitConfirmOpen}
        onCancel={() => setIsExitConfirmOpen(false)}
        onConfirmExit={() => {
          setIsExitConfirmOpen(false);
          if (!exitNativeApp()) {
            window.close();
          }
        }}
      />

      <UpdateModal
        update={availableUpdate}
        onDismiss={() => setAvailableUpdate(null)}
        onUpdate={(url) => {
          openExternalUrl(url);
          setAvailableUpdate(null);
        }}
      />

      <SplashScreenOverlay />
    </div>
  );
}
