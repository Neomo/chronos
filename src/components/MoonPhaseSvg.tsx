import React from 'react';
import { MoonPhaseInfo } from '../types/chronos';

interface MoonPhaseSvgProps {
  moonPhase: MoonPhaseInfo;
  size?: number;
}

export const MoonPhaseSvg: React.FC<MoonPhaseSvgProps> = ({ moonPhase, size = 36 }) => {
  const { cycleProgress } = moonPhase;
  // cycleProgress: 0 = New Moon, 0.25 = First Quarter, 0.5 = Full Moon, 0.75 = Last Quarter
  const r = 42;
  const cx = 50;
  const cy = 50;

  // Compute terminator ellipse rx and sweep directions
  const phaseAngle = cycleProgress * 2 * Math.PI;
  const cosPhase = Math.cos(phaseAngle);
  const rx = Math.abs(cosPhase) * r;

  // Build SVG path for the illuminated portion
  // Right half is lit during waxing (0 -> 0.5), Left half is lit during waning (0.5 -> 1)
  let litPath = '';
  if (cycleProgress <= 0.01 || cycleProgress >= 0.99) {
    // New moon
    litPath = '';
  } else if (Math.abs(cycleProgress - 0.5) <= 0.01) {
    // Full moon
    litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r}`;
  } else if (cycleProgress < 0.5) {
    // Waxing: outer arc on right side (sweep 1)
    // If < 0.25 (crescent), inner terminator bows right (sweep 0); if > 0.25 (gibbous), bows left (sweep 1)
    const innerSweep = cycleProgress < 0.25 ? 0 : 1;
    litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx} ${r} 0 0 ${innerSweep} ${cx} ${cy - r}`;
  } else {
    // Waning: outer arc on left side (sweep 0)
    // If < 0.75 (gibbous), inner terminator bows right (sweep 0); if > 0.75 (crescent), bows left (sweep 1)
    const innerSweep = cycleProgress < 0.75 ? 0 : 1;
    litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${rx} ${r} 0 0 ${innerSweep} ${cx} ${cy - r}`;
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-label={`${moonPhase.phaseNameZh} (${moonPhase.illuminationPercent}%)`}
      className="shrink-0"
    >
      <circle
        cx={cx}
        cy={cy}
        r={r}
        className="fill-slate-200 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700"
        strokeWidth="2"
      />
      {litPath && (
        <path
          d={litPath}
          className="fill-amber-400 dark:fill-amber-300 transition-all duration-500"
        />
      )}
    </svg>
  );
};
