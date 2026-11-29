import {
  AirQualityData,
  CompareCityTarget,
  CompareCityWeather,
  DailyWeatherPoint,
  HourlyWeatherPoint,
  SkyAtmosphereInfo,
  SolarDaylightInfo,
  TemperatureUnit,
  ThemeMode,
  WeatherConditionType,
  WeatherData,
} from '../types/chronos';
import { formatCityFromTimeZone, guessNearestCityFromCoords } from './chronos';

export function formatTempValue(celsius: number, unit: TemperatureUnit, decimals = 1): number {
  const val = unit === 'F' ? celsius * (9 / 5) + 32 : celsius;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function formatTempDiff(deltaCelsius: number, unit: TemperatureUnit): string {
  const val = unit === 'F' ? deltaCelsius * (9 / 5) : deltaCelsius;
  const rounded = Math.round(val * 10) / 10;
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded.toFixed(1)}°${unit}`;
}

export function formatWindDirection(deg: number): string {
  const dirs = ['北风', '东北风', '东风', '东南风', '南风', '西南风', '西风', '西北风'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

export function mapUsAqiLabel(aqi: number): string {
  if (aqi <= 50) return '优';
  if (aqi <= 100) return '良';
  if (aqi <= 150) return '轻度敏感';
  if (aqi <= 200) return '中度污染';
  if (aqi <= 300) return '重度污染';
  return '严重污染';
}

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

const WEEKDAY_SHORT_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function getDayTagAndRelative(dateIso: string, index: number): { dayTag: string; relativeLabel: string } {
  if (index === 0) return { dayTag: '昨天', relativeLabel: '昨天' };
  if (index === 1) return { dayTag: '今天', relativeLabel: '今天' };
  if (index === 2) return { dayTag: '明天', relativeLabel: '明天' };
  const [y, m, d] = dateIso.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return { dayTag: WEEKDAY_SHORT_ZH[wd], relativeLabel: `${m}/${d}` };
}

export async function fetchDetailedWeatherForecast(
  lat: number,
  lng: number,
  timeZone: string,
  signal?: AbortSignal
) {
  const forecastParams = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lng.toFixed(4),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,surface_pressure',
    hourly: 'temperature_2m,weather_code,precipitation_probability,uv_index',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,uv_index_max,wind_speed_10m_max,sunrise,sunset',
    past_days: '1',
    forecast_days: '6',
    timezone: timeZone,
  });

  const aqiParams = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lng.toFixed(4),
    current: 'us_aqi,pm2_5,pm10',
  });

  const [forecastRes, aqiRes] = await Promise.allSettled([
    fetch(`https://api.open-meteo.com/v1/forecast?${forecastParams.toString()}`, { signal }),
    fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${aqiParams.toString()}`, { signal }),
  ]);

  if (forecastRes.status !== 'fulfilled') {
    throw forecastRes.reason;
  }
  if (!forecastRes.value.ok) {
    throw new Error(`天气预报服务异常 (${forecastRes.value.status})`);
  }

  const json = await forecastRes.value.json();
  const cur = json.current;
  const daily = json.daily;
  const hourly = json.hourly;

  if (!cur || !daily?.time) {
    throw new Error('未获取到完整的七日气象观测数据');
  }

  let airQuality: AirQualityData | null = null;
  if (aqiRes.status === 'fulfilled' && aqiRes.value.ok) {
    try {
      const aqiJson = await aqiRes.value.json();
      if (aqiJson?.current) {
        const usAqi = Math.round(aqiJson.current.us_aqi ?? 0);
        airQuality = {
          usAqi,
          pm25: Number((aqiJson.current.pm2_5 ?? 0).toFixed(1)),
          pm10: Number((aqiJson.current.pm10 ?? 0).toFixed(1)),
          levelLabel: mapUsAqiLabel(usAqi),
        };
      }
    } catch {
      // Ignore optional AQI parse errors
    }
  }

  // Group hourly points by date YYYY-MM-DD
  const hourlyByDate = new Map<string, HourlyWeatherPoint[]>();
  const hTimes: string[] = hourly?.time || [];
  for (let i = 0; i < hTimes.length; i++) {
    const tStr = hTimes[i];
    const [datePart, timePart] = tStr.split('T');
    if (!datePart || !timePart) continue;
    const hCode = Number(hourly.weather_code?.[i] ?? 0);
    const mapped = mapWmoCodeToWeather(hCode);
    const list = hourlyByDate.get(datePart) || [];
    list.push({
      time: tStr,
      hourLabel: timePart.slice(0, 5),
      temperature: Number((hourly.temperature_2m?.[i] ?? 0).toFixed(1)),
      weatherCode: hCode,
      condition: mapped.condition,
      conditionLabel: mapped.label,
      precipitationProbability: Math.round(hourly.precipitation_probability?.[i] ?? 0),
      uvIndex: Number((hourly.uv_index?.[i] ?? 0).toFixed(1)),
    });
    hourlyByDate.set(datePart, list);
  }

  const days: DailyWeatherPoint[] = (daily.time as string[]).map((dateIso, idx) => {
    const code = Number(daily.weather_code?.[idx] ?? 0);
    const mapped = mapWmoCodeToWeather(code);
    const tMax = Number((daily.temperature_2m_max?.[idx] ?? 0).toFixed(1));
    const tMin = Number((daily.temperature_2m_min?.[idx] ?? 0).toFixed(1));
    const { dayTag, relativeLabel } = getDayTagAndRelative(dateIso, idx);
    const sunriseRaw = String(daily.sunrise?.[idx] || '');
    const sunsetRaw = String(daily.sunset?.[idx] || '');

    return {
      date: dateIso,
      dayTag,
      relativeLabel,
      weatherCode: code,
      condition: mapped.condition,
      conditionLabel: mapped.label,
      tempMax: tMax,
      tempMin: tMin,
      tempMean: Number(((tMax + tMin) / 2).toFixed(1)),
      precipitationSum: Number((daily.precipitation_sum?.[idx] ?? 0).toFixed(1)),
      precipitationProbability: Math.round(daily.precipitation_probability_max?.[idx] ?? 0),
      uvIndexMax: Number((daily.uv_index_max?.[idx] ?? 0).toFixed(1)),
      windSpeedMax: Math.round(daily.wind_speed_10m_max?.[idx] ?? 0),
      sunrise: sunriseRaw.includes('T') ? sunriseRaw.split('T')[1].slice(0, 5) : '--:--',
      sunset: sunsetRaw.includes('T') ? sunsetRaw.split('T')[1].slice(0, 5) : '--:--',
      hourly: hourlyByDate.get(dateIso) || [],
    };
  });

  const curCode = Number(cur.weather_code ?? 0);
  const curMapped = mapWmoCodeToWeather(curCode);
  const todayIndex = days.length > 1 ? 1 : 0;
  const todayPoint = days[todayIndex];

  return {
    current: {
      temperature: Number((cur.temperature_2m ?? 0).toFixed(1)),
      apparentTemperature: Number((cur.apparent_temperature ?? cur.temperature_2m ?? 0).toFixed(1)),
      humidity: Math.round(cur.relative_humidity_2m ?? 0),
      windSpeed: Math.round(cur.wind_speed_10m ?? 0),
      windDirection: Math.round(cur.wind_direction_10m ?? 0),
      surfacePressure: Math.round(cur.surface_pressure ?? 1013),
      cloudCover: Math.round(cur.cloud_cover ?? 0),
      precipitation: Number((cur.precipitation ?? 0).toFixed(1)),
      precipitationProbability: todayPoint?.precipitationProbability ?? 0,
      tempMax: todayPoint?.tempMax ?? Number((cur.temperature_2m ?? 0).toFixed(1)),
      tempMin: todayPoint?.tempMin ?? Number((cur.temperature_2m ?? 0).toFixed(1)),
      uvIndexMax: todayPoint?.uvIndexMax ?? 0,
      weatherCode: curCode,
      condition: curMapped.condition,
      conditionLabel: curMapped.label,
      isDay: Boolean(cur.is_day),
      fetchedAt: new Date().toISOString(),
      lat,
      lng,
    },
    airQuality,
    days,
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchCompareCityWeather(
  target: CompareCityTarget,
  signal?: AbortSignal
): Promise<CompareCityWeather> {
  const params = new URLSearchParams({
    latitude: target.lat.toFixed(4),
    longitude: target.lng.toFixed(4),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    past_days: '1',
    forecast_days: '6',
    timezone: target.timeZone || 'auto',
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, { signal });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const json = await res.json();
  const cur = json.current;
  const daily = json.daily;
  const curCode = Number(cur?.weather_code ?? 0);
  const mapped = mapWmoCodeToWeather(curCode);

  const days = ((daily?.time as string[]) || []).map((date, i) => {
    const tMax = Number((daily.temperature_2m_max?.[i] ?? 0).toFixed(1));
    const tMin = Number((daily.temperature_2m_min?.[i] ?? 0).toFixed(1));
    const dCode = Number(daily.weather_code?.[i] ?? 0);
    return {
      date,
      tempMax: tMax,
      tempMin: tMin,
      tempMean: Number(((tMax + tMin) / 2).toFixed(1)),
      condition: mapWmoCodeToWeather(dCode).condition,
    };
  });

  return {
    target,
    currentTemp: Number((cur?.temperature_2m ?? 0).toFixed(1)),
    apparentTemp: Number((cur?.apparent_temperature ?? cur?.temperature_2m ?? 0).toFixed(1)),
    humidity: Math.round(cur?.relative_humidity_2m ?? 0),
    windSpeed: Math.round(cur?.wind_speed_10m ?? 0),
    weatherCode: curCode,
    condition: mapped.condition,
    conditionLabel: mapped.label,
    days,
  };
}

function cleanZhRegionName(raw?: string): string {
  if (!raw) return '';
  let s = raw.trim();
  if (!s) return '';
  // Normalize slash bilingual forms like "东京都/東京都"
  if (s.includes('/')) {
    s = s.split('/')[0].trim();
  }
  if (/[\u4e00-\u9fa5]/.test(s)) {
    s = s.replace(/(维吾尔自治区|回族自治区|壮族自治区|自治区|特别行政区|省|市)$/, '');
  }
  return s.trim();
}

function cleanZhCityName(raw?: string): string {
  if (!raw) return '';
  let s = raw.trim();
  if (!s) return '';
  if (s.includes('/')) {
    s = s.split('/')[0].trim();
  }
  if (/[\u4e00-\u9fa5]/.test(s) && s.length >= 3) {
    s = s.replace(/(市|地区|自治州|盟)$/, '');
  }
  return s.trim();
}

export function formatCityAndRegion(cityRaw: string, stateRaw?: string): {
  cityLabel: string;
  shortCity: string;
  regionLabel?: string;
} {
  const shortCity = cleanZhCityName(cityRaw) || cityRaw.trim();
  const shortRegion = cleanZhRegionName(stateRaw);
  const showRegion =
    Boolean(shortRegion) &&
    shortRegion !== shortCity &&
    !shortCity.includes(shortRegion) &&
    !shortRegion.includes(shortCity);

  return {
    cityLabel: showRegion ? `${shortCity} (${shortRegion})` : shortCity,
    shortCity,
    regionLabel: showRegion ? shortRegion : undefined,
  };
}

export async function reverseGeocodeLocation(
  lat: number,
  lng: number,
  fallbackTimeZone: string,
  signal?: AbortSignal
): Promise<{ cityLabel: string; shortCity: string; regionLabel?: string }> {
  // 1. Primary: Photon (CORS *, clean Chinese city/state fields)
  try {
    const res = await fetch(
      `https://photon.komoot.io/reverse?lon=${lng.toFixed(5)}&lat=${lat.toFixed(5)}`,
      { signal }
    );
    if (res.ok) {
      const json = await res.json();
      const props = json?.features?.[0]?.properties;
      if (props) {
        const rawCity =
          props.city || props.county || props.town || props.village || props.district || props.name;
        const rawState = props.state;
        if (typeof rawCity === 'string' && rawCity.trim()) {
          // If Photon returns a district in a Chinese municipality where state is e.g. "北京市", check
          const cleanC = cleanZhCityName(rawCity);
          const cleanS = cleanZhRegionName(typeof rawState === 'string' ? rawState : undefined);
          if (cleanC) {
            return formatCityAndRegion(cleanC, cleanS);
          }
        }
      }
    }
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') throw err;
  }

  // 2. Secondary: OpenStreetMap Nominatim (zoom=8, parses display_name for Chinese prefecture cities like "武汉市")
  try {
    const params = new URLSearchParams({
      format: 'jsonv2',
      lat: lat.toFixed(5),
      lon: lng.toFixed(5),
      zoom: '8',
      'accept-language': 'zh-CN',
    });
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, {
      signal,
    });
    if (res.ok) {
      const json = await res.json();
      const addr = json?.address || {};
      const displayName = String(json?.display_name || '');
      const displayParts = displayName
        .split(',')
        .map((p: string) => p.trim())
        .filter(Boolean);

      // In China, Nominatim puts "汉阳区" in address.city while "武汉市" sits right before "湖北省" in display_name
      const cityPartFromDisplay = displayParts.find(
        (p: string) => /(市|自治州|地区|盟)$/.test(p) && !/(省|区|县)$/.test(p)
      );
      const rawCity =
        cityPartFromDisplay ||
        addr.city ||
        addr.town ||
        addr.municipality ||
        addr.county ||
        addr.state;
      const rawState = addr.state;
      if (typeof rawCity === 'string' && rawCity.trim()) {
        return formatCityAndRegion(rawCity, typeof rawState === 'string' ? rawState : undefined);
      }
    }
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') throw err;
  }

  // 3. Offline spatial fallback (covers major Chinese & global cities cleanly)
  const localMatch = guessNearestCityFromCoords(lat, lng, 250);
  if (localMatch) {
    return {
      cityLabel: localMatch.cityLabel,
      shortCity: localMatch.shortCity,
      regionLabel: localMatch.regionLabel,
    };
  }

  const tzCity = formatCityFromTimeZone(fallbackTimeZone);
  return { cityLabel: tzCity, shortCity: tzCity };
}

export async function searchCitiesByName(
  query: string,
  signal?: AbortSignal
): Promise<CompareCityTarget[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const params = new URLSearchParams({
    name: trimmed,
    count: '6',
    language: 'zh',
  });
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`, {
    signal,
  });
  if (!res.ok) {
    throw new Error(`城市搜索请求失败 (${res.status})`);
  }
  const json = await res.json();
  const results = Array.isArray(json.results) ? json.results : [];
  return results
    .filter(
      (r: Record<string, unknown>) =>
        typeof r.latitude === 'number' && typeof r.longitude === 'number' && typeof r.name === 'string'
    )
    .map((r: Record<string, unknown>) => {
      const formatted = formatCityAndRegion(
        String(r.name),
        typeof r.admin1 === 'string' ? r.admin1 : undefined
      );
      return {
        id: `geo-${r.id}`,
        nameZh: formatted.cityLabel,
        countryZh: String(r.country || r.country_code || ''),
        timeZone: String(r.timezone || 'auto'),
        lat: Number((r.latitude as number).toFixed(4)),
        lng: Number((r.longitude as number).toFixed(4)),
      };
    });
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
