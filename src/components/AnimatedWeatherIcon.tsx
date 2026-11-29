import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSun,
  Moon,
  Snowflake,
  Sun,
} from 'lucide-react';
import { WeatherConditionType } from '../types/chronos';

interface AnimatedWeatherIconProps {
  condition: WeatherConditionType;
  isDay?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<AnimatedWeatherIconProps['size']>, string> = {
  sm: 'w-5 h-5',
  md: 'w-7 h-7',
  lg: 'w-11 h-11',
  xl: 'w-20 h-20',
};

export const AnimatedWeatherIcon: React.FC<AnimatedWeatherIconProps> = ({
  condition,
  isDay = true,
  size = 'md',
  animated = true,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();
  const shouldAnimate = animated && !prefersReduced;
  const iconClass = `${SIZE_MAP[size]} shrink-0 ${className}`;

  if (condition === 'clear') {
    if (!isDay) {
      return (
        <motion.div
          className="inline-flex items-center justify-center"
          animate={shouldAnimate ? { y: [0, -3, 0], rotate: [-4, 4, -4] } : undefined}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Moon className={`${iconClass} text-amber-300 dark:text-amber-300 drop-shadow-xs`} />
        </motion.div>
      );
    }
    return (
      <motion.div
        className="inline-flex items-center justify-center"
        animate={shouldAnimate ? { rotate: 360 } : undefined}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
      >
        <Sun className={`${iconClass} text-amber-500 dark:text-amber-400 drop-shadow-xs`} />
      </motion.div>
    );
  }

  if (condition === 'partly-cloudy') {
    const Icon = isDay ? CloudSun : CloudMoon;
    return (
      <motion.div
        className="inline-flex items-center justify-center"
        animate={shouldAnimate ? { x: [-2, 2, -2], y: [0, -2, 0] } : undefined}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Icon
          className={`${iconClass} ${
            isDay ? 'text-amber-500 dark:text-amber-400' : 'text-sky-400 dark:text-sky-300'
          }`}
        />
      </motion.div>
    );
  }

  if (condition === 'cloudy') {
    return (
      <motion.div
        className="inline-flex items-center justify-center"
        animate={shouldAnimate ? { x: [-2.5, 2.5, -2.5] } : undefined}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Cloud className={`${iconClass} text-slate-500 dark:text-slate-300`} />
      </motion.div>
    );
  }

  if (condition === 'fog') {
    return (
      <motion.div
        className="inline-flex items-center justify-center"
        animate={shouldAnimate ? { opacity: [0.78, 1, 0.78], x: [-1.5, 1.5, -1.5] } : undefined}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <CloudFog className={`${iconClass} text-slate-400 dark:text-slate-300`} />
      </motion.div>
    );
  }

  if (condition === 'rain' || condition === 'heavy-rain') {
    return (
      <motion.div
        className="inline-flex items-center justify-center"
        animate={
          shouldAnimate
            ? { y: [0, condition === 'heavy-rain' ? 2.5 : 1.5, 0] }
            : undefined
        }
        transition={{
          duration: condition === 'heavy-rain' ? 1.5 : 2.3,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <CloudRain
          className={`${iconClass} ${
            condition === 'heavy-rain'
              ? 'text-blue-700 dark:text-sky-300'
              : 'text-blue-600 dark:text-sky-400'
          }`}
        />
      </motion.div>
    );
  }

  if (condition === 'snow') {
    return (
      <motion.div
        className="inline-flex items-center justify-center"
        animate={shouldAnimate ? { rotate: [0, 360], y: [-1.5, 1.5, -1.5] } : undefined}
        transition={{
          rotate: { duration: 18, repeat: Infinity, ease: 'linear' },
          y: { duration: 3.8, repeat: Infinity, ease: 'easeInOut' },
        }}
      >
        <Snowflake className={`${iconClass} text-sky-500 dark:text-sky-300`} />
      </motion.div>
    );
  }

  return (
    <motion.div
      className="inline-flex items-center justify-center"
      animate={shouldAnimate ? { scale: [1, 1.06, 1], opacity: [0.92, 1, 0.88, 1] } : undefined}
      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
    >
      <CloudLightning className={`${iconClass} text-indigo-600 dark:text-amber-300`} />
    </motion.div>
  );
};
