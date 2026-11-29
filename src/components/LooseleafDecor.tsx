import React from 'react';

export const LooseleafTape: React.FC<{
  className?: string;
  rotate?: number;
}> = ({ className = '', rotate = -2 }) => (
  <span
    aria-hidden="true"
    className={`pointer-events-none select-none inline-block h-4 w-20 rounded-[2px] border shadow-xs backdrop-blur-[1px] ${className}`}
    style={{
      backgroundColor: 'var(--ll-tape, rgba(246, 244, 236, 0.58))',
      borderColor: 'var(--ll-tape-edge, rgba(140, 135, 120, 0.35))',
      transform: `rotate(${rotate}deg)`,
    }}
  />
);

export const LooseleafHighlighter: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <span className={`relative inline-block px-1 ${className}`}>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0.5 h-[42%] -rotate-[0.6deg] rounded-[2px]"
      style={{ backgroundColor: 'var(--ll-hi, #f8dc4c)', opacity: 0.72 }}
    />
    <span className="relative z-10">{children}</span>
  </span>
);

export const LooseleafPushPin: React.FC<{
  color?: string;
  className?: string;
}> = ({ color = '#e8483a', className = '' }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 20 20"
    className={`pointer-events-none w-4 h-4 ${className}`}
    style={{ filter: 'drop-shadow(0 2px 2px rgba(42,36,32,0.32))' }}
  >
    <circle cx="10" cy="9" r="5.5" fill={color} stroke="#2a2420" strokeWidth="1.5" />
    <circle cx="8.2" cy="7.3" r="1.4" fill="#fffdf6" opacity="0.7" />
    <path d="M10 14.5 L10 18.5" stroke="#2a2420" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const LooseleafHandRule: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 400 8"
    preserveAspectRatio="none"
    className={`w-full h-2 pointer-events-none ${className}`}
  >
    <path
      d="M 2 4 Q 68 2.4, 142 4.3 T 282 3.8 T 398 4.4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);
