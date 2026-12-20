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
  lightSurface = false,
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
    pillStyle = lightSurface
      ? 'bg-rose-50 border-rose-200 text-rose-700'
      : 'bg-rose-500/10 border-rose-500/25 text-rose-300';
    dotStyle = lightSurface ? 'bg-rose-500' : 'bg-rose-400';
  } else if (def.kind === 'CLUE') {
    pillStyle = lightSurface
      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
      : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300';
    dotStyle = lightSurface ? 'bg-emerald-600' : 'bg-emerald-400';
  } else {
    pillStyle = lightSurface
      ? 'bg-stone-100 border-stone-300 text-stone-700'
      : 'bg-slate-500/10 border-slate-500/25 text-slate-300';
    dotStyle = lightSurface ? 'bg-stone-500' : 'bg-slate-400';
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
        className={`text-xs leading-relaxed ${
          lightSurface ? 'text-[#57534E]' : 'text-slate-400'
        } ${langFont}`}
      >
        {rule}
      </p>
    </div>
  );
}

export default SignalPill;
