import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LocateFixed,
  Maximize2,
  Moon,
  PanelBottomOpen,
  PictureInPicture2,
  Sun,
} from 'lucide-react';
import { ChimeAndExportSection } from './components/ChimeAndExportSection';
import { ClockFaces } from './components/ClockFaces';
import { DayProgressBar } from './components/DayProgressBar';
import { DesktopWidgetOverlay } from './components/DesktopWidgetOverlay';
import { FullscreenClock } from './components/FullscreenClock';
import { MoonPhaseSvg } from './components/MoonPhaseSvg';
import { PomodoroTimer } from './components/PomodoroTimer';
import { TaskTracker } from './components/TaskTracker';
import { TimezoneMatrix } from './components/TimezoneMatrix';
import {
  ChimeConfig,
  ClockStyle,
  GeoLocationState,
  PomodoroSession,
  PomodoroSettings,
  TaskItem,
} from './types/chronos';
import { playChimeSound, playPomodoroCompleteSound } from './utils/audioChime';
import {
  formatCityFromTimeZone,
  getBrowserTimeZone,
  getCalendarMetrics,
  getDayProgress,
  getZonedDateParts,
  WORLD_CITIES,
} from './utils/chronos';
import { closeDesktopPiPWidget, launchDesktopPiPWidget } from './utils/pipWidget';

const DEFAULT_PINNED_CITIES = ['shanghai', 'tokyo', 'london', 'newyork', 'losangeles', 'sydney'];

const INITIAL_TASKS: TaskItem[] = [
  {
    id: 't-1',
    title: '晨间日程规划与跨时区邮件同步',
    category: 'meeting',
    plannedMinutes: 30,
    scheduledTime: '08:30',
    completed: true,
    completedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  },
  {
    id: 't-2',
    title: '核心模块架构设计与关键路径评审',
    category: 'deep-work',
    plannedMinutes: 90,
    scheduledTime: '09:30',
    completed: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 't-3',
    title: '技术文献精读与周度复盘摘要',
    category: 'learning',
    plannedMinutes: 45,
    scheduledTime: '14:30',
    completed: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 't-4',
    title: '晚间有氧拉伸与无屏阅读',
    category: 'life',
    plannedMinutes: 40,
    scheduledTime: '20:30',
    completed: false,
    createdAt: new Date().toISOString(),
  },
];

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const localTimeZone = useMemo(() => getBrowserTimeZone(), []);

  // Theme state
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('chronoatlas_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('chronoatlas_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  // Active Timezone & Geolocation
  const [activeTimeZone, setActiveTimeZone] = useState<string>(() =>
    loadStorage('chronoatlas_tz', localTimeZone)
  );
  const [geoState, setGeoState] = useState<GeoLocationState>({
    status: 'auto-tz',
    cityLabel: formatCityFromTimeZone(localTimeZone),
  });

  useEffect(() => {
    localStorage.setItem('chronoatlas_tz', JSON.stringify(activeTimeZone));
  }, [activeTimeZone]);

  // Clock style & precision
  const [clockStyle, setClockStyle] = useState<ClockStyle>(() =>
    loadStorage('chronoatlas_clock_style', 'flip')
  );
  const [showMilliseconds, setShowMilliseconds] = useState<boolean>(() =>
    loadStorage('chronoatlas_show_ms', false)
  );
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    localStorage.setItem('chronoatlas_clock_style', JSON.stringify(clockStyle));
  }, [clockStyle]);

  useEffect(() => {
    localStorage.setItem('chronoatlas_show_ms', JSON.stringify(showMilliseconds));
  }, [showMilliseconds]);

  // High-resolution clock ticker
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const needsHighFreq =
      showMilliseconds || clockStyle === 'analog' || clockStyle === 'orbital';
    const intervalMs = needsHighFreq ? 50 : 250;
    const id = window.setInterval(() => {
      setNow(new Date());
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [showMilliseconds, clockStyle]);

  // Pinned Cities for comparison
  const [pinnedCityIds, setPinnedCityIds] = useState<string[]>(() => {
    const saved = loadStorage<string[]>('chronoatlas_cities', DEFAULT_PINNED_CITIES);
    // Ensure local city is included if it exists in WORLD_CITIES
    const localCity = WORLD_CITIES.find((c) => c.timeZone === localTimeZone);
    if (localCity && !saved.includes(localCity.id)) {
      return [localCity.id, ...saved];
    }
    return saved;
  });

  useEffect(() => {
    localStorage.setItem('chronoatlas_cities', JSON.stringify(pinnedCityIds));
  }, [pinnedCityIds]);

  // Hourly Chime Config & Trigger
  const [chimeConfig, setChimeConfig] = useState<ChimeConfig>(() =>
    loadStorage('chronoatlas_chime', {
      sound: 'minimal',
      volume: 0.6,
      quietHoursEnabled: true,
      quietStartHour: 22,
      quietEndHour: 7,
    })
  );
  const lastChimedHourKeyRef = useRef<string>('');

  useEffect(() => {
    localStorage.setItem('chronoatlas_chime', JSON.stringify(chimeConfig));
  }, [chimeConfig]);

  // Tasks & Pomodoro State
  const [tasks, setTasks] = useState<TaskItem[]>(() =>
    loadStorage('chronoatlas_tasks', INITIAL_TASKS)
  );
  useEffect(() => {
    localStorage.setItem('chronoatlas_tasks', JSON.stringify(tasks));
  }, [tasks]);

  const [pomodoroSettings, setPomodoroSettings] = useState<PomodoroSettings>(() =>
    loadStorage('chronoatlas_pomo_settings', {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      autoStartBreak: false,
      soundEnabled: true,
    })
  );
  useEffect(() => {
    localStorage.setItem('chronoatlas_pomo_settings', JSON.stringify(pomodoroSettings));
  }, [pomodoroSettings]);

  const [pomodoroSessions, setPomodoroSessions] = useState<PomodoroSession[]>(() =>
    loadStorage('chronoatlas_pomo_sessions', [])
  );
  useEffect(() => {
    localStorage.setItem('chronoatlas_pomo_sessions', JSON.stringify(pomodoroSessions));
  }, [pomodoroSessions]);

  const [pomoMode, setPomoMode] = useState<'focus' | 'short-break' | 'long-break'>('focus');
  const [pomoSecondsLeft, setPomoSecondsLeft] = useState<number>(
    () => pomodoroSettings.focusMinutes * 60
  );
  const [pomoRunning, setPomoRunning] = useState(false);
  const [linkedTaskId, setLinkedTaskId] = useState<string | null>(null);

  // Desktop Floating Widget & PiP state
  const [widgetVisible, setWidgetVisible] = useState(false);
  const [pipNotice, setPipNotice] = useState<string | null>(null);

  // Computed Chronological & Astronomical Data
  const timeParts = useMemo(
    () => getZonedDateParts(now, activeTimeZone),
    [now, activeTimeZone]
  );
  const calendarMetrics = useMemo(
    () => getCalendarMetrics(now, activeTimeZone),
    [now, activeTimeZone]
  );
  const dayProgress = useMemo(
    () => getDayProgress(now, activeTimeZone),
    [now, activeTimeZone]
  );

  const activeCityLabel = useMemo(() => {
    if (activeTimeZone === localTimeZone && geoState.status === 'granted') {
      return `${geoState.cityLabel} (精确定位)`;
    }
    return formatCityFromTimeZone(activeTimeZone);
  }, [activeTimeZone, localTimeZone, geoState]);

  // Trigger hourly chime on top of hour
  useEffect(() => {
    if (chimeConfig.sound === 'off') return;
    if (timeParts.minute === 0 && timeParts.second === 0) {
      const hourKey = `${timeParts.year}-${timeParts.month}-${timeParts.day}-${timeParts.hour}`;
      if (lastChimedHourKeyRef.current === hourKey) return;
      lastChimedHourKeyRef.current = hourKey;

      const isQuietHour =
        chimeConfig.quietHoursEnabled &&
        (timeParts.hour >= chimeConfig.quietStartHour ||
          timeParts.hour < chimeConfig.quietEndHour);

      if (!isQuietHour) {
        playChimeSound(chimeConfig.sound, chimeConfig.volume);
      }
    }
  }, [timeParts, chimeConfig]);

  // Pomodoro Interval Loop
  const completeCurrentPomodoro = (skipped = false) => {
    setPomoRunning(false);
    const linked = tasks.find((t) => t.id === linkedTaskId) || null;
    if (!skipped) {
      const duration =
        pomoMode === 'focus'
          ? pomodoroSettings.focusMinutes
          : pomoMode === 'short-break'
          ? pomodoroSettings.shortBreakMinutes
          : pomodoroSettings.longBreakMinutes;

      setPomodoroSessions((prev) => [
        {
          id: `p-${Date.now()}`,
          mode: pomoMode,
          durationMinutes: duration,
          taskTitle: linked?.title,
          completedAt: new Date().toISOString(),
        },
        ...prev,
      ]);

      if (pomodoroSettings.soundEnabled) {
        playPomodoroCompleteSound(chimeConfig.volume);
      }
    }

    const nextMode = pomoMode === 'focus' ? 'short-break' : 'focus';
    setPomoMode(nextMode);
    setPomoSecondsLeft(
      nextMode === 'focus'
        ? pomodoroSettings.focusMinutes * 60
        : pomodoroSettings.shortBreakMinutes * 60
    );
  };

  const completePomodoroRef = useRef(completeCurrentPomodoro);
  completePomodoroRef.current = completeCurrentPomodoro;

  useEffect(() => {
    if (!pomoRunning) return;
    const id = window.setInterval(() => {
      setPomoSecondsLeft((prev) => {
        if (prev <= 1) {
          completePomodoroRef.current(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomoRunning]);

  // Geolocation Handler
  const handleRequestGeolocation = () => {
    if (!navigator.geolocation) {
      setGeoState((prev) => ({ ...prev, status: 'denied' }));
      return;
    }
    setGeoState((prev) => ({ ...prev, status: 'locating' }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setActiveTimeZone(localTimeZone);
        setGeoState({
          status: 'granted',
          cityLabel: formatCityFromTimeZone(localTimeZone),
          coordinates: {
            lat: Number(pos.coords.latitude.toFixed(4)),
            lng: Number(pos.coords.longitude.toFixed(4)),
          },
        });
      },
      () => {
        setGeoState((prev) => ({ ...prev, status: 'denied' }));
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // PiP Snapshot Reference for live OS Floating Desktop Widget
  const nextPendingTask = useMemo(
    () => tasks.find((t) => !t.completed)?.title || '今日所有规划任务已完成',
    [tasks]
  );

  const pomoFormattedLabel = useMemo(() => {
    const m = Math.floor(pomoSecondsLeft / 60)
      .toString()
      .padStart(2, '0');
    const s = (pomoSecondsLeft % 60).toString().padStart(2, '0');
    const tag = pomoMode === 'focus' ? '专注' : '休息';
    return `${tag} ${m}:${s}`;
  }, [pomoSecondsLeft, pomoMode]);

  const latestSnapshotRef = useRef({
    timeParts,
    cityLabel: activeCityLabel,
    dayProgress,
    pomodoroText: pomoFormattedLabel,
    nextTaskText: nextPendingTask,
    isDark,
  });

  latestSnapshotRef.current = {
    timeParts,
    cityLabel: activeCityLabel,
    dayProgress,
    pomodoroText: pomoFormattedLabel,
    nextTaskText: nextPendingTask,
    isDark,
  };

  const handleLaunchPiP = async () => {
    const res = await launchDesktopPiPWidget(() => latestSnapshotRef.current);
    if (res === 'unsupported') {
      setWidgetVisible(true);
      setPipNotice('当前预览容器限制系统级画中画，已为您开启右下角悬浮桌面小组件。');
      window.setTimeout(() => setPipNotice(null), 4000);
    } else {
      setPipNotice('已弹出独立置顶桌面小组件窗口。');
      window.setTimeout(() => setPipNotice(null), 3000);
    }
  };

  useEffect(() => {
    return () => {
      closeDesktopPiPWidget();
    };
  }, []);

  // Task Handlers
  const handleAddTask = (newTask: Omit<TaskItem, 'id' | 'completed' | 'createdAt'>) => {
    setTasks((prev) => [
      ...prev,
      {
        ...newTask,
        id: `t-${Date.now()}`,
        completed: false,
        createdAt: new Date().toISOString(),
      },
    ]);
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : undefined,
            }
          : t
      )
    );
  };

  const handleDeleteTask = (id: string) => {
    if (linkedTaskId === id) setLinkedTaskId(null);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleSelectTaskForPomodoro = (task: TaskItem) => {
    setLinkedTaskId(task.id);
    setPomoMode('focus');
    setPomoSecondsLeft(pomodoroSettings.focusMinutes * 60);
    setPomoRunning(true);
  };

  const linkedTask = useMemo(
    () => tasks.find((t) => t.id === linkedTaskId) || null,
    [tasks, linkedTaskId]
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-slate-50/90 dark:bg-[#0B0F17]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#overview"
            className="font-display text-lg font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0"
          >
            时序纪 ChronoAtlas
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="主导航"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            <a
              href="#overview"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              时空总览
            </a>
            <a
              href="#timezones"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              多时区对比
            </a>
            <a
              href="#productivity"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              任务与番茄钟
            </a>
            <a
              href="#archive"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              报时与归档
            </a>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>全屏沉浸时钟</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Workspace Toolbar (Mode toggles, Geolocation, Clock Style, Widget, Theme) */}
        <div
          id="overview"
          className="flex flex-wrap items-center justify-between gap-3 pb-2"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={handleRequestGeolocation}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] hover:border-blue-500 dark:hover:border-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              <LocateFixed className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              <span>
                {geoState.status === 'locating'
                  ? '正在获取精确位置...'
                  : geoState.status === 'granted' && geoState.coordinates
                  ? `${activeCityLabel} · ${geoState.coordinates.lat}°, ${geoState.coordinates.lng}°`
                  : `校准地理位置 (${formatCityFromTimeZone(localTimeZone)})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowMilliseconds((v) => !v)}
              className={`px-3 py-1.5 rounded-lg border text-xs transition-colors whitespace-nowrap shrink-0 ${
                showMilliseconds
                  ? 'border-blue-600/50 bg-blue-50/70 text-blue-700 dark:border-sky-400/50 dark:bg-sky-950/30 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] text-slate-600 dark:text-slate-400'
              }`}
            >
              毫秒精度：{showMilliseconds ? '开启' : '关闭'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Clock Style Segmented Selector */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
              {(
                [
                  { id: 'flip', label: '翻页' },
                  { id: 'digital', label: '数字' },
                  { id: 'analog', label: '指针' },
                  { id: 'orbital', label: '环形' },
                ] as { id: ClockStyle; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setClockStyle(item.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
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
              onClick={() => setWidgetVisible((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                widgetVisible
                  ? 'border-blue-600/50 bg-blue-50/70 text-blue-700 dark:border-sky-400/50 dark:bg-sky-950/30 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <PanelBottomOpen className="w-3.5 h-3.5" />
              <span>悬浮小组件</span>
            </button>

            <button
              type="button"
              onClick={handleLaunchPiP}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              title="弹出独立系统级画中画桌面小窗"
            >
              <PictureInPicture2 className="w-3.5 h-3.5" />
              <span>桌面小窗</span>
            </button>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? '切换到浅色模式' : '切换到深色模式'}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A26] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? '浅色' : '深色'}</span>
            </button>
          </div>
        </div>

        {pipNotice && (
          <div className="px-4 py-2.5 rounded-lg bg-blue-50 dark:bg-sky-950/40 border border-blue-200 dark:border-sky-800 text-xs text-blue-800 dark:text-sky-200">
            {pipNotice}
          </div>
        )}

        {/* Primary Chronology Hero & Astronomical Matrix */}
        <section
          aria-label="当前位置精确时间与天文历法指标"
          className="rounded-xl bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800/90 p-6 sm:p-8"
        >
          {/* Clock Hero Row */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 pb-8 border-b border-slate-200/80 dark:border-slate-800/80">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {activeCityLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{activeTimeZone}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{timeParts.offsetLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{timeParts.timeZoneShort}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-950 dark:text-white text-balance">
                {timeParts.formattedDate} · {calendarMetrics.weekdayZh}
              </h1>

              <p className="text-sm text-slate-500 dark:text-slate-400">
                农历 {calendarMetrics.chineseZodiac.stemBranch}
                {calendarMetrics.chineseZodiac.lunarDateText} ·{' '}
                {calendarMetrics.westernZodiac.nameZh} ({calendarMetrics.westernZodiac.symbol}) ·{' '}
                {calendarMetrics.moonPhase.phaseNameZh}
              </p>
            </div>

            <div className="flex justify-center lg:justify-end">
              <ClockFaces
                style={clockStyle}
                timeParts={timeParts}
                showMilliseconds={showMilliseconds}
              />
            </div>
          </div>

          {/* 8-Cell Precision Calendar & Astronomical Matrix (No Pills, Single-Level Hairline Grid) */}
          <div className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-6">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">当天星期与月份</div>
              <div className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-50">
                {calendarMetrics.weekdayZh} · {calendarMetrics.monthZh}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                {calendarMetrics.year} 年第 {calendarMetrics.monthNumber} 月 {calendarMetrics.dayNumber} 日
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">年度周次进度</div>
              <div className="mt-1 text-lg font-semibold font-mono-tabular text-slate-900 dark:text-slate-50">
                第 {calendarMetrics.isoWeek} 周
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                全年共 {calendarMetrics.totalWeeksInYear} 周 (ISO-8601)
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">当年已过天数</div>
              <div className="mt-1 text-lg font-semibold font-mono-tabular text-slate-900 dark:text-slate-50">
                第 {calendarMetrics.dayOfYear} 天
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                共 {calendarMetrics.totalDaysInYear} 天 · 已过 {calendarMetrics.yearProgressPercent}% · 余{' '}
                {calendarMetrics.remainingDaysInYear} 天
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">当前时区基准</div>
              <div className="mt-1 text-lg font-semibold font-mono-tabular text-slate-900 dark:text-slate-50">
                {timeParts.offsetLabel}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                {activeTimeZone}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">当年生肖属性</div>
              <div className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-50">
                生肖{calendarMetrics.chineseZodiac.animal} · {calendarMetrics.chineseZodiac.stemBranch}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                五行属{calendarMetrics.chineseZodiac.element} · {calendarMetrics.chineseZodiac.lunarDateText}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">当前日期星座</div>
              <div className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-50">
                {calendarMetrics.westernZodiac.nameZh} {calendarMetrics.westernZodiac.symbol}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                {calendarMetrics.westernZodiac.element}星座 · {calendarMetrics.westernZodiac.dateRange}
              </div>
            </div>

            <div className="col-span-2 flex items-center gap-4">
              <MoonPhaseSvg moonPhase={calendarMetrics.moonPhase} size={46} />
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">当前天文月相</div>
                <div className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-50">
                  {calendarMetrics.moonPhase.phaseNameZh} · 光照度{' '}
                  <span className="font-mono-tabular">
                    {calendarMetrics.moonPhase.illuminationPercent}%
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                  月龄 {calendarMetrics.moonPhase.ageDays} 天 ·{' '}
                  {calendarMetrics.moonPhase.isWaxing ? '渐盈周期' : '渐亏周期'}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Segmented 24-Hour Day Progress Visualization */}
        <DayProgressBar dayProgress={dayProgress} />

        {/* Multi-Timezone Switcher & Intra-Day Hour Difference Matrix */}
        <TimezoneMatrix
          now={now}
          activeTimeZone={activeTimeZone}
          localTimeZone={localTimeZone}
          pinnedCityIds={pinnedCityIds}
          onSwitchTimeZone={(tz) => setActiveTimeZone(tz)}
          onAddCity={(cityId) => setPinnedCityIds((prev) => [...prev, cityId])}
          onRemoveCity={(cityId) =>
            setPinnedCityIds((prev) => prev.filter((id) => id !== cityId))
          }
        />

        {/* Daily Task Progress & Minimalist Pomodoro Timer */}
        <div id="productivity" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 flex flex-col">
            <div className="flex-1 flex flex-col [&>section]:flex-1">
              <TaskTracker
                tasks={tasks}
                activeFocusTaskId={linkedTaskId}
                onAddTask={handleAddTask}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
                onSelectForPomodoro={handleSelectTaskForPomodoro}
              />
            </div>
          </div>
          <div className="lg:col-span-5 flex flex-col">
            <div className="flex-1 flex flex-col [&>section]:flex-1">
              <PomodoroTimer
                mode={pomoMode}
                secondsLeft={pomoSecondsLeft}
                isRunning={pomoRunning}
                settings={pomodoroSettings}
                sessions={pomodoroSessions}
                linkedTask={linkedTask}
                onChangeMode={(nextMode) => {
                  setPomoRunning(false);
                  setPomoMode(nextMode);
                  setPomoSecondsLeft(
                    nextMode === 'focus'
                      ? pomodoroSettings.focusMinutes * 60
                      : nextMode === 'short-break'
                      ? pomodoroSettings.shortBreakMinutes * 60
                      : pomodoroSettings.longBreakMinutes * 60
                  );
                }}
                onToggleRun={() => setPomoRunning((r) => !r)}
                onReset={() => {
                  setPomoRunning(false);
                  setPomoSecondsLeft(
                    pomoMode === 'focus'
                      ? pomodoroSettings.focusMinutes * 60
                      : pomoMode === 'short-break'
                      ? pomodoroSettings.shortBreakMinutes * 60
                      : pomodoroSettings.longBreakMinutes * 60
                  );
                }}
                onSkip={() => completeCurrentPomodoro(true)}
                onUpdateSettings={(next) => {
                  setPomodoroSettings(next);
                  if (!pomoRunning) {
                    setPomoSecondsLeft(
                      pomoMode === 'focus'
                        ? next.focusMinutes * 60
                        : pomoMode === 'short-break'
                        ? next.shortBreakMinutes * 60
                        : next.longBreakMinutes * 60
                    );
                  }
                }}
                onUnlinkTask={() => setLinkedTaskId(null)}
              />
            </div>
          </div>
        </div>

        {/* Hourly Chime Configurator & Local Data Export */}
        <ChimeAndExportSection
          chimeConfig={chimeConfig}
          onUpdateChime={setChimeConfig}
          activeTimeZone={activeTimeZone}
          timeParts={timeParts}
          calendarMetrics={calendarMetrics}
          dayProgress={dayProgress}
          tasks={tasks}
          pomodoroSessions={pomodoroSessions}
        />
      </main>

      <footer className="border-t border-slate-200/80 dark:border-slate-800/80 py-6 mt-6">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>时序纪 ChronoAtlas · 个人时间管理与天文时区分析枢纽</span>
          <span>数据仅存储于本地浏览器，支持随时导出归档</span>
        </div>
      </footer>

      {/* Floating Desktop Mini-Widget */}
      <DesktopWidgetOverlay
        visible={widgetVisible}
        onClose={() => setWidgetVisible(false)}
        onPopOutPiP={handleLaunchPiP}
        timeParts={timeParts}
        cityLabel={activeCityLabel}
        dayProgress={dayProgress}
        pomodoroLabel={pomoFormattedLabel}
        nextTaskTitle={nextPendingTask}
      />

      {/* Immersive Fullscreen Clock */}
      <FullscreenClock
        isOpen={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        clockStyle={clockStyle}
        onChangeStyle={setClockStyle}
        timeParts={timeParts}
        calendarMetrics={calendarMetrics}
        dayProgress={dayProgress}
        cityLabel={activeCityLabel}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        pomodoroLabel={pomoFormattedLabel}
      />
    </div>
  );
}
