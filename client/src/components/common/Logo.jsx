import React from 'react';

export function Logo({ light = true, size = 'md', subtitle = null }) {
  const iconSize = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const textSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className={`${iconSize} shrink-0 relative flex items-center justify-center`}>
        <svg viewBox="0 0 44 44" fill="none" className="w-full h-full drop-shadow-sm">
          <path
            d="M22 3L6 9.5V21C6 31.2 12.8 39.8 22 42C31.2 39.8 38 31.2 38 21V9.5L22 3Z"
            fill="url(#civicLogoGrad)"
            stroke="#60A5FA"
            strokeWidth="1.6"
          />
          <rect x="13" y="20" width="4" height="11" rx="0.8" fill="#FFFFFF" opacity="0.92" />
          <rect x="19" y="14" width="6" height="17" rx="0.8" fill="#FFFFFF" />
          <rect x="27" y="18" width="4" height="13" rx="0.8" fill="#FFFFFF" opacity="0.92" />
          <path
            d="M10 29C15 33.5 26 34.5 34 26.5"
            stroke="#22C55E"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="civicLogoGrad" x1="6" y1="3" x2="38" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div className="flex flex-col leading-tight">
        <span
          className={`font-bold tracking-tight ${textSize} ${
            light ? 'text-white' : 'text-slate-900'
          }`}
        >
          Civic<span className={light ? 'text-sky-300' : 'text-blue-600'}>Sense</span>
        </span>
        {subtitle && (
          <span className={`text-[11px] font-medium ${light ? 'text-blue-200/80' : 'text-slate-500'}`}>
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
