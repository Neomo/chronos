import React from 'react';
import { PictureInPicture2, X } from 'lucide-react';
import { DayProgressInfo, ZonedDateParts } from '../types/chronos';

interface DesktopWidgetOverlayProps {
  visible: boolean;
  onClose: () => void;
  onPopOutPiP: () => void;
  timeParts: ZonedDateParts;
  cityLabel: string;
  dayProgress: DayProgressInfo;
  pomodoroLabel: string;
  nextTaskTitle: string;
}

export const DesktopWidgetOverlay: React.FC<DesktopWidgetOverlayProps> = ({
  visible,
  onClose,
  onPopOutPiP,
  timeParts,
  cityLabel,
  dayProgress,
  pomodoroLabel,
  nextTaskTitle,
}) => {
  if (!visible) return null;

  return (
    <aside
      aria-label="桌面核心指标迷你小组件"
      className="fixed bottom-5 right-5 z-40 w-80 rounded-xl bg-white/95 dark:bg-[#131A26]/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 shadow-lg p-4 transition-all"
    >
      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="truncate font-medium text-slate-700 dark:text-slate-200">
          {cityLabel} · {timeParts.offsetLabel}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onPopOutPiP}
            title="弹出独立系统级画中画桌面小窗"
            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          >
            <PictureInPicture2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭迷你小组件"
            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2 flex items-baseline justify-between">
        <span className="font-mono-tabular text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          {timeParts.formattedTime}
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">{timeParts.weekdayZh}</span>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 mb-1">
          <span>今日流逝 {dayProgress.percentElapsed.toFixed(1)}%</span>
          <span className="text-blue-600 dark:text-sky-400 font-medium">{pomodoroLabel}</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-blue-600 dark:bg-sky-400 transition-all duration-500"
            style={{ width: `${dayProgress.percentElapsed}%` }}
          />
        </div>
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 truncate">
        下一待办：{nextTaskTitle}
      </div>
    </aside>
  );
};
