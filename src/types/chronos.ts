export type ClockStyle = 'flip' | 'digital' | 'analog' | 'orbital';

export type ChimeSoundType = 'off' | 'bell' | 'bowl' | 'minimal';

export interface ChimeConfig {
  sound: ChimeSoundType;
  volume: number; // 0 to 1
  quietHoursEnabled: boolean;
  quietStartHour: number; // 22
  quietEndHour: number; // 7
}

export type TaskCategory = 'deep-work' | 'meeting' | 'learning' | 'life';

export interface TaskItem {
  id: string;
  title: string;
  category: TaskCategory;
  plannedMinutes: number;
  scheduledTime: string; // "09:00"
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface PomodoroSession {
  id: string;
  mode: 'focus' | 'short-break' | 'long-break';
  durationMinutes: number;
  taskTitle?: string;
  completedAt: string;
}

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  autoStartBreak: boolean;
  soundEnabled: boolean;
}

export interface CityInfo {
  id: string;
  nameZh: string;
  nameEn: string;
  countryZh: string;
  timeZone: string;
  region: 'Asia' | 'Americas' | 'Europe' | 'Oceania' | 'MiddleEast';
}

export interface ZonedDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  millisecond: number;
  weekdayIndex: number; // 0 = Sunday .. 6 = Saturday
  weekdayZh: string;
  monthZh: string;
  formattedTime: string;
  formattedDate: string;
  offsetMinutes: number;
  offsetLabel: string; // e.g. "UTC+08:00"
  timeZoneShort: string;
}

export interface MoonPhaseInfo {
  phaseNameZh: string;
  phaseNameEn: string;
  ageDays: number;
  illuminationPercent: number;
  cycleProgress: number; // 0..1
  isWaxing: boolean;
}

export interface CalendarMetrics {
  weekdayZh: string;
  monthNumber: number;
  monthZh: string;
  dayNumber: number;
  year: number;
  isoWeek: number;
  totalWeeksInYear: number;
  dayOfYear: number;
  totalDaysInYear: number;
  yearProgressPercent: number;
  remainingDaysInYear: number;
  chineseZodiac: {
    animal: string;
    stemBranch: string;
    element: string;
    lunarDateText: string;
  };
  westernZodiac: {
    nameZh: string;
    nameEn: string;
    dateRange: string;
    symbol: string;
    element: string;
  };
  moonPhase: MoonPhaseInfo;
}

export interface DaySegment {
  id: string;
  label: string;
  startHour: number;
  endHour: number;
  colorFrom: string;
  colorTo: string;
  description: string;
}

export interface DayProgressInfo {
  elapsedSeconds: number;
  totalSeconds: number;
  percentElapsed: number;
  elapsedFormatted: string;
  remainingFormatted: string;
  currentSegment: DaySegment;
  currentSegmentIndex: number;
}

export interface GeoLocationState {
  status: 'auto-tz' | 'locating' | 'granted' | 'denied';
  cityLabel: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}
