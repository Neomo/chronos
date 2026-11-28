import React, { useState } from 'react';
import { Pause, Play, RotateCcw, Settings2, SkipForward } from 'lucide-react';
import { PomodoroSession, PomodoroSettings, TaskItem } from '../types/chronos';

interface PomodoroTimerProps {
  mode: 'focus' | 'short-break' | 'long-break';
  secondsLeft: number;
  isRunning: boolean;
  settings: PomodoroSettings;
  sessions: PomodoroSession[];
  linkedTask: TaskItem | null;
  onChangeMode: (mode: 'focus' | 'short-break' | 'long-break') => void;
  onToggleRun: () => void;
  onReset: () => void;
  onSkip: () => void;
  onUpdateSettings: (next: PomodoroSettings) => void;
  onUnlinkTask: () => void;
}

const MODE_INFO = {
  focus: { label: '深度专注', stroke: 'stroke-blue-600 dark:stroke-sky-400' },
  'short-break': { label: '短休片刻', stroke: 'stroke-emerald-600 dark:stroke-emerald-400' },
  'long-break': { label: '长休恢复', stroke: 'stroke-indigo-600 dark:stroke-indigo-400' },
};

export const PomodoroTimer: React.FC<PomodoroTimerProps> = ({
  mode,
  secondsLeft,
  isRunning,
  settings,
  sessions,
  linkedTask,
  onChangeMode,
  onToggleRun,
  onReset,
  onSkip,
  onUpdateSettings,
  onUnlinkTask,
}) => {
  const [showConfig, setShowConfig] = useState(false);

  const totalSeconds =
    mode === 'focus'
      ? settings.focusMinutes * 60
      : mode === 'short-break'
      ? settings.shortBreakMinutes * 60
      : settings.longBreakMinutes * 60;

  const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, 1 - secondsLeft / totalSeconds)) : 0;
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const mm = Math.floor(secondsLeft / 60)
    .toString()
    .padStart(2, '0');
  const ss = (secondsLeft % 60).toString().padStart(2, '0');

  const todayFocusSessions = sessions.filter((s) => s.mode === 'focus');
  const totalFocusMinutes = todayFocusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  return (
    <section
      aria-label="极简番茄钟"
      className="rounded-xl bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/85 p-5 sm:p-6 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">极简番茄钟</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
              今日完成 {todayFocusSessions.length} 轮 · {totalFocusMinutes} 分钟专注
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowConfig((v) => !v)}
            aria-label="配置番茄钟时长"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Settings2 className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Segmented Switch */}
        <div className="mt-4 flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
          {(['focus', 'short-break', 'long-break'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeMode(m)}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === m
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {MODE_INFO[m].label}
            </button>
          ))}
        </div>

        {/* Optional Config Panel */}
        {showConfig && (
          <div className="mt-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 grid grid-cols-3 gap-2 text-xs">
            <label className="block">
              <span className="text-slate-500 dark:text-slate-400">专注(分)</span>
              <input
                type="number"
                min={1}
                max={90}
                value={settings.focusMinutes}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    focusMinutes: Math.max(1, Number(e.target.value)),
                  })
                }
                className="mt-1 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono-tabular"
              />
            </label>
            <label className="block">
              <span className="text-slate-500 dark:text-slate-400">短休(分)</span>
              <input
                type="number"
                min={1}
                max={30}
                value={settings.shortBreakMinutes}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    shortBreakMinutes: Math.max(1, Number(e.target.value)),
                  })
                }
                className="mt-1 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono-tabular"
              />
            </label>
            <label className="block">
              <span className="text-slate-500 dark:text-slate-400">长休(分)</span>
              <input
                type="number"
                min={5}
                max={60}
                value={settings.longBreakMinutes}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    longBreakMinutes: Math.max(5, Number(e.target.value)),
                  })
                }
                className="mt-1 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono-tabular"
              />
            </label>
          </div>
        )}

        {/* Circular Timer Face */}
        <div className="my-6 flex flex-col items-center justify-center">
          <div className="relative w-48 h-48 flex items-center justify-center">
            <svg width="192" height="192" viewBox="0 0 192 192" className="-rotate-90">
              <circle
                cx="96"
                cy="96"
                r={radius}
                fill="none"
                strokeWidth="7"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              <circle
                cx="96"
                cy="96"
                r={radius}
                fill="none"
                strokeWidth="7"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                className={`${MODE_INFO[mode].stroke} transition-all duration-500`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-tabular text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                {mm}:{ss}
              </span>
              <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {MODE_INFO[mode].label}
              </span>
            </div>
          </div>

          {/* Linked Task Readout */}
          <div className="mt-3 h-6 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
            {linkedTask ? (
              <div className="flex items-center gap-2 max-w-[260px]">
                <span className="truncate text-slate-700 dark:text-slate-200">
                  当前关联：{linkedTask.title}
                </span>
                <button
                  type="button"
                  onClick={onUnlinkTask}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
                >
                  取消
                </button>
              </div>
            ) : (
              <span>自由专注模式 · 可在左侧任务栏选择关联任务</span>
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={onReset}
          aria-label="重置计时器"
          className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleRun}
          className="px-7 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span>{isRunning ? '暂停计时' : '开始专注'}</span>
        </button>

        <button
          type="button"
          onClick={onSkip}
          aria-label="跳至下一阶段"
          title="完成当前并切至下一阶段"
          className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <SkipForward className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};
