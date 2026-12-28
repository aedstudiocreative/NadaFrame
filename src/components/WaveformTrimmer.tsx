import React, { useRef, useState } from 'react';
import { Pause, Play, Repeat, RotateCcw, Scissors, Volume2 } from 'lucide-react';
import { formatTimecodePrecise } from '../engine/demoAudio';
import { AudioTrack, AudioTrimState } from '../types/studio';

interface WaveformTrimmerProps {
  track: AudioTrack;
  peaks: number[];
  trim: AudioTrimState;
  currentTime: number;
  isPlaying: boolean;
  isLoadingAudio: boolean;
  onTogglePlay: () => void;
  onSeek: (timeSec: number) => void;
  onChangeTrim: (patch: Partial<AudioTrimState>) => void;
  onResetTrim: () => void;
}

export const WaveformTrimmer: React.FC<WaveformTrimmerProps> = ({
  track,
  peaks,
  trim,
  currentTime,
  isPlaying,
  isLoadingAudio,
  onTogglePlay,
  onSeek,
  onChangeTrim,
  onResetTrim,
}) => {
  const barRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState<'start' | 'end' | 'playhead' | null>(null);

  const duration = Math.max(0.5, track.duration);
  const startPct = (trim.start / duration) * 100;
  const endPct = (trim.end / duration) * 100;
  const playPct = (Math.min(duration, Math.max(0, currentTime)) / duration) * 100;
  const clipDuration = Math.max(0, trim.end - trim.start);

  const clientXToSec = (clientX: number) => {
    const el = barRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return ratio * duration;
  };

  const handlePointerDown = (e: React.PointerEvent, target: 'start' | 'end' | 'playhead') => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(target);
    const sec = clientXToSec(e.clientX);
    if (target === 'playhead') {
      onSeek(Math.min(trim.end, Math.max(trim.start, sec)));
    } else if (target === 'start') {
      onChangeTrim({ start: Math.min(trim.end - 1, Math.max(0, sec)) });
    } else {
      onChangeTrim({ end: Math.max(trim.start + 1, Math.min(duration, sec)) });
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const sec = clientXToSec(e.clientX);
    if (dragging === 'start') {
      const next = Math.min(trim.end - 1, Math.max(0, sec));
      onChangeTrim({ start: next });
      if (currentTime < next) onSeek(next);
    } else if (dragging === 'end') {
      const next = Math.max(trim.start + 1, Math.min(duration, sec));
      onChangeTrim({ end: next });
      if (currentTime > next) onSeek(trim.start);
    } else {
      onSeek(Math.min(trim.end, Math.max(trim.start, sec)));
    }
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  return (
    <div className="surface-3d-inset rounded-xl border border-[#e5e0d6] dark:border-[#2a2824] bg-[#faf8f4] dark:bg-[#12110f] p-3.5 space-y-3 transition-colors">
      {/* Transport + Track info */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={isLoadingAudio}
            className="btn-3d-amber w-10 h-10 rounded-full bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 disabled:opacity-50 text-white dark:text-[#12110f] flex items-center justify-center cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            aria-label={isPlaying ? 'Jeda musik' : 'Putar musik'}
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={() => onSeek(trim.start)}
            className="w-9 h-9 rounded-lg text-[#6b655d] dark:text-[#9e988e] hover:text-[#171512] dark:hover:text-[#f5f2eb] hover:bg-[#ebe6dc] dark:hover:bg-[#23211d] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Ulangi dari awal potongan"
            aria-label="Kembali ke awal potongan"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onChangeTrim({ loop: !trim.loop })}
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              trim.loop
                ? 'text-amber-700 dark:text-amber-400 bg-amber-600/12 dark:bg-amber-500/18'
                : 'text-[#6b655d] dark:text-[#9e988e] hover:text-[#171512] dark:hover:text-[#f5f2eb] hover:bg-[#ebe6dc] dark:hover:bg-[#23211d]'
            }`}
            title="Putar berulang"
            aria-label="Toggle loop"
          >
            <Repeat className="w-4 h-4" />
          </button>

          <div className="min-w-0 pl-1">
            <div className="text-sm font-semibold text-[#171512] dark:text-[#f5f2eb] truncate max-w-[160px] sm:max-w-[220px]">
              {track.name}
            </div>
            <div className="text-xs text-[#6b655d] dark:text-[#9e988e] truncate max-w-[160px] sm:max-w-[220px]">
              {track.artist}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetTrim}
          className="text-xs font-medium text-[#6b655d] dark:text-[#9e988e] hover:text-[#171512] dark:hover:text-[#f5f2eb] underline underline-offset-2 cursor-pointer whitespace-nowrap"
        >
          Reset Potong
        </button>
      </div>

      {/* Interactive Waveform Timeline */}
      <div
        ref={barRef}
        onPointerDown={(e) => handlePointerDown(e, 'playhead')}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="surface-3d-inset relative h-16 rounded-xl bg-white dark:bg-[#1a1816] border border-[#e5e0d6] dark:border-[#2a2824] select-none touch-none overflow-hidden cursor-pointer"
      >
        {/* Bars */}
        <div className="absolute inset-0 flex items-center gap-[2px] px-2">
          {peaks.map((peak, i) => {
            const pct = (i / peaks.length) * 100;
            const inRange = pct >= startPct && pct <= endPct;
            const passed = inRange && pct <= playPct;
            return (
              <div
                key={i}
                className={`flex-1 rounded-full transition-colors duration-75 ${
                  passed
                    ? 'bg-amber-600 dark:bg-amber-400'
                    : inRange
                    ? 'bg-[#b7afa1] dark:bg-[#666058]'
                    : 'bg-[#e6e1d7] dark:bg-[#2a2824]'
                }`}
                style={{
                  height: `${Math.max(14, peak * 82)}%`,
                }}
              />
            );
          })}
        </div>

        {/* Dimmed outside selection */}
        <div
          className="absolute top-0 bottom-0 left-0 bg-[#171512]/12 dark:bg-black/45 pointer-events-none"
          style={{ width: `${startPct}%` }}
        />
        <div
          className="absolute top-0 bottom-0 right-0 bg-[#171512]/12 dark:bg-black/45 pointer-events-none"
          style={{ width: `${100 - endPct}%` }}
        />

        {/* Selected Trim Frame */}
        <div
          className="absolute top-0 bottom-0 border-y-2 border-amber-600 dark:border-amber-500 pointer-events-none"
          style={{ left: `${startPct}%`, width: `${Math.max(0, endPct - startPct)}%` }}
        >
          {trim.fadeIn > 0.05 && (
            <div
              className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-amber-500/25 to-transparent"
              style={{
                width: `${Math.min(50, (trim.fadeIn / Math.max(0.5, clipDuration)) * 100)}%`,
              }}
            />
          )}
          {trim.fadeOut > 0.05 && (
            <div
              className="absolute top-0 bottom-0 right-0 bg-gradient-to-l from-amber-500/25 to-transparent"
              style={{
                width: `${Math.min(50, (trim.fadeOut / Math.max(0.5, clipDuration)) * 100)}%`,
              }}
            />
          )}
        </div>

        {/* Touch-friendly Start Handle */}
        <div
          onPointerDown={(e) => handlePointerDown(e, 'start')}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="absolute top-0 bottom-0 w-4 -ml-2 bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 cursor-ew-resize flex items-center justify-center z-10 rounded-r-md shadow"
          style={{ left: `${startPct}%` }}
          title="Geser awal potongan"
        >
          <div className="w-0.5 h-6 bg-white dark:bg-[#12110f] rounded-full" />
        </div>

        {/* Touch-friendly End Handle */}
        <div
          onPointerDown={(e) => handlePointerDown(e, 'end')}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="absolute top-0 bottom-0 w-4 -ml-2 bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 cursor-ew-resize flex items-center justify-center z-10 rounded-l-md shadow"
          style={{ left: `${endPct}%` }}
          title="Geser akhir potongan"
        >
          <div className="w-0.5 h-6 bg-white dark:bg-[#12110f] rounded-full" />
        </div>

        {/* Playhead */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-[#171512] dark:bg-[#f5f2eb] pointer-events-none z-20"
          style={{ left: `${playPct}%` }}
        >
          <div className="w-2.5 h-2.5 -ml-[4px] bg-[#171512] dark:bg-[#f5f2eb] rounded-full shadow" />
        </div>
      </div>

      {/* Compact Timecodes & Precision Trim Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6b655d] dark:text-[#9e988e]">
        <div className="flex items-center gap-1.5 font-mono tabular-nums">
          <Scissors className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>{formatTimecodePrecise(trim.start)}</span>
          <span className="opacity-50">–</span>
          <span>{formatTimecodePrecise(trim.end)}</span>
          <span className="opacity-50">·</span>
          <span className="font-semibold text-[#171512] dark:text-[#f5f2eb]">
            {formatTimecodePrecise(clipDuration / Math.max(0.5, trim.playbackRate || 1))}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const next = Math.min(trim.end - 0.5, Math.max(0, currentTime));
              onChangeTrim({ start: next });
            }}
            className="btn-3d px-2.5 py-1 rounded-md border border-[#e5e0d6] dark:border-[#2e2c27] bg-white dark:bg-[#1a1816] hover:border-amber-600 dark:hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-400 text-[11px] font-medium text-[#171512] dark:text-[#e6e1d7] cursor-pointer"
          >
            Set Awal
          </button>
          <button
            type="button"
            onClick={() => {
              const next = Math.max(trim.start + 0.5, Math.min(duration, currentTime));
              onChangeTrim({ end: next });
            }}
            className="btn-3d px-2.5 py-1 rounded-md border border-[#e5e0d6] dark:border-[#2e2c27] bg-white dark:bg-[#1a1816] hover:border-amber-600 dark:hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-400 text-[11px] font-medium text-[#171512] dark:text-[#e6e1d7] cursor-pointer"
          >
            Set Akhir
          </button>
        </div>
      </div>

      {/* Volume row */}
      <div className="flex items-center gap-2 pt-1">
        <Volume2 className="w-3.5 h-3.5 text-[#6b655d] dark:text-[#9e988e] shrink-0" />
        <input
          type="range"
          min={0}
          max={1.5}
          step={0.05}
          value={trim.volume}
          onChange={(e) => onChangeTrim({ volume: parseFloat(e.target.value) })}
          className="studio-slider"
          aria-label="Volume musik"
        />
        <span className="font-mono tabular-nums text-[11px] text-[#6b655d] dark:text-[#9e988e] w-9 text-right shrink-0">
          {Math.round(trim.volume * 100)}%
        </span>
      </div>
    </div>
  );
};
