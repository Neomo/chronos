import React, { useState } from 'react';
import { Bell, Check, Download, FileCode2, FileSpreadsheet, FileText, Volume2 } from 'lucide-react';
import {
  CalendarMetrics,
  ChimeConfig,
  ChimeSoundType,
  DayProgressInfo,
  PomodoroSession,
  TaskItem,
  ZonedDateParts,
} from '../types/chronos';
import { playChimeSound } from '../utils/audioChime';
import { exportAsCSV, exportAsJSON, exportAsMarkdown } from '../utils/exportData';

interface ChimeAndExportSectionProps {
  chimeConfig: ChimeConfig;
  onUpdateChime: (next: ChimeConfig) => void;
  activeTimeZone: string;
  timeParts: ZonedDateParts;
  calendarMetrics: CalendarMetrics;
  dayProgress: DayProgressInfo;
  tasks: TaskItem[];
  pomodoroSessions: PomodoroSession[];
}

const SOUND_OPTIONS: { id: ChimeSoundType; label: string; desc: string }[] = [
  { id: 'off', label: '关闭报时', desc: '保持完全静音' },
  { id: 'bell', label: '钟楼谐音', desc: '经典四音阶大钟和弦' },
  { id: 'bowl', label: '禅意钵音', desc: '432Hz 温润泛音共振' },
  { id: 'minimal', label: '极简双音', desc: '轻柔清脆提示音' },
];

export const ChimeAndExportSection: React.FC<ChimeAndExportSectionProps> = ({
  chimeConfig,
  onUpdateChime,
  activeTimeZone,
  timeParts,
  calendarMetrics,
  dayProgress,
  tasks,
  pomodoroSessions,
}) => {
  const [exportedType, setExportedType] = useState<string | null>(null);

  const handleExport = (type: 'json' | 'csv' | 'md') => {
    const payload = {
      exportedAt: new Date().toISOString(),
      activeTimeZone,
      currentLocalTime: timeParts,
      calendarMetrics,
      dayProgress,
      tasks,
      pomodoroSessions,
    };

    if (type === 'json') exportAsJSON(payload);
    if (type === 'csv') exportAsCSV(payload);
    if (type === 'md') exportAsMarkdown(payload);

    setExportedType(type);
    window.setTimeout(() => setExportedType(null), 2400);
  };

  return (
    <div id="archive" className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
      {/* Hourly Chime Configuration */}
      <section
        aria-label="整点报时音效设置"
        className="rounded-xl bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/85 p-5 sm:p-6 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                整点报时音效配置
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Web Audio 实时合成声学钟鸣，无外部音频依赖，准点触发节律提醒。
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                playChimeSound(
                  chimeConfig.sound === 'off' ? 'minimal' : chimeConfig.sound,
                  chimeConfig.volume
                )
              }
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>试听音效</span>
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {SOUND_OPTIONS.map((opt) => {
              const active = chimeConfig.sound === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onUpdateChime({ ...chimeConfig, sound: opt.id });
                    if (opt.id !== 'off') {
                      playChimeSound(opt.id, chimeConfig.volume);
                    }
                  }}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    active
                      ? 'border-blue-600 bg-blue-50/70 dark:border-sky-400 dark:bg-sky-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {opt.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {opt.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <label className="flex items-center gap-3 flex-1">
            <Volume2 className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
              音量 {Math.round(chimeConfig.volume * 100)}%
            </span>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={chimeConfig.volume}
              onChange={(e) =>
                onUpdateChime({ ...chimeConfig, volume: Number(e.target.value) })
              }
              className="w-full max-w-[160px] accent-blue-600 dark:accent-sky-400 cursor-pointer"
            />
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={chimeConfig.quietHoursEnabled}
              onChange={(e) =>
                onUpdateChime({ ...chimeConfig, quietHoursEnabled: e.target.checked })
              }
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>夜间免打扰 (22:00 – 07:00)</span>
          </label>
        </div>
      </section>

      {/* Local Time Trajectory Data Export */}
      <section
        aria-label="时间轨迹本地归档导出"
        className="rounded-xl bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/85 p-5 sm:p-6 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                时间轨迹本地归档导出
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                将当日时空快照、任务完成明细与番茄钟专注统计导出至本地，便于复盘归档。
              </p>
            </div>
            <Download className="w-4 h-4 text-slate-400 shrink-0" />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 text-center py-3 px-2 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/60 dark:border-slate-800">
            <div>
              <div className="font-mono-tabular text-lg font-bold text-slate-900 dark:text-slate-50">
                {tasks.length}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">当日任务项</div>
            </div>
            <div className="border-x border-slate-200/80 dark:border-slate-800">
              <div className="font-mono-tabular text-lg font-bold text-slate-900 dark:text-slate-50">
                {pomodoroSessions.filter((s) => s.mode === 'focus').length}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">专注番茄轮次</div>
            </div>
            <div>
              <div className="font-mono-tabular text-lg font-bold text-slate-900 dark:text-slate-50">
                {dayProgress.percentElapsed.toFixed(0)}%
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">日流逝进度</div>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => handleExport('json')}
            className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap"
          >
            {exportedType === 'json' ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <FileCode2 className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            )}
            <span>{exportedType === 'json' ? '已下载 JSON' : 'JSON 完整档案'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap"
          >
            {exportedType === 'csv' ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            )}
            <span>{exportedType === 'csv' ? '已下载 CSV' : 'CSV 分析表格'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('md')}
            className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap"
          >
            {exportedType === 'md' ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            )}
            <span>{exportedType === 'md' ? '已下载日报' : 'Markdown 日报'}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
