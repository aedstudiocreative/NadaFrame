import React from 'react';
import { Feather, Moon, Sun } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  lightMode: boolean;
  isDark: boolean;
  onToggleLightMode: () => void;
  onToggleTheme: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  lightMode,
  isDark,
  onToggleLightMode,
  onToggleTheme,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#e5e0d6] dark:border-[#2a2824] bg-[#f5f3ee]/92 dark:bg-[#12110f]/92 backdrop-blur-md dock-3d-top transition-colors">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        {/* Stylized 3D Brand Wordmark matching Nada (music) + Frame (cinema) */}
        <span className="font-display text-3d-title text-xl font-extrabold tracking-tight text-[#171512] dark:text-[#f5f2eb] whitespace-nowrap shrink-0 select-none">
          Nada<span className="text-amber-600 dark:text-amber-400">Frame</span>
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />

          {/* Performance Mode Toggle */}
          <button
            type="button"
            onClick={onToggleLightMode}
            className={`btn-3d inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
              lightMode
                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                : 'border-[#e5e0d6] dark:border-[#2e2c27] bg-white dark:bg-[#1b1917] text-[#6b655d] dark:text-[#9e988e] hover:text-[#171512] dark:hover:text-[#f5f2eb]'
            }`}
            title="Hemat RAM & baterai saat pratinjau. Ekspor video tetap tajam."
          >
            <Feather className="w-3.5 h-3.5" />
            <span>{lightMode ? 'Ringan' : 'Normal'}</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e5e0d6] dark:border-[#2e2c27] bg-white dark:bg-[#1b1917] hover:border-amber-500 dark:hover:border-amber-400 text-[#171512] dark:text-[#f5f2eb] text-xs font-semibold whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
            title={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Terang</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-amber-600" />
                <span>Gelap</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
