import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, MapPin, Plus, Search, Trash2 } from 'lucide-react';
import {
  CompareCityTarget,
  CompareCityWeather,
  DailyWeatherPoint,
  TemperatureUnit,
  UiThemeStyle,
  WeatherConditionType,
} from '../types/chronos';
import { WORLD_CITIES } from '../utils/chronos';
import {
  fetchCompareCityWeather,
  formatTempDiff,
  formatTempValue,
  searchCitiesByName,
} from '../utils/weather';
import { AnimatedWeatherIcon } from './AnimatedWeatherIcon';
import { LooseleafHighlighter } from './LooseleafDecor';

interface CityWeatherComparisonProps {
  baseCityLabel: string;
  baseTimeZone: string;
  baseCurrentTemp: number;
  baseCondition: WeatherConditionType;
  baseConditionLabel: string;
  baseHumidity: number;
  baseWindSpeed: number;
  baseDays: DailyWeatherPoint[];
  unit: TemperatureUnit;
  uiTheme: UiThemeStyle;
}

const COMPARE_STORAGE_KEY = 'chronoatlas_weather_compare_cities';

const SERIES_COLORS = [
  '#df6b3c', // terracotta
  '#2563eb', // cobalt blue
  '#059669', // emerald
  '#7c3aed', // violet
  '#d97706', // amber
  '#db2777', // rose
];

function getDefaultCompareCities(baseTimeZone: string): CompareCityTarget[] {
  const defaults = ['tokyo', 'london', 'newyork', 'sydney'];
  return defaults
    .map((id) => WORLD_CITIES.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c && c.timeZone !== baseTimeZone))
    .slice(0, 3)
    .map((c) => ({
      id: c.id,
      nameZh: c.nameZh,
      countryZh: c.countryZh,
      timeZone: c.timeZone,
      lat: c.lat,
      lng: c.lng,
    }));
}

export const CityWeatherComparison: React.FC<CityWeatherComparisonProps> = ({
  baseCityLabel,
  baseTimeZone,
  baseCurrentTemp,
  baseCondition,
  baseConditionLabel,
  baseHumidity,
  baseWindSpeed,
  baseDays,
  unit,
  uiTheme,
}) => {
  const isLooseleaf = uiTheme === 'looseleaf';

  const [compareTargets, setCompareTargets] = useState<CompareCityTarget[]>(() => {
    try {
      const raw = localStorage.getItem(COMPARE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return getDefaultCompareCities(baseTimeZone);
  });

  useEffect(() => {
    localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareTargets));
  }, [compareTargets]);

  const [cityWeatherMap, setCityWeatherMap] = useState<Record<string, CompareCityWeather>>({});
  const [loadingIds, setLoadingIds] = useState<Record<string, boolean>>({});
  const [metric, setMetric] = useState<'max' | 'min' | 'mean'>('max');
  const [hoverDayIdx, setHoverDayIdx] = useState<number>(1);

  // Global city search state
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<CompareCityTarget[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Fetch missing comparison city forecasts
  useEffect(() => {
    const controller = new AbortController();
    const missing = compareTargets.filter((t) => !cityWeatherMap[t.id]);
    if (missing.length === 0) return;

    setLoadingIds((prev) => {
      const next = { ...prev };
      missing.forEach((m) => {
        next[m.id] = true;
      });
      return next;
    });

    missing.forEach((target) => {
      fetchCompareCityWeather(target, controller.signal)
        .then((data) => {
          setCityWeatherMap((prev) => ({ ...prev, [target.id]: data }));
          setLoadingIds((prev) => ({ ...prev, [target.id]: false }));
        })
        .catch((err: unknown) => {
          if ((err as { name?: string })?.name === 'AbortError') return;
          setCityWeatherMap((prev) => ({
            ...prev,
            [target.id]: {
              target,
              currentTemp: 0,
              apparentTemp: 0,
              humidity: 0,
              windSpeed: 0,
              weatherCode: 0,
              condition: 'cloudy',
              conditionLabel: '加载失败',
              days: [],
              error: err instanceof Error ? err.message : '获取失败',
            },
          }));
          setLoadingIds((prev) => ({ ...prev, [target.id]: false }));
        });
    });

    return () => controller.abort();
  }, [compareTargets, cityWeatherMap]);

  // Debounced city search via Open-Meteo Geocoding API
  useEffect(() => {
    const q = searchText.trim();
    if (!q) {
      setSearchResults([]);
      setSearchError(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSearching(true);
      setSearchError(null);
      searchCitiesByName(q, controller.signal)
        .then((res) => {
          setSearchResults(res);
          setSearching(false);
        })
        .catch((err: unknown) => {
          if ((err as { name?: string })?.name === 'AbortError') return;
          setSearchError(err instanceof Error ? err.message : '搜索失败');
          setSearching(false);
        });
    }, 360);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchText]);

  const handleAddTarget = (target: CompareCityTarget) => {
    setCompareTargets((prev) => {
      if (prev.some((c) => c.id === target.id || c.nameZh === target.nameZh)) return prev;
      if (prev.length >= 6) return [...prev.slice(1), target];
      return [...prev, target];
    });
    setSearchText('');
    setSearchResults([]);
  };

  const handleRemoveTarget = (id: string) => {
    setCompareTargets((prev) => prev.filter((c) => c.id !== id));
  };

  const quickPresetChoices = useMemo(() => {
    const domesticPresets: CompareCityTarget[] = [
      { id: 'cn-beijing', nameZh: '北京', countryZh: '中国', timeZone: 'Asia/Shanghai', lat: 39.9042, lng: 116.4074 },
      { id: 'cn-shanghai', nameZh: '上海', countryZh: '中国', timeZone: 'Asia/Shanghai', lat: 31.2304, lng: 121.4737 },
      { id: 'cn-guangzhou', nameZh: '广州 (广东)', countryZh: '中国', timeZone: 'Asia/Shanghai', lat: 23.1291, lng: 113.2644 },
      { id: 'cn-chengdu', nameZh: '成都 (四川)', countryZh: '中国', timeZone: 'Asia/Shanghai', lat: 30.5728, lng: 104.0668 },
    ];
    const baseShort = baseCityLabel.split(' ')[0];
    const filteredDomestic = domesticPresets.filter(
      (d) =>
        !d.nameZh.startsWith(baseShort) &&
        !compareTargets.some((t) => t.id === d.id || t.nameZh.startsWith(d.nameZh.split(' ')[0]))
    );
    const international = WORLD_CITIES.filter(
      (c) =>
        c.id !== 'shanghai' &&
        c.timeZone !== baseTimeZone &&
        !compareTargets.some((t) => t.id === c.id)
    ).map((c) => ({
      id: c.id,
      nameZh: c.nameZh,
      countryZh: c.countryZh,
      timeZone: c.timeZone,
      lat: c.lat,
      lng: c.lng,
    }));
    return [...filteredDomestic, ...international].slice(0, 8);
  }, [baseCityLabel, baseTimeZone, compareTargets]);

  // Combined 7-day series: index 0 = current base location, index 1..N = comparison cities
  const allSeries = useMemo(() => {
    const baseSeries = {
      id: 'base-current',
      label: `${baseCityLabel}（当前基准）`,
      shortLabel: baseCityLabel,
      color: isLooseleaf ? '#2a2420' : '#0f172a',
      darkColor: '#f8fafc',
      isBase: true,
      currentTemp: baseCurrentTemp,
      humidity: baseHumidity,
      windSpeed: baseWindSpeed,
      condition: baseCondition,
      conditionLabel: baseConditionLabel,
      days: baseDays.map((d) => ({
        date: d.date,
        tempMax: d.tempMax,
        tempMin: d.tempMin,
        tempMean: d.tempMean,
      })),
    };

    const others = compareTargets
      .map((target, idx) => {
        const w = cityWeatherMap[target.id];
        if (!w || w.error || w.days.length === 0) return null;
        const color = SERIES_COLORS[idx % SERIES_COLORS.length];
        return {
          id: target.id,
          label: `${target.nameZh}${target.countryZh ? ` · ${target.countryZh}` : ''}`,
          shortLabel: target.nameZh,
          color,
          darkColor: color,
          isBase: false,
          currentTemp: w.currentTemp,
          humidity: w.humidity,
          windSpeed: w.windSpeed,
          condition: w.condition,
          conditionLabel: w.conditionLabel,
          days: w.days,
        };
      })
      .filter((s): s is NonNullable<typeof s> => Boolean(s));

    return [baseSeries, ...others];
  }, [
    baseCityLabel,
    baseCurrentTemp,
    baseHumidity,
    baseWindSpeed,
    baseCondition,
    baseConditionLabel,
    baseDays,
    compareTargets,
    cityWeatherMap,
    isLooseleaf,
  ]);

  const getMetricValue = (d: { tempMax: number; tempMin: number; tempMean: number }) => {
    if (metric === 'min') return d.tempMin;
    if (metric === 'mean') return d.tempMean;
    return d.tempMax;
  };

  // Multi-city SVG line chart
  const multiChart = useMemo(() => {
    if (baseDays.length === 0) return null;
    const width = 860;
    const height = 240;
    const padL = 44;
    const padR = 26;
    const padT = 22;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const allVals: number[] = [];
    for (const s of allSeries) {
      for (let i = 0; i < baseDays.length; i++) {
        const pt = s.days[i];
        if (pt) {
          allVals.push(formatTempValue(getMetricValue(pt), unit));
        }
      }
    }

    const minV = allVals.length ? Math.floor(Math.min(...allVals) - 2) : 0;
    const maxV = allVals.length ? Math.ceil(Math.max(...allVals) + 2) : 30;
    const span = Math.max(4, maxV - minV);
    const toY = (v: number) => padT + (1 - (v - minV) / span) * plotH;
    const toX = (i: number) => padL + (i / Math.max(1, baseDays.length - 1)) * plotW;

    const step = Math.max(1, Math.ceil(span / 4));
    const yTicks: number[] = [];
    for (let v = minV; v <= maxV; v += step) yTicks.push(v);

    const plottedSeries = allSeries.map((s) => {
      const pts = baseDays.map((bd, i) => {
        const match = s.days[i];
        if (!match) return null;
        const val = formatTempValue(getMetricValue(match), unit);
        return { x: toX(i), y: toY(val), val, rawCelsius: getMetricValue(match), date: bd.date };
      });
      const validPts = pts.filter((p): p is NonNullable<typeof p> => Boolean(p));
      const path = validPts
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');
      return { ...s, pts, path };
    });

    return { width, height, padL, padR, padT, padB, plotH, yTicks, plottedSeries, toX };
  }, [allSeries, baseDays, metric, unit]);

  // Global scale for Today's Live Thermal Range Bar Matrix
  const globalRange = useMemo(() => {
    const temps: number[] = [];
    for (const s of allSeries) {
      const today = s.days[1] || s.days[0];
      if (today) {
        temps.push(today.tempMin, today.tempMax);
      }
      temps.push(s.currentTemp);
    }
    if (temps.length === 0) return { min: 0, max: 35 };
    const min = Math.floor(Math.min(...temps) - 2);
    const max = Math.ceil(Math.max(...temps) + 2);
    return { min, max: max <= min ? min + 5 : max };
  }, [allSeries]);

  return (
    <section
      aria-label="不同地区气温可视化比对"
      className={`rounded-xl border p-5 sm:p-6 space-y-6 ${
        isLooseleaf
          ? 'll-paper-card'
          : 'bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border-slate-200/85 dark:border-slate-800/85'
      }`}
    >
      {/* Header & Search/Add City Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
        <div>
          <h2 className="text-lg font-bold text-slate-950 dark:text-white">
            {isLooseleaf ? (
              <LooseleafHighlighter>跨地区气温实时比对与走势图表</LooseleafHighlighter>
            ) : (
              '跨地区气温实时比对与走势图表'
            )}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            以「{baseCityLabel}」为基准，最多同时添加 6 座全球城市比对实时温差、今日温幅与 7 日冷暖趋势。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Metric Segmented Switcher */}
          <div
            className="flex items-center gap-0.5 p-1 rounded-lg bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70"
            role="group"
            aria-label="对比温度指标"
          >
            {(
              [
                { id: 'max', label: '最高气温' },
                { id: 'mean', label: '日均气温' },
                { id: 'min', label: '最低气温' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  metric === m.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Search Global City Input */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="搜索并添加全球城市（如：巴黎 / 成都）"
              aria-label="搜索对比城市"
              className="w-full pl-8 pr-8 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            {searching && (
              <Loader2 className="w-3.5 h-3.5 text-slate-400 animate-spin absolute right-2.5 top-1/2 -translate-y-1/2" />
            )}

            {(searchResults.length > 0 || searchError) && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131A26] shadow-lg overflow-hidden">
                {searchError ? (
                  <div className="px-3 py-2 text-xs text-red-600 dark:text-red-400">
                    {searchError}
                  </div>
                ) : (
                  searchResults.map((city) => (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => handleAddTarget(city)}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800/80 flex items-center justify-between gap-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
                    >
                      <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {city.nameZh}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                        {city.countryZh} · + 添加
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Preset City Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
          快速添加对比城市：
        </span>
        {quickPresetChoices.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() =>
              handleAddTarget({
                id: c.id,
                nameZh: c.nameZh,
                countryZh: c.countryZh,
                timeZone: c.timeZone,
                lat: c.lat,
                lng: c.lng,
              })
            }
            className="flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/70 hover:border-blue-500 dark:hover:border-sky-400 text-xs text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3 h-3" />
            <span>{c.nameZh}</span>
          </button>
        ))}
      </div>

      {/* Chart 1: Live Thermal Range & Temperature Delta Visual Matrix */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            实时气温与今日温幅横向对比（对齐统一温标）
          </span>
          <span className="font-mono-tabular">
            温标范围：{formatTempValue(globalRange.min, unit, 0)}° ~{' '}
            {formatTempValue(globalRange.max, unit, 0)}°{unit}
          </span>
        </div>

        <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70 border border-slate-200/80 dark:border-slate-800/80 rounded-xl overflow-hidden">
          {allSeries.map((s) => {
            const today = s.days[1] || s.days[0];
            const tMin = today?.tempMin ?? s.currentTemp;
            const tMax = today?.tempMax ?? s.currentTemp;
            const span = Math.max(1, globalRange.max - globalRange.min);
            const leftPct = Math.max(0, ((tMin - globalRange.min) / span) * 100);
            const widthPct = Math.max(4, ((tMax - tMin) / span) * 100);
            const curPct = Math.max(
              2,
              Math.min(98, ((s.currentTemp - globalRange.min) / span) * 100)
            );
            const deltaFromBase = s.currentTemp - baseCurrentTemp;

            return (
              <div
                key={s.id}
                className={`px-4 py-3 grid grid-cols-1 md:grid-cols-12 gap-3 items-center ${
                  s.isBase
                    ? isLooseleaf
                      ? 'bg-[#f8f2de]/80 dark:bg-[#27251d]/80'
                      : 'bg-blue-50/45 dark:bg-sky-950/25'
                    : 'bg-white/60 dark:bg-slate-900/35'
                }`}
              >
                {/* City Identity */}
                <div className="md:col-span-3 flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      s.isBase ? 'bg-slate-900 dark:bg-slate-100' : ''
                    }`}
                    style={s.isBase ? undefined : { backgroundColor: s.color }}
                  />
                  <AnimatedWeatherIcon condition={s.condition} isDay size="sm" animated={false} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1">
                      {s.isBase && <MapPin className="w-3 h-3 text-[#df6b3c] shrink-0" />}
                      <span className="truncate">{s.shortLabel}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {s.conditionLabel} · 湿度 {s.humidity}% · 风速 {s.windSpeed}km/h
                    </div>
                  </div>
                </div>

                {/* Live Temp + Delta vs Base */}
                <div className="md:col-span-3 flex items-baseline justify-between md:justify-start gap-3 font-mono-tabular">
                  <span className="text-base font-bold text-slate-950 dark:text-white">
                    {formatTempValue(s.currentTemp, unit)}°{unit}
                  </span>
                  {s.isBase ? (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      当前基准地
                    </span>
                  ) : (
                    <span
                      className={`text-xs font-semibold ${
                        deltaFromBase > 0.3
                          ? 'text-orange-600 dark:text-amber-400'
                          : deltaFromBase < -0.3
                          ? 'text-blue-600 dark:text-sky-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {formatTempDiff(deltaFromBase, unit)}
                    </span>
                  )}
                </div>

                {/* Shared Thermal Span Bar */}
                <div className="md:col-span-5 flex items-center gap-2.5">
                  <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 w-10 text-right shrink-0">
                    {formatTempValue(tMin, unit, 0)}°
                  </span>
                  <div className="flex-1 h-2.5 rounded-full bg-slate-200/80 dark:bg-slate-800 relative">
                    <div
                      className={`absolute top-0 bottom-0 rounded-full opacity-80 ${
                        s.isBase ? 'bg-slate-800 dark:bg-sky-400' : ''
                      }`}
                      style={{
                        left: `${leftPct}%`,
                        width: `${Math.min(100 - leftPct, widthPct)}%`,
                        ...(s.isBase ? {} : { backgroundColor: s.color }),
                      }}
                    />
                    <span
                      title={`当前实时 ${formatTempValue(s.currentTemp, unit)}°${unit}`}
                      className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white dark:bg-slate-950 border-2 shadow-xs ${
                        s.isBase ? 'border-slate-900 dark:border-sky-300' : ''
                      }`}
                      style={{
                        left: `${curPct}%`,
                        ...(s.isBase ? {} : { borderColor: s.color }),
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-mono-tabular text-slate-700 dark:text-slate-200 w-10 shrink-0">
                    {formatTempValue(tMax, unit, 0)}°
                  </span>
                </div>

                {/* Remove Action */}
                <div className="md:col-span-1 flex justify-end">
                  {!s.isBase && (
                    <button
                      type="button"
                      onClick={() => handleRemoveTarget(s.id)}
                      aria-label={`移除对比城市 ${s.shortLabel}`}
                      className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Pending loading cities */}
          {compareTargets
            .filter((t) => loadingIds[t.id] && !cityWeatherMap[t.id])
            .map((t) => (
              <div
                key={`loading-${t.id}`}
                className="px-4 py-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 bg-white/50 dark:bg-slate-900/20"
              >
                <span className="flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>正在同步 {t.nameZh} 实时气象与七日温度...</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveTarget(t.id)}
                  className="text-slate-400 hover:text-red-500"
                >
                  取消
                </button>
              </div>
            ))}
        </div>
      </div>

      {/* Chart 2: Multi-City 7-Day Comparison Line Chart */}
      {multiChart && baseDays.length > 0 && (
        <div className="pt-2 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              多城市 7 日
              {metric === 'max' ? '最高气温' : metric === 'min' ? '最低气温' : '日均气温'}
              曲线比对（{baseDays[hoverDayIdx]?.dayTag || ''} {baseDays[hoverDayIdx]?.date || ''}）
            </span>

            {/* Interactive Day Crosshair Readout */}
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular">
              {multiChart.plottedSeries.map((s) => {
                const pt = s.pts[hoverDayIdx];
                if (!pt) return null;
                const basePt = multiChart.plottedSeries[0]?.pts[hoverDayIdx];
                const diff = basePt && !s.isBase ? pt.rawCelsius - basePt.rawCelsius : null;
                return (
                  <span key={s.id} className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="text-slate-700 dark:text-slate-200">
                      {s.shortLabel} {pt.val}°
                    </span>
                    {diff !== null && (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        ({formatTempDiff(diff, unit)})
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${multiChart.width} ${multiChart.height}`}
              className="w-full min-w-[600px] h-[240px]"
              role="img"
              aria-label="多城市7日气温走势对比折线图"
            >
              {multiChart.yTicks.map((tick) => {
                const minV = multiChart.yTicks[0];
                const maxV = multiChart.yTicks[multiChart.yTicks.length - 1];
                const y =
                  multiChart.padT +
                  (1 - (tick - minV) / Math.max(1, maxV - minV)) * multiChart.plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={multiChart.padL}
                      x2={multiChart.width - multiChart.padR}
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity="0.1"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={multiChart.padL - 10}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize="11"
                      className="fill-slate-400 dark:fill-slate-500 font-mono-tabular"
                    >
                      {tick}°
                    </text>
                  </g>
                );
              })}

              {/* Hover column guide line */}
              <line
                x1={multiChart.toX(hoverDayIdx)}
                x2={multiChart.toX(hoverDayIdx)}
                y1={multiChart.padT}
                y2={multiChart.padT + multiChart.plotH}
                stroke="currentColor"
                strokeOpacity="0.22"
                strokeDasharray="4 4"
              />

              {/* Series polylines */}
              {multiChart.plottedSeries.map((s) => (
                <g key={s.id}>
                  <path
                    d={s.path}
                    fill="none"
                    stroke={s.isBase ? undefined : s.color}
                    strokeWidth={s.isBase ? 3 : 2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={s.isBase ? 'stroke-slate-900 dark:stroke-sky-300' : ''}
                  />
                  {s.pts.map((pt, idx) =>
                    pt ? (
                      <circle
                        key={`${s.id}-${idx}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={idx === hoverDayIdx ? 5 : 3.2}
                        fill={s.isBase ? undefined : s.color}
                        stroke="#ffffff"
                        strokeWidth="1.6"
                        className={s.isBase ? 'fill-slate-900 dark:fill-sky-300' : ''}
                      />
                    ) : null
                  )}
                </g>
              ))}

              {/* Day X-axis labels & hover targets */}
              {baseDays.map((day, idx) => {
                const x = multiChart.toX(idx);
                const active = idx === hoverDayIdx;
                return (
                  <g
                    key={day.date}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoverDayIdx(idx)}
                    onClick={() => setHoverDayIdx(idx)}
                  >
                    <rect
                      x={x - 36}
                      y={multiChart.padT}
                      width={72}
                      height={multiChart.plotH + 34}
                      fill="transparent"
                    />
                    <text
                      x={x}
                      y={multiChart.height - 10}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={active || idx === 1 ? '700' : '500'}
                      className={
                        active
                          ? 'fill-slate-950 dark:fill-white'
                          : 'fill-slate-500 dark:fill-slate-400'
                      }
                    >
                      {day.dayTag} ({day.date.slice(5)})
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </section>
  );
};
