import { FILTER_PRESETS } from '../data/presets';
import {
  FitMode,
  TextOverlaySettings,
  VisualFilterValues,
  VisualizerPreset,
  VisualizerSettings,
} from '../types/studio';
import { renderVisualizer } from './visualizerRenderer';

export interface CompositeFrameParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  mediaSource: HTMLImageElement | HTMLVideoElement | null;
  mediaNextSource?: HTMLImageElement | null;
  crossfade?: number; // 0..1
  fitMode: FitMode;
  kenBurns: boolean;
  filter: VisualFilterValues;
  visualizerPreset: VisualizerPreset;
  visualizerSettings: VisualizerSettings;
  textOverlay: TextOverlaySettings;
  freqData: Uint8Array;
  timeData: Uint8Array;
  time: number;
  trackTitle: string;
  trackArtist: string;
  currentTime: number;
  duration: number;
  bassLevel: number;
  lightMode?: boolean;
}

// Reusable grain pattern cached once to prevent per-frame allocations
let grainCanvas: HTMLCanvasElement | null = null;
let grainPattern: CanvasPattern | null = null;
function getGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (grainPattern) return grainPattern;
  if (!grainCanvas) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const gctx = c.getContext('2d');
    if (gctx) {
      const img = gctx.createImageData(c.width, c.height);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.floor(Math.random() * 255);
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 28;
      }
      gctx.putImageData(img, 0, 0);
    }
    grainCanvas = c;
  }
  grainPattern = ctx.createPattern(grainCanvas, 'repeat');
  return grainPattern;
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function drawFittedMedia(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement,
  cw: number,
  ch: number,
  mode: FitMode,
  zoom: number,
  panX: number,
  panY: number
) {
  const sw = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const sh = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!sw || !sh) return;

  const srcRatio = sw / sh;
  const dstRatio = cw / ch;

  if (mode === 'contain') {
    let dw = cw;
    let dh = cw / srcRatio;
    if (dh > ch) {
      dh = ch;
      dw = ch * srcRatio;
    }
    ctx.drawImage(source, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    return;
  }

  let dw = cw;
  let dh = ch;
  if (srcRatio > dstRatio) {
    dh = ch * zoom;
    dw = dh * srcRatio;
  } else {
    dw = cw * zoom;
    dh = dw / srcRatio;
  }
  const dx = (cw - dw) / 2 + panX * cw;
  const dy = (ch - dh) / 2 + panY * ch;
  ctx.drawImage(source, dx, dy, dw, dh);
}

// Returns empty string when neutral so mobile browsers skip costly offscreen filter passes
function buildFilterString(f: VisualFilterValues, extraBlur = 0): string {
  const isNeutral =
    f.brightness === 100 &&
    f.contrast === 100 &&
    f.saturate === 100 &&
    f.warmth === 0 &&
    f.sepia === 0 &&
    f.hueRotate === 0 &&
    f.blur === 0 &&
    extraBlur === 0;
  if (isNeutral) return 'none';

  const parts: string[] = [];
  if (f.brightness !== 100) parts.push(`brightness(${f.brightness}%)`);
  if (f.contrast !== 100) parts.push(`contrast(${f.contrast}%)`);
  if (f.saturate !== 100) parts.push(`saturate(${f.saturate}%)`);
  const warmthSepia = f.warmth > 0 ? f.warmth * 0.45 : 0;
  const sepiaTotal = Math.min(100, f.sepia + warmthSepia);
  if (sepiaTotal > 0.2) parts.push(`sepia(${sepiaTotal.toFixed(1)}%)`);
  const warmthHue = f.warmth > 0 ? -f.warmth * 0.25 : -f.warmth * 0.3;
  const hueTotal = f.hueRotate + warmthHue;
  if (Math.abs(hueTotal) > 0.2) parts.push(`hue-rotate(${hueTotal.toFixed(1)}deg)`);
  const blurTotal = f.blur + extraBlur;
  if (blurTotal > 0.2) parts.push(`blur(${blurTotal.toFixed(1)}px)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

function drawOverlayEffect(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  effect: VisualFilterValues['overlayEffect'],
  time: number,
  bassLevel: number,
  lightMode: boolean
) {
  if (effect === 'none') return;
  const baseUnit = Math.min(width, height);
  ctx.save();

  if (effect === 'vhs') {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    const step = Math.max(3, Math.floor(baseUnit * 0.01));
    for (let y = 0; y < height; y += step * 2) {
      ctx.fillRect(0, y, width, step * 0.65);
    }
    if (!lightMode) {
      const barY = ((time * 90) % (height + 80)) - 40;
      const g = ctx.createLinearGradient(0, barY - 24, 0, barY + 24);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.08)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, barY - 24, width, 48);
    }
  } else if (effect === 'light-leak') {
    const x1 = width * (0.15 + Math.sin(time * 0.45) * 0.12);
    const y1 = height * (0.2 + Math.cos(time * 0.35) * 0.1);
    const g = ctx.createRadialGradient(x1, y1, 0, x1, y1, Math.max(width, height) * 0.72);
    g.addColorStop(0, 'rgba(255, 130, 60, 0.34)');
    g.addColorStop(0.45, 'rgba(255, 70, 90, 0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else if (effect === 'dust') {
    const count = lightMode ? 18 : 36;
    ctx.fillStyle = 'rgba(255,248,230,0.48)';
    for (let i = 0; i < count; i++) {
      const px = hash(i * 19 + Math.floor(time * 5)) * width;
      const py = hash(i * 37 + Math.floor(time * 4)) * height;
      const r = 0.8 + hash(i * 11) * (baseUnit * 0.003);
      ctx.globalAlpha = 0.28 + hash(i * 5 + Math.floor(time * 10)) * 0.42;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect === 'bokeh') {
    const count = lightMode ? 7 : 14;
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < count; i++) {
      const px = hash(i * 23) * width + Math.sin(time * 0.35 + i) * 18;
      const py = (((hash(i * 41) - time * 0.025) % 1) + 1) % 1 * height;
      const r = baseUnit * (0.03 + hash(i * 17) * 0.07);
      const g = ctx.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(255,215,150,0.2)' : 'rgba(140,200,255,0.16)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect === 'rain') {
    const count = lightMode ? 22 : 48;
    ctx.strokeStyle = 'rgba(220,235,255,0.34)';
    ctx.lineWidth = Math.max(1, baseUnit * 0.002);
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const p = (time * (0.85 + hash(i * 7) * 0.55) + hash(i * 13)) % 1.15;
      const x = hash(i * 29) * width * 1.15 - p * width * 0.12;
      const y = p * height;
      const len = baseUnit * (0.04 + hash(i * 11) * 0.04);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.18, y + len);
      ctx.stroke();
    }
  } else if (effect === 'stars') {
    const count = lightMode ? 18 : 34;
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < count; i++) {
      const x = hash(i * 19) * width;
      const y = hash(i * 43) * height;
      const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(time * (1.8 + hash(i * 3) * 2.5) + i));
      const r = Math.max(1, baseUnit * (0.002 + hash(i * 7) * 0.004) * twinkle);
      ctx.globalAlpha = twinkle * 0.75;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect === 'pulse-vignette') {
    const g = ctx.createRadialGradient(
      width / 2,
      height / 2,
      baseUnit * 0.22,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.74
    );
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${(0.35 + bassLevel * 0.48).toFixed(2)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}

export function compositeFrame(params: CompositeFrameParams): void {
  const {
    ctx,
    width,
    height,
    mediaSource,
    mediaNextSource,
    crossfade = 0,
    fitMode,
    kenBurns,
    filter,
    visualizerPreset,
    visualizerSettings,
    textOverlay,
    freqData,
    timeData,
    time,
    trackTitle,
    trackArtist,
    currentTime,
    duration,
    bassLevel,
    lightMode = false,
  } = params;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, width, height);

  const beatZoom = visualizerSettings.beatReactBg ? bassLevel * visualizerSettings.beatZoomAmount : 0;
  const kbZoom = kenBurns ? 1.03 + 0.04 * Math.sin(time * 0.22) : 1.0;
  const kbPanX = kenBurns ? Math.sin(time * 0.14) * 0.014 : 0;
  const kbPanY = kenBurns ? Math.cos(time * 0.18) * 0.01 : 0;
  const totalZoom = kbZoom + beatZoom;

  const filterStr = buildFilterString(filter, 0);
  const presetMeta = FILTER_PRESETS.find((p) => p.id === filter.presetId);

  if (mediaSource) {
    // Blurred backdrop (simplified solid dark dim in lightMode to save huge GPU cost on low-RAM phones)
    if (fitMode === 'blur-bg') {
      ctx.save();
      if (lightMode) {
        ctx.globalAlpha = 0.35;
        drawFittedMedia(ctx, mediaSource, width, height, 'cover', 1.12, 0, 0);
        ctx.globalAlpha = 1;
      } else {
        ctx.filter = buildFilterString(filter, 14);
        drawFittedMedia(ctx, mediaSource, width, height, 'cover', 1.15, 0, 0);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    ctx.save();
    if (filterStr !== 'none') {
      ctx.filter = lightMode ? filterStr.replace(/blur\([^)]+\)/g, '').trim() || 'none' : filterStr;
    }
    drawFittedMedia(
      ctx,
      mediaSource,
      width,
      height,
      fitMode === 'blur-bg' ? 'contain' : fitMode,
      totalZoom,
      kbPanX,
      kbPanY
    );

    if (mediaNextSource && crossfade > 0.01) {
      ctx.globalAlpha = Math.min(1, Math.max(0, crossfade));
      drawFittedMedia(
        ctx,
        mediaNextSource,
        width,
        height,
        fitMode === 'blur-bg' ? 'contain' : fitMode,
        totalZoom,
        -kbPanX,
        -kbPanY
      );
    }
    ctx.restore();
  }

  if (presetMeta?.tint) {
    ctx.save();
    ctx.fillStyle = presetMeta.tint;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (filter.warmth < 0) {
    ctx.save();
    ctx.fillStyle = `rgba(60, 140, 255, ${(Math.abs(filter.warmth) / 220).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (filter.vignette > 0) {
    const vStrength = (filter.vignette / 100) * 0.78;
    const vg = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.28,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(0,0,0,${vStrength.toFixed(3)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
  }

  // Grain skipped in lightMode preview for maximum smoothness
  if (filter.grain > 0 && !lightMode) {
    ctx.save();
    ctx.globalAlpha = (filter.grain / 100) * 0.38;
    const pat = getGrainPattern(ctx);
    if (pat) {
      const ox = Math.floor(Math.random() * 64);
      const oy = Math.floor(Math.random() * 64);
      ctx.translate(-ox, -oy);
      ctx.fillStyle = pat;
      ctx.fillRect(ox, oy, width + ox, height + oy);
    }
    ctx.restore();
  }

  drawOverlayEffect(ctx, width, height, filter.overlayEffect, time, bassLevel, lightMode);

  if (textOverlay.enabled && textOverlay.posY > 0.65) {
    const sc = ctx.createLinearGradient(0, height * 0.55, 0, height);
    sc.addColorStop(0, 'rgba(0,0,0,0)');
    sc.addColorStop(1, 'rgba(0,0,0,0.48)');
    ctx.fillStyle = sc;
    ctx.fillRect(0, height * 0.55, width, height * 0.45);
  }

  if (visualizerSettings.enabled) {
    renderVisualizer({
      ctx,
      width,
      height,
      preset: visualizerPreset,
      settings: lightMode
        ? {
            ...visualizerSettings,
            glow: 0,
            blendMode: visualizerSettings.blendMode === 'overlay' ? 'source-over' : visualizerSettings.blendMode,
          }
        : visualizerSettings,
      freqData,
      timeData,
      time,
      trackTitle,
      trackArtist,
      currentTime,
      duration,
      bassLevel,
      isMini: lightMode,
    });
  }

  if (textOverlay.enabled && (textOverlay.title.trim() || textOverlay.subtitle.trim())) {
    ctx.save();
    const baseUnit = Math.min(width, height);
    const scaleRatio = baseUnit / 720;
    const fontPx = Math.round(textOverlay.fontSize * scaleRatio);
    const subPx = Math.round(fontPx * 0.44);
    const fontFam =
      textOverlay.fontFamily === 'serif'
        ? '"Playfair Display", Georgia, serif'
        : textOverlay.fontFamily === 'mono'
        ? '"JetBrains Mono", monospace'
        : '"Plus Jakarta Sans", sans-serif';

    const x =
      textOverlay.align === 'left'
        ? width * 0.08
        : textOverlay.align === 'right'
        ? width * 0.92
        : width / 2;
    const y = height * textOverlay.posY;

    ctx.textAlign = textOverlay.align;
    ctx.textBaseline = 'middle';

    if (textOverlay.backdropBlur) {
      ctx.font = `700 ${fontPx}px ${fontFam}`;
      const tw = ctx.measureText(textOverlay.title || ' ').width;
      ctx.font = `500 ${subPx}px "Plus Jakarta Sans", sans-serif`;
      const sw = ctx.measureText(textOverlay.subtitle || '').width;
      const boxW = Math.max(tw, sw) + fontPx * 1.1;
      const boxH = fontPx * (textOverlay.subtitle.trim() ? 2.15 : 1.45);
      const bx =
        textOverlay.align === 'left'
          ? x - fontPx * 0.45
          : textOverlay.align === 'right'
          ? x - boxW + fontPx * 0.45
          : x - boxW / 2;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
      ctx.beginPath();
      ctx.roundRect(bx, y - boxH / 2, boxW, boxH, Math.max(8, fontPx * 0.25));
      ctx.fill();
    }

    if (textOverlay.shadow && !lightMode) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = fontPx * 0.35;
      ctx.shadowOffsetY = fontPx * 0.06;
    }

    if (textOverlay.title.trim()) {
      ctx.fillStyle = textOverlay.color;
      ctx.font = `700 ${fontPx}px ${fontFam}`;
      ctx.fillText(textOverlay.title, x, textOverlay.subtitle.trim() ? y - subPx * 0.65 : y);
    }

    if (textOverlay.subtitle.trim()) {
      ctx.fillStyle = textOverlay.color;
      ctx.globalAlpha = 0.8;
      ctx.font = `500 ${subPx}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(textOverlay.subtitle, x, y + fontPx * 0.52);
    }

    ctx.restore();
  }

  ctx.restore();
}
