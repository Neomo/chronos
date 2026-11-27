import React, { useEffect } from 'react';
import { Minimize2, Moon, Sun } from 'lucide-react';
import { CalendarMetrics, ClockStyle, DayProgressInfo, ZonedDateParts } from '../types/chronos';
import { ClockFaces } from './ClockFaces';

interface FullscreenClockProps {
  isOpen: boolean;
  onClose: () => void;
  clockStyle: ClockStyle;
  onChangeStyle: (style: ClockStyle) => void;
  timeParts: ZonedDateParts;
  calendarMetrics: CalendarMetrics;
  dayProgress: DayProgressInfo;
  cityLabel: string;
  isDark: boolean;
  onToggleTheme: () => void;
  pomodoroLabel: string;
}

const STYLE_LABELS: { id: ClockStyle; label: string }[] = [
  { id: 'flip', label: '翻页时钟' },
  { id: 'digital', label: '极简数字' },
  { id: 'analog', label: '精密指针' },
  { id: 'orbital', label: '环形弧光' },
];

export const FullscreenClock: React.FC<FullscreenClockProps> = ({
  isOpen,
  onClose,
  clockStyle,
  onChangeStyle,
  timeParts,
  calendarMetrics,
  dayProgress,
  cityLabel,
  isDark,
  onToggleTheme,
  pomodoroLabel,
}) => {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    // Attempt native browser Fullscreen API safely
    const docEl = document.documentElement;
    if (docEl.requestFullscreen && !document.fullscreenElement) {
      docEl.requestFullscreen().catch(() => {
        // Fallback to pure viewport overlay seamlessly
      });
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="沉浸式全屏时钟"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-slate-50 dark:bg-[#070A10] text-slate-900 dark:text-slate-100 p-6 sm:p-10 transition-colors"
    >
      {/* Top minimal controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
          <span className="font-medium text-slate-800 dark:text-slate-200">{cityLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{timeParts.offsetLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{calendarMetrics.chineseZodiac.lunarDateText}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            {STYLE_LABELS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeStyle(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  clockStyle === item.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? '切换到浅色模式' : '切换到深色模式'}
            className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>退出全屏 (ESC)</span>
          </button>
        </div>
      </div>

      {/* Center Giant Clock Display */}
      <div className="flex-1 flex flex-col items-center justify-center py-8">
        <ClockFaces style={clockStyle} timeParts={timeParts} fullscreen />

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
          <span>{timeParts.formattedDate}</span>
          <span aria-hidden="true">·</span>
          <span>{calendarMetrics.weekdayZh}</span>
          <span aria-hidden="true">·</span>
          <span>
            {calendarMetrics.chineseZodiac.stemBranch}（属{calendarMetrics.chineseZodiac.animal}）
          </span>
          <span aria-hidden="true">·</span>
          <span>{calendarMetrics.westernZodiac.nameZh}</span>
          <span aria-hidden="true">·</span>
          <span>
            {calendarMetrics.moonPhase.phaseNameZh} ({calendarMetrics.moonPhase.illuminationPercent}%)
          </span>
        </div>
      </div>

      {/* Bottom slim day progress & focus readout */}
      <div className="max-w-3xl w-full mx-auto">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2 font-mono-tabular">
          <span>
            今日已过 {dayProgress.percentElapsed.toFixed(2)}% · {dayProgress.currentSegment.label}
          </span>
          <span>番茄钟：{pomodoroLabel}</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-blue-600 dark:bg-sky-400 transition-all duration-500"
            style={{ width: `${dayProgress.percentElapsed}%` }}
          />
        </div>
      </div>
    </div>
  );
};
