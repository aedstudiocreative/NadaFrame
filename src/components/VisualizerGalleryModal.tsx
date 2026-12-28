import React, { useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { VISUALIZER_CATEGORIES } from '../data/presets';
import { TOTAL_VISUALIZERS, VISUALIZER_PRESETS } from '../data/visualizers';
import { VisualizerCategoryId, VisualizerPreset } from '../types/studio';
import { VisualizerMiniCanvas } from './VisualizerMiniCanvas';

interface VisualizerGalleryModalProps {
  isOpen: boolean;
  selectedPresetId: string;
  onSelect: (preset: VisualizerPreset) => void;
  onClose: () => void;
  standalone?: boolean;
}

const PAGE_SIZE = 24;

export const VisualizerGalleryModal: React.FC<VisualizerGalleryModalProps> = ({
  isOpen,
  selectedPresetId,
  onSelect,
  onClose,
  standalone = false,
}) => {
  const [category, setCategory] = useState<VisualizerCategoryId>('all');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VISUALIZER_PRESETS.filter((p) => {
      const catMatch = category === 'all' || p.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.tag.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const displayed = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);
  const hasMore = filtered.length > visibleCount;

  if (!isOpen && !standalone) return null;

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-[#181715] transition-colors">
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-[#e5e0d6] dark:border-[#2a2824] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h2 className="font-display text-3d-title text-lg font-extrabold text-[#171512] dark:text-[#f5f2eb] tracking-tight">
            Galeri {TOTAL_VISUALIZERS} Visualizer Kekinian
          </h2>
          <p className="text-xs text-[#6b655d] dark:text-[#9e988e] mt-0.5 tabular-nums">
            Menampilkan {displayed.length} dari {filtered.length} visualizer (ringan &amp; hemat RAM)
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#8c857b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Cari visualizer (Y2K, VU, Vinyl...)"
              className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#faf8f4] dark:bg-[#12110f] border border-[#e5e0d6] dark:border-[#2e2c27] text-xs text-[#171512] dark:text-[#f5f2eb] placeholder:text-[#9e988e] focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
            />
          </div>
          {!standalone && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-[#6b655d] dark:text-[#9e988e] hover:text-[#171512] dark:hover:text-[#f5f2eb] hover:bg-[#f0ece4] dark:hover:bg-[#23211d] transition-colors cursor-pointer shrink-0"
              aria-label="Tutup galeri"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="px-4 sm:px-6 py-2.5 border-b border-[#e5e0d6] dark:border-[#2a2824] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 bg-[#faf8f4] dark:bg-[#12110f]">
        {VISUALIZER_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.id);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                active
                  ? 'btn-3d-amber bg-amber-600 dark:bg-amber-500 text-white dark:text-[#12110f] font-semibold'
                  : 'btn-3d bg-white dark:bg-[#1b1917] border border-[#e5e0d6] dark:border-[#2e2c27] text-[#6b655d] dark:text-[#a69f94] hover:text-[#171512] dark:hover:text-[#f5f2eb]'
              }`}
            >
              {cat.label} ({cat.count})
            </button>
          );
        })}
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#f5f3ee] dark:bg-[#0f0e0d]">
        {displayed.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center">
            <p className="text-sm text-[#171512] dark:text-[#f5f2eb] font-semibold">
              Tidak ada visualizer yang cocok
            </p>
            <p className="text-xs text-[#6b655d] dark:text-[#9e988e] mt-1">
              Coba kata kunci atau kategori lain.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('all');
                setVisibleCount(PAGE_SIZE);
              }}
              className="mt-4 px-4 py-2 rounded-lg bg-white dark:bg-[#1b1917] border border-[#e5e0d6] dark:border-[#2e2c27] hover:border-amber-600 text-xs font-medium text-[#171512] dark:text-[#e6e1d7] cursor-pointer"
            >
              Tampilkan Semua
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {displayed.map((preset, idx) => {
                const isSelected = preset.id === selectedPresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelect(preset);
                      if (!standalone) onClose();
                    }}
                    className={`card-3d group text-left rounded-xl overflow-hidden border cursor-pointer bg-white dark:bg-[#181715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                      isSelected
                        ? 'border-amber-600 dark:border-amber-400 ring-2 ring-amber-500/25'
                        : 'border-[#e5e0d6] dark:border-[#2a2824] hover:border-amber-500/60 dark:hover:border-amber-400/60'
                    }`}
                  >
                    <div className="relative aspect-[16/10] bg-[#0e0d0c] overflow-hidden">
                      <VisualizerMiniCanvas
                        preset={preset}
                        width={144}
                        height={90}
                        animate={false}
                        seed={idx + 1}
                      />
                      {isSelected && (
                        <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-amber-600 dark:bg-amber-500 flex items-center justify-center shadow">
                          <Check className="w-3 h-3 text-white dark:text-[#12110f] stroke-[2.5]" />
                        </div>
                      )}
                    </div>
                    <div className="px-2.5 py-2">
                      <div className="text-xs font-semibold text-[#171512] dark:text-[#f5f2eb] truncate">
                        {preset.name}
                      </div>
                      <div className="text-[11px] text-[#6b655d] dark:text-[#9e988e] mt-0.5 truncate">
                        {preset.tag} · {VISUALIZER_CATEGORIES.find((c) => c.id === preset.category)?.label}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {hasMore && (
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="btn-3d px-5 py-2.5 rounded-xl bg-white dark:bg-[#1b1917] border border-[#dcd6ca] dark:border-[#33302a] hover:border-amber-600 dark:hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-400 text-xs font-semibold text-[#171512] dark:text-[#f5f2eb] cursor-pointer"
                >
                  Tampilkan Lebih Banyak ({filtered.length - visibleCount} tersisa)
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );

  if (standalone) return content;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-6">
      <div className="modal-3d w-full max-w-6xl h-[90vh] sm:h-[86vh] rounded-t-2xl sm:rounded-2xl overflow-hidden border border-[#e5e0d6] dark:border-[#2a2824]">
        {content}
      </div>
    </div>
  );
};
