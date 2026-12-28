import React from 'react';
import { LogOut, X } from 'lucide-react';

interface ExitConfirmModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirmExit: () => void;
}

export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({
  isOpen,
  onCancel,
  onConfirmExit,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-dialog-title"
      onClick={onCancel}
    >
      <div
        className="modal-3d w-full max-w-sm rounded-2xl border border-[#e5e0d6] dark:border-[#2a2824] bg-white dark:bg-[#181715] p-5 space-y-4 transition-colors"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600/12 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <LogOut className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="exit-dialog-title"
                className="font-display text-3d-title text-base font-extrabold text-[#171512] dark:text-[#f5f2eb]"
              >
                Keluar dari NadaFrame?
              </h2>
              <p className="text-xs text-[#6b655d] dark:text-[#9e988e] mt-0.5">
                Perubahan yang belum diekspor akan hilang.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-[#6b655d] dark:text-[#9e988e] hover:bg-[#f0ece4] dark:hover:bg-[#23211d] cursor-pointer"
            aria-label="Tutup dialog keluar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="btn-3d py-2.5 rounded-xl border border-[#e5e0d6] dark:border-[#2e2c27] bg-white dark:bg-[#1b1917] text-[#171512] dark:text-[#e6e1d7] text-xs font-semibold cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirmExit}
            className="btn-3d-amber py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-[#12110f] text-xs font-bold cursor-pointer"
          >
            Ya, Keluar
          </button>
        </div>
      </div>
    </div>
  );
};
