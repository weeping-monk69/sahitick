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
        className={`relative inline-flex shrink-0 items-center justify-center border border-[#D4C9B4] bg-[#FBF8F1] shadow-[0_1px_2px_rgba(26,24,21,0.06)] dark:border-[#3A352D] dark:bg-[#1D1B18] ${boxSize}`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={svgSize}
        >
          {/* Minimal OMR Calibration Ring */}
          <path
            d="M19.5 11.2A7.5 7.5 0 1 1 14.3 4.8"
            className="stroke-[#1A1815]/30 dark:stroke-[#F3EFE6]/30"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          {/* Subtle inner OMR dot anchor */}
          <circle
            cx="12"
            cy="12"
            r="1.15"
            className="fill-[#1A1815]/20 dark:fill-[#F3EFE6]/20"
          />
          {/* Precision SahiTick Checkmark */}
          <path
            d="M8.1 12.4L11.1 15.4L20.4 5.6"
            className="stroke-[#14532D] dark:stroke-[#34A876]"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      {showWordmark && (
        <span
          className={`font-semibold tracking-[-0.025em] text-[#1A1815] dark:text-[#F3EFE6] ${
            compact ? 'text-sm' : 'text-[15px]'
          }`}
        >
          Sahi
          <span className="text-[#14532D] dark:text-[#34A876]">Tick</span>
        </span>
      )}
    </span>
  );
}
