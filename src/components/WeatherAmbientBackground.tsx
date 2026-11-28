import React, { useEffect, useRef, useState } from 'react';
import { SkyAtmosphereInfo, WeatherConditionType } from '../types/chronos';

interface WeatherAmbientBackgroundProps {
  skyAtmosphere: SkyAtmosphereInfo;
  condition: WeatherConditionType;
  cloudCover: number;
}

const STAR_POINTS = [
  { x: 8, y: 12, r: 1.3, o: 0.7 },
  { x: 17, y: 24, r: 1.0, o: 0.45 },
  { x: 24, y: 9, r: 1.5, o: 0.8 },
  { x: 33, y: 18, r: 1.1, o: 0.5 },
  { x: 42, y: 7, r: 1.4, o: 0.65 },
  { x: 51, y: 22, r: 1.0, o: 0.4 },
  { x: 61, y: 11, r: 1.6, o: 0.75 },
  { x: 70, y: 27, r: 1.2, o: 0.5 },
  { x: 78, y: 14, r: 1.4, o: 0.7 },
  { x: 86, y: 8, r: 1.1, o: 0.55 },
  { x: 92, y: 21, r: 1.5, o: 0.65 },
  { x: 13, y: 34, r: 1.0, o: 0.35 },
  { x: 47, y: 31, r: 1.2, o: 0.45 },
  { x: 66, y: 35, r: 1.0, o: 0.35 },
  { x: 84, y: 33, r: 1.2, o: 0.45 },
];

const LIGHTNING_PATHS = [
  'M 220 0 L 205 68 L 232 76 L 196 168 L 214 174 L 178 270',
  'M 640 0 L 660 58 L 635 66 L 672 152 L 652 158 L 685 245',
  'M 450 0 L 434 72 L 458 82 L 424 178 L 444 185 L 412 280',
];

export const WeatherAmbientBackground: React.FC<WeatherAmbientBackgroundProps> = ({
  skyAtmosphere,
  condition,
  cloudCover,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [lightningState, setLightningState] = useState<{
    active: boolean;
    boltIndex: number;
    opacity: number;
  }>({ active: false, boltIndex: 0, opacity: 0 });

  const hasRain =
    condition === 'rain' || condition === 'heavy-rain' || condition === 'thunder';
  const hasSnow = condition === 'snow';
  const hasLightning = condition === 'thunder';
  const showClouds =
    condition !== 'clear' || cloudCover > 25;

  const isHeavyClouds =
    condition === 'cloudy' ||
    condition === 'rain' ||
    condition === 'heavy-rain' ||
    condition === 'thunder' ||
    condition === 'fog';

  // Canvas particle animation for Rain / Snow
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!hasRain && !hasSnow) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = hasSnow
      ? 65
      : condition === 'heavy-rain' || condition === 'thunder'
      ? 165
      : 90;

    interface Particle {
      x: number;
      y: number;
      len: number;
      speedY: number;
      speedX: number;
      alpha: number;
      radius: number;
      phase: number;
    }

    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * (width + 120) - 60,
      y: Math.random() * height,
      len: condition === 'heavy-rain' || condition === 'thunder' ? 18 + Math.random() * 16 : 11 + Math.random() * 10,
      speedY: hasSnow
        ? 0.9 + Math.random() * 1.4
        : condition === 'heavy-rain' || condition === 'thunder'
        ? 14 + Math.random() * 8
        : 9 + Math.random() * 5,
      speedX: hasSnow
        ? (Math.random() - 0.5) * 0.7
        : condition === 'heavy-rain' || condition === 'thunder'
        ? -2.8
        : -1.4,
      alpha: hasSnow ? 0.35 + Math.random() * 0.45 : 0.16 + Math.random() * 0.25,
      radius: 1.5 + Math.random() * 2.3,
      phase: Math.random() * Math.PI * 2,
    }));

    const drawStaticOrFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      if (hasRain) {
        ctx.lineCap = 'round';
        ctx.lineWidth = condition === 'heavy-rain' || condition === 'thunder' ? 1.4 : 1.1;
        const rainRgb = skyAtmosphere.effectiveIsDark ? '186, 230, 253' : '59, 130, 246';

        for (const p of particles) {
          ctx.strokeStyle = `rgba(${rainRgb}, ${p.alpha})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.speedX * 1.3, p.y + p.len);
          ctx.stroke();

          if (animate) {
            p.x += p.speedX;
            p.y += p.speedY;
            if (p.y > height + 20) {
              p.y = -25;
              p.x = Math.random() * (width + 160) - 40;
            }
          }
        }
      } else if (hasSnow) {
        const snowRgb = skyAtmosphere.effectiveIsDark ? '241, 245, 249' : '255, 255, 255';
        for (const p of particles) {
          ctx.fillStyle = `rgba(${snowRgb}, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();

          if (animate) {
            p.phase += 0.02;
            p.x += p.speedX + Math.sin(p.phase) * 0.45;
            p.y += p.speedY;
            if (p.y > height + 10) {
              p.y = -10;
              p.x = Math.random() * width;
            }
          }
        }
      }

      if (animate) {
        animationFrameId = window.requestAnimationFrame(() => drawStaticOrFrame(true));
      }
    };

    if (reducedMotion) {
      drawStaticOrFrame(false);
    } else {
      drawStaticOrFrame(true);
    }

    return () => {
      window.removeEventListener('resize', resize);
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
    };
  }, [hasRain, hasSnow, condition, skyAtmosphere.effectiveIsDark]);

  // Periodic realistic Lightning flashes for thunderstorm
  useEffect(() => {
    if (!hasLightning) {
      setLightningState({ active: false, boltIndex: 0, opacity: 0 });
      return;
    }

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    let timeoutId = 0;
    let flashTimers: number[] = [];

    const scheduleNextStrike = () => {
      const delay = 3600 + Math.random() * 4800;
      timeoutId = window.setTimeout(() => {
        const boltIndex = Math.floor(Math.random() * LIGHTNING_PATHS.length);
        setLightningState({ active: true, boltIndex, opacity: 0.9 });

        flashTimers = [
          window.setTimeout(() => setLightningState({ active: true, boltIndex, opacity: 0.2 }), 90),
          window.setTimeout(() => setLightningState({ active: true, boltIndex, opacity: 0.75 }), 160),
          window.setTimeout(() => {
            setLightningState({ active: false, boltIndex, opacity: 0 });
            scheduleNextStrike();
          }, 290),
        ];
      }, delay);
    };

    // Trigger an initial subtle flash shortly after entering storm mode
    timeoutId = window.setTimeout(() => {
      setLightningState({ active: true, boltIndex: 0, opacity: 0.85 });
      flashTimers = [
        window.setTimeout(() => {
          setLightningState({ active: false, boltIndex: 0, opacity: 0 });
          scheduleNextStrike();
        }, 220),
      ];
    }, 900);

    return () => {
      window.clearTimeout(timeoutId);
      flashTimers.forEach((t) => window.clearTimeout(t));
    };
  }, [hasLightning]);

  const showSun =
    skyAtmosphere.isDaylight &&
    condition !== 'heavy-rain' &&
    condition !== 'thunder' &&
    condition !== 'fog';

  const sunOpacity =
    condition === 'clear'
      ? 0.95
      : condition === 'partly-cloudy'
      ? 0.75
      : condition === 'cloudy'
      ? 0.32
      : 0.2;

  const cloudFillClass = isHeavyClouds
    ? skyAtmosphere.effectiveIsDark
      ? 'fill-slate-700/55'
      : 'fill-slate-400/45'
    : skyAtmosphere.effectiveIsDark
    ? 'fill-slate-500/25'
    : 'fill-white/75';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden transition-[background] duration-1000"
      style={{ background: skyAtmosphere.gradientCss }}
    >
      {/* Night Stars when dark & not heavily overcast */}
      {!skyAtmosphere.isDaylight && !isHeavyClouds && (
        <svg className="absolute inset-0 w-full h-full opacity-75" preserveAspectRatio="none">
          {STAR_POINTS.map((s, idx) => (
            <circle
              key={idx}
              cx={`${s.x}%`}
              cy={`${s.y}%`}
              r={s.r}
              fill="#E2E8F0"
              opacity={s.o}
            />
          ))}
        </svg>
      )}

      {/* Celestial Sun / Subtle Moon */}
      {showSun ? (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-1000"
          style={{
            left: `${skyAtmosphere.sunXPercent}%`,
            top: `${skyAtmosphere.sunYPercent}%`,
            opacity: sunOpacity,
          }}
        >
          {/* Outer atmospheric corona */}
          <div
            className="w-64 h-64 sm:w-80 sm:h-80 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(253,224,71,0.14) 40%, rgba(251,191,36,0) 72%)',
            }}
          />
          {/* Core solar disc */}
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 sm:w-20 sm:h-20 rounded-full"
            style={{
              background: 'radial-gradient(circle, #FEF08A 0%, #FBBF24 70%, #F59E0B 100%)',
              boxShadow: '0 0 42px rgba(251, 191, 36, 0.55)',
            }}
          />
        </div>
      ) : (
        !skyAtmosphere.isDaylight &&
        !isHeavyClouds && (
          <div
            className="absolute right-[16%] top-[14%] w-16 h-16 rounded-full opacity-45"
            style={{
              background:
                'radial-gradient(circle, rgba(226,232,240,0.45) 0%, rgba(148,163,184,0.1) 55%, rgba(148,163,184,0) 75%)',
            }}
          />
        )
      )}

      {/* Drifting Layered Clouds */}
      {showClouds && (
        <div className="absolute inset-x-0 top-0 h-[48vh] overflow-hidden">
          <svg
            viewBox="0 0 360 120"
            className={`absolute top-6 left-0 w-72 sm:w-96 animate-cloud-slow ${cloudFillClass}`}
            style={{ animationDelay: '-18s' }}
          >
            <path d="M55 96h235a30 30 0 0 0 4-59.7A48 48 0 0 0 202 18a42 42 0 0 0-76 16 32 32 0 0 0-41 18 28 28 0 0 0-30 44Z" />
          </svg>

          <svg
            viewBox="0 0 360 120"
            className={`absolute top-24 left-0 w-80 sm:w-[440px] animate-cloud-medium ${cloudFillClass}`}
            style={{ animationDelay: '-42s' }}
          >
            <path d="M48 98h252a28 28 0 0 0 3-55.8A44 44 0 0 0 218 22a40 40 0 0 0-74 14 34 34 0 0 0-48 20 26 26 0 0 0-48 42Z" />
          </svg>

          {(isHeavyClouds || cloudCover > 55) && (
            <svg
              viewBox="0 0 360 120"
              className={`absolute top-2 left-0 w-96 sm:w-[520px] animate-cloud-fast ${cloudFillClass}`}
              style={{ animationDelay: '-9s' }}
            >
              <path d="M40 96h275a28 28 0 0 0 2-55.8A46 46 0 0 0 226 16a44 44 0 0 0-82 14 34 34 0 0 0-54 22 25 25 0 0 0-50 44Z" />
            </svg>
          )}
        </div>
      )}

      {/* Atmospheric Fog Mist */}
      {condition === 'fog' && (
        <div
          className="absolute inset-0"
          style={{
            background: skyAtmosphere.effectiveIsDark
              ? 'linear-gradient(180deg, rgba(148,163,184,0.14) 0%, rgba(100,116,139,0.22) 100%)'
              : 'linear-gradient(180deg, rgba(241,245,249,0.55) 0%, rgba(226,232,240,0.68) 100%)',
          }}
        />
      )}

      {/* Lightning Sky Flash & SVG Bolts */}
      {hasLightning && lightningState.active && (
        <div
          className="absolute inset-0 transition-opacity duration-75"
          style={{ opacity: lightningState.opacity }}
        >
          <div
            className="absolute inset-0"
            style={{
              background: skyAtmosphere.effectiveIsDark
                ? 'rgba(186, 230, 253, 0.14)'
                : 'rgba(255, 255, 255, 0.32)',
            }}
          />
          <svg
            viewBox="0 0 900 320"
            className="absolute inset-x-0 top-0 w-full h-80"
            preserveAspectRatio="xMidYMin slice"
          >
            <path
              d={LIGHTNING_PATHS[lightningState.boltIndex]}
              fill="none"
              stroke="#E0F2FE"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ filter: 'drop-shadow(0 0 12px rgba(56,189,248,0.95))' }}
            />
          </svg>
        </div>
      )}

      {/* Rain / Snow Particle Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
};
