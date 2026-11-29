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
  lat: number;
  lng: number;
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

export interface SolarDaylightInfo {
  lat: number;
  lng: number;
  source: 'gps' | 'manual' | 'city' | 'timezone-est';
  sunriseTime: string; // "07:03"
  sunsetTime: string; // "16:52"
  solarNoonTime: string; // "11:57"
  sunriseMinutesOfDay: number; // 0..1440 in activeTimeZone
  sunsetMinutesOfDay: number; // 0..1440 in activeTimeZone
  solarNoonMinutesOfDay: number;
  currentMinutesOfDay: number; // 0..1440 in activeTimeZone
  totalDaylightMinutes: number;
  totalDaylightFormatted: string;
  remainingDaylightMinutes: number;
  remainingDaylightFormatted: string;
  daylightProgressPercent: number; // 0..100 within sunrise..sunset
  dayPhaseStatus: 'before-sunrise' | 'daylight' | 'after-sunset' | 'polar-day' | 'polar-night';
  statusDetailText: string;
  solarElevationDeg: number;
}

export interface GeoLocationState {
  status: 'auto-tz' | 'locating' | 'granted' | 'manual' | 'denied';
  cityLabel: string;
  shortCity?: string;
  regionLabel?: string;
  timeZone?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export type ThemeMode = 'auto' | 'light' | 'dark';

export type WeatherConditionType =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'heavy-rain'
  | 'snow'
  | 'thunder';

export type TemperatureUnit = 'C' | 'F';

export interface WeatherData {
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  cloudCover: number;
  precipitation: number;
  precipitationProbability: number;
  tempMax: number;
  tempMin: number;
  weatherCode: number;
  condition: WeatherConditionType;
  conditionLabel: string;
  isDay: boolean;
  fetchedAt: string;
  lat: number;
  lng: number;
}

export interface HourlyWeatherPoint {
  time: string; // "2026-11-29T14:00"
  hourLabel: string; // "14:00"
  temperature: number;
  weatherCode: number;
  condition: WeatherConditionType;
  conditionLabel: string;
  precipitationProbability: number;
  uvIndex: number;
}

export interface DailyWeatherPoint {
  date: string; // "2026-11-29"
  dayTag: string; // "昨天" | "今天" | "明天" | "周二" ...
  relativeLabel: string; // "昨天" | "今天" | "明天" | "+2天"...
  weatherCode: number;
  condition: WeatherConditionType;
  conditionLabel: string;
  tempMax: number;
  tempMin: number;
  tempMean: number;
  precipitationSum: number;
  precipitationProbability: number;
  uvIndexMax: number;
  windSpeedMax: number;
  sunrise: string;
  sunset: string;
  hourly: HourlyWeatherPoint[];
}

export interface AirQualityData {
  usAqi: number;
  pm25: number;
  pm10: number;
  levelLabel: string;
}

export interface DetailedWeatherForecast {
  current: WeatherData & {
    windDirection: number;
    surfacePressure: number;
    uvIndexMax: number;
  };
  airQuality: AirQualityData | null;
  days: DailyWeatherPoint[]; // 7 days starting from yesterday (index 0 = yesterday, 1 = today, 2 = tomorrow)
  fetchedAt: string;
}

export interface CompareCityTarget {
  id: string;
  nameZh: string;
  countryZh: string;
  timeZone: string;
  lat: number;
  lng: number;
}

export interface CompareCityWeather {
  target: CompareCityTarget;
  currentTemp: number;
  apparentTemp: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  condition: WeatherConditionType;
  conditionLabel: string;
  days: Array<{
    date: string;
    tempMax: number;
    tempMin: number;
    tempMean: number;
    condition: WeatherConditionType;
  }>;
  error?: string;
}

export interface SkyAtmosphereInfo {
  phaseLabel: string;
  luminancePercent: number; // 0..100
  effectiveIsDark: boolean;
  gradientCss: string;
  sunXPercent: number;
  sunYPercent: number;
  isDaylight: boolean;
}

export type UiThemeStyle = 'looseleaf' | 'chronos';

export type AnniversaryType = 'countdown' | 'anniversary';

export type CardMaterialStyle = 'stamp' | 'ticket' | 'paper' | 'glass' | 'metal' | 'minimal';

export type CardShapeType =
  | 'rounded'
  | 'square'
  | 'circle'
  | 'arch'
  | 'sun'
  | 'triangle'
  | 'heart';

export type NumberFontType =
  | 'geometric'
  | 'mono'
  | 'serif'
  | 'condensed'
  | 'handwritten'
  | 'avantgarde';

export interface CardSticker {
  uid: string;
  stickerId: string;
  x: number; // 0..100 percentage across card width
  y: number; // 0..100 percentage across card height
  scale: number; // 0.55..1.6
  rotation: number; // -45..45 degrees
  side: 'front' | 'back';
}

export type AnniversarySortBy = 'nearest' | 'date-asc' | 'date-desc' | 'newest';

export type AnniversaryGroupBy = 'none' | 'time' | 'tag';

export interface FestivalItem {
  key: string; // e.g. "2026-spring-festival"
  year: number;
  name: string; // e.g. "春节"
  englishName: string;
  date: string; // YYYY-MM-DD
  lunarLabel: string; // e.g. "农历正月初一"
  category: 'traditional' | 'statutory';
  isTraditional: boolean;
  holidayDays?: number;
  holidaySpanText?: string; // e.g. "放假 2月15日-2月23日"
  customsSummary: string;
  sourceLabel: string;
  presetColor: string;
  presetStyle: CardMaterialStyle;
  presetShape: CardShapeType;
  presetFont: NumberFontType;
  presetStickerId: string;
}

export interface AnniversaryItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  type: AnniversaryType;
  repeatYearly: boolean;
  subtitle: string;
  details: string;
  tags?: string[];
  festivalKey?: string;
  bgColor: string; // hex
  cardStyle: CardMaterialStyle;
  cardShape: CardShapeType;
  numberFont: NumberFontType;
  stickers?: CardSticker[];
  createdAt: string;
  deletedAt?: string;
}
