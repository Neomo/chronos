import React, { useMemo, useState } from 'react';
import { Check, Play, Plus, Trash2 } from 'lucide-react';
import { TaskCategory, TaskItem } from '../types/chronos';

interface TaskTrackerProps {
  tasks: TaskItem[];
  activeFocusTaskId: string | null;
  onAddTask: (task: Omit<TaskItem, 'id' | 'completed' | 'createdAt'>) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onSelectForPomodoro: (task: TaskItem) => void;
}

const CATEGORY_META: Record<TaskCategory, { label: string; dotColor: string }> = {
  'deep-work': { label: '深度工作', dotColor: 'bg-blue-600 dark:bg-sky-400' },
  meeting: { label: '会议沟通', dotColor: 'bg-amber-500' },
  learning: { label: '学习成长', dotColor: 'bg-emerald-600 dark:bg-emerald-400' },
  life: { label: '生活日程', dotColor: 'bg-slate-400' },
};

export const TaskTracker: React.FC<TaskTrackerProps> = ({
  tasks,
  activeFocusTaskId,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onSelectForPomodoro,
}) => {
  const [filter, setFilter] = useState<'all' | TaskCategory>('all');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('deep-work');
  const [plannedMinutes, setPlannedMinutes] = useState(45);
  const [scheduledTime, setScheduledTime] = useState('10:00');

  const stats = useMemo(() => {
    const total = tasks.length;
    const completedCount = tasks.filter((t) => t.completed).length;
    const totalMinutes = tasks.reduce((acc, t) => acc + t.plannedMinutes, 0);
    const completedMinutes = tasks
      .filter((t) => t.completed)
      .reduce((acc, t) => acc + t.plannedMinutes, 0);

    const completionRate = total === 0 ? 0 : Math.round((completedCount / total) * 100);
    const timeCompletionRate =
      totalMinutes === 0 ? 0 : Math.round((completedMinutes / totalMinutes) * 100);

    return {
      total,
      completedCount,
      totalMinutes,
      completedMinutes,
      completionRate,
      timeCompletionRate,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const list = filter === 'all' ? tasks : tasks.filter((t) => t.category === filter);
    return [...list].sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
  }, [tasks, filter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddTask({
      title: trimmed,
      category,
      plannedMinutes: Math.max(5, Math.min(480, plannedMinutes)),
      scheduledTime,
    });
    setTitle('');
  };

  return (
    <section
      aria-label="当日任务进度可视化"
      className="rounded-xl bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/85 p-5 sm:p-6 flex flex-col justify-between"
    >
      <div>
        {/* Header & Progress Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              当日任务与时间块进度
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
              已完成 {stats.completedCount} / {stats.total} 项 · 累计{' '}
              {stats.completedMinutes} / {stats.totalMinutes} 分钟
            </p>
          </div>
          <div className="text-left sm:text-right">
            <span className="text-2xl font-mono-tabular font-bold text-blue-600 dark:text-sky-400">
              {stats.timeCompletionRate}%
            </span>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">工时完成率</p>
          </div>
        </div>

        {/* Dual Progress Bar */}
        <div className="py-4">
          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
            <div
              className="h-full bg-blue-600 dark:bg-sky-400 transition-all duration-300"
              style={{ width: `${stats.timeCompletionRate}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>任务达成率：{stats.completionRate}%</span>
            <span>剩余待规划/执行：{Math.max(0, stats.totalMinutes - stats.completedMinutes)} 分钟</span>
          </div>
        </div>

        {/* Segmented Filter */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 mb-4">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filter === 'all'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            全部 ({tasks.length})
          </button>
          {(Object.keys(CATEGORY_META) as TaskCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === cat
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {CATEGORY_META[cat].label}
            </button>
          ))}
        </div>

        {/* Add Task Form */}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-4">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="输入今日时间块任务，例如：核心架构评审..."
            className="sm:col-span-5 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as TaskCategory)}
            aria-label="任务分类"
            className="sm:col-span-2 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          >
            {(Object.keys(CATEGORY_META) as TaskCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_META[cat].label}
              </option>
            ))}
          </select>
          <input
            type="time"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
            aria-label="计划时段"
            className="sm:col-span-2 px-2.5 py-2 text-xs font-mono-tabular rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <input
            type="number"
            min={5}
            max={480}
            step={5}
            value={plannedMinutes}
            onChange={(e) => setPlannedMinutes(Number(e.target.value))}
            aria-label="预计时长(分钟)"
            className="sm:col-span-1 px-2 py-2 text-xs font-mono-tabular rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="sm:col-span-2 flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>添加</span>
          </button>
        </form>

        {/* Task List */}
        {filteredTasks.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
            <p className="text-sm text-slate-500 dark:text-slate-400">当前分类下暂无任务日程</p>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              在上方输入框添加时间块，开启高效专注节奏。
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[340px] overflow-y-auto pr-1">
            {filteredTasks.map((task) => {
              const isLinked = activeFocusTaskId === task.id;
              return (
                <div
                  key={task.id}
                  className={`py-3 flex items-center justify-between gap-3 transition-colors ${
                    isLinked ? 'bg-blue-50/50 dark:bg-sky-950/20 -mx-2 px-2 rounded-lg' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      aria-label={task.completed ? `取消完成 ${task.title}` : `标记完成 ${task.title}`}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        task.completed
                          ? 'bg-blue-600 border-blue-600 dark:bg-sky-500 dark:border-sky-500 text-white dark:text-slate-950'
                          : 'border-slate-300 dark:border-slate-600 hover:border-blue-500 dark:hover:border-sky-400'
                      }`}
                    >
                      {task.completed && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium truncate ${
                          task.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                        <span>{task.scheduledTime}</span>
                        <span aria-hidden="true">·</span>
                        <span>{CATEGORY_META[task.category].label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{task.plannedMinutes} 分钟</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!task.completed && (
                      <button
                        type="button"
                        onClick={() => onSelectForPomodoro(task)}
                        title="绑定到番茄钟开始专注"
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                          isLinked
                            ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Play className="w-3 h-3" />
                        <span>{isLinked ? '专注中' : '专注'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`删除 ${task.title}`}
                      className="p-2 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
