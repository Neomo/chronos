import React from 'react';
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  RefreshCw,
  Snowflake,
  Sun,
} from 'lucide-react';
import {
  SkyAtmosphereInfo,
  WeatherConditionType,
  WeatherData,
} from '../types/chronos';

interface WeatherCardProps {
  weather: WeatherData | null;
  loading: boolean;
  error: string | null;
  cityLabel: string;
  coordSource: 'gps' | 'city' | 'timezone-est';
  previewCondition: WeatherConditionType | null;
  skyAtmosphere: SkyAtmosphereInfo;
  onRefresh: () => void;
  onSelectPreviewCondition: (condition: WeatherConditionType | null) => void;
}

const PREVIEW_OPTIONS: { id: WeatherConditionType | null; label: string }[] = [
  { id: null, label: '跟随实时' },
  { id: 'clear', label: '晴日' },
  { id: 'partly-cloudy', label: '多云' },
  { id: 'rain', label: '雨落' },
  { id: 'thunder', label: '雷电' },
];

function renderWeatherIcon(condition: WeatherConditionType) {
  const cls = 'w-8 h-8 shrink-0';
  switch (condition) {
    case 'clear':
      return <Sun className={`${cls} text-amber-500`} />;
    case 'partly-cloudy':
      return <CloudSun className={`${cls} text-amber-500 dark:text-amber-400`} />;
    case 'cloudy':
      return <Cloud className={`${cls} text-slate-500 dark:text-slate-400`} />;
    case 'fog':
      return <CloudFog className={`${cls} text-slate-400`} />;
    case 'rain':
    case 'heavy-rain':
      return <CloudRain className={`${cls} text-blue-600 dark:text-sky-400`} />;
    case 'snow':
      return <Snowflake className={`${cls} text-sky-500 dark:text-sky-300`} />;
    case 'thunder':
      return <CloudLightning className={`${cls} text-indigo-600 dark:text-sky-400`} />;
  }
}

export const WeatherCard: React.FC<WeatherCardProps> = ({
  weather,
  loading,
  error,
  cityLabel,
  coordSource,
  previewCondition,
  skyAtmosphere,
  onRefresh,
  onSelectPreviewCondition,
}) => {
  const activeCondition: WeatherConditionType =
    previewCondition ?? weather?.condition ?? 'clear';

  return (
    <section
      aria-label="当地实时天气与背景天象系统"
      className="rounded-xl bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/85 p-5 sm:p-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-900 dark:text-slate-100">当地实时天气</span>
            <span aria-hidden="true">·</span>
            <span>{cityLabel}</span>
            <span aria-hidden="true">·</span>
            <span>
              {coordSource === 'gps'
                ? 'GPS 实测位置'
                : coordSource === 'city'
                ? '城市定位坐标'
                : '时区估算位置'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              天色亮度：{skyAtmosphere.phaseLabel} ({skyAtmosphere.luminancePercent}%)
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            实时气象数据与页面背景天象、时间昼夜亮度联动同步。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100/90 dark:bg-slate-800/80">
            {PREVIEW_OPTIONS.map((opt) => {
              const active = previewCondition === opt.id;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => onSelectPreviewCondition(opt.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="刷新实时天气"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? '同步中' : '刷新天气'}</span>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="pt-5">
        {loading && !weather ? (
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-4 animate-pulse">
            <div className="col-span-2 h-16 rounded-lg bg-slate-100 dark:bg-slate-800/70" />
            <div className="h-16 rounded-lg bg-slate-100 dark:bg-slate-800/70" />
            <div className="h-16 rounded-lg bg-slate-100 dark:bg-slate-800/70" />
            <div className="h-16 rounded-lg bg-slate-100 dark:bg-slate-800/70" />
            <div className="h-16 rounded-lg bg-slate-100 dark:bg-slate-800/70" />
          </div>
        ) : error && !weather ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 px-4 rounded-lg border border-dashed border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              实时天气获取失败：{error}。您仍可通过右上角天象开关试看晴/云/雨/雷背景效果。
            </div>
            <button
              type="button"
              onClick={onRefresh}
              className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-medium whitespace-nowrap shrink-0"
            >
              重新获取
            </button>
          </div>
        ) : weather ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 items-center">
            <div className="col-span-2 flex items-center gap-4">
              {renderWeatherIcon(activeCondition)}
              <div>
                <div className="flex items-baseline gap-2.5">
                  <span className="text-3xl font-mono-tabular font-bold text-slate-900 dark:text-white">
                    {weather.temperature}°C
                  </span>
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {previewCondition
                      ? `${weather.conditionLabel} (背景试看中)`
                      : weather.conditionLabel}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                  体感 {weather.apparentTemperature}°C · 今日 {weather.tempMin}° / {weather.tempMax}°C
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">相对湿度</div>
              <div className="mt-1 text-lg font-mono-tabular font-semibold text-slate-900 dark:text-slate-50">
                {weather.humidity}%
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">实时风速</div>
              <div className="mt-1 text-lg font-mono-tabular font-semibold text-slate-900 dark:text-slate-50">
                {weather.windSpeed} km/h
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">云量覆盖</div>
              <div className="mt-1 text-lg font-mono-tabular font-semibold text-slate-900 dark:text-slate-50">
                {weather.cloudCover}%
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">降水概率 / 雨量</div>
              <div className="mt-1 text-lg font-mono-tabular font-semibold text-slate-900 dark:text-slate-50">
                {weather.precipitationProbability}% · {weather.precipitation}mm
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
};
