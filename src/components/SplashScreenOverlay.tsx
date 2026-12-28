import React, { useEffect, useState } from 'react';

/**
 * Lightweight, cohesive NadaFrame launch splash overlay matching the APK icon
 * and dark amber-vinyl Android splash screen. Automatically fades out and unmounts
 * after ~1.7s so zero RAM or animation loops stay active during editing.
 */
export const SplashScreenOverlay: React.FC = () => {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'gone'>('visible');

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setPhase('fading'), 1350);
    const goneTimer = window.setTimeout(() => setPhase('gone'), 1800);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(goneTimer);
    };
  }, []);

  if (phase === 'gone') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#12110f] transition-opacity duration-[420ms] ease-out select-none ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Ambient radial amber glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(245,158,11,0.18),rgba(18,17,15,0)_52%)]" />

      <div className="relative flex flex-col items-center gap-5">
        {/* Emblem Card matching public/pwa-512x512.png */}
        <div className="relative w-24 h-24 rounded-[26px] border border-amber-500/40 bg-gradient-to-br from-[#231f1a] to-[#110f0d] shadow-[0_16px_44px_rgba(0,0,0,0.6),0_0_32px_rgba(245,158,11,0.16)] flex items-center justify-center">
          <div className="w-[70px] h-[70px] rounded-full border-[5px] border-amber-400/95 flex items-center justify-center gap-[4px] shadow-[inset_0_0_12px_rgba(245,158,11,0.25)]">
            <span className="w-[5px] h-4 rounded-full bg-gradient-to-b from-amber-200 to-amber-600 animate-pulse" />
            <span
              className="w-[5px] h-8 rounded-full bg-gradient-to-b from-amber-200 to-amber-600 animate-pulse"
              style={{ animationDelay: '120ms' }}
            />
            <span
              className="w-[5px] h-11 rounded-full bg-amber-100 animate-pulse"
              style={{ animationDelay: '220ms' }}
            />
            <span
              className="w-[5px] h-7 rounded-full bg-gradient-to-b from-amber-200 to-amber-600 animate-pulse"
              style={{ animationDelay: '320ms' }}
            />
            <span
              className="w-[5px] h-3.5 rounded-full bg-gradient-to-b from-amber-200 to-amber-600 animate-pulse"
              style={{ animationDelay: '420ms' }}
            />
          </div>
        </div>

        <div className="text-center space-y-1.5">
          <div className="font-display text-3d-title text-3xl font-extrabold tracking-tight text-[#f5f2eb]">
            Nada<span className="text-amber-400">Frame</span>
          </div>
          <div className="mx-auto h-[2.5px] w-16 rounded-full bg-gradient-to-r from-transparent via-amber-400 to-transparent opacity-80" />
          <p className="text-[11px] font-medium tracking-wide text-[#a69f94]">
            Studio Musik untuk Foto &amp; Video
          </p>
        </div>
      </div>

      <div className="absolute bottom-8 text-center">
        <p className="font-display text-xs font-bold tracking-tight text-[#9e988e]">
          @ {new Date().getFullYear()} | Aed{' '}
          <span className="text-amber-400/90">Studio Creative</span>
        </p>
      </div>
    </div>
  );
};
