'use client';

import React from 'react';
import { useLanguage } from '@/components/i18n/LanguageProvider';

export interface LanguageToggleProps {
  compact?: boolean;
  lightSurface?: boolean;
  className?: string;
}

export function LanguageToggle({
  compact = false,
  className = '',
}: LanguageToggleProps) {
  const { lang, setLang } = useLanguage();

  const sizeClasses = compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={`inline-flex items-center rounded-full border border-[#D4C9B4] bg-[#EDE6D6] p-0.5 dark:border-[#3A352D] dark:bg-[#26231E] ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`rounded-full leading-none transition-all ${sizeClasses} ${
          lang === 'en'
            ? 'bg-[#1A1815] font-semibold text-[#FBF8F1] shadow-sm dark:bg-[#F3EFE6] dark:text-[#141311]'
            : 'font-medium text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('hi')}
        aria-pressed={lang === 'hi'}
        className={`rounded-full font-devanagari leading-none transition-all ${sizeClasses} ${
          lang === 'hi'
            ? 'bg-[#1A1815] font-semibold text-[#FBF8F1] shadow-sm dark:bg-[#F3EFE6] dark:text-[#141311]'
            : 'font-medium text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
        }`}
      >
        हिंदी
      </button>
    </div>
  );
}

export default LanguageToggle;
