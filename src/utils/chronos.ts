import {
  CalendarMetrics,
  CityInfo,
  DayProgressInfo,
  DaySegment,
  MoonPhaseInfo,
  SolarDaylightInfo,
  ZonedDateParts,
} from '../types/chronos';

export const WORLD_CITIES: CityInfo[] = [
  { id: 'shanghai', nameZh: '北京 / 上海', nameEn: 'Beijing / Shanghai', countryZh: '中国', timeZone: 'Asia/Shanghai', region: 'Asia', lat: 31.2304, lng: 121.4737 },
  { id: 'tokyo', nameZh: '东京', nameEn: 'Tokyo', countryZh: '日本', timeZone: 'Asia/Tokyo', region: 'Asia', lat: 35.6762, lng: 139.6503 },
  { id: 'singapore', nameZh: '新加坡', nameEn: 'Singapore', countryZh: '新加坡', timeZone: 'Asia/Singapore', region: 'Asia', lat: 1.3521, lng: 103.8198 },
  { id: 'seoul', nameZh: '首尔', nameEn: 'Seoul', countryZh: '韩国', timeZone: 'Asia/Seoul', region: 'Asia', lat: 37.5665, lng: 126.978 },
  { id: 'hongkong', nameZh: '香港', nameEn: 'Hong Kong', countryZh: '中国香港', timeZone: 'Asia/Hong_Kong', region: 'Asia', lat: 22.3193, lng: 114.1694 },
  { id: 'dubai', nameZh: '迪拜', nameEn: 'Dubai', countryZh: '阿联酋', timeZone: 'Asia/Dubai', region: 'MiddleEast', lat: 25.2048, lng: 55.2708 },
  { id: 'london', nameZh: '伦敦', nameEn: 'London', countryZh: '英国', timeZone: 'Europe/London', region: 'Europe', lat: 51.5074, lng: -0.1278 },
  { id: 'paris', nameZh: '巴黎', nameEn: 'Paris', countryZh: '法国', timeZone: 'Europe/Paris', region: 'Europe', lat: 48.8566, lng: 2.3522 },
  { id: 'zurich', nameZh: '苏黎世', nameEn: 'Zurich', countryZh: '瑞士', timeZone: 'Europe/Zurich', region: 'Europe', lat: 47.3769, lng: 8.5417 },
  { id: 'berlin', nameZh: '柏林', nameEn: 'Berlin', countryZh: '德国', timeZone: 'Europe/Berlin', region: 'Europe', lat: 52.52, lng: 13.405 },
  { id: 'newyork', nameZh: '纽约', nameEn: 'New York', countryZh: '美国', timeZone: 'America/New_York', region: 'Americas', lat: 40.7128, lng: -74.006 },
  { id: 'losangeles', nameZh: '旧金山 / 洛杉矶', nameEn: 'San Francisco / LA', countryZh: '美国', timeZone: 'America/Los_Angeles', region: 'Americas', lat: 37.7749, lng: -122.4194 },
  { id: 'chicago', nameZh: '芝加哥', nameEn: 'Chicago', countryZh: '美国', timeZone: 'America/Chicago', region: 'Americas', lat: 41.8781, lng: -87.6298 },
  { id: 'toronto', nameZh: '多伦多', nameEn: 'Toronto', countryZh: '加拿大', timeZone: 'America/Toronto', region: 'Americas', lat: 43.6532, lng: -79.3832 },
  { id: 'vancouver', nameZh: '温哥华', nameEn: 'Vancouver', countryZh: '加拿大', timeZone: 'America/Vancouver', region: 'Americas', lat: 49.2827, lng: -123.1207 },
  { id: 'sydney', nameZh: '悉尼', nameEn: 'Sydney', countryZh: '澳大利亚', timeZone: 'Australia/Sydney', region: 'Oceania', lat: -33.8688, lng: 151.2093 },
  { id: 'auckland', nameZh: '奥克兰', nameEn: 'Auckland', countryZh: '新西兰', timeZone: 'Pacific/Auckland', region: 'Oceania', lat: -36.8485, lng: 174.7633 },
  { id: 'saopaulo', nameZh: '圣保罗', nameEn: 'São Paulo', countryZh: '巴西', timeZone: 'America/Sao_Paulo', region: 'Americas', lat: -23.5505, lng: -46.6333 },
];

export const DAY_SEGMENTS: DaySegment[] = [
  {
    id: 'deep-night',
    label: '深夜静谧',
    startHour: 0,
    endHour: 5,
    colorFrom: '#1E293B',
    colorTo: '#334155',
    description: '深度睡眠与体能修复时段',
  },
  {
    id: 'dawn',
    label: '破晓晨光',
    startHour: 5,
    endHour: 8,
    colorFrom: '#475569',
    colorTo: '#D97706',
    description: '苏醒、晨间规划与精力唤醒',
  },
  {
    id: 'morning-focus',
    label: '上午专注',
    startHour: 8,
    endHour: 12,
    colorFrom: '#F59E0B',
    colorTo: '#2563EB',
    description: '高认知负载与核心深度工作窗口',
  },
  {
    id: 'midday',
    label: '午间小憩',
    startHour: 12,
    endHour: 14,
    colorFrom: '#3B82F6',
    colorTo: '#0EA5E9',
    description: '营养补给与午后节律重置',
  },
  {
    id: 'afternoon',
    label: '下午推进',
    startHour: 14,
    endHour: 18,
    colorFrom: '#0284C7',
    colorTo: '#4F46E5',
    description: '协作沟通、项目推进与复盘',
  },
  {
    id: 'evening',
    label: '傍晚暮色',
    startHour: 18,
    endHour: 21,
    colorFrom: '#6366F1',
    colorTo: '#7C3AED',
    description: '运动、晚餐与个人兴趣时间',
  },
  {
    id: 'night',
    label: '夜间沉淀',
    startHour: 21,
    endHour: 24,
    colorFrom: '#4338CA',
    colorTo: '#0F172A',
    description: '阅读复盘、减蓝光放松准备入眠',
  },
];

const WEEKDAYS_ZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
const MONTHS_ZH = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

const HEAVENLY_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const EARTHLY_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const ZODIAC_ANIMALS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
const STEM_ELEMENTS = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];

export function getBrowserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Shanghai';
  } catch {
    return 'Asia/Shanghai';
  }
}

export function formatCityFromTimeZone(timeZone: string): string {
  const known = WORLD_CITIES.find((c) => c.timeZone === timeZone);
  if (known) return known.nameZh;
  const parts = timeZone.split('/');
  return parts[parts.length - 1].replace(/_/g, ' ');
}

export function getTimezoneOffsetMinutes(date: Date, timeZone: string): number {
  try {
    const utcDate = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }));
    const tzDate = new Date(date.toLocaleString('en-US', { timeZone }));
    return Math.round((tzDate.getTime() - utcDate.getTime()) / 60000);
  } catch {
    return -date.getTimezoneOffset();
  }
}

export function formatOffsetLabel(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const h = Math.floor(abs / 60)
    .toString()
    .padStart(2, '0');
  const m = (abs % 60).toString().padStart(2, '0');
  return `UTC${sign}${h}:${m}`;
}

export function getZonedDateParts(date: Date, timeZone: string): ZonedDateParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  });

  const parts = formatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }

  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute);
  const second = Number(map.second);
  const millisecond = date.getMilliseconds();

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const weekdayIndex = weekdayMap[map.weekday] ?? date.getDay();

  const offsetMinutes = getTimezoneOffsetMinutes(date, timeZone);
  const offsetLabel = formatOffsetLabel(offsetMinutes);

  let timeZoneShort = offsetLabel;
  try {
    const tzParts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'short',
    }).formatToParts(date);
    timeZoneShort = tzParts.find((p) => p.type === 'timeZoneName')?.value || offsetLabel;
  } catch {
    // ignore
  }

  const hh = hour.toString().padStart(2, '0');
  const mm = minute.toString().padStart(2, '0');
  const ss = second.toString().padStart(2, '0');

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    millisecond,
    weekdayIndex,
    weekdayZh: WEEKDAYS_ZH[weekdayIndex],
    monthZh: MONTHS_ZH[month - 1],
    formattedTime: `${hh}:${mm}:${ss}`,
    formattedDate: `${year}年${month.toString().padStart(2, '0')}月${day.toString().padStart(2, '0')}日`,
    offsetMinutes,
    offsetLabel,
    timeZoneShort,
  };
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDayOfYear(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 86400000) + 1;
}

export function getISOWeekInfo(year: number, month: number, day: number): { week: number; totalWeeks: number } {
  const target = new Date(Date.UTC(year, month - 1, day));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const isoYear = target.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);

  // Total ISO weeks in isoYear: Dec 28 is always in the last ISO week of the year
  const dec28 = new Date(Date.UTC(isoYear, 11, 28));
  const dec28DayNum = dec28.getUTCDay() || 7;
  dec28.setUTCDate(dec28.getUTCDate() + 4 - dec28DayNum);
  const isoEndStart = new Date(Date.UTC(dec28.getUTCFullYear(), 0, 1));
  const totalWeeks = Math.ceil(((dec28.getTime() - isoEndStart.getTime()) / 86400000 + 1) / 7);

  return { week, totalWeeks };
}

export function getChineseLunarAndZodiac(date: Date, timeZone: string) {
  let lunarYear = date.getFullYear();
  let lunarDateText = '';

  try {
    const enLunarParts = new Intl.DateTimeFormat('en-US-u-ca-chinese', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(date);

    const relatedYearPart = enLunarParts.find((p) => (p.type as string) === 'relatedYear');
    if (relatedYearPart) {
      lunarYear = Number(relatedYearPart.value);
    }

    const zhLunar = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      timeZone,
      month: 'long',
      day: 'numeric',
    }).format(date);

    // Strip redundant numeric year prefix if present, keep clean month+day
    const cleanMatch = zhLunar.match(/(闰?.+月.+)$/);
    lunarDateText = cleanMatch ? cleanMatch[1] : zhLunar;
  } catch {
    lunarDateText = '农历同步中';
  }

  const stemIdx = ((lunarYear - 4) % 10 + 10) % 10;
  const branchIdx = ((lunarYear - 4) % 12 + 12) % 12;

  return {
    animal: ZODIAC_ANIMALS[branchIdx],
    stemBranch: `${HEAVENLY_STEMS[stemIdx]}${EARTHLY_BRANCHES[branchIdx]}年`,
    element: STEM_ELEMENTS[stemIdx],
    lunarDateText,
  };
}

export function getWesternZodiac(month: number, day: number) {
  const signs = [
    { nameZh: '摩羯座', nameEn: 'Capricorn', dateRange: '12.22 - 01.19', symbol: '♑', element: '土象', start: [12, 22], end: [1, 19] },
    { nameZh: '水瓶座', nameEn: 'Aquarius', dateRange: '01.20 - 02.18', symbol: '♒', element: '风象', start: [1, 20], end: [2, 18] },
    { nameZh: '双鱼座', nameEn: 'Pisces', dateRange: '02.19 - 03.20', symbol: '♓', element: '水象', start: [2, 19], end: [3, 20] },
    { nameZh: '白羊座', nameEn: 'Aries', dateRange: '03.21 - 04.19', symbol: '♈', element: '火象', start: [3, 21], end: [4, 19] },
    { nameZh: '金牛座', nameEn: 'Taurus', dateRange: '04.20 - 05.20', symbol: '♉', element: '土象', start: [4, 20], end: [5, 20] },
    { nameZh: '双子座', nameEn: 'Gemini', dateRange: '05.21 - 06.21', symbol: '♊', element: '风象', start: [5, 21], end: [6, 21] },
    { nameZh: '巨蟹座', nameEn: 'Cancer', dateRange: '06.22 - 07.22', symbol: '♋', element: '水象', start: [6, 22], end: [7, 22] },
    { nameZh: '狮子座', nameEn: 'Leo', dateRange: '07.23 - 08.22', symbol: '♌', element: '火象', start: [7, 23], end: [8, 22] },
    { nameZh: '处女座', nameEn: 'Virgo', dateRange: '08.23 - 09.22', symbol: '♍', element: '土象', start: [8, 23], end: [9, 22] },
    { nameZh: '天秤座', nameEn: 'Libra', dateRange: '09.23 - 10.23', symbol: '♎', element: '风象', start: [9, 23], end: [10, 23] },
    { nameZh: '天蝎座', nameEn: 'Scorpio', dateRange: '10.24 - 11.22', symbol: '♏', element: '水象', start: [10, 24], end: [11, 22] },
    { nameZh: '射手座', nameEn: 'Sagittarius', dateRange: '11.23 - 12.21', symbol: '♐', element: '火象', start: [11, 23], end: [12, 21] },
  ];

  const md = month * 100 + day;
  if (md >= 1222 || md <= 119) return signs[0];
  for (const s of signs.slice(1)) {
    const startMd = s.start[0] * 100 + s.start[1];
    const endMd = s.end[0] * 100 + s.end[1];
    if (md >= startMd && md <= endMd) return s;
  }
  return signs[0];
}

export function getMoonPhase(date: Date): MoonPhaseInfo {
  // Known New Moon reference: 2000-01-06 18:14:00 UTC
  const SYNODIC_MONTH = 29.530588853;
  const REF_EPOCH = Date.UTC(2000, 0, 6, 18, 14, 0);
  const diffDays = (date.getTime() - REF_EPOCH) / 86400000;
  const ageDays = ((diffDays % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  const cycleProgress = ageDays / SYNODIC_MONTH;
  const illuminationPercent = Math.round(((1 - Math.cos(cycleProgress * 2 * Math.PI)) / 2) * 100);
  const isWaxing = cycleProgress < 0.5;

  let phaseNameZh = '新月';
  let phaseNameEn = 'New Moon';

  if (ageDays < 1.84566) {
    phaseNameZh = '新月';
    phaseNameEn = 'New Moon';
  } else if (ageDays < 5.53699) {
    phaseNameZh = '蛾眉月';
    phaseNameEn = 'Waxing Crescent';
  } else if (ageDays < 9.22831) {
    phaseNameZh = '上弦月';
    phaseNameEn = 'First Quarter';
  } else if (ageDays < 12.91963) {
    phaseNameZh = '盈凸月';
    phaseNameEn = 'Waxing Gibbous';
  } else if (ageDays < 16.61096) {
    phaseNameZh = '满月';
    phaseNameEn = 'Full Moon';
  } else if (ageDays < 20.30228) {
    phaseNameZh = '亏凸月';
    phaseNameEn = 'Waning Gibbous';
  } else if (ageDays < 23.99361) {
    phaseNameZh = '下弦月';
    phaseNameEn = 'Last Quarter';
  } else if (ageDays < 27.68493) {
    phaseNameZh = '残月';
    phaseNameEn = 'Waning Crescent';
  } else {
    phaseNameZh = '晦朔新月';
    phaseNameEn = 'New Moon';
  }

  return {
    phaseNameZh,
    phaseNameEn,
    ageDays: Number(ageDays.toFixed(1)),
    illuminationPercent,
    cycleProgress,
    isWaxing,
  };
}

export function getCalendarMetrics(date: Date, timeZone: string): CalendarMetrics {
  const parts = getZonedDateParts(date, timeZone);
  const totalDaysInYear = isLeapYear(parts.year) ? 366 : 365;
  const dayOfYear = getDayOfYear(parts.year, parts.month, parts.day);
  const remainingDaysInYear = totalDaysInYear - dayOfYear;
  const yearProgressPercent = Number(((dayOfYear / totalDaysInYear) * 100).toFixed(1));
  const { week, totalWeeks } = getISOWeekInfo(parts.year, parts.month, parts.day);

  return {
    weekdayZh: parts.weekdayZh,
    monthNumber: parts.month,
    monthZh: parts.monthZh,
    dayNumber: parts.day,
    year: parts.year,
    isoWeek: week,
    totalWeeksInYear: totalWeeks,
    dayOfYear,
    totalDaysInYear,
    yearProgressPercent,
    remainingDaysInYear,
    chineseZodiac: getChineseLunarAndZodiac(date, timeZone),
    westernZodiac: getWesternZodiac(parts.month, parts.day),
    moonPhase: getMoonPhase(date),
  };
}

export function getDayProgress(date: Date, timeZone: string): DayProgressInfo {
  const parts = getZonedDateParts(date, timeZone);
  const totalSeconds = 86400;
  const elapsedSeconds = parts.hour * 3600 + parts.minute * 60 + parts.second;
  const percentElapsed = Number(((elapsedSeconds / totalSeconds) * 100).toFixed(2));

  const elapsedHours = Math.floor(elapsedSeconds / 3600);
  const elapsedMins = Math.floor((elapsedSeconds % 3600) / 60);

  const remSec = Math.max(0, totalSeconds - elapsedSeconds);
  const remHours = Math.floor(remSec / 3600);
  const remMins = Math.floor((remSec % 3600) / 60);

  let currentSegmentIndex = 0;
  for (let i = 0; i < DAY_SEGMENTS.length; i++) {
    if (parts.hour >= DAY_SEGMENTS[i].startHour && parts.hour < DAY_SEGMENTS[i].endHour) {
      currentSegmentIndex = i;
      break;
    }
  }

  return {
    elapsedSeconds,
    totalSeconds,
    percentElapsed,
    elapsedFormatted: `${elapsedHours}小时 ${elapsedMins.toString().padStart(2, '0')}分`,
    remainingFormatted: `${remHours}小时 ${remMins.toString().padStart(2, '0')}分`,
    currentSegment: DAY_SEGMENTS[currentSegmentIndex],
    currentSegmentIndex,
  };
}

export function getHourDifferenceLabel(baseOffsetMinutes: number, targetOffsetMinutes: number): {
  diffHoursText: string;
  diffMinutes: number;
} {
  const diffMinutes = targetOffsetMinutes - baseOffsetMinutes;
  if (diffMinutes === 0) {
    return { diffHoursText: '基准时区', diffMinutes: 0 };
  }
  const sign = diffMinutes > 0 ? '+' : '-';
  const absMins = Math.abs(diffMinutes);
  const hours = absMins / 60;
  const formatted = Number.isInteger(hours)
    ? `${sign}${hours} 小时`
    : `${sign}${hours.toFixed(1)} 小时`;
  return { diffHoursText: formatted, diffMinutes };
}

export function getDayDeltaLabel(baseDate: Date, baseTz: string, targetTz: string): string {
  const baseParts = getZonedDateParts(baseDate, baseTz);
  const targetParts = getZonedDateParts(baseDate, targetTz);
  const baseKey = baseParts.year * 10000 + baseParts.month * 100 + baseParts.day;
  const targetKey = targetParts.year * 10000 + targetParts.month * 100 + targetParts.day;
  if (targetKey > baseKey) return '明日';
  if (targetKey < baseKey) return '昨日';
  return '今日';
}

function formatDurationMinutes(mins: number): string {
  const clamped = Math.max(0, Math.round(mins));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  if (h === 0) return `${m} 分钟`;
  return `${h} 小时 ${m.toString().padStart(2, '0')} 分`;
}

function formatMinutesAsClock(minsOfDay: number): string {
  const normalized = ((Math.round(minsOfDay) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60)
    .toString()
    .padStart(2, '0');
  const m = (normalized % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
}

export function resolveCoordinatesForTimeZone(
  timeZone: string,
  gpsCoords?: { lat: number; lng: number },
  isLocalTz?: boolean
): { lat: number; lng: number; source: 'gps' | 'city' | 'timezone-est' } {
  if (isLocalTz && gpsCoords) {
    return { lat: gpsCoords.lat, lng: gpsCoords.lng, source: 'gps' };
  }
  const matchedCity = WORLD_CITIES.find((c) => c.timeZone === timeZone);
  if (matchedCity) {
    return { lat: matchedCity.lat, lng: matchedCity.lng, source: 'city' };
  }
  const offsetMins = getTimezoneOffsetMinutes(new Date(), timeZone);
  return {
    lat: 35.0,
    lng: (offsetMins / 60) * 15,
    source: 'timezone-est',
  };
}

/**
 * Computes solar sunrise, sunset, solar noon, daylight duration, and current solar elevation
 * using NOAA solar equations for the local calendar date in `timeZone`.
 */
export function getSolarDaylightInfo(
  date: Date,
  timeZone: string,
  gpsCoords?: { lat: number; lng: number },
  isLocalTz?: boolean
): SolarDaylightInfo {
  const { lat, lng, source } = resolveCoordinatesForTimeZone(timeZone, gpsCoords, isLocalTz);
  const parts = getZonedDateParts(date, timeZone);
  const dayOfYear = getDayOfYear(parts.year, parts.month, parts.day);
  const daysInYear = isLeapYear(parts.year) ? 366 : 365;
  const currentMinutesOfDay = parts.hour * 60 + parts.minute + parts.second / 60;

  // Fractional year (radians) at local solar noon
  const gamma = ((2 * Math.PI) / daysInYear) * (dayOfYear - 1);

  // Equation of time (minutes)
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  // Solar declination angle (radians)
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latRad = (lat * Math.PI) / 180;
  const zenithRad = (90.833 * Math.PI) / 180;

  const cosHourAngle =
    Math.cos(zenithRad) / (Math.cos(latRad) * Math.cos(decl)) -
    Math.tan(latRad) * Math.tan(decl);

  // Solar noon in local minutes of day
  const solarNoonMinutes = 720 - 4 * lng - eqTime + parts.offsetMinutes;

  // Current solar elevation angle
  const gammaNow =
    ((2 * Math.PI) / daysInYear) * (dayOfYear - 1 + (parts.hour - 12) / 24);
  const eqTimeNow =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gammaNow) -
      0.032077 * Math.sin(gammaNow) -
      0.014615 * Math.cos(2 * gammaNow) -
      0.040849 * Math.sin(2 * gammaNow));
  const trueSolarTime =
    ((currentMinutesOfDay + eqTimeNow + 4 * lng - parts.offsetMinutes) % 1440 + 1440) % 1440;
  const hourAngleDeg = trueSolarTime / 4 - 180;
  const hourAngleRad = (hourAngleDeg * Math.PI) / 180;
  const sinAlt =
    Math.sin(latRad) * Math.sin(decl) +
    Math.cos(latRad) * Math.cos(decl) * Math.cos(hourAngleRad);
  const solarElevationDeg = Number(
    ((Math.asin(Math.max(-1, Math.min(1, sinAlt))) * 180) / Math.PI).toFixed(1)
  );

  // Polar day / night edge cases
  if (cosHourAngle < -1) {
    return {
      lat,
      lng,
      source,
      sunriseTime: '00:00',
      sunsetTime: '24:00',
      solarNoonTime: formatMinutesAsClock(solarNoonMinutes),
      sunriseMinutesOfDay: 0,
      sunsetMinutesOfDay: 1440,
      solarNoonMinutesOfDay: solarNoonMinutes,
      currentMinutesOfDay,
      totalDaylightMinutes: 1440,
      totalDaylightFormatted: '24 小时 00 分',
      remainingDaylightMinutes: 1440 - currentMinutesOfDay,
      remainingDaylightFormatted: formatDurationMinutes(1440 - currentMinutesOfDay),
      daylightProgressPercent: Number(((currentMinutesOfDay / 1440) * 100).toFixed(1)),
      dayPhaseStatus: 'polar-day',
      statusDetailText: '极昼全天候日照',
      solarElevationDeg,
    };
  }

  if (cosHourAngle > 1) {
    return {
      lat,
      lng,
      source,
      sunriseTime: '--:--',
      sunsetTime: '--:--',
      solarNoonTime: formatMinutesAsClock(solarNoonMinutes),
      sunriseMinutesOfDay: 720,
      sunsetMinutesOfDay: 720,
      solarNoonMinutesOfDay: solarNoonMinutes,
      currentMinutesOfDay,
      totalDaylightMinutes: 0,
      totalDaylightFormatted: '0 分钟',
      remainingDaylightMinutes: 0,
      remainingDaylightFormatted: '0 分钟',
      daylightProgressPercent: 0,
      dayPhaseStatus: 'polar-night',
      statusDetailText: '极夜无日出时段',
      solarElevationDeg,
    };
  }

  const haDeg = (Math.acos(cosHourAngle) * 180) / Math.PI;
  const sunriseMinutesOfDay = Math.max(0, Math.min(1440, solarNoonMinutes - 4 * haDeg));
  const sunsetMinutesOfDay = Math.max(0, Math.min(1440, solarNoonMinutes + 4 * haDeg));
  const totalDaylightMinutes = Math.max(0, sunsetMinutesOfDay - sunriseMinutesOfDay);

  let dayPhaseStatus: SolarDaylightInfo['dayPhaseStatus'] = 'daylight';
  let remainingDaylightMinutes = 0;
  let daylightProgressPercent = 0;
  let statusDetailText = '';

  if (currentMinutesOfDay < sunriseMinutesOfDay) {
    dayPhaseStatus = 'before-sunrise';
    remainingDaylightMinutes = totalDaylightMinutes;
    daylightProgressPercent = 0;
    const minsUntilSunrise = sunriseMinutesOfDay - currentMinutesOfDay;
    statusDetailText = `距日出还有 ${formatDurationMinutes(minsUntilSunrise)}`;
  } else if (currentMinutesOfDay <= sunsetMinutesOfDay) {
    dayPhaseStatus = 'daylight';
    remainingDaylightMinutes = sunsetMinutesOfDay - currentMinutesOfDay;
    daylightProgressPercent =
      totalDaylightMinutes > 0
        ? Number(
            (
              ((currentMinutesOfDay - sunriseMinutesOfDay) / totalDaylightMinutes) *
              100
            ).toFixed(1)
          )
        : 0;
    statusDetailText = `日照进行中 · 已过 ${daylightProgressPercent}%`;
  } else {
    dayPhaseStatus = 'after-sunset';
    remainingDaylightMinutes = 0;
    daylightProgressPercent = 100;
    const minsSinceSunset = currentMinutesOfDay - sunsetMinutesOfDay;
    statusDetailText = `已日落 ${formatDurationMinutes(minsSinceSunset)}`;
  }

  return {
    lat,
    lng,
    source,
    sunriseTime: formatMinutesAsClock(sunriseMinutesOfDay),
    sunsetTime: formatMinutesAsClock(sunsetMinutesOfDay),
    solarNoonTime: formatMinutesAsClock(solarNoonMinutes),
    sunriseMinutesOfDay,
    sunsetMinutesOfDay,
    solarNoonMinutesOfDay: solarNoonMinutes,
    currentMinutesOfDay,
    totalDaylightMinutes: Math.round(totalDaylightMinutes),
    totalDaylightFormatted: formatDurationMinutes(totalDaylightMinutes),
    remainingDaylightMinutes: Math.round(remainingDaylightMinutes),
    remainingDaylightFormatted:
      dayPhaseStatus === 'after-sunset'
        ? '0 分钟 (已日落)'
        : formatDurationMinutes(remainingDaylightMinutes),
    daylightProgressPercent,
    dayPhaseStatus,
    statusDetailText,
    solarElevationDeg,
  };
}

