import { AudioTrack } from '../types/studio';

/**
 * Generates real, pleasant musical AudioBuffers using OfflineAudioContext
 * so users can immediately preview beat-reactive visualizers, trim waveforms,
 * and export real audio-synced videos without uploading a file first.
 */
let lastDemoId: string | null = null;
let lastDemoBuffer: AudioBuffer | null = null;

function isLowMemoryDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  return (typeof mem === 'number' && mem <= 4) || isMobile;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export async function getOrCreateDemoAudioBuffer(
  track: AudioTrack,
  sampleRate?: number
): Promise<AudioBuffer> {
  if (lastDemoId === track.id && lastDemoBuffer) {
    return lastDemoBuffer;
  }

  const lowMem = isLowMemoryDevice();
  const rate = sampleRate ?? (lowMem ? 22050 : 44100);
  const channels = lowMem ? 1 : 2;
  const duration = track.duration;
  const offline = new OfflineAudioContext(channels, Math.floor(rate * duration), rate);
  const master = offline.createGain();
  master.gain.value = 0.65;
  master.connect(offline.destination);

  const style = track.demoStyle || 'lofi';
  const bpm = track.bpm || 84;
  const beat = 60 / bpm;

  // Helpers
  const scheduleKick = (time: number, gainPeak = 0.9, endFreq = 42, decay = 0.28) => {
    const osc = offline.createOscillator();
    const g = offline.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.085);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainPeak, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, time + decay);
    osc.connect(g);
    g.connect(master);
    osc.start(time);
    osc.stop(time + decay + 0.02);
  };

  const makeNoiseBuffer = (lenSec: number) => {
    const buf = offline.createBuffer(1, Math.floor(rate * lenSec), rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  };
  const snareNoise = makeNoiseBuffer(0.18);
  const hatNoise = makeNoiseBuffer(0.06);

  const scheduleSnare = (time: number, gainPeak = 0.35, cutoff = 1800) => {
    const src = offline.createBufferSource();
    src.buffer = snareNoise;
    const filter = offline.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 1.2;
    const g = offline.createGain();
    g.gain.setValueAtTime(gainPeak, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(time);
    src.stop(time + 0.18);
  };

  const scheduleHat = (time: number, gainPeak = 0.12, hpFreq = 6500) => {
    const src = offline.createBufferSource();
    src.buffer = hatNoise;
    const filter = offline.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = hpFreq;
    const g = offline.createGain();
    g.gain.setValueAtTime(gainPeak, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(time);
    src.stop(time + 0.06);
  };

  const scheduleChord = (
    time: number,
    dur: number,
    notes: number[],
    type: OscillatorType,
    lpFreq: number,
    gainPeak: number
  ) => {
    const filter = offline.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lpFreq, time);
    filter.Q.value = 0.9;
    const g = offline.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainPeak, time + Math.min(0.08, dur * 0.2));
    g.gain.setValueAtTime(gainPeak * 0.85, time + dur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    filter.connect(g);
    g.connect(master);

    notes.forEach((m, idx) => {
      const osc = offline.createOscillator();
      osc.type = type;
      osc.frequency.value = midiToFreq(m);
      osc.detune.value = (idx - 1) * 5;
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    });
  };

  const schedulePluck = (
    time: number,
    midi: number,
    dur: number,
    gainPeak: number,
    type: OscillatorType = 'triangle',
    lpFreq = 2600
  ) => {
    const osc = offline.createOscillator();
    osc.type = type;
    osc.frequency.value = midiToFreq(midi);
    const filter = offline.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lpFreq, time);
    filter.frequency.exponentialRampToValueAtTime(420, time + dur);
    const g = offline.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainPeak, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(master);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  };

  const totalBeats = Math.floor(duration / beat);

  if (style === 'lofi') {
    const chords = [
      [53, 57, 60, 64, 67], // Fmaj9
      [52, 55, 59, 62, 67], // Em7
      [50, 53, 57, 60, 64], // Dm9
      [48, 52, 55, 59, 62], // Cmaj9
    ];
    const melody = [72, 74, 76, 72, 69, 71, 72, 67, 74, 76, 79, 76, 72, 71, 69, 67];
    for (let bar = 0; bar < Math.ceil(totalBeats / 4); bar++) {
      const tBar = bar * 4 * beat;
      if (tBar < duration - 0.5) {
        scheduleChord(tBar, beat * 3.85, chords[bar % chords.length], 'triangle', 1200, 0.14);
        schedulePluck(tBar, chords[bar % chords.length][0] - 12, beat * 1.9, 0.24, 'sine', 600);
      }
    }
    for (let b = 0; b < totalBeats; b++) {
      const t = b * beat;
      if (b % 4 === 0 || b % 4 === 2.5 || (b % 4 === 2 && b % 8 !== 6)) {
        scheduleKick(t, 0.85, 44, 0.28);
      }
      if (b % 4 === 1 || b % 4 === 3) {
        scheduleSnare(t, 0.26, 1500);
      }
      scheduleHat(t, 0.09, 5200);
      scheduleHat(t + beat * 0.54, 0.07, 5800);
      if (b % 2 === 0 || b % 4 === 3) {
        const note = melody[b % melody.length];
        schedulePluck(t + 0.015, note, beat * 1.35, 0.12, 'sine', 1800);
      }
    }
  } else if (style === 'synthwave') {
    const bassProg = [45, 45, 41, 41, 48, 48, 43, 43]; // Am - F - C - G
    const arp = [69, 72, 76, 79, 76, 72];
    for (let b = 0; b < totalBeats; b++) {
      const t = b * beat;
      const root = bassProg[Math.floor(b / 2) % bassProg.length];
      scheduleKick(t, 0.92, 40, 0.24);
      if (b % 2 === 1) scheduleSnare(t, 0.34, 2400);
      scheduleHat(t + beat * 0.5, 0.12, 7200);
      // Driving 8th bass
      schedulePluck(t, root, beat * 0.42, 0.24, 'sawtooth', 950);
      schedulePluck(t + beat * 0.5, root, beat * 0.42, 0.22, 'sawtooth', 1050);
      // Arp
      schedulePluck(t, arp[b % arp.length], beat * 0.35, 0.1, 'sawtooth', 2600);
      schedulePluck(t + beat * 0.5, arp[(b + 2) % arp.length], beat * 0.35, 0.08, 'triangle', 2200);
      if (b % 4 === 0 && t < duration - 0.5) {
        scheduleChord(t, beat * 3.9, [root + 12, root + 19, root + 24], 'sawtooth', 1400, 0.06);
      }
    }
  } else if (style === 'acoustic') {
    const chords = [
      [55, 59, 62, 67], // G
      [52, 55, 59, 64], // Em
      [48, 52, 55, 60], // C
      [50, 54, 57, 62], // D
    ];
    for (let b = 0; b < totalBeats; b++) {
      const t = b * beat;
      const ch = chords[Math.floor(b / 4) % chords.length];
      scheduleKick(t, b % 4 === 0 ? 0.55 : 0.25, 55, 0.18);
      if (b % 2 === 1) scheduleHat(t, 0.07, 4600);
      // Arpeggiated warm guitar pattern
      const pat = [0, 1, 2, 3, 2, 1, 3, 2];
      schedulePluck(t, ch[pat[(b * 2) % pat.length]], beat * 0.9, 0.18, 'triangle', 2100);
      schedulePluck(t + beat * 0.5, ch[pat[(b * 2 + 1) % pat.length]] + 12, beat * 0.65, 0.11, 'sine', 2400);
      if (b % 4 === 0 && t < duration - 0.5) {
        scheduleChord(t, beat * 3.7, ch, 'sine', 1600, 0.1);
      }
    }
  } else {
    // Deep House
    const chords = [
      [53, 56, 60, 63], // Fm7
      [51, 55, 58, 62], // EbM7
      [49, 53, 56, 60], // DbM7
      [48, 51, 55, 58], // Cm7
    ];
    for (let b = 0; b < totalBeats; b++) {
      const t = b * beat;
      scheduleKick(t, 0.95, 38, 0.3);
      scheduleHat(t + beat * 0.5, 0.16, 7800);
      if (b % 2 === 1) scheduleSnare(t, 0.28, 2800);
      const ch = chords[Math.floor(b / 4) % chords.length];
      // Syncopated deep house stabs
      if (b % 4 === 0 || b % 4 === 1.5 || b % 4 === 2) {
        scheduleChord(t + (b % 4 === 0 ? 0.01 : beat * 0.75), beat * 0.45, ch, 'sawtooth', 1500, 0.08);
      }
      schedulePluck(t + beat * 0.5, ch[0] - 12, beat * 0.48, 0.3, 'triangle', 580);
    }
  }

  const rendered = await offline.startRendering();
  lastDemoId = track.id;
  lastDemoBuffer = rendered;
  return rendered;
}

export function extractWaveformPeaks(buffer: AudioBuffer, barCount = 140): number[] {
  const ch0 = buffer.getChannelData(0);
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : ch0;
  const blockSize = Math.floor(ch0.length / barCount);
  const peaks: number[] = [];
  let maxPeak = 0.01;

  for (let i = 0; i < barCount; i++) {
    const start = i * blockSize;
    let sum = 0;
    const step = Math.max(1, Math.floor(blockSize / 64));
    let count = 0;
    for (let j = 0; j < blockSize; j += step) {
      const idx = start + j;
      if (idx < ch0.length) {
        const val = (Math.abs(ch0[idx]) + Math.abs(ch1[idx])) * 0.5;
        if (val > sum) sum = val;
        count++;
      }
    }
    const peak = count > 0 ? sum : 0.1;
    peaks.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }

  return peaks.map((p) => Math.max(0.08, Math.min(1, p / maxPeak)));
}

export function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatTimecodePrecise(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00.0';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds - Math.floor(seconds)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export async function renderEditedAudioToWavBlob(
  buffer: AudioBuffer,
  opts: {
    start: number;
    end: number;
    fadeIn: number;
    fadeOut: number;
    volume: number;
    playbackRate: number;
    bassGain: number;
    trebleGain: number;
  }
): Promise<Blob> {
  const rate = Math.min(2, Math.max(0.5, opts.playbackRate || 1));
  const rawLen = Math.max(0.5, opts.end - opts.start);
  const outDur = rawLen / rate;
  const targetRate = buffer.sampleRate > 44100 ? 44100 : buffer.sampleRate;
  const channels = Math.min(2, buffer.numberOfChannels);
  const offline = new OfflineAudioContext(
    channels,
    Math.max(1, Math.ceil(targetRate * outDur)),
    targetRate
  );

  const src = offline.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rate;

  const bass = offline.createBiquadFilter();
  bass.type = 'lowshelf';
  bass.frequency.value = 180;
  bass.gain.value = opts.bassGain;

  const treble = offline.createBiquadFilter();
  treble.type = 'highshelf';
  treble.frequency.value = 3800;
  treble.gain.value = opts.trebleGain;

  const gain = offline.createGain();
  const targetVol = Math.max(0.001, opts.volume);
  const fi = Math.min(outDur * 0.5, Math.max(0, opts.fadeIn));
  const fo = Math.min(outDur * 0.5, Math.max(0, opts.fadeOut));

  if (fi > 0.05) {
    gain.gain.setValueAtTime(0.001, 0);
    gain.gain.linearRampToValueAtTime(targetVol, fi);
  } else {
    gain.gain.setValueAtTime(targetVol, 0);
  }
  if (fo > 0.05) {
    gain.gain.setValueAtTime(targetVol, Math.max(fi, outDur - fo));
    gain.gain.linearRampToValueAtTime(0.001, outDur);
  }

  src.connect(bass);
  bass.connect(treble);
  treble.connect(gain);
  gain.connect(offline.destination);

  src.start(0, opts.start, rawLen);
  const rendered = await offline.startRendering();
  return audioBufferToWav(rendered);
}
