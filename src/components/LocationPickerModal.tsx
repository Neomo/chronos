import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { CompareCityTarget, GeoLocationState } from '../types/chronos';
import { MAJOR_CN_AND_GLOBAL_PLACES, WORLD_CITIES } from '../utils/chronos';
import { searchCitiesByName } from '../utils/weather';

interface LocationPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  geoState: GeoLocationState;
  currentTimeZone: string;
  onRequestGeolocation: () => void;
  onSelectManualPlace: (place: {
    cityLabel: string;
    shortCity: string;
    regionLabel?: string;
    timeZone: string;
    lat: number;
    lng: number;
  }) => void;
}

const POPULAR_CITIES = MAJOR_CN_AND_GLOBAL_PLACES.slice(0, 18);

export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  isOpen,
  onClose,
  geoState,
  currentTimeZone,
  onRequestGeolocation,
  onSelectManualPlace,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CompareCityTarget[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const localMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const fromCn = MAJOR_CN_AND_GLOBAL_PLACES.filter(
      (p) =>
        p.city.toLowerCase().includes(q) ||
        p.label.toLowerCase().includes(q) ||
        (p.region && p.region.toLowerCase().includes(q))
    ).map((p) => ({
      id: `local-${p.city}`,
      nameZh: p.label,
      countryZh: '中国',
      timeZone: p.timeZone,
      lat: p.lat,
      lng: p.lng,
    }));

    const fromWorld = WORLD_CITIES.filter(
      (c) =>
        c.id !== 'shanghai' &&
        (c.nameZh.toLowerCase().includes(q) ||
          c.nameEn.toLowerCase().includes(q) ||
          c.countryZh.toLowerCase().includes(q))
    ).map((c) => ({
      id: `world-${c.id}`,
      nameZh: c.nameZh,
      countryZh: c.countryZh,
      timeZone: c.timeZone,
      lat: c.lat,
      lng: c.lng,
    }));

    return [...fromCn, ...fromWorld].slice(0, 6);
  }, [query]);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setSearchError(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSearching(true);
      setSearchError(null);
      searchCitiesByName(q, controller.signal)
        .then((res) => {
          setResults(res);
          setSearching(false);
        })
        .catch((err: unknown) => {
          if ((err as { name?: string })?.name === 'AbortError') return;
          setSearchError(err instanceof Error ? err.message : '搜索失败');
          setSearching(false);
        });
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const mergedResults = useMemo(() => {
    const seen = new Set<string>();
    const combined: CompareCityTarget[] = [];
    for (const item of [...localMatches, ...results]) {
      const key = item.nameZh.split(' ')[0];
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(item);
    }
    return combined.slice(0, 8);
  }, [localMatches, results]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="地理位置与气象基准校准"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#131A26] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              设置实际地理位置与气象基准
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭位置设置"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Current Status & GPS Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
            <div className="space-y-0.5 text-xs">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                当前地点：{geoState.cityLabel}
              </div>
              <div className="text-slate-500 dark:text-slate-400 font-mono-tabular">
                {geoState.coordinates
                  ? `${geoState.coordinates.lat.toFixed(4)}°, ${geoState.coordinates.lng.toFixed(4)}° · `
                  : ''}
                {currentTimeZone}
              </div>
            </div>

            <button
              type="button"
              onClick={onRequestGeolocation}
              disabled={geoState.status === 'locating'}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {geoState.status === 'locating' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LocateFixed className="w-3.5 h-3.5" />
              )}
              <span>{geoState.status === 'locating' ? '定位解析中...' : 'GPS 自动精确定位'}</span>
            </button>
          </div>

          {geoState.status === 'denied' && (
            <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-lg px-3 py-2">
              浏览器未授予 GPS 定位权限，请在下方直接搜索或点选您所在的实际城市。
            </p>
          )}

          {/* Search City */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              搜索实际所在城市（支持中文或拼音/英文）
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="输入城市名称，如：武汉、成都、苏州、东京..."
                className="w-full pl-9 pr-9 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              {searching && (
                <Loader2 className="w-4 h-4 text-blue-600 dark:text-sky-400 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
              )}
            </div>

            {searchError && (
              <p className="mt-2 text-xs text-red-600 dark:text-red-400">{searchError}</p>
            )}

            {query.trim() && mergedResults.length > 0 && (
              <div className="mt-2 max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                {mergedResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectManualPlace({
                        cityLabel: item.nameZh,
                        shortCity: item.nameZh.split(' ')[0],
                        timeZone:
                          item.timeZone && item.timeZone !== 'auto'
                            ? item.timeZone
                            : currentTimeZone,
                        lat: item.lat,
                        lng: item.lng,
                      });
                      setQuery('');
                      onClose();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {item.nameZh}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.countryZh} · {item.timeZone}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-slate-400">
                      {item.lat.toFixed(2)}°, {item.lng.toFixed(2)}°
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick-pick Domestic & Major Cities */}
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              常用城市快速切换
            </div>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_CITIES.map((p) => {
                const isSelected = geoState.cityLabel === p.label;
                return (
                  <button
                    key={p.city}
                    type="button"
                    onClick={() => {
                      onSelectManualPlace({
                        cityLabel: p.label,
                        shortCity: p.city,
                        regionLabel: p.region,
                        timeZone: p.timeZone,
                        lat: p.lat,
                        lng: p.lng,
                      });
                      onClose();
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-xs transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-sky-400 dark:bg-sky-950/50 dark:text-sky-300 font-semibold'
                        : 'border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:border-blue-500 dark:hover:border-sky-400'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
