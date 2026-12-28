import React from 'react';
import { Camera, CheckCircle2, Download, Film, Loader2, Share2, X } from 'lucide-react';
import { formatTimecodePrecise } from '../engine/demoAudio';
import { AspectRatioPreset, ExportConfig } from '../types/studio';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  aspect: AspectRatioPreset;
  clipDuration: number;
  config: ExportConfig;
  onChangeConfig: (patch: Partial<ExportConfig>) => void;
  isExporting: boolean;
  progress: number;
  elapsedSec: number;
  totalSec: number;
  errorMsg: string | null;
  downloadUrl: string | null;
  downloadExt: string;
  isSaving?: boolean;
  savedLocation?: string | null;
  canShareSaved?: boolean;
  onSaveVideo: () => void;
  onShareSaved?: () => void;
  onStartExport: () => void;
  onCancelExport: () => void;
  onDownloadPng: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  aspect,
  clipDuration,
  config,
  onChangeConfig,
  isExporting,
  progress,
  elapsedSec,
  totalSec,
  errorMsg,
  downloadUrl,
  downloadExt,
  isSaving = false,
  savedLocation = null,
  canShareSaved = false,
  onSaveVideo,
  onShareSaved,
  onStartExport,
  onCancelExport,
  onDownloadPng,
}) => {
  if (!isOpen) return null;

  const scaleFactor = config.resolution === '1080p' ? 1 : 2 / 3;
  const outW = Math.round((aspect.width * scaleFactor) / 2) * 2;
  const outH = Math.round((aspect.height * scaleFactor) / 2) * 2;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
      <div className="modal-3d w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-[#e5e0d6] dark:border-[#2a2824] bg-white dark:bg-[#181715] overflow-hidden transition-colors">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#e5e0d6] dark:border-[#2a2824] flex items-center justify-between">
          <div>
            <h2 className="font-display text-3d-title text-base font-extrabold text-[#171512] dark:text-[#f5f2eb]">
              Buat &amp; Unduh Video
            </h2>
            <p className="text-xs text-[#6b655d] dark:text-[#9e988e] mt-0.5 tabular-nums">
              {outW} × {outH} px · {formatTimecodePrecise(clipDuration)}
            </p>
          </div>
          {!isExporting && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#6b655d] dark:text-[#9e988e] hover:text-[#171512] dark:hover:text-[#f5f2eb] hover:bg-[#f0ece4] dark:hover:bg-[#23211d] cursor-pointer"
              aria-label="Tutup dialog ekspor"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {!isExporting && !downloadUrl && (
            <>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#171512] dark:text-[#e6e1d7]">
                  Kualitas Video
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['720p', '1080p'] as const).map((res) => (
                    <button
                      key={res}
                      type="button"
                      onClick={() => onChangeConfig({ resolution: res })}
                      className={`py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                        config.resolution === res
                          ? 'border-amber-600 dark:border-amber-400 bg-amber-600/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] text-[#6b655d] dark:text-[#a69f94] hover:border-[#cfc8bb]'
                      }`}
                    >
                      {res === '1080p' ? 'Full HD (1080p)' : 'HD Cepat (720p)'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-[#171512] dark:text-[#e6e1d7]">
                    Frame Rate
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([30, 60] as const).map((fps) => (
                      <button
                        key={fps}
                        type="button"
                        onClick={() => onChangeConfig({ fps })}
                        className={`py-2 rounded-lg border text-xs font-mono cursor-pointer transition-colors ${
                          config.fps === fps
                            ? 'border-amber-600 dark:border-amber-400 bg-amber-600/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] text-[#6b655d] dark:text-[#a69f94] hover:border-[#cfc8bb]'
                        }`}
                      >
                        {fps}fps
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-[#171512] dark:text-[#e6e1d7]">
                    Format File
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['mp4', 'webm'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => onChangeConfig({ format: fmt })}
                        className={`py-2 rounded-lg border text-xs font-mono uppercase cursor-pointer transition-colors ${
                          config.format === fmt
                            ? 'border-amber-600 dark:border-amber-400 bg-amber-600/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'border-[#e5e0d6] dark:border-[#2e2c27] bg-[#faf8f4] dark:bg-[#12110f] text-[#6b655d] dark:text-[#a69f94] hover:border-[#cfc8bb]'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#6b655d] dark:text-[#9e988e] bg-[#faf8f4] dark:bg-[#12110f] border border-[#e5e0d6] dark:border-[#2a2824] rounded-xl p-3">
                Semua proses berjalan langsung di browser Anda — file foto dan lagu tidak pernah diunggah ke server.
              </p>

              {errorMsg && (
                <div className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl p-3">
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={onStartExport}
                  className="btn-3d-amber w-full py-3.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-[#12110f] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Film className="w-4 h-4" />
                  Buat &amp; Unduh Video
                </button>
                <button
                  type="button"
                  onClick={onDownloadPng}
                  className="btn-3d w-full py-2.5 px-4 rounded-xl border border-[#e5e0d6] dark:border-[#2e2c27] bg-white dark:bg-[#1b1917] hover:bg-[#f5f3ee] dark:hover:bg-[#23211d] text-[#171512] dark:text-[#e6e1d7] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Unduh Cover Gambar (PNG)
                </button>
              </div>
            </>
          )}

          {isExporting && (
            <div className="py-5 space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-amber-600/12 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#171512] dark:text-[#f5f2eb]">
                  Sedang Membuat Video...
                </div>
                <div className="text-xs text-[#6b655d] dark:text-[#9e988e] mt-1 font-mono tabular-nums">
                  {formatTimecodePrecise(elapsedSec)} / {formatTimecodePrecise(totalSec)} ({Math.round(progress * 100)}%)
                </div>
              </div>
              <div className="h-2.5 rounded-full bg-[#e5e0d6] dark:bg-[#2a2824] overflow-hidden">
                <div
                  className="h-full bg-amber-600 dark:bg-amber-500 transition-all duration-100"
                  style={{ width: `${Math.max(2, Math.round(progress * 100))}%` }}
                />
              </div>
              <p className="text-[11px] text-[#6b655d] dark:text-[#9e988e]">
                Biarkan halaman ini tetap terbuka hingga selesai.
              </p>
              <button
                type="button"
                onClick={onCancelExport}
                className="px-4 py-2 rounded-lg border border-[#dcd6ca] dark:border-[#33302a] hover:bg-[#f5f3ee] dark:hover:bg-[#23211d] text-xs font-medium text-[#171512] dark:text-[#e6e1d7] cursor-pointer"
              >
                Batalkan
              </button>
            </div>
          )}

          {!isExporting && downloadUrl && (
            <div className="py-2 space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <div className="font-display text-base font-extrabold text-[#171512] dark:text-[#f5f2eb]">
                  Video Selesai Dibuat!
                </div>
                <div className="text-xs text-[#6b655d] dark:text-[#9e988e] mt-1 tabular-nums">
                  Format {downloadExt.toUpperCase()} · {outW}×{outH} px
                </div>
              </div>
              <video
                src={downloadUrl}
                controls
                playsInline
                className="w-full max-h-60 rounded-xl bg-black border border-[#e5e0d6] dark:border-[#2a2824] mx-auto"
              />
              {errorMsg && (
                <div className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl p-3">
                  {errorMsg}
                </div>
              )}
              {savedLocation && (
                <div className="text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-xl p-2.5">
                  Tersimpan di: <strong>{savedLocation}</strong>
                </div>
              )}
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onSaveVideo}
                  disabled={isSaving}
                  className="btn-3d-amber w-full py-3.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 disabled:opacity-60 text-white dark:text-[#12110f] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  {isSaving ? 'Menyimpan...' : `Simpan Video (.${downloadExt})`}
                </button>
                {canShareSaved && onShareSaved && (
                  <button
                    type="button"
                    onClick={onShareSaved}
                    className="btn-3d w-full py-2.5 px-4 rounded-xl border border-[#e5e0d6] dark:border-[#2e2c27] bg-white dark:bg-[#1b1917] text-[#171512] dark:text-[#e6e1d7] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Bagikan / Simpan ke Galeri
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2 text-xs font-medium text-[#6b655d] dark:text-[#9e988e] hover:text-[#171512] dark:hover:text-[#f5f2eb] cursor-pointer"
                >
                  Selesai &amp; Kembali
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
