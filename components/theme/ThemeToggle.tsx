'use client';

import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/theme/ThemeProvider';

export interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

export function ThemeToggle({
  compact = false,
  className = '',
}: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        isDark
          ? 'Switch to Archival Paper light theme'
          : 'Switch to Midnight Study Lamp dark theme'
      }
      title={
        isDark ? 'Switch to Archival Paper (Light)' : 'Switch to Study Lamp (Dark)'
      }
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D4C9B4] bg-[#EDE6D6] text-[#1A1815] transition hover:bg-[#E4DAC5] dark:border-[#3A352D] dark:bg-[#26231E] dark:text-[#F3EFE6] dark:hover:bg-[#302C25] ${
        compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
      } font-medium leading-none ${className}`}
    >
      {isDark ? (
        <>
          <Sun className="h-3.5 w-3.5 shrink-0 text-[#D99B43]" />
          <span className={compact ? 'hidden sm:inline' : ''}>Paper</span>
        </>
      ) : (
        <>
          <Moon className="h-3.5 w-3.5 shrink-0 text-[#5C564C]" />
          <span className={compact ? 'hidden sm:inline' : ''}>Lamp</span>
        </>
      )}
    </button>
  );
}

export default ThemeToggle;
