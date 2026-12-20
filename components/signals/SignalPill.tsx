'use client';

import React from 'react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { SIGNAL_DEFINITIONS, type SignalCode } from '@/lib/signals';

export interface SignalPillProps {
  code: SignalCode;
  lightSurface?: boolean;
  showRule?: boolean;
  className?: string;
}

export function SignalPill({
  code,
  showRule = false,
  className = '',
}: SignalPillProps) {
  const { lang } = useLanguage();
  const def = SIGNAL_DEFINITIONS[code];
  if (!def) return null;

  const label = lang === 'hi' ? def.labelHi : def.labelEn;
  const rule = lang === 'hi' ? def.shortRuleHi : def.shortRuleEn;

  let pillStyle = '';
  let dotStyle = '';

  if (def.kind === 'TRAP') {
    pillStyle =
      'bg-[#B91C1C]/10 border-[#B91C1C]/25 text-[#991B1B] dark:bg-[#E06C65]/15 dark:border-[#E06C65]/30 dark:text-[#F2ABA6]';
    dotStyle = 'bg-[#B91C1C] dark:bg-[#E06C65]';
  } else if (def.kind === 'CLUE') {
    pillStyle =
      'bg-[#14532D]/10 border-[#14532D]/25 text-[#14532D] dark:bg-[#34A876]/15 dark:border-[#34A876]/30 dark:text-[#6EE7B7]';
    dotStyle = 'bg-[#14532D] dark:bg-[#34A876]';
  } else {
    pillStyle =
      'bg-[#EDE6D6] border-[#D4C9B4] text-[#5C564C] dark:bg-[#26231E] dark:border-[#3A352D] dark:text-[#C5BEB2]';
    dotStyle = 'bg-[#5C564C] dark:bg-[#A39B8E]';
  }

  const langFont = lang === 'hi' ? 'font-devanagari' : '';

  if (!showRule) {
    return (
      <span
        title={rule}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${pillStyle} ${langFont} ${className}`}
      >
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotStyle}`} />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <div className={`flex flex-col items-start gap-1 ${className}`}>
      <span
        title={rule}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${pillStyle} ${langFont}`}
      >
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotStyle}`} />
        <span>{label}</span>
      </span>
      <p
        className={`text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
      >
        {rule}
      </p>
    </div>
  );
}

export default SignalPill;
