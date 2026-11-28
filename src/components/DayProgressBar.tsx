import React, { useState } from 'react';
import { DAY_SEGMENTS } from '../utils/chronos';
import { DayProgressInfo, DaySegment } from '../types/chronos';

interface DayProgressBarProps {
  dayProgress: DayProgressInfo;
}

export const DayProgressBar: React.FC<DayProgressBarProps> = ({ dayProgress }) => {
  const [hoveredSegment, setHoveredSegment] = useState<DaySegment | null>(null);
  const activeSegment = hoveredSegment || dayProgress.currentSegment;

  return (
    <section
      aria-label="今日时间流逝可视化"
      className="rounded-xl bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/85 p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>今日流逝进度</span>
            <span aria-hidden="true">·</span>
            <span>当前时段：{dayProgress.currentSegment.label}</span>
          </div>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="text-2xl sm:text-3xl font-mono-tabular font-bold text-slate-900 dark:text-slate-50">
              {dayProgress.percentElapsed.toFixed(2)}%
            </span>
            <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-mono-tabular">
              已过 {dayProgress.elapsedFormatted} / 剩余 {dayProgress.remainingFormatted}
            </span>
          </div>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 sm:text-right">
          <span className="font-medium text-slate-700 dark:text-slate-200">
            {activeSegment.label}（{activeSegment.startHour.toString().padStart(2, '0')}:00 –{' '}
            {activeSegment.endHour.toString().padStart(2, '0')}:00）
          </span>
          <p className="mt-0.5 text-slate-500 dark:text-slate-400">{activeSegment.description}</p>
        </div>
      </div>

      {/* Segmented 24h Gradient Progress Track */}
      <div className="relative pt-2 pb-1">
        <div className="relative h-7 w-full rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 flex">
          {DAY_SEGMENTS.map((seg, idx) => {
            const widthPct = ((seg.endHour - seg.startHour) / 24) * 100;
            const segStartPct = (seg.startHour / 24) * 100;
            const segEndPct = (seg.endHour / 24) * 100;
            const isPast = dayProgress.percentElapsed >= segEndPct;
            const isCurrent =
              dayProgress.percentElapsed >= segStartPct && dayProgress.percentElapsed < segEndPct;

            let innerFillWidth = '0%';
            if (isPast) {
              innerFillWidth = '100%';
            } else if (isCurrent) {
              const localPct =
                ((dayProgress.percentElapsed - segStartPct) / (segEndPct - segStartPct)) * 100;
              innerFillWidth = `${Math.min(100, Math.max(0, localPct))}%`;
            }

            return (
              <div
                key={seg.id}
                style={{ width: `${widthPct}%` }}
                onMouseEnter={() => setHoveredSegment(seg)}
                onMouseLeave={() => setHoveredSegment(null)}
                className={`relative h-full cursor-pointer transition-opacity ${
                  idx < DAY_SEGMENTS.length - 1
                    ? 'border-r border-white/60 dark:border-slate-900/80'
                    : ''
                }`}
                title={`${seg.label} (${seg.startHour}:00 - ${seg.endHour}:00)`}
              >
                {/* Muted base gradient preview */}
                <div
                  className="absolute inset-0 opacity-20 dark:opacity-25"
                  style={{
                    background: `linear-gradient(90deg, ${seg.colorFrom}, ${seg.colorTo})`,
                  }}
                />
                {/* Filled elapsed gradient */}
                <div
                  className="relative h-full transition-all duration-500"
                  style={{
                    width: innerFillWidth,
                    background: `linear-gradient(90deg, ${seg.colorFrom}, ${seg.colorTo})`,
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Live current time needle */}
        <div
          className="absolute top-0 bottom-0 pointer-events-none transition-all duration-500"
          style={{ left: `calc(${Math.min(99.5, Math.max(0.5, dayProgress.percentElapsed))}% - 1px)` }}
        >
          <div className="w-0.5 h-9 bg-slate-900 dark:bg-white mx-auto" />
        </div>
      </div>

      {/* Hour & Segment Ruler */}
      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-xs">
        {DAY_SEGMENTS.map((seg, idx) => {
          const isCurrent = idx === dayProgress.currentSegmentIndex;
          return (
            <button
              key={seg.id}
              type="button"
              onMouseEnter={() => setHoveredSegment(seg)}
              onMouseLeave={() => setHoveredSegment(null)}
              onClick={() => setHoveredSegment(seg)}
              className={`text-left px-2.5 py-2 rounded-md border transition-colors ${
                isCurrent
                  ? 'border-blue-500/40 bg-blue-50/70 dark:border-sky-400/40 dark:bg-sky-950/30 text-slate-900 dark:text-slate-100'
                  : 'border-transparent hover:border-slate-200 dark:hover:border-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ background: `linear-gradient(135deg, ${seg.colorFrom}, ${seg.colorTo})` }}
                />
                <span className="font-medium truncate">{seg.label}</span>
              </div>
              <div className="mt-0.5 font-mono-tabular text-[11px] text-slate-400 dark:text-slate-500">
                {seg.startHour.toString().padStart(2, '0')}:00–{seg.endHour.toString().padStart(2, '0')}:00
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
