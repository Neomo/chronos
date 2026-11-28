import {
  SkyAtmosphereInfo,
  SolarDaylightInfo,
  ThemeMode,
  WeatherConditionType,
  WeatherData,
} from '../types/chronos';

export function mapWmoCodeToWeather(code: number): {
  condition: WeatherConditionType;
  label: string;
} {
  if (code === 0) return { condition: 'clear', label: '晴空万里' };
  if (code === 1) return { condition: 'clear', label: '大部晴朗' };
  if (code === 2) return { condition: 'partly-cloudy', label: '多云间晴' };
  if (code === 3) return { condition: 'cloudy', label: '阴天多云' };
  if (code === 45 || code === 48) return { condition: 'fog', label: '轻雾 / 浓雾' };
  if (code >= 51 && code <= 57) return { condition: 'rain', label: '细雨绵绵' };
  if (code === 61 || code === 63 || code === 80 || code === 81) {
    return { condition: 'rain', label: '小雨 / 阵雨' };
  }
  if (code === 65 || code === 66 || code === 67 || code === 82) {
    return { condition: 'heavy-rain', label: '强降雨' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { condition: 'snow', label: '降雪' };
  }
  if (code >= 95) {
    return { condition: 'thunder', label: '雷暴强对流' };
  }
  return { condition: 'partly-cloudy', label: '多云' };
}

export async function fetchRealtimeWeather(
  lat: number,
  lng: number,
  timeZone: string,
  signal?: AbortSignal
): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lng.toFixed(4),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: timeZone,
    forecast_days: '1',
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`天气服务响应异常 (${res.status})`);
  }
  const json = await res.json();
  const cur = json.current;
  const daily = json.daily;

  if (!cur) {
    throw new Error('未获取到实时气象观测数据');
  }

  const weatherCode = Number(cur.weather_code ?? 0);
  const { condition, label } = mapWmoCodeToWeather(weatherCode);

  return {
    temperature: Number((cur.temperature_2m ?? 0).toFixed(1)),
    apparentTemperature: Number((cur.apparent_temperature ?? cur.temperature_2m ?? 0).toFixed(1)),
    humidity: Math.round(cur.relative_humidity_2m ?? 0),
    windSpeed: Math.round(cur.wind_speed_10m ?? 0),
    cloudCover: Math.round(cur.cloud_cover ?? 0),
    precipitation: Number((cur.precipitation ?? 0).toFixed(1)),
    precipitationProbability: Math.round(daily?.precipitation_probability_max?.[0] ?? 0),
    tempMax: Number((daily?.temperature_2m_max?.[0] ?? cur.temperature_2m ?? 0).toFixed(1)),
    tempMin: Number((daily?.temperature_2m_min?.[0] ?? cur.temperature_2m ?? 0).toFixed(1)),
    weatherCode,
    condition,
    conditionLabel: label,
    isDay: Boolean(cur.is_day),
    fetchedAt: new Date().toISOString(),
    lat,
    lng,
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpHex(hex1: string, hex2: string, t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const r1 = parseInt(hex1.slice(1, 3), 16);
  const g1 = parseInt(hex1.slice(3, 5), 16);
  const b1 = parseInt(hex1.slice(5, 7), 16);
  const r2 = parseInt(hex2.slice(1, 3), 16);
  const g2 = parseInt(hex2.slice(3, 5), 16);
  const b2 = parseInt(hex2.slice(5, 7), 16);
  const r = Math.round(lerp(r1, r2, c))
    .toString(16)
    .padStart(2, '0');
  const g = Math.round(lerp(g1, g2, c))
    .toString(16)
    .padStart(2, '0');
  const b = Math.round(lerp(b1, b2, c))
    .toString(16)
    .padStart(2, '0');
  return `#${r}${g}${b}`;
}

interface SkyStop {
  min: number;
  top: string;
  mid: string;
  bot: string;
  lum: number;
  label: string;
}

/**
 * Computes real-time sky background color and luminance dynamically from current time,
 * local solar sunrise/sunset, current weather condition, and theme preference.
 */
export function getSkyAtmosphere(
  solarInfo: SolarDaylightInfo,
  weatherCondition: WeatherConditionType | null,
  themeMode: ThemeMode
): SkyAtmosphereInfo {
  const nowMin = solarInfo.currentMinutesOfDay;
  const sr = solarInfo.sunriseMinutesOfDay;
  const ss = solarInfo.sunsetMinutesOfDay;
  const noon = solarInfo.solarNoonMinutesOfDay;

  const isStormy =
    weatherCondition === 'rain' ||
    weatherCondition === 'heavy-rain' ||
    weatherCondition === 'thunder';
  const isOvercast = weatherCondition === 'cloudy' || weatherCondition === 'fog';

  // Determine solar-aligned keystops across 0..1440
  const dawnStart = Math.max(0, sr - 55);
  const morningStart = Math.min(noon - 30, sr + 70);
  const duskStart = Math.max(noon + 30, ss - 65);
  const nightStart = Math.min(1439, ss + 50);

  // Determine effective dark mode:
  // In 'auto' mode, dark mode activates naturally when sun is well below horizon
  const isSolarNight = nowMin < sr - 20 || nowMin > ss + 25;
  const effectiveIsDark =
    themeMode === 'dark' ? true : themeMode === 'light' ? false : isSolarNight;

  // Dynamic luminance & sky color stops calibrated per effective theme so contrast is always crisp
  const lightPaletteStops: SkyStop[] = [
    { min: 0, top: '#BAC8DB', mid: '#CBD7E8', bot: '#DCE5F2', lum: 36, label: '深夜静谧' },
    { min: dawnStart, top: '#9FB3D1', mid: '#D1C7D8', bot: '#F3DEC6', lum: 54, label: '破晓微光' },
    { min: sr, top: '#93C5FD', mid: '#E0EAFC', bot: '#FDE6C4', lum: 74, label: '日出晨曦' },
    { min: morningStart, top: '#BAE6FD', mid: '#E0F2FE', bot: '#F8FAFC', lum: 90, label: '上午晴朗' },
    { min: noon, top: '#93C5FD', mid: '#DBEAFE', bot: '#F8FAFC', lum: 98, label: '正午高照' },
    { min: duskStart, top: '#BFDBFE', mid: '#FDE68A', bot: '#F8FAFC', lum: 82, label: '午后暖光' },
    { min: ss, top: '#94A3B8', mid: '#E2B49A', bot: '#FDE2C8', lum: 62, label: '日落暮色' },
    { min: nightStart, top: '#B4C2D6', mid: '#CBD5E1', bot: '#E2E8F0', lum: 42, label: '入夜微凉' },
    { min: 1440, top: '#BAC8DB', mid: '#CBD7E8', bot: '#DCE5F2', lum: 36, label: '深夜静谧' },
  ];

  const darkPaletteStops: SkyStop[] = [
    { min: 0, top: '#050811', mid: '#0A101E', bot: '#0F172A', lum: 12, label: '深夜静谧' },
    { min: dawnStart, top: '#0B1325', mid: '#1B253E', bot: '#2D2736', lum: 22, label: '破晓微光' },
    { min: sr, top: '#111F38', mid: '#24344D', bot: '#3B2D28', lum: 32, label: '日出晨曦' },
    { min: morningStart, top: '#132642', mid: '#1A3254', bot: '#122238', lum: 42, label: '上午晴朗' },
    { min: noon, top: '#173154', mid: '#1E3A5F', bot: '#142640', lum: 48, label: '正午高照' },
    { min: duskStart, top: '#142742', mid: '#23314A', bot: '#2A2333', lum: 36, label: '午后暖光' },
    { min: ss, top: '#111A2E', mid: '#262338', bot: '#362326', lum: 26, label: '日落暮色' },
    { min: nightStart, top: '#080D1A', mid: '#0E1629', bot: '#131C31', lum: 15, label: '入夜静谧' },
    { min: 1440, top: '#050811', mid: '#0A101E', bot: '#0F172A', lum: 12, label: '深夜静谧' },
  ];

  const stops = effectiveIsDark ? darkPaletteStops : lightPaletteStops;
  let s0 = stops[0];
  let s1 = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (nowMin >= stops[i].min && nowMin <= stops[i + 1].min) {
      s0 = stops[i];
      s1 = stops[i + 1];
      break;
    }
  }

  const span = Math.max(1, s1.min - s0.min);
  const t = (nowMin - s0.min) / span;

  let top = lerpHex(s0.top, s1.top, t);
  let mid = lerpHex(s0.mid, s1.mid, t);
  let bot = lerpHex(s0.bot, s1.bot, t);
  let lum = Math.round(lerp(s0.lum, s1.lum, t));

  // Weather atmospheric tint modulation
  if (isStormy) {
    const stormTop = effectiveIsDark ? '#0B111E' : '#94A3B8';
    const stormMid = effectiveIsDark ? '#141D2E' : '#B8C4D4';
    const stormBot = effectiveIsDark ? '#0F172A' : '#DCE4EE';
    top = lerpHex(top, stormTop, 0.65);
    mid = lerpHex(mid, stormMid, 0.55);
    bot = lerpHex(bot, stormBot, 0.45);
    lum = Math.max(8, Math.round(lum * 0.72));
  } else if (isOvercast) {
    const cloudTop = effectiveIsDark ? '#131C2B' : '#B9C7D9';
    const cloudMid = effectiveIsDark ? '#1A2436' : '#D6E0EC';
    top = lerpHex(top, cloudTop, 0.4);
    mid = lerpHex(mid, cloudMid, 0.35);
    lum = Math.max(10, Math.round(lum * 0.86));
  }

  // Sun position on viewport sky
  const dayDuration = Math.max(60, ss - sr);
  const sunProgress = (nowMin - sr) / dayDuration;
  const sunXPercent = Math.max(8, Math.min(92, 12 + sunProgress * 76));
  const arcY = Math.sin(Math.max(0, Math.min(1, sunProgress)) * Math.PI);
  const sunYPercent = 42 - arcY * 30; // 42% near horizon -> 12% near zenith

  return {
    phaseLabel: t < 0.5 ? s0.label : s1.label,
    luminancePercent: lum,
    effectiveIsDark,
    gradientCss: `linear-gradient(180deg, ${top} 0%, ${mid} 52%, ${bot} 100%)`,
    sunXPercent,
    sunYPercent,
    isDaylight: nowMin >= sr && nowMin <= ss,
  };
}
