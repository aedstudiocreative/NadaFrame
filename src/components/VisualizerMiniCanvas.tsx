import React, { useEffect, useRef, useState } from 'react';
import { VisualizerPreset } from '../types/studio';
import { generateDemoSpectrum, renderVisualizer } from '../engine/visualizerRenderer';

interface VisualizerMiniCanvasProps {
  preset: VisualizerPreset;
  primaryColor?: string;
  secondaryColor?: string;
  width?: number;
  height?: number;
  className?: string;
  animate?: boolean;
  seed?: number;
}

/**
 * Lightweight, RAM-friendly miniature visualizer canvas:
 * - Lazy-renders only when visible in viewport (IntersectionObserver)
 * - Renders a SINGLE crisp static snapshot by default (zero idle requestAnimationFrame loops!)
 * - Optionally animates at low FPS only when hovered/explicitly enabled
 */
export const VisualizerMiniCanvas: React.FC<VisualizerMiniCanvasProps> = ({
  preset,
  primaryColor,
  secondaryColor,
  width = 140,
  height = 88,
  className = '',
  animate = false,
  seed = 1,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '120px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const freqData = new Uint8Array(64);
    const timeData = new Uint8Array(64);
    let rafId = 0;
    let active = true;
    let lastDraw = 0;
    const start = performance.now();

    const drawFrame = (t: number) => {
      const bass = generateDemoSpectrum(freqData, timeData, t, seed);

      ctx.fillStyle = '#0c0c10';
      ctx.fillRect(0, 0, width, height);

      const bgGrad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        4,
        width / 2,
        height / 2,
        width * 0.65
      );
      bgGrad.addColorStop(0, `${primaryColor || preset.defaultPrimary}22`);
      bgGrad.addColorStop(1, 'rgba(12,12,16,0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      renderVisualizer({
        ctx,
        width,
        height,
        preset,
        settings: {
          primaryColor: primaryColor || preset.defaultPrimary,
          secondaryColor: secondaryColor || preset.defaultSecondary,
          opacity: 0.96,
          scale: preset.category === 'player' ? 0.92 : preset.category === 'social' ? 0.92 : 1.0,
          posX: 0.5,
          posY: preset.category === 'spectrum' ? 0.72 : 0.52,
          sensitivity: 1.1,
          thickness: 1.05,
          glow: 0,
          blendMode: 'source-over',
          mirror: false,
        },
        freqData,
        timeData,
        time: t,
        trackTitle: 'Senja Tokyo',
        trackArtist: 'Lo-Fi Beats',
        currentTime: (t % 30) + 4,
        duration: 32,
        bassLevel: bass,
        isMini: true,
      });
    };

    // Always draw 1 crisp static frame immediately
    drawFrame(1.4 + seed * 0.35);

    if (animate) {
      const loop = (now: number) => {
        if (!active) return;
        // Throttle mini animations to ~15fps to protect low-RAM phones
        if (now - lastDraw >= 66) {
          lastDraw = now;
          drawFrame((now - start) / 1000 + seed * 0.4);
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
    };
  }, [isVisible, preset, primaryColor, secondaryColor, width, height, animate, seed]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`block w-full h-full object-cover bg-[#0c0c10] ${className}`}
    />
  );
};
