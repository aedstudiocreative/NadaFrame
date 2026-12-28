import { VisualizerPreset, VisualizerSettings } from '../types/studio';

export interface VisualizerRenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  preset: VisualizerPreset;
  settings: Pick<
    VisualizerSettings,
    | 'primaryColor'
    | 'secondaryColor'
    | 'opacity'
    | 'scale'
    | 'posX'
    | 'posY'
    | 'sensitivity'
    | 'thickness'
    | 'glow'
    | 'blendMode'
    | 'mirror'
  >;
  freqData: Uint8Array; // 0-255
  timeData: Uint8Array; // 0-255
  time: number; // seconds
  trackTitle?: string;
  trackArtist?: string;
  currentTime?: number;
  duration?: number;
  bassLevel: number; // 0-1
  isMini?: boolean;
}

// Fast deterministic pseudo-random for stable particle positions
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function sampleBins(freqData: Uint8Array, count: number, sensitivity: number, mirror = false): number[] {
  const len = freqData.length;
  // Focus on musical range (skip ultrasonic top 28%)
  const usable = Math.max(16, Math.floor(len * 0.72));
  const out: number[] = new Array(count);
  const half = mirror ? Math.ceil(count / 2) : count;

  for (let i = 0; i < half; i++) {
    // Logarithmic-ish mapping gives much prettier bass/mid/treble balance
    const t0 = i / half;
    const t1 = (i + 1) / half;
    const start = Math.floor(Math.pow(t0, 1.35) * usable);
    const end = Math.max(start + 1, Math.floor(Math.pow(t1, 1.35) * usable));
    let sum = 0;
    for (let j = start; j < end && j < len; j++) sum += freqData[j];
    const raw = (sum / (end - start)) / 255;
    // Slight treble boost for visual balance
    const boost = 1 + t0 * 0.45;
    const val = Math.min(1, Math.pow(raw * boost, 0.92) * sensitivity);
    if (mirror) {
      const center = Math.floor(count / 2);
      const rIdx = center + i;
      const lIdx = center - 1 - i;
      if (rIdx < count) out[rIdx] = val;
      if (lIdx >= 0) out[lIdx] = val;
    } else {
      out[i] = val;
    }
  }
  return out;
}

function makeGrad(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  c1: string,
  c2: string
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  return g;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function fmtSec(sec = 0): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function generateDemoSpectrum(
  freqOut: Uint8Array,
  timeOut: Uint8Array,
  time: number,
  seed = 1
): number {
  const beat = Math.pow(Math.max(0, Math.sin(time * Math.PI * 2.1 + seed)), 6);
  const sub = 0.35 + 0.55 * beat;
  for (let i = 0; i < freqOut.length; i++) {
    const f = i / freqOut.length;
    const bass = Math.exp(-f * 5.2) * sub * 230;
    const mid = Math.exp(-Math.pow((f - 0.28) * 5, 2)) * (0.4 + 0.6 * Math.abs(Math.sin(time * 3.4 + i * 0.25 + seed))) * 180;
    const high = Math.exp(-Math.pow((f - 0.65) * 4, 2)) * (0.25 + 0.55 * Math.abs(Math.cos(time * 5.2 + i * 0.5 + seed))) * 130;
    const ripple = Math.sin(time * 4.5 + i * 0.42 + seed * 2) * 20;
    freqOut[i] = Math.max(8, Math.min(255, bass + mid + high + ripple));
  }
  for (let i = 0; i < timeOut.length; i++) {
    const x = i / timeOut.length;
    const env = Math.sin(x * Math.PI);
    const wave =
      Math.sin(x * 18 + time * 7 + seed) * (0.4 + 0.5 * beat) +
      Math.sin(x * 42 - time * 11) * 0.25;
    timeOut[i] = Math.max(0, Math.min(255, 128 + wave * env * 85));
  }
  return Math.min(1, sub);
}

export function renderVisualizer(rc: VisualizerRenderContext): void {
  const { ctx, width, height, preset, settings, freqData, timeData, time, bassLevel, isMini } = rc;
  const { primaryColor: c1, secondaryColor: c2, sensitivity, thickness, glow, opacity, scale, posX, posY, blendMode, mirror } = settings;

  const baseUnit = Math.min(width, height);
  const cx = width * posX;
  const cy = height * posY;
  const s = scale * (isMini ? 1.05 : 1);
  const count = preset.barCount || 36;
  const bins = sampleBins(freqData, count, sensitivity, mirror);
  const thick = Math.max(0.5, thickness);

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, opacity));
  ctx.globalCompositeOperation = isMini ? 'source-over' : blendMode;

  if (glow > 0 && !isMini) {
    ctx.shadowColor = c1;
    ctx.shadowBlur = glow * (baseUnit / 720);
  } else if (isMini) {
    ctx.shadowColor = c1;
    ctx.shadowBlur = 4;
  }

  const arch = preset.archetype;

  // ==================== 1. SPECTRUM & BARS ====================
  if (arch.startsWith('bars-')) {
    const spanW = width * 0.78 * s;
    const maxH = baseUnit * 0.26 * s;
    const startX = cx - spanW / 2;
    const step = spanW / count;
    const barW = Math.max(1.5, step * 0.62 * Math.min(1.4, thick * 0.85));

    if (arch === 'bars-rounded' || arch === 'bars-glass') {
      const grad = makeGrad(ctx, cx, cy - maxH, cx, cy, c2, c1);
      for (let i = 0; i < count; i++) {
        const h = Math.max(barW, bins[i] * maxH);
        const x = startX + i * step + (step - barW) / 2;
        if (arch === 'bars-glass') {
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          roundRectPath(ctx, x, cy - maxH * 0.95, barW, maxH * 0.95, barW / 2);
          ctx.fill();
        }
        ctx.fillStyle = grad;
        roundRectPath(ctx, x, cy - h, barW, h, barW / 2);
        ctx.fill();
        if (arch === 'bars-glass') {
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = Math.max(0.75, baseUnit * 0.0018);
          ctx.stroke();
        }
      }
    } else if (arch === 'bars-peak') {
      for (let i = 0; i < count; i++) {
        const h = Math.max(3, bins[i] * maxH);
        const x = startX + i * step + (step - barW) / 2;
        ctx.fillStyle = c1;
        roundRectPath(ctx, x, cy - h, barW, h, 2);
        ctx.fill();
        // Floating peak cap
        const peakLift = Math.max(0, Math.sin(time * 5 + i * 0.5) * 0.06) + 0.08;
        const peakY = cy - h - peakLift * maxH;
        ctx.fillStyle = c2;
        roundRectPath(ctx, x, peakY, barW, Math.max(2, baseUnit * 0.006 * thick), 2);
        ctx.fill();
      }
    } else if (arch === 'bars-mirror' || arch === 'bars-cascade') {
      const grad = makeGrad(ctx, cx, cy - maxH * 0.6, cx, cy + maxH * 0.6, c1, c2);
      for (let i = 0; i < count; i++) {
        const h = Math.max(barW * 0.8, bins[i] * maxH * 0.65);
        const x = startX + i * step + (step - barW) / 2;
        const yOff = arch === 'bars-cascade' ? Math.sin(time * 3 + i * 0.3) * maxH * 0.08 : 0;
        ctx.fillStyle = grad;
        roundRectPath(ctx, x, cy - h + yOff, barW, h * 2, arch === 'bars-cascade' ? barW / 2 : 3);
        ctx.fill();
      }
    } else if (arch === 'bars-led' || arch === 'bars-stacked' || arch === 'bars-equalizer') {
      const segs = arch === 'bars-equalizer' ? 14 : arch === 'bars-stacked' ? 10 : 12;
      const segH = (maxH / segs) * 0.72;
      const gapY = (maxH / segs) * 0.28;
      for (let i = 0; i < count; i++) {
        const active = Math.max(1, Math.round(bins[i] * segs));
        const x = startX + i * step + (step - barW) / 2;
        for (let k = 0; k < active; k++) {
          const ratio = k / segs;
          ctx.fillStyle = ratio > 0.72 ? c2 : c1;
          if (arch === 'bars-stacked') {
            roundRectPath(ctx, x, cy - (k + 1) * (segH + gapY), barW, segH * 1.05, segH * 0.35);
            ctx.fill();
          } else {
            ctx.fillRect(x, cy - (k + 1) * (segH + gapY), barW, segH);
          }
        }
      }
    } else if (arch === 'bars-needles' || arch === 'bars-micro') {
      const isMicro = arch === 'bars-micro';
      ctx.strokeStyle = makeGrad(ctx, startX, cy, startX + spanW, cy, c1, c2);
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1, baseUnit * (isMicro ? 0.0028 : 0.004) * thick);
      for (let i = 0; i < count; i++) {
        const h = Math.max(isMicro ? 2 : 4, bins[i] * maxH * (isMicro ? 0.48 : 0.95));
        const x = startX + i * step + step / 2;
        ctx.beginPath();
        if (isMicro) {
          ctx.moveTo(x, cy - h);
          ctx.lineTo(x, cy + h);
        } else {
          ctx.moveTo(x, cy);
          ctx.lineTo(x, cy - h);
        }
        ctx.stroke();
        if (!isMicro) {
          ctx.fillStyle = c2;
          ctx.beginPath();
          ctx.arc(x, cy - h - baseUnit * 0.008, Math.max(1.2, baseUnit * 0.004 * thick), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (arch === 'bars-inverted') {
      const grad = makeGrad(ctx, cx, cy, cx, cy + maxH, c1, c2);
      for (let i = 0; i < count; i++) {
        const h = Math.max(3, bins[i] * maxH);
        const x = startX + i * step + (step - barW) / 2;
        ctx.fillStyle = grad;
        roundRectPath(ctx, x, cy, barW, h, barW / 2);
        ctx.fill();
      }
    } else if (arch === 'bars-diagonal') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.22);
      const grad = makeGrad(ctx, -spanW / 2, 0, spanW / 2, 0, c1, c2);
      ctx.fillStyle = grad;
      for (let i = 0; i < count; i++) {
        const h = Math.max(6, bins[i] * maxH * 0.72);
        const x = -spanW / 2 + i * step;
        roundRectPath(ctx, x, -h / 2, barW, h, barW / 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (arch === 'bars-isometric') {
      for (let i = 0; i < count; i++) {
        const h = Math.max(8, bins[i] * maxH);
        const x = startX + i * step + (step - barW) / 2;
        const dx = barW * 0.42;
        const dy = barW * 0.25;
        // Front face
        ctx.fillStyle = c1;
        ctx.fillRect(x, cy - h, barW, h);
        // Side face
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.moveTo(x + barW, cy - h);
        ctx.lineTo(x + barW + dx, cy - h - dy);
        ctx.lineTo(x + barW + dx, cy - dy);
        ctx.lineTo(x + barW, cy);
        ctx.closePath();
        ctx.fill();
        // Top cap
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.moveTo(x, cy - h);
        ctx.lineTo(x + dx, cy - h - dy);
        ctx.lineTo(x + barW + dx, cy - h - dy);
        ctx.lineTo(x + barW, cy - h);
        ctx.closePath();
        ctx.fill();
      }
    } else if (arch === 'bars-helix') {
      for (let i = 0; i < count; i++) {
        const x = startX + i * step + step / 2;
        const phase = i * 0.34 + time * 3.2;
        const amp = (0.28 + bins[i] * 0.72) * maxH * 0.55;
        const y1 = cy + Math.sin(phase) * amp;
        const y2 = cy - Math.sin(phase) * amp;
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = Math.max(1, baseUnit * 0.002 * thick);
        ctx.beginPath();
        ctx.moveTo(x, y1);
        ctx.lineTo(x, y2);
        ctx.stroke();
        const r = Math.max(2, baseUnit * 0.008 * thick * (0.7 + bins[i] * 0.6));
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(x, y1, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(x, y2, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (arch === 'bars-skyline') {
      const grad = makeGrad(ctx, cx, cy - maxH, cx, cy, c2, c1);
      ctx.fillStyle = grad;
      for (let i = 0; i < count; i++) {
        const h = Math.max(6, bins[i] * maxH);
        const x = startX + i * step;
        ctx.fillRect(x, cy - h, Math.ceil(step), h);
        // Tiny lit windows
        if (!isMini && h > maxH * 0.25) {
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          const rows = Math.min(4, Math.floor(h / (baseUnit * 0.03)));
          for (let r = 0; r < rows; r++) {
            if (hash(i * 17 + r * 5) > 0.35) {
              ctx.fillRect(x + step * 0.25, cy - h + 6 + r * (baseUnit * 0.025), step * 0.22, baseUnit * 0.008);
            }
          }
          ctx.fillStyle = grad;
        }
      }
      ctx.fillStyle = c2;
      ctx.fillRect(startX, cy, spanW, Math.max(1.5, baseUnit * 0.003));
    } else if (arch === 'bars-ribbon') {
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const x = startX + i * step + step / 2;
        const y = cy - bins[i] * maxH;
        if (i === 0) ctx.moveTo(x, cy);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(startX + spanW, cy);
      ctx.closePath();
      ctx.fillStyle = makeGrad(ctx, cx, cy - maxH, cx, cy, c1, 'rgba(0,0,0,0)');
      ctx.fill();
      ctx.strokeStyle = c2;
      ctx.lineWidth = Math.max(1.5, baseUnit * 0.004 * thick);
      ctx.stroke();
    } else if (arch === 'bars-pyramid') {
      const mid = (count - 1) / 2;
      for (let i = 0; i < count; i++) {
        const dist = Math.abs(i - mid) / mid;
        const shape = Math.pow(1 - dist * 0.72, 1.3);
        const h = Math.max(4, bins[i] * maxH * 0.85 * shape + 6 * shape);
        const x = startX + i * step + (step - barW) / 2;
        ctx.fillStyle = makeGrad(ctx, x, cy - h, x, cy + h, c1, c2);
        roundRectPath(ctx, x, cy - h, barW, h * 2, 2);
        ctx.fill();
      }
    } else if (arch === 'bars-subbass') {
      const grad = makeGrad(ctx, cx, cy - maxH * 1.15, cx, cy, c2, c1);
      for (let i = 0; i < count; i++) {
        const h = Math.max(10, bins[i] * maxH * 1.15);
        const x = startX + i * step + (step - barW * 1.2) / 2;
        const w = barW * 1.2;
        ctx.fillStyle = grad;
        roundRectPath(ctx, x, cy - h, w, h, w * 0.2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        roundRectPath(ctx, x + 2, cy - h + 2, w - 4, Math.min(h * 0.25, 16), w * 0.15);
        ctx.fill();
      }
    }
  }

  // ==================== 2. RADIAL & ORBITAL ====================
  else if (arch.startsWith('radial-')) {
    const baseR = baseUnit * 0.19 * s;
    const maxLen = baseUnit * 0.18 * s;

    if (arch === 'radial-halo' || arch === 'radial-sunburst' || arch === 'radial-corona') {
      const isCorona = arch === 'radial-corona';
      const isSun = arch === 'radial-sunburst';
      const ringR = baseR * (1 + bassLevel * 0.12);
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1.2, baseUnit * 0.004 * thick);
      if (!isSun) {
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 - Math.PI / 2 + (isCorona ? time * 0.15 : 0);
        const len = Math.max(3, bins[i] * maxLen * (isSun ? 1.2 : 1));
        const r0 = isSun ? ringR * 0.72 : ringR + baseUnit * 0.012;
        const x1 = cx + Math.cos(ang) * r0;
        const y1 = cy + Math.sin(ang) * r0;
        const x2 = cx + Math.cos(ang) * (r0 + len);
        const y2 = cy + Math.sin(ang) * (r0 + len);
        ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
        ctx.lineWidth = Math.max(1.2, (baseUnit * 0.0065 * thick * 48) / count);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        if (isCorona && bins[i] > 0.45) {
          ctx.fillStyle = c2;
          ctx.beginPath();
          ctx.arc(x2, y2, Math.max(1.5, baseUnit * 0.005 * thick), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (arch === 'radial-vinyl') {
      const discR = baseR * 1.18 * (1 + bassLevel * 0.04);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.75);
      // Disc body
      ctx.fillStyle = '#0d0d10';
      ctx.beginPath();
      ctx.arc(0, 0, discR, 0, Math.PI * 2);
      ctx.fill();
      // Grooves
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      for (let g = 0.45; g < 0.96; g += 0.08) {
        ctx.beginPath();
        ctx.arc(0, 0, discR * g, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Subtle specular sheen
      const sheen = ctx.createLinearGradient(-discR, -discR, discR, discR);
      sheen.addColorStop(0, 'rgba(255,255,255,0.14)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
      sheen.addColorStop(1, 'rgba(255,255,255,0.12)');
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.arc(0, 0, discR, 0, Math.PI * 2);
      ctx.fill();
      // Label
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(0, 0, discR * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(0, 0, discR * 0.24, 0.3, 2.2);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0b0b0d';
      ctx.beginPath();
      ctx.arc(0, 0, discR * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Outer reactive ticks
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 - Math.PI / 2;
        const len = bins[i] * maxLen * 0.72;
        ctx.strokeStyle = c1;
        ctx.lineWidth = Math.max(1.2, baseUnit * 0.004 * thick);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * (discR + 6), cy + Math.sin(ang) * (discR + 6));
        ctx.lineTo(cx + Math.cos(ang) * (discR + 6 + len), cy + Math.sin(ang) * (discR + 6 + len));
        ctx.stroke();
      }
    } else if (arch === 'radial-radar') {
      const rOuter = baseR * 1.35;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      for (let k = 1; k <= 3; k++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (rOuter * k) / 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - rOuter, cy);
      ctx.lineTo(cx + rOuter, cy);
      ctx.moveTo(cx, cy - rOuter);
      ctx.lineTo(cx, cy + rOuter);
      ctx.stroke();
      // Sweep cone
      const sweep = time * 1.8;
      ctx.fillStyle = makeGrad(ctx, cx, cy, cx + Math.cos(sweep) * rOuter, cy + Math.sin(sweep) * rOuter, c1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = opacity * 0.35;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, rOuter, sweep - 0.65, sweep);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = opacity;
      // Blips from freq bins
      for (let i = 0; i < count; i++) {
        if (bins[i] > 0.32) {
          const ang = (i / count) * Math.PI * 2;
          const r = rOuter * (0.25 + bins[i] * 0.7);
          ctx.fillStyle = i % 3 === 0 ? c2 : c1;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, Math.max(1.5, baseUnit * 0.006 * thick), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (arch === 'radial-pulse') {
      const rings = 6;
      for (let k = 0; k < rings; k++) {
        const phase = ((time * 0.55 + k / rings) % 1);
        const r = baseR * (0.35 + phase * 1.5) * (1 + bassLevel * 0.16);
        ctx.strokeStyle = k % 2 === 0 ? c1 : c2;
        ctx.lineWidth = Math.max(1, baseUnit * 0.006 * thick * (1 - phase));
        ctx.globalAlpha = opacity * (1 - phase) * 0.9;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = opacity;
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * (0.22 + bassLevel * 0.14), 0, Math.PI * 2);
      ctx.fill();
    } else if (arch === 'radial-orbital' || arch === 'radial-galaxy') {
      const isGal = arch === 'radial-galaxy';
      for (let i = 0; i < count; i++) {
        const arm = isGal ? (i % 3) * ((Math.PI * 2) / 3) : 0;
        const ang = isGal ? arm + i * 0.22 + time * 0.6 : (i / count) * Math.PI * 2 + time * 0.45;
        const r = isGal ? baseR * (0.2 + (i / count) * 1.4) : baseR * (1 + bins[i] * 0.72);
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        const sz = Math.max(1.5, baseUnit * (0.005 + bins[i] * 0.011) * thick);
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        ctx.beginPath();
        ctx.arc(px, py, sz, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (arch === 'radial-eclipse' || arch === 'radial-crescent') {
      const r = baseR * (1.05 + bassLevel * 0.12);
      const glowG = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.65);
      glowG.addColorStop(0, c1);
      glowG.addColorStop(0.45, c2);
      glowG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowG;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#070709';
      const offset = arch === 'radial-crescent' ? r * 0.34 : 0;
      ctx.beginPath();
      ctx.arc(cx + offset, cy - offset * 0.3, r * 0.96, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c2;
      ctx.lineWidth = Math.max(1.5, baseUnit * 0.005 * thick);
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI * 0.8, Math.PI * 0.35);
      ctx.stroke();
    } else if (arch === 'radial-mandala' || arch === 'radial-flower') {
      const petals = arch === 'radial-flower' ? 12 : 16;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.18);
      for (let layer = 0; layer < 2; layer++) {
        ctx.strokeStyle = layer === 0 ? c1 : c2;
        ctx.lineWidth = Math.max(1.2, baseUnit * 0.004 * thick);
        for (let i = 0; i < petals; i++) {
          const ang = (i / petals) * Math.PI * 2 + layer * (Math.PI / petals);
          const amp = bins[(i * 2 + layer * 4) % bins.length];
          const len = baseR * (0.65 + amp * (layer === 0 ? 1.1 : 0.72));
          ctx.save();
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(len * 0.45, -len * 0.28, len, 0);
          ctx.quadraticCurveTo(len * 0.45, len * 0.28, 0, 0);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    } else if (arch === 'radial-compass' || arch === 'radial-clock') {
      const r = baseR * 1.12;
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = Math.max(1, baseUnit * 0.0025 * thick);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 60; i++) {
        const ang = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const major = i % 5 === 0;
        const extra = bins[i % bins.length] * maxLen * 0.45;
        ctx.strokeStyle = major ? c2 : c1;
        ctx.lineWidth = major ? Math.max(1.8, baseUnit * 0.005 * thick) : Math.max(1, baseUnit * 0.0025 * thick);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * (r - (major ? 10 : 5)), cy + Math.sin(ang) * (r - (major ? 10 : 5)));
        ctx.lineTo(cx + Math.cos(ang) * (r + (major ? 10 : 4) + extra), cy + Math.sin(ang) * (r + (major ? 10 : 4) + extra));
        ctx.stroke();
      }
      if (arch === 'radial-clock') {
        const handAng = time * 0.65 - Math.PI / 2;
        ctx.strokeStyle = c2;
        ctx.lineWidth = Math.max(2, baseUnit * 0.006 * thick);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(handAng) * r * 0.78, cy + Math.sin(handAng) * r * 0.78);
        ctx.stroke();
      }
    } else if (arch === 'radial-dual') {
      const r1 = baseR * 0.85;
      const r2 = baseR * 1.15;
      for (let i = 0; i < count; i++) {
        const a1 = (i / count) * Math.PI * 2 + time * 0.35;
        const a2 = -(i / count) * Math.PI * 2 - time * 0.25;
        const l = bins[i] * maxLen * 0.6;
        ctx.strokeStyle = c1;
        ctx.lineWidth = Math.max(1.2, baseUnit * 0.004 * thick);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1);
        ctx.lineTo(cx + Math.cos(a1) * (r1 + l * 0.6), cy + Math.sin(a1) * (r1 + l * 0.6));
        ctx.stroke();
        ctx.strokeStyle = c2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2);
        ctx.lineTo(cx + Math.cos(a2) * (r2 + l), cy + Math.sin(a2) * (r2 + l));
        ctx.stroke();
      }
    } else if (arch === 'radial-vortex') {
      const rings = 9;
      for (let k = 0; k < rings; k++) {
        const t = k / rings;
        const r = baseR * (0.28 + t * 1.3) * (1 + bassLevel * 0.14);
        const startA = time * (1.2 - t * 0.6) + k * 0.5;
        ctx.strokeStyle = k % 2 === 0 ? c1 : c2;
        ctx.lineWidth = Math.max(1.4, baseUnit * 0.005 * thick);
        ctx.beginPath();
        ctx.arc(cx, cy, r, startA, startA + Math.PI * (0.9 + bins[(k * 4) % bins.length] * 0.9));
        ctx.stroke();
      }
    } else if (arch === 'radial-iris') {
      const blades = 10;
      const r = baseR * (1.05 + bassLevel * 0.1);
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1.2, baseUnit * 0.004 * thick);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      const inner = r * (0.35 + bassLevel * 0.25);
      for (let i = 0; i < blades; i++) {
        const a = (i / blades) * Math.PI * 2 + time * 0.22;
        ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a + 0.85) * r, cy + Math.sin(a + 0.85) * r);
        ctx.stroke();
      }
    } else if (arch === 'radial-harmonic') {
      for (let ring = 0; ring < 3; ring++) {
        ctx.beginPath();
        for (let i = 0; i <= count; i++) {
          const idx = i % count;
          const ang = (idx / count) * Math.PI * 2;
          const wobble = Math.sin(ang * (5 + ring * 2) + time * (2.5 - ring * 0.5)) * bins[idx] * maxLen * 0.45;
          const r = baseR * (0.85 + ring * 0.26) + wobble;
          const px = cx + Math.cos(ang) * r;
          const py = cy + Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = ring === 1 ? c2 : c1;
        ctx.lineWidth = Math.max(1.2, baseUnit * 0.0042 * thick);
        ctx.stroke();
      }
    }
  }

  // ==================== 3. WAVE & RIBBON ====================
  else if (arch.startsWith('wave-')) {
    const spanW = width * 0.88 * s;
    const startX = cx - spanW / 2;
    const amp = baseUnit * 0.16 * s * sensitivity;
    const pts = Math.min(96, count);

    const drawSineLine = (
      freqMult: number,
      phaseOff: number,
      ampMult: number,
      color: string,
      lw: number,
      fillToBottom = false
    ) => {
      ctx.beginPath();
      for (let i = 0; i <= pts; i++) {
        const t = i / pts;
        const x = startX + t * spanW;
        const env = Math.sin(t * Math.PI);
        const tIdx = Math.min(timeData.length - 1, Math.floor(t * timeData.length));
        const rawWave = (timeData[tIdx] - 128) / 128;
        const synth = Math.sin(t * Math.PI * 2 * freqMult + time * 4 + phaseOff);
        const y = cy + (rawWave * 0.65 + synth * 0.45 * (0.35 + bassLevel)) * amp * ampMult * env;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      if (fillToBottom) {
        ctx.lineTo(startX + spanW, cy + amp * 1.1);
        ctx.lineTo(startX, cy + amp * 1.1);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    };

    if (arch === 'wave-silk' || arch === 'wave-string') {
      drawSineLine(arch === 'wave-string' ? 3 : 2, 0, 1.05, c1, Math.max(1.8, baseUnit * 0.0055 * thick));
      drawSineLine(arch === 'wave-string' ? 4 : 3, 1.2, 0.58, c2, Math.max(1.2, baseUnit * 0.003 * thick));
    } else if (arch === 'wave-triple' || arch === 'wave-echo') {
      const layers = arch === 'wave-echo' ? 5 : 3;
      for (let k = 0; k < layers; k++) {
        ctx.globalAlpha = opacity * (1 - k * 0.16);
        drawSineLine(2 + k * 0.7, k * 0.9, 1 - k * 0.14, k % 2 === 0 ? c1 : c2, Math.max(1.3, baseUnit * 0.004 * thick));
      }
      ctx.globalAlpha = opacity;
    } else if (arch === 'wave-hills' || arch === 'wave-aurora') {
      const layers = 3;
      for (let k = 0; k < layers; k++) {
        const g = makeGrad(ctx, cx, cy - amp, cx, cy + amp, k % 2 === 0 ? c1 : c2, 'rgba(0,0,0,0)');
        ctx.globalAlpha = opacity * (0.48 - k * 0.1);
        drawSineLine(1.8 + k * 0.8, k * 1.4, 0.95 - k * 0.18, g as unknown as string, 1, true);
      }
      ctx.globalAlpha = opacity;
      drawSineLine(1.8, 0, 0.95, c2, Math.max(1.2, baseUnit * 0.0032 * thick));
    } else if (arch === 'wave-dna') {
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const x = startX + t * spanW;
        const p = t * Math.PI * 4 + time * 2.8;
        const d = (0.35 + bins[i] * 0.8) * amp * 0.65;
        const y1 = cy + Math.sin(p) * d;
        const y2 = cy - Math.sin(p) * d;
        if (i % 2 === 0) {
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x, y1);
          ctx.lineTo(x, y2);
          ctx.stroke();
        }
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(x, y1, Math.max(2, baseUnit * 0.006 * thick), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(x, y2, Math.max(2, baseUnit * 0.006 * thick), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (arch === 'wave-ribbon' || arch === 'wave-liquid') {
      ctx.beginPath();
      for (let i = 0; i <= pts; i++) {
        const t = i / pts;
        const x = startX + t * spanW;
        const b = bins[Math.min(bins.length - 1, Math.floor(t * bins.length))];
        const y = cy - Math.sin(t * Math.PI * 2 + time * 2.4) * amp * 0.4 - b * amp * 0.65;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = pts; i >= 0; i--) {
        const t = i / pts;
        const x = startX + t * spanW;
        const b = bins[Math.min(bins.length - 1, Math.floor(t * bins.length))];
        const y = cy + Math.sin(t * Math.PI * 2 + time * 2.4) * amp * 0.35 + b * amp * 0.45;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = makeGrad(ctx, startX, cy, startX + spanW, cy, c1, c2);
      ctx.fill();
    } else if (arch === 'wave-electric') {
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1.5, baseUnit * 0.0045 * thick);
      ctx.beginPath();
      for (let i = 0; i <= pts; i++) {
        const t = i / pts;
        const x = startX + t * spanW;
        const env = Math.sin(t * Math.PI);
        const jitter = (hash(i * 31 + Math.floor(time * 24)) - 0.5) * 2;
        const y = cy + jitter * amp * (0.25 + bins[i % bins.length] * 1.1) * env;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = c2;
      ctx.lineWidth = Math.max(0.8, baseUnit * 0.002 * thick);
      ctx.stroke();
    } else if (arch === 'wave-horizon' || arch === 'wave-mesh') {
      const rows = 5;
      for (let r = 0; r < rows; r++) {
        const ry = cy - amp * 0.5 + r * (amp * 0.35);
        ctx.beginPath();
        for (let i = 0; i <= pts; i++) {
          const t = i / pts;
          const x = startX + t * spanW;
          const b = bins[Math.min(bins.length - 1, Math.floor(t * bins.length))];
          const y = ry - Math.sin(t * Math.PI) * b * amp * (0.7 - r * 0.08);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = r % 2 === 0 ? c1 : c2;
        ctx.lineWidth = Math.max(1, baseUnit * 0.003 * thick);
        ctx.stroke();
      }
    } else if (arch === 'wave-seismo' || arch === 'wave-ekg') {
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1.8, baseUnit * 0.0045 * thick);
      ctx.beginPath();
      for (let i = 0; i <= pts; i++) {
        const t = i / pts;
        const x = startX + t * spanW;
        const b = bins[Math.min(bins.length - 1, Math.floor(t * bins.length))];
        const spike = arch === 'wave-ekg'
          ? (Math.abs((t * 3 - ((time * 0.7) % 1) * 3) % 1) < 0.08 ? -amp * (0.75 + bassLevel * 0.5) : Math.sin(t * 20 + time * 5) * 4)
          : (i % 2 === 0 ? -1 : 1) * b * amp * 0.85 * Math.sin(t * Math.PI);
        const y = cy + spike;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (arch === 'wave-mirror') {
      drawSineLine(2.5, 0, 0.9, c1, Math.max(1.6, baseUnit * 0.0045 * thick));
      drawSineLine(2.5, Math.PI, 0.9, c2, Math.max(1.6, baseUnit * 0.0045 * thick));
    }
  }

  // ==================== 4. PARTICLE & COSMIC ====================
  else if (arch.startsWith('part-')) {
    const n = count;
    if (arch === 'part-starfield' || arch === 'part-supernova') {
      const speed = arch === 'part-supernova' ? 0.9 + bassLevel * 1.4 : 0.45 + bassLevel * 0.9;
      for (let i = 0; i < n; i++) {
        const ang = hash(i * 19) * Math.PI * 2;
        const dist = ((hash(i * 37) + time * speed * 0.35) % 1);
        const r = dist * Math.max(width, height) * 0.56 * s;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        const px0 = cx + Math.cos(ang) * (r - dist * 24 * (0.5 + bassLevel));
        const py0 = cy + Math.sin(ang) * (r - dist * 24 * (0.5 + bassLevel));
        ctx.strokeStyle = i % 3 === 0 ? c2 : c1;
        ctx.lineWidth = Math.max(1, (1 + dist * 2.6) * thick * (isMini ? 0.7 : 1));
        ctx.globalAlpha = opacity * Math.min(1, dist * 1.6);
        ctx.beginPath();
        ctx.moveTo(px0, py0);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
      ctx.globalAlpha = opacity;
    } else if (arch === 'part-constellation') {
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i < n; i++) {
        const x = width * (0.1 + hash(i * 13) * 0.8) + Math.sin(time * 0.5 + i) * 18;
        const y = height * (0.12 + hash(i * 29) * 0.76) + Math.cos(time * 0.4 + i * 1.2) * 18;
        pts.push({ x, y });
      }
      const maxD = baseUnit * 0.24 * s;
      ctx.lineWidth = Math.max(0.75, baseUnit * 0.0018 * thick);
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
          if (d < maxD) {
            ctx.strokeStyle = c2;
            ctx.globalAlpha = opacity * (1 - d / maxD) * (0.4 + bassLevel * 0.55);
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        }
        ctx.globalAlpha = opacity;
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, Math.max(1.5, baseUnit * (0.004 + bins[i % bins.length] * 0.006) * thick), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (arch === 'part-ripples') {
      for (let i = 0; i < 6; i++) {
        const rx = width * (0.2 + hash(i * 41) * 0.6);
        const ry = height * (0.2 + hash(i * 71) * 0.6);
        const phase = (time * 0.45 + hash(i * 11)) % 1;
        const rr = phase * baseUnit * 0.25 * s * (1 + bassLevel * 0.4);
        ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
        ctx.globalAlpha = opacity * (1 - phase);
        ctx.lineWidth = Math.max(1.2, baseUnit * 0.004 * thick);
        ctx.beginPath();
        ctx.arc(rx, ry, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = opacity;
    } else if (arch === 'part-matrix') {
      const cols = Math.min(36, n);
      const colW = width / cols;
      for (let i = 0; i < cols; i++) {
        const speed = 0.28 + hash(i * 23) * 0.55;
        const head = ((time * speed + hash(i * 9)) % 1.2) - 0.1;
        const len = 0.16 + bins[i % bins.length] * 0.24;
        const x = i * colW + colW / 2;
        const g = makeGrad(ctx, x, (head - len) * height, x, head * height, 'rgba(0,0,0,0)', c1);
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(1.2, colW * 0.24 * thick);
        ctx.beginPath();
        ctx.moveTo(x, (head - len) * height);
        ctx.lineTo(x, head * height);
        ctx.stroke();
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(x, head * height, Math.max(1.2, colW * 0.16), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (arch === 'part-meteor') {
      for (let i = 0; i < Math.min(18, n); i++) {
        const p = (time * (0.45 + hash(i * 7) * 0.5) + hash(i * 19)) % 1.4;
        const x = width * (hash(i * 31) * 1.2 - 0.1) + p * width * 0.35;
        const y = -height * 0.1 + p * height * 1.1;
        const len = baseUnit * (0.09 + bins[i % bins.length] * 0.1);
        const g = makeGrad(ctx, x - len * 0.6, y - len, x, y, 'rgba(0,0,0,0)', i % 2 === 0 ? c1 : c2);
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(1.5, baseUnit * 0.004 * thick);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - len * 0.6, y - len);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    } else if (arch === 'part-bokeh' || arch === 'part-plasma') {
      for (let i = 0; i < Math.min(20, n); i++) {
        const x = width * hash(i * 17) + Math.sin(time * 0.6 + i) * 28;
        const y = height * hash(i * 53) + Math.cos(time * 0.5 + i * 1.1) * 28;
        const r = baseUnit * (0.03 + hash(i * 7) * 0.09) * s * (0.85 + bassLevel * 0.45);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, i % 2 === 0 ? c1 : c2);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = opacity * (arch === 'part-plasma' ? 0.55 : 0.34);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = opacity;
    } else {
      // Firefly, Confetti, Bubbles, Snow, Fountain, Ember, Swarm
      const isRise = arch === 'part-bubbles' || arch === 'part-ember' || arch === 'part-fountain';
      const isFall = arch === 'part-snow' || arch === 'part-confetti';
      for (let i = 0; i < n; i++) {
        const seedX = hash(i * 13);
        const seedY = hash(i * 29);
        const speed = 0.14 + hash(i * 41) * 0.25;
        let x = width * seedX + Math.sin(time * (1.2 + seedY) + i) * (baseUnit * 0.05);
        let y = height * seedY + Math.cos(time * 0.9 + i) * (baseUnit * 0.04);
        if (isRise) {
          y = cy + (0.25 - ((time * speed + seedY) % 1)) * height * 0.85;
          if (arch === 'part-fountain') {
            const p = (time * (0.7 + seedX * 0.4) + seedY) % 1;
            x = cx + (seedX - 0.5) * width * 0.55 * p * s;
            y = cy - Math.sin(p * Math.PI) * height * (0.35 + bins[i % bins.length] * 0.35) * s;
          }
        } else if (isFall) {
          y = ((time * speed + seedY) % 1.1) * height;
        }
        const sz = Math.max(1.5, baseUnit * (0.005 + hash(i * 7) * 0.012) * s * (0.8 + bassLevel * 0.55) * (arch === 'part-bubbles' ? 2.1 : 1));
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        if (arch === 'part-bubbles') {
          ctx.strokeStyle = c1;
          ctx.lineWidth = Math.max(1, baseUnit * 0.0025);
          ctx.beginPath();
          ctx.arc(x, y, sz, 0, Math.PI * 2);
          ctx.stroke();
        } else if (arch === 'part-confetti') {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(time * 3 + i);
          ctx.fillRect(-sz, -sz * 0.45, sz * 2, sz * 0.9);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(x, y, sz, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // ==================== 5. TYPOGRAPHY & PLAYER CARDS ====================
  else if (arch.startsWith('player-')) {
    const title = (rc.trackTitle || 'Senja Tokyo').slice(0, 26);
    const artist = (rc.trackArtist || 'Lo-Fi Beats').slice(0, 24);
    const cur = rc.currentTime ?? 8;
    const dur = Math.max(1, rc.duration ?? 32);
    const prog = Math.min(1, Math.max(0, cur / dur));

    const cardW = Math.min(width * 0.82, baseUnit * 0.78) * s;
    const cardH = baseUnit * 0.2 * s;
    const left = cx - cardW / 2;
    const top = cy - cardH / 2;

    if (arch === 'player-glass' || arch === 'player-minimal' || arch === 'player-spotify' || arch === 'player-podcast' || arch === 'player-lyricbox') {
      if (arch !== 'player-minimal') {
        ctx.fillStyle = arch === 'player-podcast' ? 'rgba(10,12,18,0.78)' : 'rgba(15,15,20,0.58)';
        roundRectPath(ctx, left, top, cardW, cardH, cardH * 0.16);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = Math.max(1, baseUnit * 0.002);
        ctx.stroke();
      }
      const pad = cardH * 0.2;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.max(8, cardH * 0.24)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, left + pad, top + cardH * 0.34);

      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = `500 ${Math.max(6, cardH * 0.15)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(artist, left + pad, top + cardH * 0.56);

      // Mini waveform bars on right
      const barZoneW = cardW * 0.32;
      const bCount = 16;
      const bw = barZoneW / bCount;
      for (let i = 0; i < bCount; i++) {
        const bh = Math.max(3, bins[i % bins.length] * cardH * 0.44);
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        roundRectPath(ctx, left + cardW - pad - barZoneW + i * bw, top + cardH * 0.42 - bh / 2, bw * 0.58, bh, 2);
        ctx.fill();
      }

      // Progress bar
      const pY = top + cardH * 0.8;
      const pW = cardW - pad * 2;
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      roundRectPath(ctx, left + pad, pY, pW, Math.max(2, cardH * 0.045), 4);
      ctx.fill();
      ctx.fillStyle = c1;
      roundRectPath(ctx, left + pad, pY, Math.max(4, pW * prog), Math.max(2, cardH * 0.045), 4);
      ctx.fill();
    } else if (arch === 'player-vinyl-card' || arch === 'player-story' || arch === 'player-polaroid') {
      const boxS = baseUnit * 0.5 * s;
      const bx = cx - boxS / 2;
      const by = cy - boxS / 2;
      ctx.fillStyle = arch === 'player-polaroid' ? 'rgba(248,248,245,0.94)' : 'rgba(12,12,16,0.72)';
      roundRectPath(ctx, bx, by, boxS, boxS * 1.18, boxS * 0.05);
      ctx.fill();
      // Mini spinning disc inside
      const dr = boxS * 0.3;
      ctx.save();
      ctx.translate(cx, by + boxS * 0.46);
      ctx.rotate(time * 0.9);
      ctx.fillStyle = '#111115';
      ctx.beginPath();
      ctx.arc(0, 0, dr * (1 + bassLevel * 0.06), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1.2, boxS * 0.015);
      ctx.beginPath();
      ctx.arc(0, 0, dr * 0.72, 0.2, 2.2);
      ctx.stroke();
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(0, 0, dr * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = arch === 'player-polaroid' ? '#18181b' : '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `700 ${Math.max(8, boxS * 0.09)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(title, cx, by + boxS * 0.9);
      ctx.fillStyle = arch === 'player-polaroid' ? '#52525b' : c2;
      ctx.font = `500 ${Math.max(6, boxS * 0.055)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(artist, cx, by + boxS * 1.03);
    } else if (arch === 'player-cassette' || arch === 'player-boombox') {
      const cw = Math.min(width * 0.74, baseUnit * 0.64) * s;
      const ch = cw * 0.56;
      const lx = cx - cw / 2;
      const ty = cy - ch / 2;
      ctx.fillStyle = 'rgba(20,20,26,0.86)';
      roundRectPath(ctx, lx, ty, cw, ch, ch * 0.09);
      ctx.fill();
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1.5, cw * 0.01);
      ctx.stroke();
      // Reels / Speakers
      const rr = ch * 0.21;
      [-0.26, 0.26].forEach((ox) => {
        const rx = cx + cw * ox;
        const ry = ty + ch * 0.5;
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(time * 2.2);
        ctx.fillStyle = arch === 'player-boombox' ? '#0a0a0c' : c2;
        ctx.beginPath();
        ctx.arc(0, 0, rr * (1 + bassLevel * (arch === 'player-boombox' ? 0.14 : 0.02)), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c1;
        ctx.lineWidth = Math.max(1.2, cw * 0.012);
        for (let sIdx = 0; sIdx < 3; sIdx++) {
          const sa = (sIdx * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(sa) * rr * 0.7, Math.sin(sa) * rr * 0.7);
          ctx.stroke();
        }
        ctx.restore();
      });
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `600 ${Math.max(7, ch * 0.11)}px "JetBrains Mono", monospace`;
      ctx.fillText(title, cx, ty + ch * 0.18);
    } else if (arch === 'player-editorial' || arch === 'player-brutalist' || arch === 'player-poster') {
      ctx.textAlign = 'center';
      if (arch === 'player-brutalist') {
        ctx.fillStyle = c1;
        ctx.fillRect(cx - cardW * 0.45, cy - baseUnit * 0.11 * s, cardW * 0.9, baseUnit * 0.22 * s);
      }
      ctx.fillStyle = arch === 'player-brutalist' ? c2 : '#FFFFFF';
      ctx.font = arch === 'player-editorial'
        ? `700 ${Math.max(10, baseUnit * 0.08 * s)}px "Playfair Display", Georgia, serif`
        : `700 ${Math.max(10, baseUnit * 0.078 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(title, cx, cy - baseUnit * 0.015 * s);
      ctx.fillStyle = arch === 'player-brutalist' ? c2 : c1;
      ctx.font = `500 ${Math.max(7, baseUnit * 0.032 * s)}px "JetBrains Mono", monospace`;
      ctx.fillText(`${artist} · ${fmtSec(cur)} / ${fmtSec(dur)}`, cx, cy + baseUnit * 0.058 * s);
      // Reactive underline
      const lw = cardW * 0.45 * (0.55 + bassLevel * 0.45);
      ctx.fillStyle = arch === 'player-brutalist' ? c2 : c1;
      ctx.fillRect(cx - lw / 2, cy + baseUnit * 0.092 * s, lw, Math.max(2, baseUnit * 0.006 * thick));
    } else {
      // player-timecode
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      roundRectPath(ctx, cx - cardW * 0.42, cy - cardH * 0.28, cardW * 0.84, cardH * 0.56, 6);
      ctx.fill();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(cx - cardW * 0.34, cy, Math.max(3, baseUnit * 0.012), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c1;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${Math.max(8, baseUnit * 0.036 * s)}px "JetBrains Mono", monospace`;
      ctx.fillText(`${fmtSec(cur)}  ·  ${title}`, cx + cardW * 0.03, cy);
    }
  }

  // ==================== 6. GEOMETRIC & FUTURISTIC ====================
  else if (arch.startsWith('geo-')) {
    const r = baseUnit * 0.24 * s;
    const drawPoly = (sides: number, radius: number, rot: number, stroke: string, lw: number) => {
      ctx.beginPath();
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * Math.PI * 2 + rot;
        const px = cx + Math.cos(a) * radius;
        const py = cy + Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    };

    if (arch === 'geo-hexagon' || arch === 'geo-prism' || arch === 'geo-diamond' || arch === 'geo-polygon') {
      const sides = arch === 'geo-prism' ? 3 : arch === 'geo-diamond' ? 4 : arch === 'geo-polygon' ? 5 : 6;
      for (let k = 0; k < 4; k++) {
        const rk = r * (0.48 + k * 0.24) * (1 + bassLevel * (0.24 - k * 0.04));
        const rot = time * (0.25 + k * 0.1) * (k % 2 === 0 ? 1 : -1) - Math.PI / 2;
        drawPoly(sides, rk, rot, k % 2 === 0 ? c1 : c2, Math.max(1.2, baseUnit * 0.005 * thick));
      }
    } else if (arch === 'geo-tunnel') {
      for (let k = 0; k < 10; k++) {
        const p = (time * 0.55 + k / 10) % 1;
        const sz = baseUnit * (0.08 + Math.pow(p, 1.8) * 1.1) * s;
        ctx.strokeStyle = k % 2 === 0 ? c1 : c2;
        ctx.globalAlpha = opacity * (1 - p * 0.5);
        ctx.lineWidth = Math.max(1, baseUnit * 0.005 * thick * (0.5 + p));
        ctx.strokeRect(cx - sz / 2, cy - sz / 2, sz, sz);
      }
      ctx.globalAlpha = opacity;
    } else if (arch === 'geo-sacred' || arch === 'geo-kaleido') {
      const petals = arch === 'geo-kaleido' ? 8 : 6;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.2);
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2;
        const rr = r * (0.55 + bassLevel * 0.25);
        ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
        ctx.lineWidth = Math.max(1.2, baseUnit * 0.0038 * thick);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rr * 0.55, Math.sin(a) * rr * 0.55, rr * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (arch === 'geo-glitch') {
      const strips = 10;
      const bw = width * 0.62 * s;
      const bh = baseUnit * 0.34 * s;
      for (let i = 0; i < strips; i++) {
        const shift = (hash(i * 19 + Math.floor(time * 14)) - 0.5) * width * 0.14 * (0.4 + bassLevel);
        const y = cy - bh / 2 + (i * bh) / strips;
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        ctx.globalAlpha = opacity * (0.5 + bins[i % bins.length] * 0.5);
        ctx.fillRect(cx - bw / 2 + shift, y, bw, (bh / strips) * 0.62);
      }
      ctx.globalAlpha = opacity;
    } else if (arch === 'geo-sphere') {
      const sr = r * (1 + bassLevel * 0.18);
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1, baseUnit * 0.003 * thick);
      ctx.beginPath();
      ctx.arc(cx, cy, sr, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, sr, sr * (i / 5) * Math.abs(Math.cos(time * 0.4)), 0, 0, Math.PI * 2);
        ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx, cy, sr * Math.abs(Math.sin(time * 0.55 + i * 0.6)), sr, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (arch === 'geo-cubes') {
      const n = 9;
      const cw = (width * 0.72 * s) / n;
      for (let i = 0; i < n; i++) {
        const h = Math.max(8, bins[i % bins.length] * baseUnit * 0.25 * s);
        const x = cx - (n * cw) / 2 + i * cw + cw * 0.12;
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        ctx.fillRect(x, cy - h / 2, cw * 0.76, h);
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, cy - h / 2, cw * 0.76, h);
      }
    } else if (arch === 'geo-labyrinth' || arch === 'geo-sonar') {
      for (let k = 1; k <= 5; k++) {
        const rr = r * (k / 4.2) * (1 + bassLevel * 0.12);
        const gap = arch === 'geo-labyrinth' ? 0.8 : 0.01;
        const start = time * (k % 2 === 0 ? 0.6 : -0.45) + k * 0.7;
        ctx.strokeStyle = k % 2 === 0 ? c1 : c2;
        ctx.lineWidth = Math.max(1.4, baseUnit * 0.005 * thick);
        ctx.beginPath();
        ctx.arc(cx, cy, rr, start, start + Math.PI * 2 - gap);
        ctx.stroke();
      }
    } else if (arch === 'geo-star') {
      const spikes = 12;
      ctx.beginPath();
      for (let i = 0; i <= spikes * 2; i++) {
        const ang = (i / (spikes * 2)) * Math.PI * 2 + time * 0.25;
        const isOuter = i % 2 === 0;
        const rad = isOuter ? r * (0.9 + bins[i % bins.length] * 0.55) : r * 0.42;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1.5, baseUnit * 0.005 * thick);
      ctx.stroke();
      ctx.fillStyle = c2;
      ctx.globalAlpha = opacity * 0.18;
      ctx.fill();
      ctx.globalAlpha = opacity;
    } else if (arch === 'geo-chevron') {
      const n = 5;
      for (let i = 0; i < n; i++) {
        const offset = ((time * 1.4 + i / n) % 1) - 0.5;
        const w = baseUnit * 0.34 * s;
        const y = cy + offset * baseUnit * 0.42 * s;
        ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
        ctx.globalAlpha = opacity * (1 - Math.abs(offset) * 1.6);
        ctx.lineWidth = Math.max(2, baseUnit * 0.008 * thick);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, y + w * 0.22);
        ctx.lineTo(cx, y - w * 0.12);
        ctx.lineTo(cx + w / 2, y + w * 0.22);
        ctx.stroke();
      }
      ctx.globalAlpha = opacity;
    } else {
      // geo-tesseract
      const outer = r * (1.05 + bassLevel * 0.15);
      const inner = outer * 0.55;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.3);
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1.4, baseUnit * 0.0045 * thick);
      ctx.strokeRect(-outer / 2, -outer / 2, outer, outer);
      ctx.rotate(time * 0.2);
      ctx.strokeStyle = c2;
      ctx.strokeRect(-inner / 2, -inner / 2, inner, inner);
      ctx.restore();
    }
  }

  // ==================== 7. SOCIAL MEDIA FRAMES ====================
  else if (arch.startsWith('soc-')) {
    const pad = baseUnit * 0.06;
    const lw = Math.max(2, baseUnit * 0.007 * thick * (1 + bassLevel * 0.55));
    if (arch === 'soc-tiktok' || arch === 'soc-dualframe') {
      const off = baseUnit * (0.006 + bassLevel * 0.012);
      ctx.strokeStyle = c1;
      ctx.lineWidth = lw;
      roundRectPath(ctx, pad - off, pad - off, width - pad * 2, height - pad * 2, 16);
      ctx.stroke();
      ctx.strokeStyle = c2;
      roundRectPath(ctx, pad + off, pad + off, width - pad * 2, height - pad * 2, 16);
      ctx.stroke();
    } else if (arch === 'soc-reels' || arch === 'soc-beatvignette') {
      const g = ctx.createRadialGradient(cx, cy, baseUnit * 0.25, cx, cy, Math.max(width, height) * 0.72);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, c1);
      ctx.globalAlpha = opacity * (0.18 + bassLevel * 0.52);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = opacity;
    } else if (arch === 'soc-border' || arch === 'soc-topbottom') {
      const n = 24;
      const bw = (width - pad * 2) / n;
      for (let i = 0; i < n; i++) {
        const h = Math.max(3, bins[i % bins.length] * baseUnit * 0.09 * s);
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        roundRectPath(ctx, pad + i * bw + 1, pad, bw - 3, h, 2);
        ctx.fill();
        roundRectPath(ctx, pad + i * bw + 1, height - pad - h, bw - 3, h, 2);
        ctx.fill();
      }
    } else if (arch === 'soc-corners' || arch === 'soc-viewfinder') {
      const arm = baseUnit * 0.12 * s;
      ctx.strokeStyle = c1;
      ctx.lineWidth = lw * 0.85;
      const drawCorner = (x: number, y: number, sx: number, sy: number) => {
        ctx.beginPath();
        ctx.moveTo(x + sx * arm, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + sy * arm);
        ctx.stroke();
      };
      drawCorner(pad, pad, 1, 1);
      drawCorner(width - pad, pad, -1, 1);
      drawCorner(pad, height - pad, 1, -1);
      drawCorner(width - pad, height - pad, -1, -1);
      if (arch === 'soc-viewfinder') {
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(pad + arm * 0.45, pad + arm * 0.45, Math.max(3, baseUnit * 0.014 * (0.75 + Math.sin(time * 4) * 0.25)), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.font = `600 ${Math.max(8, baseUnit * 0.03)}px "JetBrains Mono", monospace`;
        ctx.fillText('REC', pad + arm * 0.72, pad + arm * 0.52);
      }
    } else if (arch === 'soc-letterbox') {
      const barH = height * (0.1 + bassLevel * 0.018);
      ctx.fillStyle = 'rgba(0,0,0,0.88)';
      ctx.fillRect(0, 0, width, barH);
      ctx.fillRect(0, height - barH, width, barH);
      const n = 28;
      const w = (width * 0.55) / n;
      for (let i = 0; i < n; i++) {
        const bh = Math.max(2, bins[i % bins.length] * barH * 0.65);
        ctx.fillStyle = c2;
        ctx.fillRect(cx - (n * w) / 2 + i * w, height - barH / 2 - bh / 2, w * 0.62, bh);
      }
    } else if (arch === 'soc-split') {
      const n = 20;
      const step = (height * 0.72) / n;
      for (let i = 0; i < n; i++) {
        const len = Math.max(6, bins[i % bins.length] * width * 0.16 * s);
        const y = height * 0.14 + i * step;
        ctx.fillStyle = c1;
        roundRectPath(ctx, 0, y, len, step * 0.55, 3);
        ctx.fill();
        ctx.fillStyle = c2;
        roundRectPath(ctx, width - len, y, len, step * 0.55, 3);
        ctx.fill();
      }
    } else if (arch === 'soc-heart') {
      const hs = baseUnit * 0.18 * s * (1 + bassLevel * 0.25);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = makeGrad(ctx, 0, -hs, 0, hs, c1, c2);
      ctx.beginPath();
      ctx.moveTo(0, hs * 0.55);
      ctx.bezierCurveTo(-hs * 1.1, -hs * 0.2, -hs * 0.7, -hs * 1.0, 0, -hs * 0.35);
      ctx.bezierCurveTo(hs * 0.7, -hs * 1.0, hs * 1.1, -hs * 0.2, 0, hs * 0.55);
      ctx.fill();
      ctx.restore();
    } else if (arch === 'soc-ticker') {
      const barH = Math.max(22, baseUnit * 0.08 * s);
      ctx.fillStyle = 'rgba(0,0,0,0.68)';
      ctx.fillRect(0, height - barH, width, barH);
      ctx.fillStyle = c1;
      ctx.fillRect(0, height - barH, width * ((rc.currentTime || 12) / Math.max(1, rc.duration || 32)), Math.max(2, baseUnit * 0.006));
      ctx.fillStyle = c2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${Math.max(8, barH * 0.38)}px "Plus Jakarta Sans", sans-serif`;
      const text = `${rc.trackTitle || 'Senja Tokyo'}  ·  ${rc.trackArtist || 'Lo-Fi Beats'}  ·  `;
      const offset = -((time * 48) % 240);
      ctx.fillText(text.repeat(4), offset, height - barH / 2);
    } else {
      // soc-beatzoom
      const inset = pad * (1 + bassLevel * 0.6);
      ctx.strokeStyle = makeGrad(ctx, 0, 0, width, height, c1, c2);
      ctx.lineWidth = lw;
      roundRectPath(ctx, inset, inset, width - inset * 2, height - inset * 2, 12);
      ctx.stroke();
    }
  }

  // ==================== 8. RETRO & ANALOG ====================
  else if (arch.startsWith('ret-')) {
    const w = Math.min(width * 0.84, baseUnit * 0.78) * s;
    const h = baseUnit * 0.36 * s;
    const lx = cx - w / 2;
    const ty = cy - h / 2;
    const v = preset.variant || 1;

    if (arch === 'ret-vu') {
      // Analog VU meter with warm dial arc and bouncing needle
      ctx.fillStyle = v % 2 === 0 ? 'rgba(20,16,12,0.86)' : 'rgba(248,241,226,0.92)';
      roundRectPath(ctx, lx, ty, w, h, h * 0.14);
      ctx.fill();
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1.5, baseUnit * 0.005 * thick);
      ctx.stroke();

      const pivotX = cx;
      const pivotY = ty + h * 0.88;
      const arcR = Math.min(w * 0.38, h * 0.72);
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, arcR, Math.PI * 1.15, Math.PI * 1.85);
      ctx.strokeStyle = v % 2 === 0 ? 'rgba(255,255,255,0.4)' : 'rgba(23,21,18,0.35)';
      ctx.lineWidth = Math.max(1.2, baseUnit * 0.004 * thick);
      ctx.stroke();

      // Red/amber peak zone
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, arcR, Math.PI * 1.64, Math.PI * 1.85);
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(2.2, baseUnit * 0.009 * thick);
      ctx.stroke();

      // Scale ticks
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * (1.15 + (i / 10) * 0.7);
        const r0 = arcR - h * 0.07;
        const r1 = arcR + h * 0.04;
        ctx.strokeStyle = i >= 7 ? c1 : (v % 2 === 0 ? '#e5e0d6' : '#2c2721');
        ctx.lineWidth = i % 2 === 0 ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(pivotX + Math.cos(a) * r0, pivotY + Math.sin(a) * r0);
        ctx.lineTo(pivotX + Math.cos(a) * r1, pivotY + Math.sin(a) * r1);
        ctx.stroke();
      }

      // Needle reacts to bass + mid
      const midVal = bins[Math.min(bins.length - 1, Math.floor(bins.length * 0.25))] || 0;
      const needleAng = Math.PI * (1.18 + Math.min(1, bassLevel * 0.75 + midVal * 0.45) * 0.64);
      ctx.strokeStyle = c2;
      ctx.lineWidth = Math.max(2, baseUnit * 0.006 * thick);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(pivotX + Math.cos(needleAng) * (arcR * 0.96), pivotY + Math.sin(needleAng) * (arcR * 0.96));
      ctx.stroke();

      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, Math.max(3, h * 0.06), 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = v % 2 === 0 ? '#f5f2eb' : '#171512';
      ctx.textAlign = 'center';
      ctx.font = `700 ${Math.max(8, h * 0.14)}px "JetBrains Mono", monospace`;
      ctx.fillText('VU', cx, ty + h * 0.62);
    } else if (arch === 'ret-crt') {
      // CRT Oscilloscope screen with subtle grid and phosphor waveform
      ctx.fillStyle = 'rgba(10,14,12,0.82)';
      roundRectPath(ctx, lx, ty, w, h, h * 0.16);
      ctx.fill();
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1.5, baseUnit * 0.004 * thick);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 0.8;
      for (let i = 1; i < 6; i++) {
        const gx = lx + (w * i) / 6;
        ctx.beginPath();
        ctx.moveTo(gx, ty + 6);
        ctx.lineTo(gx, ty + h - 6);
        ctx.stroke();
      }
      for (let j = 1; j < 4; j++) {
        const gy = ty + (h * j) / 4;
        ctx.beginPath();
        ctx.moveTo(lx + 6, gy);
        ctx.lineTo(lx + w - 6, gy);
        ctx.stroke();
      }

      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1.8, baseUnit * 0.0055 * thick);
      ctx.beginPath();
      const pts = 64;
      for (let i = 0; i <= pts; i++) {
        const t = i / pts;
        const x = lx + w * 0.05 + t * w * 0.9;
        const idx = Math.min(timeData.length - 1, Math.floor(t * timeData.length));
        const amp = (timeData[idx] - 128) / 128;
        const y = cy + amp * h * 0.42 * sensitivity + Math.sin(t * 14 + time * 6) * h * 0.08 * bassLevel;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (arch === 'ret-reel') {
      // Vintage Reel-to-Reel tape deck
      const rw = w * 0.92;
      const rh = h * 1.05;
      const rlx = cx - rw / 2;
      const rty = cy - rh / 2;
      ctx.fillStyle = 'rgba(20,18,16,0.82)';
      roundRectPath(ctx, rlx, rty, rw, rh, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const spoolR = Math.min(rw * 0.21, rh * 0.36);
      const sy = rty + rh * 0.48;
      // Connecting tape line
      ctx.strokeStyle = c2;
      ctx.lineWidth = Math.max(1.5, baseUnit * 0.004 * thick);
      ctx.beginPath();
      ctx.moveTo(cx - rw * 0.24, sy + spoolR * 0.72);
      ctx.lineTo(cx + rw * 0.24, sy + spoolR * 0.72);
      ctx.stroke();

      [-0.24, 0.24].forEach((ox, idx) => {
        const sx = cx + rw * ox;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(time * (1.5 + idx * 0.15) * (idx === 0 ? 1 : 1));
        ctx.fillStyle = c1;
        ctx.globalAlpha = opacity * 0.9;
        ctx.beginPath();
        ctx.arc(0, 0, spoolR * (1 + bassLevel * 0.06), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#141210';
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * spoolR * 0.52, Math.sin(a) * spoolR * 0.52, spoolR * 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(0, 0, spoolR * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      ctx.globalAlpha = opacity;
    } else if (arch === 'ret-synthsun') {
      // Iconic retro synthwave sliced sunset sun
      const sr = baseUnit * 0.26 * s * (1 + bassLevel * 0.08);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, sr, 0, Math.PI * 2);
      ctx.clip();
      const grad = makeGrad(ctx, cx, cy - sr, cx, cy + sr, c2, c1);
      ctx.fillStyle = grad;
      ctx.fillRect(cx - sr, cy - sr, sr * 2, sr * 2);
      // Horizontal sunset cutouts
      const slices = 5 + (v % 3);
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < slices; i++) {
        const y = cy + sr * (0.08 + i * 0.16);
        const sh = sr * (0.025 + i * 0.016);
        ctx.fillRect(cx - sr, y, sr * 2, sh);
      }
      ctx.restore();
      ctx.globalCompositeOperation = isMini ? 'source-over' : blendMode;
      // Outer subtle glow ring
      ctx.strokeStyle = c2;
      ctx.globalAlpha = opacity * 0.45;
      ctx.lineWidth = Math.max(1.5, baseUnit * 0.005 * thick);
      ctx.beginPath();
      ctx.arc(cx, cy, sr * (1.08 + bassLevel * 0.08), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = opacity;
    } else if (arch === 'ret-vaporgrid') {
      // Perspective vaporwave horizon grid
      const hy = cy - h * 0.08;
      const bottomY = cy + h * 0.72;
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1, baseUnit * 0.003 * thick);
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * (w * 0.04), hy);
        ctx.lineTo(cx + i * (w * 0.14), bottomY);
        ctx.stroke();
      }
      const rows = 6;
      for (let j = 0; j < rows; j++) {
        const p = ((time * 0.55 + j / rows) % 1);
        const y = hy + Math.pow(p, 1.8) * (bottomY - hy);
        ctx.strokeStyle = j % 2 === 0 ? c2 : c1;
        ctx.globalAlpha = opacity * (0.25 + p * 0.75);
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.58, y);
        ctx.lineTo(cx + w * 0.58, y);
        ctx.stroke();
      }
      ctx.globalAlpha = opacity;
      // Horizon waveform ridge
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) {
        const t = i / 32;
        const x = cx - w * 0.52 + t * w * 1.04;
        const y = hy - bins[i % bins.length] * h * 0.35 * Math.sin(t * Math.PI);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = c2;
      ctx.lineWidth = Math.max(1.5, baseUnit * 0.0045 * thick);
      ctx.stroke();
    } else if (arch === 'ret-radio') {
      // Vintage FM Radio Dial Ruler
      ctx.fillStyle = 'rgba(18,16,14,0.8)';
      roundRectPath(ctx, lx, cy - h * 0.28, w, h * 0.56, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const innerW = w * 0.86;
      const sx = cx - innerW / 2;
      for (let i = 0; i <= 24; i++) {
        const tx = sx + (i / 24) * innerW;
        const major = i % 4 === 0;
        const bh = major ? h * 0.2 : h * 0.11;
        ctx.strokeStyle = major ? c2 : 'rgba(255,255,255,0.45)';
        ctx.lineWidth = major ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(tx, cy - bh * 0.5);
        ctx.lineTo(tx, cy + bh * 0.5);
        ctx.stroke();
      }
      // Sliding frequency needle
      const needlePos = 0.5 + Math.sin(time * 0.9) * 0.25 + (bassLevel - 0.3) * 0.25;
      const nx = sx + Math.max(0.05, Math.min(0.95, needlePos)) * innerW;
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(2.5, baseUnit * 0.007 * thick);
      ctx.beginPath();
      ctx.moveTo(nx, cy - h * 0.26);
      ctx.lineTo(nx, cy + h * 0.26);
      ctx.stroke();
    } else if (arch === 'ret-cassettebar') {
      // Retro amber/neon stereo level meters
      const barCount = Math.min(20, count);
      const pad = w * 0.06;
      const bw = (w - pad * 2) / barCount;
      ctx.fillStyle = 'rgba(15,14,12,0.78)';
      roundRectPath(ctx, lx, cy - h * 0.42, w, h * 0.84, 10);
      ctx.fill();
      for (let i = 0; i < barCount; i++) {
        const val = bins[i % bins.length];
        const segs = 7;
        const active = Math.max(1, Math.round(val * segs));
        for (let k = 0; k < active; k++) {
          const sy = cy + h * 0.3 - k * (h * 0.092);
          ctx.fillStyle = k >= 5 ? c2 : c1;
          ctx.fillRect(lx + pad + i * bw + 1, sy, bw - 3, h * 0.065);
        }
      }
    } else {
      // ret-oscillo: Lissajous harmonic phase loop
      const r = baseUnit * 0.22 * s;
      ctx.beginPath();
      const steps = 120;
      const aFreq = 2 + (v % 3);
      const bFreq = 3 + ((v + 1) % 3);
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const px = cx + Math.sin(aFreq * t + time * 1.1) * r * (0.72 + bassLevel * 0.36);
        const py = cy + Math.sin(bFreq * t + time * 0.7) * r * (0.64 + bassLevel * 0.32);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = makeGrad(ctx, cx - r, cy - r, cx + r, cy + r, c1, c2);
      ctx.lineWidth = Math.max(1.8, baseUnit * 0.0055 * thick);
      ctx.stroke();
    }
  }

  // ==================== 9. TRENDY & Y2K ====================
  else if (arch.startsWith('tr-')) {
    const r = baseUnit * 0.22 * s;
    const v = preset.variant || 1;

    if (arch === 'tr-y2k') {
      // Y2K chrome dual ring + 4-point star sparkles
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.28);
      ctx.strokeStyle = makeGrad(ctx, -r, -r, r, r, '#FFFFFF', c1);
      ctx.lineWidth = Math.max(2, baseUnit * 0.008 * thick);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * (1.28 + bassLevel * 0.16), r * 0.44, -0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = makeGrad(ctx, -r, r, r, -r, c2, '#FFFFFF');
      ctx.beginPath();
      ctx.ellipse(0, 0, r * (1.15 + bassLevel * 0.12), r * 0.38, 0.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Center 4-point Y2K star
      const sr = r * (0.45 + bassLevel * 0.28);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? sr : sr * 0.24;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (arch === 'tr-island') {
      // Modern Dynamic Island floating audio pill
      const pw = Math.min(width * 0.78, baseUnit * 0.64) * s;
      const ph = baseUnit * 0.12 * s;
      const px = cx - pw / 2;
      const py = cy - ph / 2;
      ctx.fillStyle = 'rgba(12,12,14,0.92)';
      roundRectPath(ctx, px, py, pw, ph, ph / 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Spinning disc avatar dot
      const avR = ph * 0.31;
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(px + ph * 0.55, cy, avR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0c0c0e';
      ctx.beginPath();
      ctx.arc(px + ph * 0.55, cy, avR * 0.32, 0, Math.PI * 2);
      ctx.fill();

      // Title
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${Math.max(7, ph * 0.26)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText((rc.trackTitle || 'NadaFrame').slice(0, 16), px + ph * 1.05, cy);

      // Right mini live bars
      const bars = 6;
      const bZone = ph * 0.95;
      const bStep = bZone / bars;
      for (let i = 0; i < bars; i++) {
        const bh = Math.max(3, bins[(i * 3) % bins.length] * ph * 0.58);
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        roundRectPath(ctx, px + pw - ph * 0.45 - bZone + i * bStep, cy - bh / 2, bStep * 0.55, bh, 4);
        ctx.fill();
      }
    } else if (arch === 'tr-dotmatrix') {
      // Crisp LED Dot Matrix Spectrum
      const cols = Math.min(20, count);
      const rows = 8;
      const spanW = width * 0.78 * s;
      const spanH = baseUnit * 0.28 * s;
      const stepX = spanW / cols;
      const stepY = spanH / rows;
      const dotR = Math.max(1.5, Math.min(stepX, stepY) * 0.34 * thick);
      for (let c = 0; c < cols; c++) {
        const lit = Math.max(1, Math.round(bins[c % bins.length] * rows));
        const dx = cx - spanW / 2 + c * stepX + stepX / 2;
        for (let row = 0; row < rows; row++) {
          const dy = cy + spanH / 2 - row * stepY - stepY / 2;
          const isOn = row < lit;
          ctx.fillStyle = isOn ? (row >= rows - 2 ? c2 : c1) : 'rgba(255,255,255,0.12)';
          ctx.beginPath();
          ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (arch === 'tr-liquidmetal') {
      // Glossy chrome liquid ring
      ctx.beginPath();
      const pts = 72;
      for (let i = 0; i <= pts; i++) {
        const a = (i / pts) * Math.PI * 2;
        const b = bins[i % bins.length];
        const rr = r * (0.9 + Math.sin(a * (4 + (v % 3)) + time * 2.4) * 0.14 + b * 0.28);
        const px = cx + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = makeGrad(ctx, cx - r, cy - r, cx + r, cy + r, '#FFFFFF', c1);
      ctx.lineWidth = Math.max(4, baseUnit * 0.022 * thick);
      ctx.stroke();
      ctx.strokeStyle = c2;
      ctx.lineWidth = Math.max(1.2, baseUnit * 0.005 * thick);
      ctx.stroke();
    } else if (arch === 'tr-glassbar') {
      // Glassmorphic deck with capsule equalizer
      const gw = Math.min(width * 0.84, baseUnit * 0.78) * s;
      const gh = baseUnit * 0.2 * s;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      roundRectPath(ctx, cx - gw / 2, cy - gh / 2, gw, gh, gh * 0.28);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const bars = Math.min(28, count);
      const step = (gw * 0.86) / bars;
      for (let i = 0; i < bars; i++) {
        const bh = Math.max(4, bins[i % bins.length] * gh * 0.68);
        const bx = cx - (gw * 0.86) / 2 + i * step + step * 0.18;
        ctx.fillStyle = makeGrad(ctx, bx, cy - bh / 2, bx, cy + bh / 2, c1, c2);
        roundRectPath(ctx, bx, cy - bh / 2, step * 0.64, bh, 6);
        ctx.fill();
      }
    } else if (arch === 'tr-neontube') {
      // Concentric glowing neon arches
      for (let k = 0; k < 4; k++) {
        const ar = r * (0.52 + k * 0.24) * (1 + bassLevel * 0.1);
        ctx.strokeStyle = k % 2 === 0 ? c1 : c2;
        ctx.lineWidth = Math.max(2.2, baseUnit * 0.011 * thick);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy + r * 0.35, ar, Math.PI, 0, false);
        ctx.stroke();
      }
    } else if (arch === 'tr-vinylslice') {
      // Half vinyl peeking out with vertical bars
      const vr = r * 0.95;
      ctx.save();
      ctx.translate(cx - vr * 0.55, cy);
      ctx.rotate(time * 0.85);
      ctx.fillStyle = '#0e0e10';
      ctx.beginPath();
      ctx.arc(0, 0, vr * (1 + bassLevel * 0.05), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c2;
      ctx.lineWidth = Math.max(1.5, baseUnit * 0.004 * thick);
      ctx.beginPath();
      ctx.arc(0, 0, vr * 0.68, 0.2, 2.6);
      ctx.stroke();
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(0, 0, vr * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const bars = 12;
      const startX = cx + vr * 0.15;
      const bw = (width * 0.26 * s) / bars;
      for (let i = 0; i < bars; i++) {
        const bh = Math.max(4, bins[i % bins.length] * vr * 1.45);
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        roundRectPath(ctx, startX + i * bw, cy - bh / 2, bw * 0.6, bh, 3);
        ctx.fill();
      }
    } else {
      // tr-beatring: Minimal editorial thin rings with orbiting dots
      for (let k = 0; k < 3; k++) {
        const rr = r * (0.62 + k * 0.32) * (1 + bassLevel * (0.18 - k * 0.04));
        ctx.strokeStyle = k === 1 ? c2 : c1;
        ctx.lineWidth = Math.max(1.2, baseUnit * 0.003 * thick);
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
        const a = time * (0.7 + k * 0.25) * (k % 2 === 0 ? 1 : -1);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, Math.max(2.5, baseUnit * 0.009 * thick), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // ==================== 10. KINETIC & ABSTRACT ====================
  else {
    const r = baseUnit * 0.22 * s;
    if (arch === 'abs-blob' || arch === 'abs-ferro' || arch === 'abs-aurora') {
      const isFerro = arch === 'abs-ferro';
      ctx.beginPath();
      const pts = 72;
      for (let i = 0; i <= pts; i++) {
        const ang = (i / pts) * Math.PI * 2;
        const b = bins[i % bins.length];
        const wave = isFerro
          ? Math.abs(Math.sin(ang * 12 + time * 4)) * b * r * 0.85
          : Math.sin(ang * 3 + time * 2.1) * r * 0.18 + Math.cos(ang * 5 - time * 1.6) * r * 0.12 + b * r * 0.35;
        const rr = r * 0.85 + wave;
        const px = cx + Math.cos(ang) * rr;
        const py = cy + Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (arch === 'abs-aurora') {
        ctx.strokeStyle = makeGrad(ctx, cx - r, cy - r, cx + r, cy + r, c1, c2);
        ctx.lineWidth = Math.max(3, baseUnit * 0.018 * thick);
        ctx.stroke();
      } else {
        ctx.fillStyle = makeGrad(ctx, cx - r, cy - r, cx + r, cy + r, c1, c2);
        ctx.fill();
      }
    } else if (arch === 'abs-flame') {
      const n = 22;
      const span = width * 0.72 * s;
      for (let i = 0; i < n; i++) {
        const x = cx - span / 2 + (i / (n - 1)) * span;
        const b = bins[i % bins.length];
        const h = baseUnit * (0.08 + b * 0.34) * s * (0.65 + Math.sin((i / n) * Math.PI) * 0.6);
        const g = ctx.createRadialGradient(x, cy, 0, x, cy - h * 0.5, h);
        g.addColorStop(0, c2);
        g.addColorStop(0.5, c1);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = opacity * 0.65;
        ctx.beginPath();
        ctx.arc(x, cy - h * 0.35, h * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = opacity;
    } else if (arch === 'abs-lightning') {
      for (let bolt = 0; bolt < 3; bolt++) {
        ctx.strokeStyle = bolt === 0 ? c2 : c1;
        ctx.lineWidth = Math.max(1.2, baseUnit * (bolt === 0 ? 0.006 : 0.003) * thick);
        ctx.beginPath();
        let lx = cx + (bolt - 1) * baseUnit * 0.08;
        let ly = height * 0.14;
        ctx.moveTo(lx, ly);
        for (let step = 1; step <= 10; step++) {
          lx += (hash(step * 17 + bolt * 9 + Math.floor(time * 18)) - 0.5) * baseUnit * 0.18 * (0.5 + bassLevel);
          ly = height * (0.14 + step * 0.072);
          ctx.lineTo(lx, ly);
        }
        ctx.stroke();
      }
    } else if (arch === 'abs-lava' || arch === 'abs-smoke' || arch === 'abs-ink') {
      const blobs = arch === 'abs-ink' ? 8 : 6;
      for (let i = 0; i < blobs; i++) {
        const bx = cx + Math.sin(time * (0.6 + i * 0.15) + i * 2) * r * 0.9;
        const by = cy + Math.cos(time * (0.5 + i * 0.18) + i) * r * 0.7;
        const br = r * (0.28 + bins[i % bins.length] * 0.45);
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        g.addColorStop(0, i % 2 === 0 ? c1 : c2);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = opacity * (arch === 'abs-smoke' ? 0.42 : 0.68);
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = opacity;
    } else if (arch === 'abs-sand') {
      for (let i = 0; i < count; i++) {
        const t = i / count;
        const ang = t * Math.PI * 2;
        const rad = r * (0.45 + 0.55 * Math.sin(ang * 4 + time * 1.4) * Math.cos(ang * 3 - time));
        const px = cx + Math.cos(ang) * rad * (1 + bassLevel * 0.25);
        const py = cy + Math.sin(ang) * rad * (1 + bassLevel * 0.25);
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.5, baseUnit * 0.006 * thick), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (arch === 'abs-ribbon3d' || arch === 'abs-refract' || arch === 'abs-energy') {
      for (let k = 0; k < 4; k++) {
        ctx.strokeStyle = k % 2 === 0 ? c1 : c2;
        ctx.lineWidth = Math.max(1.5, baseUnit * 0.006 * thick);
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy,
          r * (0.9 + bassLevel * 0.28),
          r * (0.34 + k * 0.14),
          time * 0.45 + k * 0.78,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}
