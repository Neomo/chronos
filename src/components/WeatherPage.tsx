import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Droplets,
  Eye,
  Gauge,
  LocateFixed,
  RefreshCw,
  Shirt,
  Sun,
  Sunrise,
  Sunset,
  Umbrella,
  Wind,
} from 'lucide-react';
import {
  DetailedWeatherForecast,
  GeoLocationState,
  SkyAtmosphereInfo,
  SolarDaylightInfo,
  TemperatureUnit,
  UiThemeStyle,
  WeatherConditionType,
} from '../types/chronos';
import {
  fetchDetailedWeatherForecast,
  formatTempValue,
  formatWindDirection,
} from '../utils/weather';
import { AnimatedWeatherIcon } from './AnimatedWeatherIcon';
import { CityWeatherComparison } from './CityWeatherComparison';
import { LooseleafHighlighter, LooseleafTape } from './LooseleafDecor';
import { LooseleafStickerSvg } from './LooseleafStickerSvg';
import { SevenDayObservationChart, ThreeDayTrendPanel } from './WeatherTrendCharts';

interface WeatherPageProps {
  cityLabel: string;
  activeTimeZone: string;
  timeZoneOffsetLabel?: string;
  solarInfo: SolarDaylightInfo;
  geoState: GeoLocationState;
  skyAtmosphere: SkyAtmosphereInfo;
  previewCondition: WeatherConditionType | null;
  uiTheme: UiThemeStyle;
  onSelectPreviewCondition: (condition: WeatherConditionType | null) => void;
  onRequestGeolocation: () => void;
  onOpenLocationPicker?: () => void;
  onBackToDashboard: () => void;
}

const PREVIEW_OPTIONS: { id: WeatherConditionType | null; label: string }[] = [
  { id: null, label: '跟随实时' },
  { id: 'clear', label: '晴朗' },
  { id: 'partly-cloudy', label: '多云' },
  { id: 'rain', label: '降雨' },
  { id: 'snow', label: '降雪' },
  { id: 'thunder', label: '雷电' },
];

export const WeatherPage: React.FC<WeatherPageProps> = ({
  cityLabel,
  activeTimeZone,
  timeZoneOffsetLabel,
  solarInfo,
  geoState,
  skyAtmosphere,
  previewCondition,
  uiTheme,
  onSelectPreviewCondition,
  onRequestGeolocation,
  onOpenLocationPicker,
  onBackToDashboard,
}) => {
  const [unit, setUnit] = useState<TemperatureUnit>(() => {
    const saved = localStorage.getItem('chronoatlas_temp_unit');
    return saved === 'F' ? 'F' : 'C';
  });

  useEffect(() => {
    localStorage.setItem('chronoatlas_temp_unit', unit);
  }, [unit]);

  const [forecast, setForecast] = useState<DetailedWeatherForecast | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState<number>(0);

  const isLooseleaf = uiTheme === 'looseleaf';

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchDetailedWeatherForecast(solarInfo.lat, solarInfo.lng, activeTimeZone, controller.signal)
      .then((data) => {
        setForecast(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : '气象数据加载失败');
        setLoading(false);
      });

    return () => controller.abort();
  }, [solarInfo.lat, solarInfo.lng, activeTimeZone, refreshNonce]);

  const activeCondition: WeatherConditionType =
    previewCondition ?? forecast?.current.condition ?? 'clear';

  // Practical data-driven life & travel advisories
  const advisories = useMemo(() => {
    if (!forecast) return [];
    const cur = forecast.current;
    const apparent = cur.apparentTemperature;
    const diurnalSwing = cur.tempMax - cur.tempMin;

    const clothingText =
      apparent >= 28
        ? '天气炎热，建议穿着轻薄透气短袖、亚麻或速干面料衣物。'
        : apparent >= 20
        ? '体感温暖舒适，单穿长袖衬衫、薄针织或短袖配薄外套即可。'
        : apparent >= 12
        ? `体感偏凉，建议风衣、夹克或针织衫；今日昼夜温差 ${diurnalSwing.toFixed(1)}°C，早晚注意添衣。`
        : apparent >= 3
        ? '气温较冷，建议毛衣搭配保暖羽绒服或厚大衣，注意颈部保暖。'
        : '寒冷天气，请穿戴防风厚羽绒服、围巾与手套做好全面防寒。';

    const rainProb = cur.precipitationProbability;
    const umbrellaText =
      cur.condition === 'rain' || cur.condition === 'heavy-rain' || cur.condition === 'thunder'
        ? `当前有降水过程（今日降水概率 ${rainProb}%），出门务必携带雨具并注意路面防滑。`
        : cur.condition === 'snow'
        ? '今日存在降雪，外出请注意保暖与防滑鞋履。'
        : rainProb >= 40
        ? `今日最高降水概率 ${rainProb}%，建议包内常备折叠晴雨伞以防阵雨。`
        : `今日降水概率仅 ${rainProb}%，天气整体平稳，放心安排出行。`;

    const uv = cur.uvIndexMax;
    const uvText =
      uv >= 8
        ? `紫外线极强（UV ${uv}），正午尽量避免直晒，建议防晒霜 + 遮阳帽 + 墨镜。`
        : uv >= 5
        ? `紫外线中等偏强（UV ${uv}），户外活动建议涂抹防晒并适时补水。`
        : uv >= 3
        ? `紫外线温和（UV ${uv}），日常通勤可适当防护。`
        : `紫外线较弱（UV ${uv}），无需过度防晒，适合适度日照。`;

    const aqi = forecast.airQuality?.usAqi;
    const airText =
      aqi !== undefined
        ? aqi <= 50
          ? `空气质量优（US AQI ${aqi}，PM2.5 ${forecast.airQuality?.pm25} μg/m³），非常适合开窗通风与户外有氧运动。`
          : aqi <= 100
          ? `空气质量良好（US AQI ${aqi}），可正常进行户外锻炼与室内换气。`
          : `当前空气指数偏高（US AQI ${aqi}），敏感人群户外运动建议佩戴防护口罩并减少开窗时长。`
        : `当前风速 ${cur.windSpeed} km/h，大气扩散条件${cur.windSpeed >= 10 ? '良好' : '一般'}，适合适时通风。`;

    return [
      { id: 'cloth', title: '穿衣体感建议', detail: clothingText, icon: Shirt },
      { id: 'rain', title: '出行雨具提示', detail: umbrellaText, icon: Umbrella },
      { id: 'uv', title: '紫外线防护', detail: uvText, icon: Sun },
      { id: 'air', title: '通风与户外运动', detail: airText, icon: Eye },
    ];
  }, [forecast]);

  const heroAmbientClass = useMemo(() => {
    if (isLooseleaf) return 'll-paper-card';
    switch (activeCondition) {
      case 'clear':
        return 'bg-gradient-to-br from-sky-50/95 via-white/90 to-amber-50/90 dark:from-[#132238]/92 dark:via-[#131A26]/92 dark:to-[#241f18]/90 border-slate-200/85 dark:border-slate-800/85';
      case 'rain':
      case 'heavy-rain':
      case 'thunder':
        return 'bg-gradient-to-br from-slate-100/95 via-white/90 to-blue-50/90 dark:from-[#0f1729]/95 dark:via-[#131A26]/92 dark:to-[#172136]/92 border-slate-200/85 dark:border-slate-800/85';
      default:
        return 'bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border-slate-200/85 dark:border-slate-800/85';
    }
  }, [isLooseleaf, activeCondition]);

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/85 dark:border-slate-800/85 bg-white/85 dark:bg-[#131A26]/85 backdrop-blur-md text-slate-700 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回时空总览</span>
          </button>

          <button
            type="button"
            onClick={onOpenLocationPicker ?? onRequestGeolocation}
            title="点击校准 GPS 定位或切换实际城市"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/85 dark:border-slate-800/85 bg-white/85 dark:bg-[#131A26]/85 backdrop-blur-md text-slate-700 dark:text-slate-200 hover:border-blue-500 dark:hover:border-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            <LocateFixed className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
            <span>
              {geoState.status === 'locating'
                ? '定位获取中...'
                : `${cityLabel} · ${solarInfo.lat.toFixed(4)}°, ${solarInfo.lng.toFixed(4)}°`}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Weather scene preview switcher */}
          <div
            className="hidden sm:flex items-center gap-0.5 p-1 rounded-lg bg-white/75 dark:bg-slate-800/75 backdrop-blur-md border border-slate-200/70 dark:border-slate-700/70"
            role="group"
            aria-label="气象场景预览"
          >
            {PREVIEW_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => onSelectPreviewCondition(opt.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  previewCondition === opt.id
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* °C / °F Unit Switcher */}
          <div
            className="flex items-center gap-0.5 p-1 rounded-lg bg-white/75 dark:bg-slate-800/75 backdrop-blur-md border border-slate-200/70 dark:border-slate-700/70"
            role="group"
            aria-label="切换温度单位"
          >
            {(['C', 'F'] as TemperatureUnit[]).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUnit(u)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono-tabular font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  unit === u
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                °{u}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setRefreshNonce((n) => n + 1)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/85 dark:border-slate-800/85 bg-white/85 dark:bg-[#131A26]/85 backdrop-blur-md text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? '更新中' : '刷新数据'}</span>
          </button>
        </div>
      </div>

      {/* Hero Real-Time Weather Big Card */}
      <section
        aria-label="当地实时天气核心看板"
        className={`relative rounded-2xl border p-6 sm:p-8 ${heroAmbientClass}`}
      >
        {isLooseleaf && (
          <>
            <LooseleafTape className="hidden sm:inline-block absolute -top-2.5 left-12" rotate={-2} />
            <div
              aria-hidden="true"
              className="hidden sm:block absolute -top-5 right-5 pointer-events-none select-none rotate-6"
            >
              <LooseleafStickerSvg stickerId="doodle-sun" size={46} />
            </div>
          </>
        )}

        {loading && !forecast ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-28 rounded-xl bg-slate-200/60 dark:bg-slate-800/60" />
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-16 rounded-lg bg-slate-200/60 dark:bg-slate-800/60" />
              ))}
            </div>
          </div>
        ) : error && !forecast ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-red-600 dark:text-red-400">
              获取气象观测数据失败：{error}
            </p>
            <button
              type="button"
              onClick={() => setRefreshNonce((n) => n + 1)}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-medium"
            >
              重新请求 Open-Meteo 气象服务
            </button>
          </div>
        ) : forecast ? (
          <>
            {/* Hero Main Row */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 pb-7 border-b border-slate-200/80 dark:border-slate-800/80">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {cityLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    {activeTimeZone}
                    {timeZoneOffsetLabel ? ` ${timeZoneOffsetLabel}` : ''}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    天象阶段：{skyAtmosphere.phaseLabel} ({skyAtmosphere.luminancePercent}%)
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline gap-4 pt-1">
                  <span className="text-5xl sm:text-6xl font-mono-tabular font-bold tracking-tight text-slate-950 dark:text-white">
                    {formatTempValue(forecast.current.temperature, unit)}°
                    <span className="text-2xl sm:text-3xl font-semibold text-slate-500 dark:text-slate-400">
                      {unit}
                    </span>
                  </span>

                  <div>
                    <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                      {previewCondition
                        ? `${forecast.current.conditionLabel}（天象试看中）`
                        : forecast.current.conditionLabel}
                    </div>
                    <div className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-mono-tabular">
                      体感 {formatTempValue(forecast.current.apparentTemperature, unit)}°{unit} ·
                      今日最高 {formatTempValue(forecast.current.tempMax, unit)}° / 最低{' '}
                      {formatTempValue(forecast.current.tempMin, unit)}°{unit}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                  <span className="flex items-center gap-1.5">
                    <Sunrise className="w-3.5 h-3.5 text-amber-500" />
                    日出 {solarInfo.sunriseTime}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Sunset className="w-3.5 h-3.5 text-orange-500" />
                    日落 {solarInfo.sunsetTime}
                  </span>
                  <span>
                    日照总长 {solarInfo.totalDaylightFormatted}
                  </span>
                </div>
              </div>

              {/* Large Animated Vector Meteorological Icon Showcase */}
              <div className="flex items-center justify-center lg:justify-end">
                <div className="relative w-36 h-36 sm:w-40 sm:h-40 rounded-2xl border border-slate-200/75 dark:border-slate-700/75 bg-white/65 dark:bg-slate-900/50 backdrop-blur-sm flex flex-col items-center justify-center gap-2 shadow-xs">
                  <AnimatedWeatherIcon
                    condition={activeCondition}
                    isDay={forecast.current.isDay}
                    size="xl"
                  />
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    {forecast.current.isDay ? '昼间观测' : '夜间观测'} · WMO #{forecast.current.weatherCode}
                  </span>
                </div>
              </div>
            </div>

            {/* 6-Cell Meteorological Telemetry Grid */}
            <div className="pt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-6 gap-y-5">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-blue-500" />
                  <span>相对湿度</span>
                </div>
                <div className="mt-1 text-xl font-bold font-mono-tabular text-slate-900 dark:text-white">
                  {forecast.current.humidity}%
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {forecast.current.humidity >= 75
                    ? '湿度偏高'
                    : forecast.current.humidity <= 35
                    ? '空气干燥'
                    : '体感适宜'}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5 text-sky-500" />
                  <span>实时风速风向</span>
                </div>
                <div className="mt-1 text-xl font-bold font-mono-tabular text-slate-900 dark:text-white">
                  {forecast.current.windSpeed} km/h
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular flex items-center gap-1">
                  <Compass className="w-3 h-3" />
                  <span>
                    {formatWindDirection(forecast.current.windDirection)} ({forecast.current.windDirection}°)
                  </span>
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Gauge className="w-3.5 h-3.5 text-indigo-500" />
                  <span>海平面气压</span>
                </div>
                <div className="mt-1 text-xl font-bold font-mono-tabular text-slate-900 dark:text-white">
                  {forecast.current.surfacePressure} hPa
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {forecast.current.surfacePressure >= 1018
                    ? '高压稳定'
                    : forecast.current.surfacePressure <= 1005
                    ? '低压扰动'
                    : '常压平稳'}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">云量 / 降水概率</div>
                <div className="mt-1 text-xl font-bold font-mono-tabular text-slate-900 dark:text-white">
                  {forecast.current.cloudCover}% · {forecast.current.precipitationProbability}%
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                  实时雨量 {forecast.current.precipitation} mm
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <span>最大紫外线 (UV)</span>
                </div>
                <div className="mt-1 text-xl font-bold font-mono-tabular text-slate-900 dark:text-white">
                  {forecast.current.uvIndexMax}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {forecast.current.uvIndexMax >= 6
                    ? '高强度 · 需防晒'
                    : forecast.current.uvIndexMax >= 3
                    ? '中等强度'
                    : '低强度 · 温和'}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">空气质量 (US AQI)</div>
                <div className="mt-1 text-xl font-bold font-mono-tabular text-slate-900 dark:text-white">
                  {forecast.airQuality ? (
                    <>
                      {forecast.airQuality.usAqi}{' '}
                      <span className="text-sm font-semibold">
                        ({forecast.airQuality.levelLabel})
                      </span>
                    </>
                  ) : (
                    '--'
                  )}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                  {forecast.airQuality
                    ? `PM2.5 ${forecast.airQuality.pm25} · PM10 ${forecast.airQuality.pm10}`
                    : '暂无空气监测站'}
                </div>
              </div>
            </div>
          </>
        ) : null}
      </section>

      {/* 3-Day Interactive Trend (Yesterday / Today / Tomorrow) */}
      {forecast && (
        <ThreeDayTrendPanel days={forecast.days} unit={unit} uiTheme={uiTheme} />
      )}

      {/* 7-Day Long-Term Thermal Trend Line Chart (Starting from Yesterday) */}
      {forecast && (
        <SevenDayObservationChart days={forecast.days} unit={unit} uiTheme={uiTheme} />
      )}

      {/* Multi-City Temperature Comparison & Charts */}
      {forecast && (
        <CityWeatherComparison
          baseCityLabel={cityLabel}
          baseTimeZone={activeTimeZone}
          baseCurrentTemp={forecast.current.temperature}
          baseCondition={forecast.current.condition}
          baseConditionLabel={forecast.current.conditionLabel}
          baseHumidity={forecast.current.humidity}
          baseWindSpeed={forecast.current.windSpeed}
          baseDays={forecast.days}
          unit={unit}
          uiTheme={uiTheme}
        />
      )}

      {/* Life & Travel Meteorological Advisories */}
      {advisories.length > 0 && (
        <section
          aria-label="生活与出行气象指数"
          className={`rounded-xl border p-5 sm:p-6 ${
            isLooseleaf
              ? 'll-paper-card'
              : 'bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border-slate-200/85 dark:border-slate-800/85'
          }`}
        >
          <div className="pb-3 border-b border-slate-200/80 dark:border-slate-800/80">
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              {isLooseleaf ? (
                <LooseleafHighlighter>生活与出行气象指南</LooseleafHighlighter>
              ) : (
                '生活与出行气象指南'
              )}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              基于当前体感温度、温差幅度、降水概率、紫外线与实时 AQI 综合生成。
            </p>
          </div>

          <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {advisories.map((adv) => {
              const Icon = adv.icon;
              return (
                <div key={adv.id} className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <Icon className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                    <span>{adv.title}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {adv.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
