import React, { useMemo } from 'react';
import { LocateFixed, Sunrise, Sunset } from 'lucide-react';
import { GeoLocationState, SolarDaylightInfo } from '../types/chronos';

interface DaylightCardProps {
  solarInfo: SolarDaylightInfo;
  cityLabel: string;
  geoState: GeoLocationState;
  isLocalTimeZone: boolean;
  onRequestGeolocation: () => void;
}

const SVG_W = 800;
const SVG_H = 188;
const PAD_X = 28;
const PLOT_W = SVG_W - PAD_X * 2;
const HORIZON_Y = 122;
const DAY_AMP = 82;
const NIGHT_AMP = 34;

function minuteToX(minuteOfDay: number): number {
  const clamped = Math.max(0, Math.min(1440, minuteOfDay));
  return PAD_X + (clamped / 1440) * PLOT_W;
}

function getSolarY(
  minuteOfDay: number,
  sunriseMin: number,
  sunsetMin: number,
  noonMin: number,
  dayPhaseStatus: SolarDaylightInfo['dayPhaseStatus']
): number {
  if (dayPhaseStatus === 'polar-day') {
    const phase = ((minuteOfDay - noonMin) / 720) * Math.PI;
    return HORIZON_Y - 46 - 24 * Math.cos(phase);
  }
  if (dayPhaseStatus === 'polar-night') {
    const phase = ((minuteOfDay - noonMin) / 720) * Math.PI;
    return HORIZON_Y + 28 - 14 * Math.cos(phase);
  }

  // Signed distance from solar noon wrapped to [-720, 720]
  let dt = minuteOfDay - noonMin;
  if (dt > 720) dt -= 1440;
  if (dt < -720) dt += 1440;

  const halfDay = Math.max(30, (sunsetMin - sunriseMin) / 2);
  const halfNight = Math.max(30, 720 - halfDay);

  if (Math.abs(dt) <= halfDay) {
    const ratio = dt / halfDay; // -1..1
    return HORIZON_Y - DAY_AMP * Math.cos((Math.PI / 2) * ratio);
  } else {
    const nightDist = Math.abs(dt) - halfDay; // 0..halfNight
    const ratio = nightDist / halfNight; // 0..1
    return HORIZON_Y + NIGHT_AMP * Math.sin((Math.PI / 2) * ratio);
  }
}

export const DaylightCard: React.FC<DaylightCardProps> = ({
  solarInfo,
  cityLabel,
  geoState,
  isLocalTimeZone,
  onRequestGeolocation,
}) => {
  const geometry = useMemo(() => {
    const points: { x: number; y: number; m: number }[] = [];
    const step = 10; // every 10 minutes -> 145 points
    for (let m = 0; m <= 1440; m += step) {
      points.push({
        m,
        x: minuteToX(m),
        y: getSolarY(
          m,
          solarInfo.sunriseMinutesOfDay,
          solarInfo.sunsetMinutesOfDay,
          solarInfo.solarNoonMinutesOfDay,
          solarInfo.dayPhaseStatus
        ),
      });
    }

    const linePath = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    const areaPath = `${linePath} L ${minuteToX(1440).toFixed(1)} ${HORIZON_Y} L ${minuteToX(0).toFixed(1)} ${HORIZON_Y} Z`;

    const sunriseX = minuteToX(solarInfo.sunriseMinutesOfDay);
    const sunsetX = minuteToX(solarInfo.sunsetMinutesOfDay);
    const noonX = minuteToX(solarInfo.solarNoonMinutesOfDay);
    const currentX = minuteToX(solarInfo.currentMinutesOfDay);
    const currentY = getSolarY(
      solarInfo.currentMinutesOfDay,
      solarInfo.sunriseMinutesOfDay,
      solarInfo.sunsetMinutesOfDay,
      solarInfo.solarNoonMinutesOfDay,
      solarInfo.dayPhaseStatus
    );

    const sunrisePct = Math.max(0.02, Math.min(0.96, solarInfo.sunriseMinutesOfDay / 1440));
    const sunsetPct = Math.max(sunrisePct + 0.02, Math.min(0.98, solarInfo.sunsetMinutesOfDay / 1440));
    const noonPct = Math.max(sunrisePct + 0.01, Math.min(sunsetPct - 0.01, solarInfo.solarNoonMinutesOfDay / 1440));

    return {
      linePath,
      areaPath,
      sunriseX,
      sunsetX,
      noonX,
      currentX,
      currentY,
      sunrisePct,
      sunsetPct,
      noonPct,
    };
  }, [solarInfo]);

  const currentHourLabel = `${Math.floor(solarInfo.currentMinutesOfDay / 60)
    .toString()
    .padStart(2, '0')}:${Math.floor(solarInfo.currentMinutesOfDay % 60)
    .toString()
    .padStart(2, '0')}`;

  const isAboveHorizon =
    solarInfo.dayPhaseStatus === 'daylight' || solarInfo.dayPhaseStatus === 'polar-day';

  const coordText = `${Math.abs(solarInfo.lat).toFixed(2)}°${solarInfo.lat >= 0 ? 'N' : 'S'}, ${Math.abs(
    solarInfo.lng
  ).toFixed(2)}°${solarInfo.lng >= 0 ? 'E' : 'W'}`;

  // Clamp tooltip text X so it stays neatly inside the SVG bounds
  const clampedLabelX = Math.max(PAD_X + 46, Math.min(SVG_W - PAD_X - 46, geometry.currentX));

  return (
    <section
      aria-label="日照时间与日光路径"
      className="rounded-xl bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/85 p-5 sm:p-6"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-900 dark:text-slate-100">日照时间</span>
            <span aria-hidden="true">·</span>
            <span>{cityLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{coordText}</span>
            <span aria-hidden="true">·</span>
            <span>
              {solarInfo.source === 'gps'
                ? 'GPS 实测坐标'
                : solarInfo.source === 'manual'
                ? '校准城市坐标'
                : solarInfo.source === 'city'
                ? '城市天文坐标'
                : '时区估算坐标'}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="text-xl sm:text-2xl font-mono-tabular font-bold text-slate-900 dark:text-slate-50">
              剩余日光 {solarInfo.remainingDaylightFormatted}
            </span>
            <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-mono-tabular">
              {solarInfo.statusDetailText} · 太阳高度角 {solarInfo.solarElevationDeg}°
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isLocalTimeZone && geoState.status !== 'granted' && (
            <button
              type="button"
              onClick={onRequestGeolocation}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-amber-500 hover:text-amber-700 dark:hover:border-amber-400 dark:hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              <LocateFixed className="w-3.5 h-3.5 text-amber-500" />
              <span>
                {geoState.status === 'locating' ? '定位获取中...' : '启用 GPS 精确日照'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Grid: Left Metrics + Right Solar Path SVG */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Sunrise / Solar Noon / Sunset / Total Daylight */}
        <div className="lg:col-span-4 grid grid-cols-2 gap-4">
          <div className="p-3.5 rounded-lg bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Sunrise className="w-3.5 h-3.5 text-amber-500" />
              <span>日出时间</span>
            </div>
            <div className="mt-1.5 text-2xl font-mono-tabular font-bold text-slate-900 dark:text-slate-50">
              {solarInfo.sunriseTime}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
              晨光始现时刻
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Sunset className="w-3.5 h-3.5 text-orange-500" />
              <span>日落时间</span>
            </div>
            <div className="mt-1.5 text-2xl font-mono-tabular font-bold text-slate-900 dark:text-slate-50">
              {solarInfo.sunsetTime}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
              暮色归隐时刻
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400">今日总日照</div>
            <div className="mt-1 text-base font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
              {solarInfo.totalDaylightFormatted}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500 font-mono-tabular">
              正午太阳中天 {solarInfo.solarNoonTime}
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400">日照进度</div>
            <div className="mt-1 text-base font-mono-tabular font-semibold text-amber-600 dark:text-amber-400">
              {solarInfo.daylightProgressPercent.toFixed(1)}%
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
              {isAboveHorizon ? '白昼日光窗口' : '夜间地平线以下'}
            </div>
          </div>
        </div>

        {/* Right: SVG Gradient Ribbon & Solar Trajectory Path */}
        <div className="lg:col-span-8">
          <div className="rounded-lg bg-slate-50/70 dark:bg-[#0C121D] border border-slate-200/70 dark:border-slate-800/80 p-3 sm:p-4">
            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="w-full h-auto overflow-visible select-none"
              role="img"
              aria-label={`今日日光路径图：日出 ${solarInfo.sunriseTime}，日落 ${solarInfo.sunsetTime}，当前时刻 ${currentHourLabel}`}
            >
              <defs>
                {/* Horizontal gradient aligned with actual sunrise / solar noon / sunset */}
                <linearGradient id="solarPathRibbonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#334155" />
                  <stop
                    offset={`${Math.max(0, (geometry.sunrisePct - 0.04) * 100).toFixed(1)}%`}
                    stopColor="#475569"
                  />
                  <stop
                    offset={`${(geometry.sunrisePct * 100).toFixed(1)}%`}
                    stopColor="#F59E0B"
                  />
                  <stop
                    offset={`${(geometry.noonPct * 100).toFixed(1)}%`}
                    stopColor="#FACC15"
                  />
                  <stop
                    offset={`${(geometry.sunsetPct * 100).toFixed(1)}%`}
                    stopColor="#F97316"
                  />
                  <stop
                    offset={`${Math.min(100, (geometry.sunsetPct + 0.04) * 100).toFixed(1)}%`}
                    stopColor="#475569"
                  />
                  <stop offset="100%" stopColor="#334155" />
                </linearGradient>

                {/* Area fill above horizon */}
                <linearGradient id="solarAboveFillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.30" />
                  <stop offset="65%" stopColor="#FBBF24" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.02" />
                </linearGradient>

                <clipPath id="solarAboveHorizonClip">
                  <rect x="0" y="0" width={SVG_W} height={HORIZON_Y} />
                </clipPath>

                <clipPath id="solarBelowHorizonClip">
                  <rect x="0" y={HORIZON_Y} width={SVG_W} height={SVG_H - HORIZON_Y} />
                </clipPath>

                {/* Elapsed-daylight progress clip up to currentX */}
                <clipPath id="solarElapsedClip">
                  <rect x="0" y="0" width={geometry.currentX} height={SVG_H} />
                </clipPath>
              </defs>

              {/* Subtle 6-hour vertical guide lines */}
              {[0, 360, 720, 1080, 1440].map((m) => {
                const gx = minuteToX(m);
                const label = `${(m / 60).toString().padStart(2, '0')}:00`;
                return (
                  <g key={m}>
                    <line
                      x1={gx}
                      y1={18}
                      x2={gx}
                      y2={HORIZON_Y + 40}
                      className="stroke-slate-200/70 dark:stroke-slate-800/70"
                      strokeWidth="1"
                    />
                    <text
                      x={gx}
                      y={SVG_H - 4}
                      textAnchor="middle"
                      className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono-tabular"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}

              {/* Horizon Line */}
              <line
                x1={PAD_X}
                y1={HORIZON_Y}
                x2={SVG_W - PAD_X}
                y2={HORIZON_Y}
                className="stroke-slate-300 dark:stroke-slate-700"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <text
                x={PAD_X}
                y={HORIZON_Y - 6}
                className="fill-slate-400 dark:fill-slate-500 text-[10px]"
              >
                地平线 0°
              </text>

              {/* Soft Daylight Area Fill (above horizon) */}
              <path
                d={geometry.areaPath}
                fill="url(#solarAboveFillGrad)"
                clipPath="url(#solarAboveHorizonClip)"
              />

              {/* Wide Gradient Ribbon Aura along solar path */}
              <path
                d={geometry.linePath}
                fill="none"
                stroke="url(#solarPathRibbonGrad)"
                strokeWidth="11"
                strokeLinecap="round"
                opacity="0.22"
              />

              {/* Base Solar Path Curve */}
              <path
                d={geometry.linePath}
                fill="none"
                stroke="url(#solarPathRibbonGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.45"
              />

              {/* Elapsed Solar Path Highlighted up to current moment */}
              <path
                d={geometry.linePath}
                fill="none"
                stroke="url(#solarPathRibbonGrad)"
                strokeWidth="3.5"
                strokeLinecap="round"
                clipPath="url(#solarElapsedClip)"
              />

              {/* Sunrise & Sunset Horizon Nodes */}
              {solarInfo.dayPhaseStatus !== 'polar-day' &&
                solarInfo.dayPhaseStatus !== 'polar-night' && (
                  <>
                    <g>
                      <circle
                        cx={geometry.sunriseX}
                        cy={HORIZON_Y}
                        r="4"
                        className="fill-amber-500 stroke-white dark:stroke-[#0C121D]"
                        strokeWidth="1.5"
                      />
                      <text
                        x={geometry.sunriseX}
                        y={HORIZON_Y + 16}
                        textAnchor="middle"
                        className="fill-amber-600 dark:fill-amber-400 text-[11px] font-mono-tabular font-medium"
                      >
                        日出 {solarInfo.sunriseTime}
                      </text>
                    </g>

                    <g>
                      <circle
                        cx={geometry.sunsetX}
                        cy={HORIZON_Y}
                        r="4"
                        className="fill-orange-500 stroke-white dark:stroke-[#0C121D]"
                        strokeWidth="1.5"
                      />
                      <text
                        x={geometry.sunsetX}
                        y={HORIZON_Y + 16}
                        textAnchor="middle"
                        className="fill-orange-600 dark:fill-orange-400 text-[11px] font-mono-tabular font-medium"
                      >
                        日落 {solarInfo.sunsetTime}
                      </text>
                    </g>
                  </>
                )}

              {/* Current Moment Vertical Guide & Solar Marker */}
              <g>
                <line
                  x1={geometry.currentX}
                  y1={geometry.currentY}
                  x2={geometry.currentX}
                  y2={HORIZON_Y}
                  className={
                    isAboveHorizon
                      ? 'stroke-amber-500/70 dark:stroke-amber-400/70'
                      : 'stroke-sky-500/50 dark:stroke-sky-400/50'
                  }
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />

                {isAboveHorizon ? (
                  <>
                    <circle
                      cx={geometry.currentX}
                      cy={geometry.currentY}
                      r="11"
                      className="fill-amber-400/25 dark:fill-amber-300/20"
                    />
                    <circle
                      cx={geometry.currentX}
                      cy={geometry.currentY}
                      r="5.5"
                      className="fill-amber-500 dark:fill-amber-300 stroke-white dark:stroke-slate-900"
                      strokeWidth="1.8"
                    />
                  </>
                ) : (
                  <>
                    <circle
                      cx={geometry.currentX}
                      cy={geometry.currentY}
                      r="9"
                      className="fill-sky-500/20 dark:fill-sky-400/20"
                    />
                    <circle
                      cx={geometry.currentX}
                      cy={geometry.currentY}
                      r="4.5"
                      className="fill-slate-700 dark:fill-sky-400 stroke-white dark:stroke-slate-900"
                      strokeWidth="1.5"
                    />
                  </>
                )}

                <text
                  x={clampedLabelX}
                  y={isAboveHorizon ? Math.max(15, geometry.currentY - 15) : geometry.currentY + 19}
                  textAnchor="middle"
                  className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono-tabular font-semibold"
                >
                  当前 {currentHourLabel}
                </text>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
};
