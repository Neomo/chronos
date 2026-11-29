import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { AnniversaryItem, FestivalItem, UiThemeStyle } from '../types/chronos';
import { createAnniversaryFromFestival } from '../utils/anniversary';
import { getZonedDateParts } from '../utils/chronos';
import { fetchYearFestivals } from '../utils/holidays';
import { LooseleafHighlighter, LooseleafTape } from './LooseleafDecor';
import { LooseleafStickerSvg } from './LooseleafStickerSvg';

interface FestivalOverviewPanelProps {
  items: AnniversaryItem[];
  trashedItems: AnniversaryItem[];
  now: Date;
  timeZone: string;
  uiTheme: UiThemeStyle;
  onBatchAddFestivals: (
    newItems: Omit<AnniversaryItem, 'id' | 'createdAt'>[]
  ) => string[];
  onFilterByTraditionalTag: () => void;
}

const AUTO_SYNCED_YEARS_KEY = 'chronoatlas_auto_synced_festival_years';

function loadSyncedYears(): number[] {
  try {
    const raw = localStorage.getItem(AUTO_SYNCED_YEARS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

function markYearSynced(year: number) {
  const existing = loadSyncedYears();
  if (!existing.includes(year)) {
    localStorage.setItem(AUTO_SYNCED_YEARS_KEY, JSON.stringify([...existing, year]));
  }
}

function getFestivalDayDiff(dateStr: string, todayParts: { year: number; month: number; day: number }): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetUtc = Date.UTC(y, m - 1, d);
  const todayUtc = Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day);
  return Math.round((targetUtc - todayUtc) / 86400000);
}

export const FestivalOverviewPanel: React.FC<FestivalOverviewPanelProps> = ({
  items,
  trashedItems,
  now,
  timeZone,
  uiTheme,
  onBatchAddFestivals,
  onFilterByTraditionalTag,
}) => {
  const todayParts = useMemo(() => getZonedDateParts(now, timeZone), [now, timeZone]);
  const currentYear = todayParts.year;

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [scope, setScope] = useState<'traditional' | 'all'>('traditional');
  const [collapsed, setCollapsed] = useState(false);

  const [festivals, setFestivals] = useState<FestivalItem[]>([]);
  const [apiSources, setApiSources] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const isLooseleaf = uiTheme === 'looseleaf';

  // Keep latest items snapshot in ref so auto-sync effect does not re-trigger on card edits
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const trashedRef = useRef(trashedItems);
  trashedRef.current = trashedItems;
  const onBatchAddRef = useRef(onBatchAddFestivals);
  onBatchAddRef.current = onBatchAddFestivals;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchYearFestivals(selectedYear, controller.signal)
      .then((result) => {
        setFestivals(result.festivals);
        setApiSources(result.apiSources);
        setLoading(false);

        // Automatically generate countdown cards for the current year's important traditional festivals
        if (selectedYear === currentYear) {
          const alreadyAutoSynced = loadSyncedYears().includes(currentYear);
          if (!alreadyAutoSynced) {
            const existingAll = [...itemsRef.current, ...trashedRef.current];
            const existingKeys = new Set(
              existingAll.map((a) => a.festivalKey).filter(Boolean)
            );
            const existingDateTitle = new Set(
              existingAll.map((a) => `${a.date}|${a.title}`)
            );

            const toCreate = result.festivals
              .filter((f) => f.isTraditional)
              .filter(
                (f) =>
                  !existingKeys.has(f.key) &&
                  !existingDateTitle.has(`${f.date}|${f.year} · ${f.name}`)
              )
              .map((f) => createAnniversaryFromFestival(f));

            markYearSynced(currentYear);
            if (toCreate.length > 0) {
              onBatchAddRef.current(toCreate);
              setSyncNotice(
                `已调用节假日 API 自动生成 ${currentYear} 年 ${toCreate.length} 张传统节日倒计时卡片`
              );
              window.setTimeout(() => setSyncNotice(null), 5000);
            }
          }
        }
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : '获取节日数据失败');
        setLoading(false);
      });

    return () => controller.abort();
  }, [selectedYear, currentYear, refreshNonce]);

  const activeFestivalKeys = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.festivalKey) set.add(item.festivalKey);
      set.add(`${item.date}|${item.title}`);
    }
    return set;
  }, [items]);

  const displayedFestivals = useMemo(() => {
    return scope === 'traditional'
      ? festivals.filter((f) => f.isTraditional)
      : festivals;
  }, [festivals, scope]);

  const nextUpcomingFestival = useMemo(() => {
    for (const f of displayedFestivals) {
      if (getFestivalDayDiff(f.date, todayParts) >= 0) {
        return { festival: f, diff: getFestivalDayDiff(f.date, todayParts) };
      }
    }
    return null;
  }, [displayedFestivals, todayParts]);

  const missingFestivals = useMemo(() => {
    return displayedFestivals.filter(
      (f) =>
        !activeFestivalKeys.has(f.key) &&
        !activeFestivalKeys.has(`${f.date}|${f.year} · ${f.name}`)
    );
  }, [displayedFestivals, activeFestivalKeys]);

  const handleSyncMissing = () => {
    if (missingFestivals.length === 0) {
      setSyncNotice(`${selectedYear} 年所选节日均已存在于纪念日列表中`);
      window.setTimeout(() => setSyncNotice(null), 3200);
      return;
    }
    const payloads = missingFestivals.map((f) => createAnniversaryFromFestival(f));
    onBatchAddFestivals(payloads);
    setSyncNotice(`已生成 ${payloads.length} 张 ${selectedYear} 年节日倒计时卡片`);
    window.setTimeout(() => setSyncNotice(null), 4000);
  };

  const handleAddSingleFestival = (festival: FestivalItem) => {
    onBatchAddFestivals([createAnniversaryFromFestival(festival)]);
    setSyncNotice(`已生成「${festival.year} · ${festival.name}」倒计时卡片`);
    window.setTimeout(() => setSyncNotice(null), 3200);
  };

  return (
    <section
      aria-label="当年重要传统节日速览"
      className={`relative rounded-xl border p-5 sm:p-6 ${
        isLooseleaf
          ? 'll-paper-card'
          : 'bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border-slate-200/85 dark:border-slate-800/85'
      }`}
    >
      {isLooseleaf && (
        <LooseleafTape
          rotate={1.4}
          className="hidden sm:inline-block absolute -top-2.5 right-16"
        />
      )}

      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {isLooseleaf ? (
            <div className="hidden sm:flex shrink-0 mt-0.5">
              <LooseleafStickerSvg stickerId="doodle-sparkle" size={40} />
            </div>
          ) : (
            <div className="hidden sm:flex w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 items-center justify-center shrink-0">
              <CalendarClock className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>节日速览</span>
              <span aria-hidden="true">·</span>
              <span>
                {apiSources.length > 0
                  ? `已连接 ${apiSources.join(' + ')}`
                  : '正在连接节假日 API'}
              </span>
              {nextUpcomingFestival && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 font-mono-tabular">
                    下一站：{nextUpcomingFestival.festival.name}（
                    {nextUpcomingFestival.diff === 0
                      ? '就是今天'
                      : `还有 ${nextUpcomingFestival.diff} 天`}
                    ）
                  </span>
                </>
              )}
            </div>

            <h2 className="mt-1 text-lg sm:text-xl font-bold tracking-tight text-slate-950 dark:text-white text-balance">
              {isLooseleaf ? (
                <>
                  {selectedYear} 年重要传统节日
                  <LooseleafHighlighter>速览与自动倒数</LooseleafHighlighter>
                </>
              ) : (
                `${selectedYear} 年重要传统节日速览`
              )}
            </h2>
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Year Switcher */}
          <div
            className="flex items-center gap-0.5 p-1 rounded-lg bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70"
            role="group"
            aria-label="选择节日年份"
          >
            {[currentYear, currentYear + 1].map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium font-mono-tabular transition-colors whitespace-nowrap shrink-0 ${
                  selectedYear === yr
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {yr} 年
              </button>
            ))}
          </div>

          {/* Scope Switcher */}
          <div
            className="flex items-center gap-0.5 p-1 rounded-lg bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70"
            role="group"
            aria-label="筛选节日类型"
          >
            <button
              type="button"
              onClick={() => setScope('traditional')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                scope === 'traditional'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              传统节日
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                scope === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              含法定假日
            </button>
          </div>

          <button
            type="button"
            onClick={handleSyncMissing}
            disabled={loading || displayedFestivals.length === 0}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
              missingFestivals.length > 0
                ? isLooseleaf
                  ? 'bg-[#2a2420] hover:bg-[#3f3731] text-[#fbf8f1] dark:bg-[#f8dc4c] dark:text-[#2a2420]'
                  : 'bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                : 'border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 hover:border-slate-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {missingFestivals.length > 0
                ? `生成 ${missingFestivals.length} 张节日卡片`
                : '已全部同步至列表'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setRefreshNonce((n) => n + 1)}
            aria-label="刷新节日 API 数据"
            title="重新请求节假日 API"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? '展开节日速览' : '收起节日速览'}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {collapsed ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>展开</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>收起</span>
              </>
            )}
          </button>
        </div>
      </div>

      {syncNotice && (
        <div className="mt-3 px-3.5 py-2 rounded-lg bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-3">
          <span>{syncNotice}</span>
          <button
            type="button"
            onClick={onFilterByTraditionalTag}
            className="font-medium underline underline-offset-4 shrink-0"
          >
            筛选查看节日卡片
          </button>
        </div>
      )}

      {/* Collapsible Body */}
      {!collapsed && (
        <div className="mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-800/80">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-28 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 animate-pulse p-3.5"
                />
              ))}
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 flex items-center justify-between gap-4 text-xs">
              <span className="text-red-700 dark:text-red-300">{error}</span>
              <button
                type="button"
                onClick={() => setRefreshNonce((n) => n + 1)}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium shrink-0"
              >
                重试请求
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
              {displayedFestivals.map((festival) => {
                const diff = getFestivalDayDiff(festival.date, todayParts);
                const isToday = diff === 0;
                const isUpcoming = diff > 0;
                const isNextHighlight = nextUpcomingFestival?.festival.key === festival.key;
                const isSynced =
                  activeFestivalKeys.has(festival.key) ||
                  activeFestivalKeys.has(`${festival.date}|${festival.year} · ${festival.name}`);

                return (
                  <div
                    key={festival.key}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                      isNextHighlight
                        ? isLooseleaf
                          ? 'bg-[#f8f2de] dark:bg-[#27251d] border-[#df6b3c]/70 dark:border-[#ee8255]/70'
                          : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-400/70 dark:border-amber-700/70'
                        : isLooseleaf
                        ? 'bg-[#fbf8f1] dark:bg-[#242824] border-[#8e887f]/35 dark:border-slate-700/70'
                        : 'bg-slate-50/75 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-800/80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {festival.name}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                          {festival.lunarLabel}
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-baseline gap-1.5">
                        <span
                          className={`text-lg font-bold font-mono-tabular ${
                            isToday
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : isUpcoming
                              ? isNextHighlight
                                ? 'text-[#c2412d] dark:text-amber-300'
                                : 'text-blue-700 dark:text-sky-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {isToday
                            ? '就是今天'
                            : isUpcoming
                            ? `还有 ${diff} 天`
                            : `已过 ${Math.abs(diff)} 天`}
                        </span>
                        {isNextHighlight && (
                          <span className="text-[11px] font-medium text-[#c2412d] dark:text-amber-300">
                            · 最近到来
                          </span>
                        )}
                      </div>

                      <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
                        {festival.date}
                        {festival.holidayDays ? ` · 放假 ${festival.holidayDays} 天` : ''}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {festival.customsSummary}
                      </span>

                      {isSynced ? (
                        <button
                          type="button"
                          onClick={onFilterByTraditionalTag}
                          title="点击筛选查看已生成的节日卡片"
                          className="flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>已在列表</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAddSingleFestival(festival)}
                          className="flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>生成卡片</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
