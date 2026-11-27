import React from 'react';
import { ClockStyle, ZonedDateParts } from '../types/chronos';

interface ClockFacesProps {
  style: ClockStyle;
  timeParts: ZonedDateParts;
  fullscreen?: boolean;
  showMilliseconds?: boolean;
}

export const ClockFaces: React.FC<ClockFacesProps> = ({
  style,
  timeParts,
  fullscreen = false,
  showMilliseconds = false,
}) => {
  const hh = timeParts.hour.toString().padStart(2, '0');
  const mm = timeParts.minute.toString().padStart(2, '0');
  const ss = timeParts.second.toString().padStart(2, '0');
  const ms = Math.floor(timeParts.millisecond / 10)
    .toString()
    .padStart(2, '0');

  if (style === 'flip') {
    const boxSize = fullscreen
      ? 'w-28 h-36 sm:w-44 sm:h-56 md:w-56 md:h-68 text-6xl sm:text-8xl md:text-[9.5rem]'
      : 'w-20 h-24 sm:w-28 sm:h-32 text-4xl sm:text-6xl';
    const colonSize = fullscreen
      ? 'text-5xl sm:text-7xl md:text-8xl mx-1 sm:mx-3'
      : 'text-3xl sm:text-5xl mx-1 sm:mx-2';

    return (
      <div className="flex items-center justify-center select-none" aria-label={timeParts.formattedTime}>
        {[hh, mm, ss].map((unit, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && (
              <span
                className={`${colonSize} font-mono-tabular font-semibold text-slate-300 dark:text-slate-600 leading-none`}
                aria-hidden="true"
              >
                :
              </span>
            )}
            <div
              className={`${boxSize} flip-digit-card flex items-center justify-center rounded-xl bg-slate-900 text-slate-50 dark:bg-slate-800/95 dark:text-slate-50 border border-slate-800 dark:border-slate-700/80 shadow-sm font-mono-tabular font-bold tracking-tight`}
            >
              <span>{unit}</span>
            </div>
          </React.Fragment>
        ))}
        {showMilliseconds && (
          <div className="ml-3 self-end pb-2 font-mono-tabular text-lg sm:text-2xl font-medium text-slate-400 dark:text-slate-500">
            .{ms}
          </div>
        )}
      </div>
    );
  }

  if (style === 'analog') {
    const size = fullscreen ? 340 : 210;
    const secProgress = timeParts.second + timeParts.millisecond / 1000;
    const minProgress = timeParts.minute + secProgress / 60;
    const hourProgress = (timeParts.hour % 12) + minProgress / 60;

    const secAngle = secProgress * 6;
    const minAngle = minProgress * 6;
    const hourAngle = hourProgress * 30;

    return (
      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10">
        <svg
          width={size}
          height={size}
          viewBox="0 0 240 240"
          className="shrink-0 select-none"
          aria-label={`指针时钟 ${timeParts.formattedTime}`}
        >
          {/* Outer bezel */}
          <circle
            cx="120"
            cy="120"
            r="112"
            className="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700"
            strokeWidth="2"
          />
          <circle
            cx="120"
            cy="120"
            r="104"
            className="fill-none stroke-slate-100 dark:stroke-slate-800"
            strokeWidth="1"
          />

          {/* 60 minute & 12 hour markers */}
          {Array.from({ length: 60 }).map((_, i) => {
            const isHour = i % 5 === 0;
            const angle = (i * 6 * Math.PI) / 180;
            const rOuter = 98;
            const rInner = isHour ? 86 : 93;
            const x1 = 120 + rInner * Math.sin(angle);
            const y1 = 120 - rInner * Math.cos(angle);
            const x2 = 120 + rOuter * Math.sin(angle);
            const y2 = 120 - rOuter * Math.cos(angle);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                className={
                  isHour
                    ? 'stroke-slate-800 dark:stroke-slate-200'
                    : 'stroke-slate-300 dark:stroke-slate-700'
                }
                strokeWidth={isHour ? 2.4 : 1}
                strokeLinecap="round"
              />
            );
          })}

          {/* Hour Hand */}
          <g transform={`rotate(${hourAngle} 120 120)`}>
            <line
              x1="120"
              y1="132"
              x2="120"
              y2="64"
              className="stroke-slate-900 dark:stroke-slate-100"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>

          {/* Minute Hand */}
          <g transform={`rotate(${minAngle} 120 120)`}>
            <line
              x1="120"
              y1="136"
              x2="120"
              y2="42"
              className="stroke-slate-700 dark:stroke-slate-300"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>

          {/* Second Hand */}
          <g transform={`rotate(${secAngle} 120 120)`}>
            <line
              x1="120"
              y1="142"
              x2="120"
              y2="30"
              className="stroke-blue-600 dark:stroke-sky-400"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <circle cx="120" cy="120" r="4.5" className="fill-blue-600 dark:fill-sky-400" />
          </g>
          <circle cx="120" cy="120" r="2" className="fill-white dark:fill-slate-900" />
        </svg>

        <div className="text-center sm:text-left">
          <div
            className={`${
              fullscreen ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'
            } font-mono-tabular font-semibold tracking-tight text-slate-900 dark:text-slate-100`}
          >
            {hh}:{mm}:{ss}
            {showMilliseconds && (
              <span className="text-base text-slate-400 dark:text-slate-500 ml-1">.{ms}</span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            精密指针 · 连续扫秒机芯
          </p>
        </div>
      </div>
    );
  }

  if (style === 'orbital') {
    const size = fullscreen ? 340 : 210;
    const secPct = (timeParts.second + timeParts.millisecond / 1000) / 60;
    const minPct = (timeParts.minute + secPct) / 60;
    const hourPct = ((timeParts.hour % 12) + minPct) / 12;

    const rings = [
      { r: 98, pct: hourPct, width: 8, color: 'stroke-slate-900 dark:stroke-slate-100', track: 'stroke-slate-200/80 dark:stroke-slate-800' },
      { r: 82, pct: minPct, width: 6, color: 'stroke-blue-600 dark:stroke-blue-400', track: 'stroke-slate-200/70 dark:stroke-slate-800/80' },
      { r: 68, pct: secPct, width: 4, color: 'stroke-sky-500 dark:stroke-sky-300', track: 'stroke-slate-200/60 dark:stroke-slate-800/60' },
    ];

    return (
      <div className="flex items-center justify-center">
        <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
          <svg width={size} height={size} viewBox="0 0 240 240" className="-rotate-90">
            {rings.map((ring, idx) => {
              const circ = 2 * Math.PI * ring.r;
              const offset = circ * (1 - ring.pct);
              return (
                <g key={idx}>
                  <circle
                    cx="120"
                    cy="120"
                    r={ring.r}
                    fill="none"
                    strokeWidth={ring.width}
                    className={ring.track}
                  />
                  <circle
                    cx="120"
                    cy="120"
                    r={ring.r}
                    fill="none"
                    strokeWidth={ring.width}
                    strokeDasharray={circ}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    className={ring.color}
                  />
                </g>
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className={`${
                fullscreen ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'
              } font-mono-tabular font-bold tracking-tight text-slate-900 dark:text-slate-50`}
            >
              {hh}:{mm}
            </span>
            <span className="mt-1 text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
              {ss}s{showMilliseconds ? `.${ms}` : ''}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Default: 'digital' — Swiss Editorial Precision Digital
  return (
    <div className="flex items-baseline justify-center sm:justify-start select-none" aria-label={timeParts.formattedTime}>
      <span
        className={`${
          fullscreen
            ? 'text-7xl sm:text-9xl md:text-[10.5rem]'
            : 'text-5xl sm:text-6xl lg:text-[4.5rem]'
        } font-mono-tabular font-bold tracking-tighter text-slate-950 dark:text-white leading-none`}
      >
        {hh}:{mm}
      </span>
      <span
        className={`${
          fullscreen ? 'text-4xl sm:text-6xl md:text-7xl ml-3' : 'text-2xl sm:text-3xl ml-2'
        } font-mono-tabular font-medium text-blue-600 dark:text-sky-400 leading-none`}
      >
        :{ss}
      </span>
      {showMilliseconds && (
        <span
          className={`${
            fullscreen ? 'text-2xl sm:text-3xl ml-2' : 'text-sm sm:text-base ml-1.5'
          } font-mono-tabular text-slate-400 dark:text-slate-500`}
        >
          .{ms}
        </span>
      )}
    </div>
  );
};
