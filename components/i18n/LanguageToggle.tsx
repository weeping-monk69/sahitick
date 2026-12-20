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
  lightSurface = false,
  className = '',
}: LanguageToggleProps) {
  const { lang, setLang } = useLanguage();

  const containerClasses = lightSurface
    ? 'bg-[#EDEAE2] border border-[#DDD8CC]'
    : 'bg-white/[0.04] border border-white/[0.09]';

  const inactiveClasses = lightSurface
    ? 'text-[#57534E] hover:text-[#141413]'
    : 'text-slate-400 hover:text-slate-200';

  const sizeClasses = compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={`inline-flex items-center rounded-full p-0.5 ${containerClasses} ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`rounded-full font-medium leading-none transition-all ${sizeClasses} ${
          lang === 'en'
            ? 'bg-emerald-600 text-white shadow-sm'
            : inactiveClasses
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('hi')}
        aria-pressed={lang === 'hi'}
        className={`rounded-full font-devanagari font-medium leading-none transition-all ${sizeClasses} ${
          lang === 'hi'
            ? 'bg-emerald-600 text-white shadow-sm'
            : inactiveClasses
        }`}
      >
        हिंदी
      </button>
    </div>
  );
}

export default LanguageToggle;
