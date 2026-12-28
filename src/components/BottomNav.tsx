import React from 'react';
import { ImagePlus, Music2, SlidersHorizontal, Type, Waves } from 'lucide-react';
import { WorkspaceTab } from '../types/studio';

interface BottomNavProps {
  activeTab: WorkspaceTab;
  onChangeTab: (tab: WorkspaceTab) => void;
}

const ITEMS: {
  id: WorkspaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'media', label: 'Media', icon: ImagePlus },
  { id: 'audio', label: 'Audio', icon: Music2 },
  { id: 'visualizer', label: 'Visualizer', icon: Waves },
  { id: 'filter', label: 'Filter', icon: SlidersHorizontal },
  { id: 'text', label: 'Teks', icon: Type },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChangeTab }) => {
  return (
    <nav
      aria-label="Navigasi utama studio"
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#161412]/95 backdrop-blur-md border-t border-[#e5e0d6] dark:border-[#2a2824] dock-3d-bottom transition-colors"
    >
      <div className="max-w-xl mx-auto grid grid-cols-5 h-16 px-1.5 py-1.5 gap-1">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500 ${
                active
                  ? 'nav-pill-3d bg-amber-500/12 dark:bg-amber-500/16 text-amber-700 dark:text-amber-400 -translate-y-0.5'
                  : 'text-[#6b655d] dark:text-[#8f897f] hover:text-[#171512] dark:hover:text-[#f5f2eb] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
              <span className="text-[11px] font-semibold leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
