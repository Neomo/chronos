import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LocateFixed,
  Maximize2,
  Moon,
  NotebookPen,
  PanelBottomOpen,
  PictureInPicture2,
  Sparkles,
  Sun,
  SunMoon,
} from 'lucide-react';
import { AnniversariesPage } from './components/AnniversariesPage';
import { ChimeAndExportSection } from './components/ChimeAndExportSection';
import { ClockFaces } from './components/ClockFaces';
import { DaylightCard } from './components/DaylightCard';
import { DayProgressBar } from './components/DayProgressBar';
import { DesktopWidgetOverlay } from './components/DesktopWidgetOverlay';
import { FullscreenClock } from './components/FullscreenClock';
import { LocationPickerModal } from './components/LocationPickerModal';
import { LooseleafHighlighter, LooseleafTape } from './components/LooseleafDecor';
import { LooseleafStickerSvg } from './components/LooseleafStickerSvg';
import { MoonPhaseSvg } from './components/MoonPhaseSvg';
import { PomodoroTimer } from './components/PomodoroTimer';
import { TaskTracker } from './components/TaskTracker';
import { TimezoneMatrix } from './components/TimezoneMatrix';
import { WeatherAmbientBackground } from './components/WeatherAmbientBackground';
import { WeatherCard } from './components/WeatherCard';
import { WeatherPage } from './components/WeatherPage';
import {
  AnniversaryItem,
  ChimeConfig,
  ClockStyle,
  GeoLocationState,
  PomodoroSession,
  PomodoroSettings,
  TaskItem,
  ThemeMode,
  UiThemeStyle,
  WeatherConditionType,
  WeatherData,
} from './types/chronos';
import { DEFAULT_ANNIVERSARIES } from './utils/anniversary';
import { playChimeSound, playPomodoroCompleteSound } from './utils/audioChime';
import {
  formatCityFromTimeZone,
  getBrowserTimeZone,
  getCalendarMetrics,
  getDayProgress,
  getSolarDaylightInfo,
  getZonedDateParts,
  guessNearestCityFromCoords,
  WORLD_CITIES,
} from './utils/chronos';
import { closeDesktopPiPWidget, launchDesktopPiPWidget } from './utils/pipWidget';
import { fetchRealtimeWeather, getSkyAtmosphere, reverseGeocodeLocation } from './utils/weather';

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

  // Page navigation: 'dashboard' | 'weather' | 'anniversaries'
  const [activePage, setActivePage] = useState<'dashboard' | 'weather' | 'anniversaries'>(() => {
    if (window.location.hash === '#anniversaries') return 'anniversaries';
    if (window.location.hash === '#weather') return 'weather';
    return 'dashboard';
  });

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#anniversaries') {
        setActivePage('anniversaries');
      } else if (window.location.hash === '#weather') {
        setActivePage('weather');
      } else {
        setActivePage('dashboard');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateToDashboard = (sectionId?: string) => {
    setActivePage('dashboard');
    if (sectionId) {
      window.location.hash = sectionId;
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } else {
      window.location.hash = 'overview';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateToWeather = () => {
    setActivePage('weather');
    window.location.hash = 'weather';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToAnniversaries = () => {
    setActivePage('anniversaries');
    window.location.hash = 'anniversaries';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Anniversaries & Countdowns state (+ Trash bin)
  const [anniversaries, setAnniversaries] = useState<AnniversaryItem[]>(() =>
    loadStorage('chronoatlas_anniversaries', DEFAULT_ANNIVERSARIES)
  );
  const [trashedAnniversaries, setTrashedAnniversaries] = useState<AnniversaryItem[]>(() =>
    loadStorage('chronoatlas_anniversaries_trash', [])
  );

  useEffect(() => {
    localStorage.setItem('chronoatlas_anniversaries', JSON.stringify(anniversaries));
  }, [anniversaries]);

  useEffect(() => {
    localStorage.setItem('chronoatlas_anniversaries_trash', JSON.stringify(trashedAnniversaries));
  }, [trashedAnniversaries]);

  const handleAddAnniversary = (item: Omit<AnniversaryItem, 'id' | 'createdAt'>): string => {
    const id = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextItem: AnniversaryItem = {
      ...item,
      id,
      createdAt: new Date().toISOString(),
    };
    setAnniversaries((prev) => [nextItem, ...prev]);
    return id;
  };

  const handleBatchAddAnniversaries = (
    batch: Omit<AnniversaryItem, 'id' | 'createdAt'>[]
  ): string[] => {
    if (batch.length === 0) return [];
    const baseMs = Date.now();
    const createdIds: string[] = [];

    setAnniversaries((prev) => {
      const existingKeys = new Set(prev.map((a) => a.festivalKey).filter(Boolean));
      const existingDateTitle = new Set(prev.map((a) => `${a.date}|${a.title}`));
      const additions: AnniversaryItem[] = [];

      batch.forEach((item, idx) => {
        if (item.festivalKey && existingKeys.has(item.festivalKey)) return;
        if (existingDateTitle.has(`${item.date}|${item.title}`)) return;
        const id = `ann-${baseMs}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
        createdIds.push(id);
        additions.push({
          ...item,
          id,
          createdAt: new Date(baseMs + idx).toISOString(),
        });
      });

      return additions.length > 0 ? [...additions, ...prev] : prev;
    });

    return createdIds;
  };

  const handleMoveAnniversaryToTrash = (id: string) => {
    const target = anniversaries.find((a) => a.id === id);
    if (!target) return;
    setAnniversaries((prev) => prev.filter((a) => a.id !== id));
    setTrashedAnniversaries((prev) => [
      { ...target, deletedAt: new Date().toISOString() },
      ...prev.filter((a) => a.id !== id),
    ]);
  };

  const handleRestoreAnniversary = (id: string) => {
    const target = trashedAnniversaries.find((a) => a.id === id);
    if (!target) return;
    const { deletedAt: _deletedAt, ...restored } = target;
    setTrashedAnniversaries((prev) => prev.filter((a) => a.id !== id));
    setAnniversaries((prev) => [restored, ...prev.filter((a) => a.id !== id)]);
  };

  const handlePermanentDeleteAnniversary = (id: string) => {
    setTrashedAnniversaries((prev) => prev.filter((a) => a.id !== id));
  };

  const handleEmptyAnniversaryTrash = () => {
    setTrashedAnniversaries([]);
  };

  // Theme mode: 'auto' (follows solar time-of-day luminance), 'light', or 'dark'
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('chronoatlas_theme_mode');
    if (saved === 'auto' || saved === 'light' || saved === 'dark') return saved;
    const legacy = localStorage.getItem('chronoatlas_theme');
    if (legacy === 'dark') return 'dark';
    if (legacy === 'light') return 'light';
    return 'auto';
  });

  useEffect(() => {
    localStorage.setItem('chronoatlas_theme_mode', themeMode);
  }, [themeMode]);

  // UI Theme style: 'chronos' (流光极简) | 'looseleaf' (Looseleaf 手帐纸笺)
  // Anniversaries page defaults to 'looseleaf' per user brief; Dashboard supports instant toggle.
  const [dashboardTheme, setDashboardTheme] = useState<UiThemeStyle>(() => {
    const saved = localStorage.getItem('chronoatlas_dashboard_theme');
    return saved === 'looseleaf' || saved === 'chronos' ? saved : 'chronos';
  });
  const [anniversaryTheme, setAnniversaryTheme] = useState<UiThemeStyle>(() => {
    const saved = localStorage.getItem('chronoatlas_anniversary_theme');
    return saved === 'looseleaf' || saved === 'chronos' ? saved : 'looseleaf';
  });

  useEffect(() => {
    localStorage.setItem('chronoatlas_dashboard_theme', dashboardTheme);
  }, [dashboardTheme]);

  useEffect(() => {
    localStorage.setItem('chronoatlas_anniversary_theme', anniversaryTheme);
  }, [anniversaryTheme]);

  const effectiveUiTheme: UiThemeStyle =
    activePage === 'anniversaries' ? anniversaryTheme : dashboardTheme;

  // Active Timezone & Geolocation
  const [activeTimeZone, setActiveTimeZone] = useState<string>(() =>
    loadStorage('chronoatlas_tz', localTimeZone)
  );
  const [geoState, setGeoState] = useState<GeoLocationState>(() => {
    const fallbackTzCity = formatCityFromTimeZone(localTimeZone);
    const saved = loadStorage<GeoLocationState | null>('chronoatlas_geo_location', null);
    if (saved && (saved.status === 'granted' || saved.status === 'manual') && saved.coordinates) {
      const guessed = guessNearestCityFromCoords(saved.coordinates.lat, saved.coordinates.lng);
      const needsRepair = !saved.cityLabel || saved.cityLabel === '北京 / 上海';
      if (needsRepair && guessed) {
        return {
          ...saved,
          cityLabel: guessed.cityLabel,
          shortCity: guessed.shortCity,
          regionLabel: guessed.regionLabel,
          timeZone: saved.timeZone || guessed.timeZone || localTimeZone,
        };
      }
      return {
        ...saved,
        timeZone: saved.timeZone || localTimeZone,
      };
    }
    return {
      status: 'auto-tz',
      cityLabel: fallbackTzCity,
      timeZone: localTimeZone,
    };
  });
  const [isLocationPickerOpen, setIsLocationPickerOpen] = useState(false);
  const geoResolveSeqRef = useRef(0);

  useEffect(() => {
    localStorage.setItem('chronoatlas_tz', JSON.stringify(activeTimeZone));
  }, [activeTimeZone]);

  useEffect(() => {
    if (geoState.status === 'locating') return;
    localStorage.setItem('chronoatlas_geo_location', JSON.stringify(geoState));
  }, [geoState]);

  const applyGpsCoordinates = (lat: number, lng: number) => {
    const seq = ++geoResolveSeqRef.current;
    const roundedLat = Number(lat.toFixed(4));
    const roundedLng = Number(lng.toFixed(4));
    const instantMatch = guessNearestCityFromCoords(roundedLat, roundedLng);
    const resolvedTz = instantMatch?.timeZone || localTimeZone;

    setGeoState({
      status: 'granted',
      cityLabel: instantMatch ? instantMatch.cityLabel : formatCityFromTimeZone(resolvedTz),
      shortCity: instantMatch?.shortCity,
      regionLabel: instantMatch?.regionLabel,
      timeZone: resolvedTz,
      coordinates: { lat: roundedLat, lng: roundedLng },
    });

    reverseGeocodeLocation(roundedLat, roundedLng, resolvedTz)
      .then((place) => {
        if (geoResolveSeqRef.current !== seq) return;
        setGeoState((prev) => {
          if (
            prev.status !== 'granted' ||
            prev.coordinates?.lat !== roundedLat ||
            prev.coordinates?.lng !== roundedLng
          ) {
            return prev;
          }
          return {
            ...prev,
            cityLabel: place.cityLabel,
            shortCity: place.shortCity,
            regionLabel: place.regionLabel,
          };
        });
      })
      .catch(() => {});
  };

  // On mount: reverse-geocode any persisted GPS coords if needed, and silently sync GPS if permission was already granted
  useEffect(() => {
    if (geoState.status === 'manual') return;
    if (geoState.status === 'granted' && geoState.coordinates) {
      applyGpsCoordinates(geoState.coordinates.lat, geoState.coordinates.lng);
    }

    if (!navigator.geolocation || !navigator.permissions?.query) return;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        if (status.state === 'granted') {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              applyGpsCoordinates(pos.coords.latitude, pos.coords.longitude);
            },
            () => {},
            { enableHighAccuracy: false, timeout: 5000 }
          );
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localTimeZone]);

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
  const localBaseTimeZone = geoState.timeZone || localTimeZone;
  const hasResolvedLocalPlace = geoState.status === 'granted' || geoState.status === 'manual';
  const localCoordSourceOverride = geoState.status === 'manual' ? 'manual' : 'gps';

  const localCityLabel = useMemo(() => {
    if (hasResolvedLocalPlace && geoState.cityLabel) {
      return geoState.cityLabel;
    }
    return formatCityFromTimeZone(localBaseTimeZone);
  }, [hasResolvedLocalPlace, geoState.cityLabel, localBaseTimeZone]);

  const localWeatherTimeParts = useMemo(
    () => getZonedDateParts(now, localBaseTimeZone),
    [now, localBaseTimeZone]
  );

  const localSolarInfo = useMemo(
    () =>
      getSolarDaylightInfo(
        now,
        localBaseTimeZone,
        geoState.coordinates,
        true,
        localCoordSourceOverride
      ),
    [now, localBaseTimeZone, geoState.coordinates, localCoordSourceOverride]
  );

  const solarInfo = useMemo(
    () =>
      getSolarDaylightInfo(
        now,
        activeTimeZone,
        geoState.coordinates,
        activeTimeZone === localBaseTimeZone,
        localCoordSourceOverride
      ),
    [now, activeTimeZone, geoState.coordinates, localBaseTimeZone, localCoordSourceOverride]
  );

  // Weather State & Real-time API Sync (always tied to actual physical local location)
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherRefreshNonce, setWeatherRefreshNonce] = useState<number>(0);
  const [previewCondition, setPreviewCondition] = useState<WeatherConditionType | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setWeatherLoading(true);
    setWeatherError(null);

    fetchRealtimeWeather(localSolarInfo.lat, localSolarInfo.lng, localBaseTimeZone, controller.signal)
      .then((data) => {
        setWeather(data);
        setWeatherLoading(false);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setWeatherError(err instanceof Error ? err.message : '网络请求失败');
        setWeatherLoading(false);
      });

    return () => controller.abort();
  }, [localSolarInfo.lat, localSolarInfo.lng, localBaseTimeZone, weatherRefreshNonce]);

  // Periodic weather auto-refresh every 15 minutes
  useEffect(() => {
    const id = window.setInterval(() => {
      setWeatherRefreshNonce((n) => n + 1);
    }, 15 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeWeatherCondition: WeatherConditionType =
    previewCondition ?? weather?.condition ?? 'clear';

  const activeCloudCover = previewCondition
    ? previewCondition === 'clear'
      ? 5
      : previewCondition === 'partly-cloudy'
      ? 45
      : 90
    : weather?.cloudCover ?? 15;

  // Dynamic time-of-day sky luminance & color
  const skyAtmosphere = useMemo(
    () => getSkyAtmosphere(solarInfo, activeWeatherCondition, themeMode),
    [solarInfo, activeWeatherCondition, themeMode]
  );

  const isDark = skyAtmosphere.effectiveIsDark;

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const cycleThemeMode = () => {
    setThemeMode((prev) => (prev === 'auto' ? 'light' : prev === 'light' ? 'dark' : 'auto'));
  };

  const activeCityLabel = useMemo(() => {
    if (activeTimeZone === localBaseTimeZone && hasResolvedLocalPlace) {
      return localCityLabel;
    }
    return formatCityFromTimeZone(activeTimeZone);
  }, [activeTimeZone, localBaseTimeZone, hasResolvedLocalPlace, localCityLabel]);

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
        applyGpsCoordinates(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setGeoState((prev) => ({ ...prev, status: 'denied' }));
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSelectManualLocation = (place: {
    cityLabel: string;
    shortCity: string;
    regionLabel?: string;
    timeZone: string;
    lat: number;
    lng: number;
  }) => {
    geoResolveSeqRef.current++;
    setGeoState({
      status: 'manual',
      cityLabel: place.cityLabel,
      shortCity: place.shortCity,
      regionLabel: place.regionLabel,
      timeZone: place.timeZone,
      coordinates: { lat: place.lat, lng: place.lng },
    });
    setActiveTimeZone(place.timeZone);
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
    <div
      data-ui-theme={effectiveUiTheme}
      className={`relative min-h-screen flex flex-col text-slate-900 dark:text-slate-100 transition-colors ${
        effectiveUiTheme === 'looseleaf' ? 'll-desk-surface ll-dash-wrap' : ''
      }`}
    >
      {/* Dynamic Time-of-Day Luminance & Weather Ambient Canvas (Chronos Glass Mode) */}
      {effectiveUiTheme === 'chronos' && (
        <WeatherAmbientBackground
          skyAtmosphere={skyAtmosphere}
          condition={activeWeatherCondition}
          cloudCover={activeCloudCover}
        />
      )}

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="ll-header-bar sticky top-0 z-30 bg-white/75 dark:bg-[#0B0F17]/75 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              navigateToDashboard('overview');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0"
          >
            时序纪 ChronoAtlas
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="主导航"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault();
                navigateToDashboard('overview');
              }}
              className={`transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'dashboard'
                  ? 'text-slate-950 dark:text-white underline underline-offset-8 decoration-blue-600 dark:decoration-sky-400'
                  : 'hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              时空总览
            </a>
            <a
              href="#weather"
              onClick={(e) => {
                e.preventDefault();
                navigateToWeather();
              }}
              className={`transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'weather'
                  ? 'text-slate-950 dark:text-white underline underline-offset-8 decoration-blue-600 dark:decoration-sky-400'
                  : 'hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              天气气象
            </a>
            <a
              href="#anniversaries"
              onClick={(e) => {
                e.preventDefault();
                navigateToAnniversaries();
              }}
              className={`transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'anniversaries'
                  ? 'text-slate-950 dark:text-white underline underline-offset-8 decoration-blue-600 dark:decoration-sky-400'
                  : 'hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              纪念日
            </a>
            <a
              href="#timezones"
              onClick={(e) => {
                e.preventDefault();
                navigateToDashboard('timezones');
              }}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              多时区对比
            </a>
            <a
              href="#productivity"
              onClick={(e) => {
                e.preventDefault();
                navigateToDashboard('productivity');
              }}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              任务与归档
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

      <main className="relative z-10 flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Compact Mobile Page Switcher */}
        <div className="flex md:hidden items-center gap-1 p-1 rounded-lg bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-slate-200/70 dark:border-slate-700/70">
          <button
            type="button"
            onClick={() => navigateToDashboard('overview')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
              activePage === 'dashboard'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            时空总览
          </button>
          <button
            type="button"
            onClick={navigateToWeather}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
              activePage === 'weather'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            天气气象
          </button>
          <button
            type="button"
            onClick={navigateToAnniversaries}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
              activePage === 'anniversaries'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            纪念日
          </button>
        </div>

        {activePage === 'weather' ? (
          <WeatherPage
            cityLabel={localCityLabel}
            activeTimeZone={localBaseTimeZone}
            timeZoneOffsetLabel={localWeatherTimeParts.offsetLabel}
            solarInfo={localSolarInfo}
            geoState={geoState}
            skyAtmosphere={skyAtmosphere}
            previewCondition={previewCondition}
            uiTheme={effectiveUiTheme}
            onSelectPreviewCondition={setPreviewCondition}
            onRequestGeolocation={handleRequestGeolocation}
            onOpenLocationPicker={() => setIsLocationPickerOpen(true)}
            onBackToDashboard={() => navigateToDashboard('overview')}
          />
        ) : activePage === 'anniversaries' ? (
          <AnniversariesPage
            items={anniversaries}
            trashedItems={trashedAnniversaries}
            now={now}
            timeZone={activeTimeZone}
            uiTheme={anniversaryTheme}
            onChangeUiTheme={setAnniversaryTheme}
            onAddItem={handleAddAnniversary}
            onBatchAddItems={handleBatchAddAnniversaries}
            onUpdateItem={(updated) =>
              setAnniversaries((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
            }
            onMoveToTrash={handleMoveAnniversaryToTrash}
            onRestoreFromTrash={handleRestoreAnniversary}
            onPermanentDelete={handlePermanentDeleteAnniversary}
            onEmptyTrash={handleEmptyAnniversaryTrash}
            onBackToDashboard={() => navigateToDashboard('overview')}
          />
        ) : (
          <>
        {/* Workspace Toolbar (Mode toggles, Geolocation, Clock Style, Widget, Theme) */}
        <div
          id="overview"
          className="flex flex-wrap items-center justify-between gap-3 pb-2"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
            <button
              type="button"
              onClick={() => setIsLocationPickerOpen(true)}
              title="点击重新 GPS 定位或手动切换实际所在城市"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/85 dark:border-slate-800/85 bg-white/85 dark:bg-[#131A26]/85 backdrop-blur-md hover:border-blue-500 dark:hover:border-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              <LocateFixed className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              <span>
                {geoState.status === 'locating'
                  ? '正在获取精确位置...'
                  : hasResolvedLocalPlace && geoState.coordinates
                  ? `${localCityLabel} · ${geoState.coordinates.lat}°, ${geoState.coordinates.lng}°`
                  : `校准地理位置 (${localCityLabel})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowMilliseconds((v) => !v)}
              className={`px-3 py-1.5 rounded-lg border text-xs backdrop-blur-md transition-colors whitespace-nowrap shrink-0 ${
                showMilliseconds
                  ? 'border-blue-600/50 bg-blue-50/85 text-blue-700 dark:border-sky-400/50 dark:bg-sky-950/50 dark:text-sky-300'
                  : 'border-slate-200/85 dark:border-slate-800/85 bg-white/85 dark:bg-[#131A26]/85 text-slate-700 dark:text-slate-300'
              }`}
            >
              毫秒精度：{showMilliseconds ? '开启' : '关闭'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Clock Style Segmented Selector */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-white/70 dark:bg-slate-800/75 backdrop-blur-md border border-slate-200/60 dark:border-slate-700/60">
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
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setWidgetVisible((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium backdrop-blur-md transition-colors whitespace-nowrap shrink-0 ${
                widgetVisible
                  ? 'border-blue-600/50 bg-blue-50/85 text-blue-700 dark:border-sky-400/50 dark:bg-sky-950/50 dark:text-sky-300'
                  : 'border-slate-200/85 dark:border-slate-800/85 bg-white/85 dark:bg-[#131A26]/85 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
              }`}
            >
              <PanelBottomOpen className="w-3.5 h-3.5" />
              <span>悬浮小组件</span>
            </button>

            <button
              type="button"
              onClick={handleLaunchPiP}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/85 dark:border-slate-800/85 bg-white/85 dark:bg-[#131A26]/85 backdrop-blur-md text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              title="弹出独立系统级画中画桌面小窗"
            >
              <PictureInPicture2 className="w-3.5 h-3.5" />
              <span>桌面小窗</span>
            </button>

            {/* UI Interface Theme Switcher (Looseleaf 手帐 vs 流光极简) */}
            <div
              className="flex items-center gap-0.5 p-1 rounded-lg bg-white/75 dark:bg-slate-800/75 backdrop-blur-md border border-slate-200/70 dark:border-slate-700/70"
              role="group"
              aria-label="切换全站界面风格"
            >
              <button
                type="button"
                onClick={() => setDashboardTheme('looseleaf')}
                className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  dashboardTheme === 'looseleaf'
                    ? 'bg-[#2a2420] text-[#fbf8f1] dark:bg-[#f8dc4c] dark:text-[#2a2420] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <NotebookPen className="w-3.5 h-3.5" />
                <span>Looseleaf 纸笺</span>
              </button>
              <button
                type="button"
                onClick={() => setDashboardTheme('chronos')}
                className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  dashboardTheme === 'chronos'
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>流光极简</span>
              </button>
            </div>

            <button
              type="button"
              onClick={cycleThemeMode}
              aria-label="切换时间动态亮度或深浅模式"
              title="点击切换：跟随时间亮度 / 浅色 / 深色"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/85 dark:border-slate-800/85 bg-white/85 dark:bg-[#131A26]/85 backdrop-blur-md text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {themeMode === 'auto' ? (
                <SunMoon className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              ) : themeMode === 'dark' ? (
                <Moon className="w-3.5 h-3.5 text-sky-400" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-500" />
              )}
              <span>
                {themeMode === 'auto'
                  ? '昼夜自动'
                  : themeMode === 'dark'
                  ? '深色'
                  : '浅色'}
              </span>
            </button>
          </div>
        </div>

        {pipNotice && (
          <div className="px-4 py-2.5 rounded-lg bg-blue-50/90 dark:bg-sky-950/60 backdrop-blur-md border border-blue-200 dark:border-sky-800 text-xs text-blue-800 dark:text-sky-200">
            {pipNotice}
          </div>
        )}

        {/* Primary Chronology Hero & Astronomical Matrix */}
        <section
          aria-label="当前位置精确时间与天文历法指标"
          className={`relative rounded-xl bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/85 p-6 sm:p-8 ${
            effectiveUiTheme === 'looseleaf' ? 'll-paper-card mt-2' : ''
          }`}
        >
          {effectiveUiTheme === 'looseleaf' && (
            <>
              <LooseleafTape className="absolute -top-2.5 left-10 z-10" rotate={-2.5} />
              <LooseleafTape className="hidden sm:inline-block absolute -top-2.5 right-14 z-10" rotate={3} />
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -top-5 right-3 z-10 pointer-events-none select-none rotate-6"
              >
                <LooseleafStickerSvg stickerId="stubby-wave" size={44} />
              </div>
            </>
          )}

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
                {timeParts.formattedDate} ·{' '}
                {effectiveUiTheme === 'looseleaf' ? (
                  <LooseleafHighlighter>{calendarMetrics.weekdayZh}</LooseleafHighlighter>
                ) : (
                  calendarMetrics.weekdayZh
                )}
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

        {/* Local Real-Time Weather & Background Scene Controller */}
        <WeatherCard
          weather={weather}
          loading={weatherLoading}
          error={weatherError}
          cityLabel={localCityLabel}
          timeZoneLabel={`${localBaseTimeZone} ${localWeatherTimeParts.offsetLabel}`}
          coordSource={localSolarInfo.source}
          previewCondition={previewCondition}
          skyAtmosphere={skyAtmosphere}
          onRefresh={() => setWeatherRefreshNonce((n) => n + 1)}
          onSelectPreviewCondition={setPreviewCondition}
          onOpenWeatherPage={navigateToWeather}
          onOpenLocationPicker={() => setIsLocationPickerOpen(true)}
        />

        {/* Solar Daylight Duration & Gradient Path Visualization */}
        <DaylightCard
          solarInfo={solarInfo}
          cityLabel={activeCityLabel}
          geoState={geoState}
          isLocalTimeZone={activeTimeZone === localBaseTimeZone}
          onRequestGeolocation={handleRequestGeolocation}
        />

        {/* Segmented 24-Hour Day Progress Visualization */}
        <DayProgressBar dayProgress={dayProgress} />

        {/* Multi-Timezone Switcher & Intra-Day Hour Difference Matrix */}
        <TimezoneMatrix
          now={now}
          activeTimeZone={activeTimeZone}
          localTimeZone={localBaseTimeZone}
          localCityLabel={hasResolvedLocalPlace ? localCityLabel : undefined}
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
          </>
        )}
      </main>

      <footer className="ll-footer-bar relative z-10 border-t border-slate-200/70 dark:border-slate-800/70 bg-white/55 dark:bg-[#0B0F17]/55 backdrop-blur-sm py-6 mt-6">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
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

      {/* Location Picker & Calibration Modal */}
      <LocationPickerModal
        isOpen={isLocationPickerOpen}
        onClose={() => setIsLocationPickerOpen(false)}
        geoState={geoState}
        currentTimeZone={localBaseTimeZone}
        onRequestGeolocation={handleRequestGeolocation}
        onSelectManualPlace={handleSelectManualLocation}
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
        onToggleTheme={cycleThemeMode}
        pomodoroLabel={pomoFormattedLabel}
      />
    </div>
  );
}
