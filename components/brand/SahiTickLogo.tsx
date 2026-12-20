import React from 'react';

interface SahiTickLogoProps {
  compact?: boolean;
  showWordmark?: boolean;
  className?: string;
}

export default function SahiTickLogo({
  compact = false,
  showWordmark = true,
  className = '',
}: SahiTickLogoProps) {
  const boxSize = compact ? 'h-6 w-6 rounded-md' : 'h-8 w-8 rounded-lg';
  const svgSize = compact ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`relative inline-flex shrink-0 items-center justify-center border border-white/[0.09] bg-[#101217] ring-1 ring-inset ring-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${boxSize}`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={svgSize}
        >
          {/* Minimal OMR Calibration Ring (open top-right for asymmetric tick exit) */}
          <path
            d="M19.5 11.2A7.5 7.5 0 1 1 14.3 4.8"
            stroke="rgba(245, 245, 247, 0.32)"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          {/* Subtle inner OMR dot anchor */}
          <circle
            cx="12"
            cy="12"
            r="1.15"
            fill="rgba(245, 245, 247, 0.16)"
          />
          {/* Asymmetric SahiTick Emerald Precision Tick cutting cleanly across the ring edge */}
          <path
            d="M8.1 12.4L11.1 15.4L20.4 5.6"
            stroke="#10B981"
            strokeWidth="2.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      {showWordmark && (
        <span
          className={`font-semibold tracking-[-0.025em] text-[#F5F5F7] ${
            compact ? 'text-sm' : 'text-[15px]'
          }`}
        >
          Sahi<span className="text-emerald-400">Tick</span>
        </span>
      )}
    </span>
  );
}
