import React from 'react';
import { ArrowUpCircle, Download, X } from 'lucide-react';
import { AppUpdateInfo } from '../utils/appUpdater';

interface UpdateModalProps {
  update: AppUpdateInfo | null;
  onDismiss: () => void;
  onUpdate: (url: string) => void;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({ update, onDismiss, onUpdate }) => {
  if (!update) return null;

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-dialog-title"
    >
      <div className="modal-3d w-full max-w-sm rounded-2xl border border-[#e5e0d6] dark:border-[#2a2824] bg-white dark:bg-[#181715] p-5 space-y-4 transition-colors">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/12 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ArrowUpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="update-dialog-title"
                className="font-display text-3d-title text-base font-extrabold text-[#171512] dark:text-[#f5f2eb]"
              >
                Pembaruan Tersedia
              </h2>
              <p className="text-xs text-[#6b655d] dark:text-[#9e988e] mt-0.5 tabular-nums">
                v{update.currentVersion} → <span className="font-semibold text-amber-600 dark:text-amber-400">v{update.latestVersion}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className="p-1.5 rounded-lg text-[#6b655d] dark:text-[#9e988e] hover:bg-[#f0ece4] dark:hover:bg-[#23211d] cursor-pointer"
            aria-label="Tutup dialog pembaruan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-xs leading-relaxed text-[#4f4a43] dark:text-[#c9c2b6] bg-[#faf8f4] dark:bg-[#12110f] border border-[#e5e0d6] dark:border-[#2a2824] rounded-xl p-3 max-h-32 overflow-y-auto whitespace-pre-line">
          {update.notes}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onDismiss}
            className="btn-3d py-2.5 rounded-xl border border-[#e5e0d6] dark:border-[#2e2c27] bg-white dark:bg-[#1b1917] text-[#171512] dark:text-[#e6e1d7] text-xs font-semibold cursor-pointer"
          >
            Nanti
          </button>
          <button
            type="button"
            onClick={() => onUpdate(update.downloadUrl)}
            className="btn-3d-amber py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-[#12110f] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Perbarui
          </button>
        </div>
      </div>
    </div>
  );
};
