import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { CityInfo } from '../types/chronos';
import {
  getDayDeltaLabel,
  getHourDifferenceLabel,
  getZonedDateParts,
  WORLD_CITIES,
} from '../utils/chronos';

interface TimezoneMatrixProps {
  now: Date;
  activeTimeZone: string;
  localTimeZone: string;
  localCityLabel?: string;
  pinnedCityIds: string[];
  onSwitchTimeZone: (tz: string) => void;
  onAddCity: (cityId: string) => void;
  onRemoveCity: (cityId: string) => void;
}

export const TimezoneMatrix: React.FC<TimezoneMatrixProps> = ({
  now,
  activeTimeZone,
  localTimeZone,
  localCityLabel,
  pinnedCityIds,
  onSwitchTimeZone,
  onAddCity,
  onRemoveCity,
}) => {
  const [scrubHours, setScrubHours] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddPanel, setShowAddPanel] = useState(false);

  const previewDate = useMemo(() => {
    return new Date(now.getTime() + scrubHours * 3600 * 1000);
  }, [now, scrubHours]);

  const baseParts = useMemo(
    () => getZonedDateParts(previewDate, activeTimeZone),
    [previewDate, activeTimeZone]
  );

  const pinnedCities = useMemo(() => {
    return pinnedCityIds
      .map((id) => WORLD_CITIES.find((c) => c.id === id))
      .filter((c): c is CityInfo => Boolean(c));
  }, [pinnedCityIds]);

  const availableCities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WORLD_CITIES.filter(
      (c) =>
        !pinnedCityIds.includes(c.id) &&
        (q === '' ||
          c.nameZh.toLowerCase().includes(q) ||
          c.nameEn.toLowerCase().includes(q) ||
          c.countryZh.toLowerCase().includes(q) ||
          c.timeZone.toLowerCase().includes(q))
    );
  }, [pinnedCityIds, searchQuery]);

  // 24-hour band helper: build 24 cells starting at hour 0 of each city aligned to current active hour
  const baseHourSlots = useMemo(() => {
    return Array.from({ length: 24 }, (_, idx) => idx);
  }, []);

  return (
    <section
      id="timezones"
      aria-label="多时区实时切换与小时差对比仪表盘"
      className="rounded-xl bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/85 p-5 sm:p-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800/80">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-50">
            全球时区与当天小时差矩阵
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            点击任意城市即可切换主时钟基准；拖动下方时间推演滑块，直观比对各城市当日营业时段与昼夜差异。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTimeZone !== localTimeZone && (
            <button
              type="button"
              onClick={() => onSwitchTimeZone(localTimeZone)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>恢复本地基准</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAddPanel((v) => !v)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAddPanel ? '收起城市列表' : '添加对比城市'}</span>
          </button>
        </div>
      </div>

      {/* Add City Panel */}
      {showAddPanel && (
        <div className="py-4 border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center gap-2 max-w-md mb-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索城市、国家或 IANA 时区..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>
          </div>

          {availableCities.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {WORLD_CITIES.length === pinnedCityIds.length
                ? '所有预设国际枢纽城市均已加入对比列表。'
                : '未找到匹配的城市，请尝试其他关键词。'}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {availableCities.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => onAddCity(city.id)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 text-xs text-slate-700 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 dark:hover:border-sky-400 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
                >
                  + {city.nameZh} ({city.countryZh})
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Interactive Hour Difference Scrubber */}
      <div className="py-4 border-b border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
            当天小时差推演：
          </span>
          <span className="font-mono-tabular text-xs font-semibold text-blue-600 dark:text-sky-400">
            {scrubHours === 0
              ? '当前实时'
              : `${scrubHours > 0 ? `+${scrubHours}` : scrubHours} 小时 (${baseParts.formattedTime.slice(0, 5)})`}
          </span>
        </div>

        <div className="flex items-center gap-3 flex-1 max-w-lg">
          <span className="font-mono-tabular text-[11px] text-slate-400">-12h</span>
          <input
            type="range"
            min={-12}
            max={12}
            step={1}
            value={scrubHours}
            onChange={(e) => setScrubHours(Number(e.target.value))}
            aria-label="小时差推演滑块"
            className="w-full accent-blue-600 dark:accent-sky-400 cursor-pointer"
          />
          <span className="font-mono-tabular text-[11px] text-slate-400">+12h</span>
          {scrubHours !== 0 && (
            <button
              type="button"
              onClick={() => setScrubHours(0)}
              className="text-xs text-blue-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
            >
              归零
            </button>
          )}
        </div>
      </div>

      {/* City Comparison Matrix Table & 24h Intra-day Strip */}
      <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/70">
        {pinnedCities.map((city) => {
          const cityParts = getZonedDateParts(previewDate, city.timeZone);
          const { diffHoursText, diffMinutes } = getHourDifferenceLabel(
            baseParts.offsetMinutes,
            cityParts.offsetMinutes
          );
          const dayDelta = getDayDeltaLabel(previewDate, activeTimeZone, city.timeZone);
          const isActive = city.timeZone === activeTimeZone;
          const isDaylight = cityParts.hour >= 7 && cityParts.hour < 19;
          const isWorkHour = cityParts.hour >= 9 && cityParts.hour < 18;

          const isLocalTzMatch = city.timeZone === localTimeZone && Boolean(localCityLabel);
          const displayCityName = isLocalTzMatch ? localCityLabel! : city.nameZh;

          return (
            <div
              key={city.id}
              className={`py-3.5 px-2 -mx-2 rounded-lg transition-colors flex flex-col xl:flex-row xl:items-center justify-between gap-4 ${
                isActive
                  ? 'bg-blue-50/70 dark:bg-sky-950/25'
                  : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/35'
              }`}
            >
              {/* Left: City & Switch Trigger */}
              <div className="flex items-center justify-between sm:justify-start gap-4 min-w-[260px]">
                <button
                  type="button"
                  onClick={() => onSwitchTimeZone(city.timeZone)}
                  className="text-left group focus:outline-none"
                  title="点击将此城市切换为主时钟基准时区"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors">
                      {displayCityName}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      {city.countryZh}
                    </span>
                    {isActive && (
                      <span className="text-[11px] font-medium text-blue-600 dark:text-sky-400">
                        · 当前主显示
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                    <span>{city.timeZone}</span>
                    <span aria-hidden="true">·</span>
                    <span>{cityParts.offsetLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{diffHoursText}</span>
                    <span aria-hidden="true">·</span>
                    <span>{dayDelta}</span>
                  </div>
                </button>
              </div>

              {/* Center: 24-Hour Intra-day Alignment Band */}
              <div className="flex-1 max-w-xl">
                <div className="grid grid-cols-24 gap-0.5 items-center">
                  {baseHourSlots.map((slotIdx) => {
                    // Align slot to base timezone hour = slotIdx
                    const offsetHourDiff = Math.round(diffMinutes / 60);
                    const targetHour = ((slotIdx + offsetHourDiff) % 24 + 24) % 24;
                    const isBaseCurrentHour = slotIdx === baseParts.hour;
                    const slotIsWork = targetHour >= 9 && targetHour < 18;
                    const slotIsDay = targetHour >= 6 && targetHour < 20;

                    let barColor = 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500';
                    if (slotIsWork) {
                      barColor = 'bg-blue-500/20 dark:bg-sky-500/25 text-blue-800 dark:text-sky-200';
                    } else if (slotIsDay) {
                      barColor = 'bg-amber-400/20 dark:bg-amber-500/15 text-amber-800 dark:text-amber-200';
                    }

                    return (
                      <div
                        key={slotIdx}
                        title={`${city.nameZh} ${targetHour.toString().padStart(2, '0')}:00`}
                        className={`h-7 flex items-center justify-center rounded-[3px] text-[10px] font-mono-tabular select-none transition-all ${barColor} ${
                          isBaseCurrentHour
                            ? 'ring-2 ring-slate-900 dark:ring-white font-bold z-10'
                            : ''
                        }`}
                      >
                        {targetHour}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                  <span>蓝色块：09–18 工作时段</span>
                  <span>琥珀块：晨昏时段</span>
                  <span>深灰块：夜间休息</span>
                </div>
              </div>

              {/* Right: Live Digital Time & Actions */}
              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                <div className="text-left xl:text-right">
                  <div className="font-mono-tabular text-lg font-bold text-slate-900 dark:text-slate-50">
                    {cityParts.formattedTime.slice(0, 5)}
                    <span className="text-xs font-normal text-slate-400 dark:text-slate-500 ml-0.5">
                      :{cityParts.formattedTime.slice(6, 8)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {cityParts.month}月{cityParts.day}日 · {isWorkHour ? '办公时段' : isDaylight ? '日间' : '夜间'}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => onSwitchTimeZone(city.timeZone)}
                      aria-label={`切换到 ${city.nameZh} 时区`}
                      title="切换为主时区"
                      className="p-2 rounded-lg text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                    </button>
                  )}
                  {pinnedCities.length > 2 && (
                    <button
                      type="button"
                      onClick={() => onRemoveCity(city.id)}
                      aria-label={`移除 ${city.nameZh}`}
                      title="移除城市"
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
