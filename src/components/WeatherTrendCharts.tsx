import React, { useMemo, useState } from 'react';
import { Droplets, Sun, Sunrise, Sunset, Wind } from 'lucide-react';
import { DailyWeatherPoint, TemperatureUnit, UiThemeStyle } from '../types/chronos';
import { formatTempDiff, formatTempValue } from '../utils/weather';
import { AnimatedWeatherIcon } from './AnimatedWeatherIcon';
import { LooseleafHighlighter } from './LooseleafDecor';

interface ThreeDayTrendPanelProps {
  days: DailyWeatherPoint[];
  unit: TemperatureUnit;
  uiTheme: UiThemeStyle;
}

export const ThreeDayTrendPanel: React.FC<ThreeDayTrendPanelProps> = ({
  days,
  unit,
  uiTheme,
}) => {
  // days[0] = 昨天, days[1] = 今天, days[2] = 明天
  const threeDays = useMemo(() => days.slice(0, 3), [days]);
  const [selectedIdx, setSelectedIdx] = useState<number>(1);
  const [hoverHourIdx, setHoverHourIdx] = useState<number | null>(null);

  const safeSelectedIdx = selectedIdx < threeDays.length ? selectedIdx : 0;
  const activeDay = threeDays[safeSelectedIdx];
  const isLooseleaf = uiTheme === 'looseleaf';

  const rangeBounds = useMemo(() => {
    if (threeDays.length === 0) return { min: 0, max: 30 };
    const min = Math.min(...threeDays.map((d) => d.tempMin));
    const max = Math.max(...threeDays.map((d) => d.tempMax));
    return { min, max: max === min ? min + 1 : max };
  }, [threeDays]);

  // 24-hour SVG curve geometry for the clicked day
  const hourlyChart = useMemo(() => {
    const pts = activeDay?.hourly || [];
    if (pts.length === 0) return null;

    const width = 760;
    const height = 180;
    const padL = 38;
    const padR = 18;
    const padT = 22;
    const padB = 30;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const vals = pts.map((p) => formatTempValue(p.temperature, unit));
    const minV = Math.floor(Math.min(...vals) - 1.5);
    const maxV = Math.ceil(Math.max(...vals) + 1.5);
    const span = Math.max(2, maxV - minV);

    const coords = pts.map((p, i) => {
      const val = vals[i];
      const x = padL + (i / Math.max(1, pts.length - 1)) * plotW;
      const y = padT + (1 - (val - minV) / span) * plotH;
      return { x, y, val, point: p, index: i };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
      padT + plotH
    ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

    const yTicks = [minV, Math.round((minV + maxV) / 2), maxV];

    return { width, height, padL, padR, padT, padB, plotH, coords, linePath, areaPath, yTicks };
  }, [activeDay, unit]);

  if (threeDays.length === 0) return null;

  const activeHourPoint =
    hoverHourIdx !== null && activeDay?.hourly[hoverHourIdx]
      ? activeDay.hourly[hoverHourIdx]
      : activeDay?.hourly[12] || activeDay?.hourly[0] || null;

  return (
    <section
      aria-label="昨天今天明天三日气温走势"
      className={`rounded-xl border p-5 sm:p-6 ${
        isLooseleaf
          ? 'll-paper-card'
          : 'bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border-slate-200/85 dark:border-slate-800/85'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
        <div>
          <h2 className="text-lg font-bold text-slate-950 dark:text-white">
            {isLooseleaf ? (
              <LooseleafHighlighter>三日气温走势（昨天 · 今天 · 明天）</LooseleafHighlighter>
            ) : (
              '三日气温走势（昨天 · 今天 · 明天）'
            )}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            点击任意一日卡片，下方即刻切换该日 24 小时逐时气温变化曲线与降水、紫外线详情。
          </p>
        </div>

        {activeDay && (
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular shrink-0">
            <span className="flex items-center gap-1">
              <Sunrise className="w-3.5 h-3.5 text-amber-500" />
              <span>{activeDay.sunrise}</span>
            </span>
            <span className="flex items-center gap-1">
              <Sunset className="w-3.5 h-3.5 text-orange-500" />
              <span>{activeDay.sunset}</span>
            </span>
          </div>
        )}
      </div>

      {/* 3 Interactive Day Cards */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        {threeDays.map((day, idx) => {
          const isSelected = idx === safeSelectedIdx;
          const minFmt = formatTempValue(day.tempMin, unit, 0);
          const maxFmt = formatTempValue(day.tempMax, unit, 0);
          const barLeft =
            ((day.tempMin - rangeBounds.min) / (rangeBounds.max - rangeBounds.min)) * 100;
          const barWidth = Math.max(
            12,
            ((day.tempMax - day.tempMin) / (rangeBounds.max - rangeBounds.min)) * 100
          );

          const prevDay = idx > 0 ? threeDays[idx - 1] : null;
          const deltaMax = prevDay ? day.tempMax - prevDay.tempMax : null;

          return (
            <button
              key={day.date}
              type="button"
              onClick={() => {
                setSelectedIdx(idx);
                setHoverHourIdx(null);
              }}
              aria-pressed={isSelected}
              className={`text-left rounded-xl border p-4 transition-all flex flex-col justify-between gap-3 ${
                isSelected
                  ? isLooseleaf
                    ? 'bg-[#f8f2de] dark:bg-[#27251d] border-[#df6b3c] ring-1 ring-[#df6b3c]/50 shadow-sm'
                    : 'bg-blue-50/75 dark:bg-sky-950/35 border-blue-600 dark:border-sky-400 ring-1 ring-blue-500/30 shadow-sm'
                  : isLooseleaf
                  ? 'bg-[#fbf8f1] dark:bg-[#242824] border-[#8e887f]/35 dark:border-slate-700/70 hover:border-[#2a2420]/50'
                  : 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-slate-900 dark:text-white">
                      {day.dayTag}
                    </span>
                    <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                      {day.date.slice(5)}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {day.conditionLabel}
                  </div>
                </div>

                <AnimatedWeatherIcon condition={day.condition} isDay size="lg" />
              </div>

              {/* Temperature & Relative Range Bar */}
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <div className="flex items-baseline gap-1.5 font-mono-tabular">
                    <span className="text-2xl font-bold text-slate-950 dark:text-white">
                      {maxFmt}°
                    </span>
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                      / {minFmt}°{unit}
                    </span>
                  </div>
                  {deltaMax !== null && (
                    <span
                      className={`text-xs font-mono-tabular font-medium ${
                        deltaMax > 0.5
                          ? 'text-orange-600 dark:text-amber-400'
                          : deltaMax < -0.5
                          ? 'text-blue-600 dark:text-sky-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {Math.abs(deltaMax) > 0.5
                        ? `较前日 ${formatTempDiff(deltaMax, unit)}`
                        : '气温持平'}
                    </span>
                  )}
                </div>

                <div className="h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 relative overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-sky-500 via-amber-400 to-orange-500"
                    style={{
                      left: `${Math.max(0, Math.min(88, barLeft))}%`,
                      width: `${Math.min(100 - Math.max(0, barLeft), barWidth)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                <span className="flex items-center gap-1">
                  <Droplets className="w-3 h-3 text-blue-500" />
                  降水 {day.precipitationProbability}% · {day.precipitationSum}mm
                </span>
                <span className="flex items-center gap-1">
                  <Wind className="w-3 h-3" />
                  {day.windSpeedMax} km/h
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Day Interactive 24-Hour Curve */}
      {activeDay && hourlyChart && (
        <div className="mt-5 pt-5 border-t border-slate-200/80 dark:border-slate-800/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
              <span>{activeDay.dayTag} 24 小时逐时走势</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                {activeDay.date}
              </span>
            </div>

            {activeHourPoint && (
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300 font-mono-tabular">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {activeHourPoint.hourLabel}
                </span>
                <span className="flex items-center gap-1">
                  <AnimatedWeatherIcon
                    condition={activeHourPoint.condition}
                    isDay={
                      Number(activeHourPoint.hourLabel.slice(0, 2)) >= 6 &&
                      Number(activeHourPoint.hourLabel.slice(0, 2)) < 19
                    }
                    size="sm"
                    animated={false}
                  />
                  <span>
                    {formatTempValue(activeHourPoint.temperature, unit)}°{unit} ·{' '}
                    {activeHourPoint.conditionLabel}
                  </span>
                </span>
                <span className="flex items-center gap-1">
                  <Droplets className="w-3 h-3 text-blue-500" />
                  {activeHourPoint.precipitationProbability}%
                </span>
                <span className="flex items-center gap-1">
                  <Sun className="w-3 h-3 text-amber-500" />
                  UV {activeHourPoint.uvIndex}
                </span>
              </div>
            )}
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${hourlyChart.width} ${hourlyChart.height}`}
              className="w-full min-w-[540px] h-[180px]"
              role="img"
              aria-label={`${activeDay.dayTag} 24小时气温曲线`}
            >
              <defs>
                <linearGradient id="hourly-temp-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isLooseleaf ? '#df6b3c' : '#0ea5e9'} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={isLooseleaf ? '#df6b3c' : '#0ea5e9'} stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {hourlyChart.yTicks.map((tick, idx) => {
                const span = Math.max(
                  2,
                  hourlyChart.yTicks[hourlyChart.yTicks.length - 1] - hourlyChart.yTicks[0]
                );
                const y =
                  hourlyChart.padT +
                  (1 - (tick - hourlyChart.yTicks[0]) / span) * hourlyChart.plotH;
                return (
                  <g key={idx}>
                    <line
                      x1={hourlyChart.padL}
                      x2={hourlyChart.width - hourlyChart.padR}
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity="0.1"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={hourlyChart.padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      className="fill-slate-400 dark:fill-slate-500 font-mono-tabular"
                    >
                      {tick}°
                    </text>
                  </g>
                );
              })}

              <path d={hourlyChart.areaPath} fill="url(#hourly-temp-fill)" />
              <path
                d={hourlyChart.linePath}
                fill="none"
                stroke={isLooseleaf ? '#df6b3c' : '#0284c7'}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {hourlyChart.coords.map((c) => {
                const isMajorHour = c.index % 3 === 0 || c.index === hourlyChart.coords.length - 1;
                const isHovered = hoverHourIdx === c.index;
                return (
                  <g
                    key={c.point.time}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoverHourIdx(c.index)}
                    onClick={() => setHoverHourIdx(c.index)}
                  >
                    <rect
                      x={c.x - 14}
                      y={hourlyChart.padT}
                      width={28}
                      height={hourlyChart.plotH + 22}
                      fill="transparent"
                    />
                    {(isMajorHour || isHovered) && (
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={isHovered ? 5 : 3}
                        className={
                          isLooseleaf
                            ? 'fill-[#df6b3c] stroke-[#fbf8f1] dark:stroke-[#131A26]'
                            : 'fill-sky-600 dark:fill-sky-400 stroke-white dark:stroke-[#131A26]'
                        }
                        strokeWidth="1.8"
                      />
                    )}
                    {isMajorHour && (
                      <text
                        x={c.x}
                        y={hourlyChart.height - 8}
                        textAnchor="middle"
                        fontSize="10"
                        className="fill-slate-500 dark:fill-slate-400 font-mono-tabular"
                      >
                        {c.point.hourLabel}
                      </text>
                    )}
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

interface SevenDayObservationChartProps {
  days: DailyWeatherPoint[];
  unit: TemperatureUnit;
  uiTheme: UiThemeStyle;
}

export const SevenDayObservationChart: React.FC<SevenDayObservationChartProps> = ({
  days,
  unit,
  uiTheme,
}) => {
  const [activeDayIdx, setActiveDayIdx] = useState<number>(1);
  const isLooseleaf = uiTheme === 'looseleaf';

  const stats = useMemo(() => {
    if (days.length === 0) return null;
    const maxPeak = Math.max(...days.map((d) => d.tempMax));
    const minValley = Math.min(...days.map((d) => d.tempMin));
    const avgSwing =
      days.reduce((sum, d) => sum + (d.tempMax - d.tempMin), 0) / days.length;
    const totalRain = days.reduce((sum, d) => sum + d.precipitationSum, 0);
    return {
      maxPeak: formatTempValue(maxPeak, unit, 1),
      minValley: formatTempValue(minValley, unit, 1),
      avgSwing:
        unit === 'F'
          ? Math.round((avgSwing * 9) / 5 * 10) / 10
          : Math.round(avgSwing * 10) / 10,
      totalRain: Math.round(totalRain * 10) / 10,
    };
  }, [days, unit]);

  const chart = useMemo(() => {
    if (days.length === 0) return null;
    const width = 880;
    const height = 270;
    const padL = 44;
    const padR = 32;
    const padT = 32;
    const padB = 42;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const highs = days.map((d) => formatTempValue(d.tempMax, unit));
    const lows = days.map((d) => formatTempValue(d.tempMin, unit));
    const minVal = Math.floor(Math.min(...lows) - 2);
    const maxVal = Math.ceil(Math.max(...highs) + 2);
    const span = Math.max(4, maxVal - minVal);

    const toY = (v: number) => padT + (1 - (v - minVal) / span) * plotH;

    const points = days.map((day, idx) => {
      const x = padL + (idx / Math.max(1, days.length - 1)) * plotW;
      return {
        idx,
        day,
        x,
        high: highs[idx],
        low: lows[idx],
        yHigh: toY(highs[idx]),
        yLow: toY(lows[idx]),
      };
    });

    const highLine = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yHigh.toFixed(1)}`)
      .join(' ');
    const lowLine = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yLow.toFixed(1)}`)
      .join(' ');

    const bandPath = [
      ...points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yHigh.toFixed(1)}`),
      ...points
        .slice()
        .reverse()
        .map((p) => `L ${p.x.toFixed(1)} ${p.yLow.toFixed(1)}`),
      'Z',
    ].join(' ');

    const step = Math.max(1, Math.ceil(span / 4));
    const yTicks: number[] = [];
    for (let v = minVal; v <= maxVal; v += step) {
      yTicks.push(v);
    }

    const freezingVal = unit === 'F' ? 32 : 0;
    const showFreezingLine = freezingVal >= minVal && freezingVal <= maxVal;
    const freezingY = toY(freezingVal);

    return {
      width,
      height,
      padL,
      padR,
      padT,
      padB,
      plotH,
      points,
      highLine,
      lowLine,
      bandPath,
      yTicks,
      showFreezingLine,
      freezingY,
      freezingVal,
    };
  }, [days, unit]);

  if (!chart || !stats) return null;

  const focusedDay = days[Math.min(activeDayIdx, days.length - 1)];

  return (
    <section
      aria-label="长期气象观测七日冷暖走势"
      className={`rounded-xl border p-5 sm:p-6 ${
        isLooseleaf
          ? 'll-paper-card'
          : 'bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border-slate-200/85 dark:border-slate-800/85'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
        <div>
          <h2 className="text-lg font-bold text-slate-950 dark:text-white">
            {isLooseleaf ? (
              <LooseleafHighlighter>长期气象观测 · 7 日气温冷暖走势</LooseleafHighlighter>
            ) : (
              '长期气象观测 · 7 日气温冷暖走势'
            )}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            从昨天起连续 7 天日最高 / 最低气温折线走势与冷暖区间对比（点击节点查看当日详情）。
          </p>
        </div>

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs shrink-0">
          <div>
            <div className="text-slate-500 dark:text-slate-400">7日最高峰值</div>
            <div className="mt-0.5 text-base font-bold font-mono-tabular text-orange-600 dark:text-amber-400">
              {stats.maxPeak}°{unit}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">7日最低谷值</div>
            <div className="mt-0.5 text-base font-bold font-mono-tabular text-blue-600 dark:text-sky-400">
              {stats.minValley}°{unit}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">平均昼夜温差</div>
            <div className="mt-0.5 text-base font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
              {stats.avgSwing}°{unit}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">7日累计降水</div>
            <div className="mt-0.5 text-base font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
              {stats.totalRain} mm
            </div>
          </div>
        </div>
      </div>

      {/* SVG Dual-Line Cold/Warm Trend Chart */}
      <div className="mt-4 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          className="w-full min-w-[620px] h-[270px]"
          role="img"
          aria-label="从昨天开始的七日高低温折线图"
        >
          <defs>
            <linearGradient id="thermal-band-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ea580c" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.16" />
            </linearGradient>
          </defs>

          {/* Horizontal Y gridlines */}
          {chart.yTicks.map((tick) => {
            const minV = chart.yTicks[0];
            const maxV = chart.yTicks[chart.yTicks.length - 1];
            const y =
              chart.padT + (1 - (tick - minV) / Math.max(1, maxV - minV)) * chart.plotH;
            return (
              <g key={tick}>
                <line
                  x1={chart.padL}
                  x2={chart.width - chart.padR}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity="0.1"
                  strokeDasharray="3 4"
                />
                <text
                  x={chart.padL - 10}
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

          {/* 0°C Freezing Line if applicable */}
          {chart.showFreezingLine && (
            <g>
              <line
                x1={chart.padL}
                x2={chart.width - chart.padR}
                y1={chart.freezingY}
                y2={chart.freezingY}
                stroke="#0284c7"
                strokeOpacity="0.45"
                strokeDasharray="6 4"
              />
              <text
                x={chart.width - chart.padR}
                y={chart.freezingY - 5}
                textAnchor="end"
                fontSize="10"
                className="fill-sky-600 dark:fill-sky-400 font-mono-tabular"
              >
                冰点 {chart.freezingVal}°{unit}
              </text>
            </g>
          )}

          {/* Today Marker Line (index 1) */}
          {chart.points[1] && (
            <line
              x1={chart.points[1].x}
              x2={chart.points[1].x}
              y1={chart.padT - 8}
              y2={chart.padT + chart.plotH}
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeDasharray="4 4"
            />
          )}

          {/* Thermal band + High / Low polylines */}
          <path d={chart.bandPath} fill="url(#thermal-band-gradient)" />
          <path
            d={chart.highLine}
            fill="none"
            stroke="#ea580c"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={chart.lowLine}
            fill="none"
            stroke="#2563eb"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Interactive Day Nodes & Labels */}
          {chart.points.map((p) => {
            const active = p.idx === activeDayIdx;
            return (
              <g
                key={p.day.date}
                className="cursor-pointer"
                onClick={() => setActiveDayIdx(p.idx)}
                onMouseEnter={() => setActiveDayIdx(p.idx)}
              >
                <rect
                  x={p.x - 36}
                  y={chart.padT - 12}
                  width={72}
                  height={chart.plotH + 48}
                  fill="transparent"
                />

                {active && (
                  <line
                    x1={p.x}
                    x2={p.x}
                    y1={p.yHigh}
                    y2={p.yLow}
                    stroke="currentColor"
                    strokeOpacity="0.28"
                    strokeWidth="1.5"
                  />
                )}

                <circle
                  cx={p.x}
                  cy={p.yHigh}
                  r={active ? 5.5 : 4}
                  fill="#ea580c"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text
                  x={p.x}
                  y={p.yHigh - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  className="fill-orange-600 dark:fill-amber-300 font-mono-tabular"
                >
                  {p.high}°
                </text>

                <circle
                  cx={p.x}
                  cy={p.yLow}
                  r={active ? 5.5 : 4}
                  fill="#2563eb"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text
                  x={p.x}
                  y={p.yLow + 17}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  className="fill-blue-600 dark:fill-sky-300 font-mono-tabular"
                >
                  {p.low}°
                </text>

                <text
                  x={p.x}
                  y={chart.height - 14}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={p.idx === 1 || active ? '700' : '500'}
                  className={
                    active
                      ? 'fill-slate-950 dark:fill-white'
                      : 'fill-slate-600 dark:fill-slate-400'
                  }
                >
                  {p.day.dayTag} ({p.day.date.slice(5)})
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Day Strip */}
      {focusedDay && (
        <div className="mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-800/80 grid grid-cols-2 sm:grid-cols-6 gap-3 items-center text-xs">
          <div className="col-span-2 flex items-center gap-3">
            <AnimatedWeatherIcon condition={focusedDay.condition} isDay size="md" />
            <div>
              <div className="font-semibold text-slate-900 dark:text-white">
                {focusedDay.dayTag} · {focusedDay.date} · {focusedDay.conditionLabel}
              </div>
              <div className="mt-0.5 text-slate-500 dark:text-slate-400 font-mono-tabular">
                日出 {focusedDay.sunrise} / 日落 {focusedDay.sunset}
              </div>
            </div>
          </div>

          <div>
            <div className="text-slate-500 dark:text-slate-400">高 / 低温</div>
            <div className="mt-0.5 font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
              {formatTempValue(focusedDay.tempMax, unit)}° /{' '}
              {formatTempValue(focusedDay.tempMin, unit)}°{unit}
            </div>
          </div>

          <div>
            <div className="text-slate-500 dark:text-slate-400">昼夜温差</div>
            <div className="mt-0.5 font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
              {unit === 'F'
                ? (((focusedDay.tempMax - focusedDay.tempMin) * 9) / 5).toFixed(1)
                : (focusedDay.tempMax - focusedDay.tempMin).toFixed(1)}
              °{unit}
            </div>
          </div>

          <div>
            <div className="text-slate-500 dark:text-slate-400">降水预估</div>
            <div className="mt-0.5 font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
              {focusedDay.precipitationProbability}% · {focusedDay.precipitationSum} mm
            </div>
          </div>

          <div>
            <div className="text-slate-500 dark:text-slate-400">最大风速 / UV</div>
            <div className="mt-0.5 font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
              {focusedDay.windSpeedMax} km/h · UV {focusedDay.uvIndexMax}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
