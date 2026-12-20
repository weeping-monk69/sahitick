'use client';

import React from 'react';
import { Dices, Scale, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { uiCopy } from '@/lib/i18n/uiCopy';
import type { ConfidenceTag } from '@/types/diagnostic';

interface ConfidenceSelectorProps {
  confidenceTag: ConfidenceTag | null;
  isFiftyFiftyAutoActive: boolean;
  disabled?: boolean;
  onSelect: (tag: ConfidenceTag) => void;
}

const CONFIDENCE_OPTIONS: {
  key: ConfidenceTag;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}[] = [
  {
    key: 'SURE',
    label: '100% Sure',
    shortLabel: '100% Sure',
    icon: ShieldCheck,
    activeClass:
      'border-[#14532D] bg-[#14532D]/12 text-[#14532D] ring-1 ring-[#14532D]/25 dark:border-[#34A876] dark:bg-[#34A876]/15 dark:text-[#6EE7B7] dark:ring-[#34A876]/30',
  },
  {
    key: 'FIFTY_FIFTY',
    label: '50-50',
    shortLabel: '50-50',
    icon: Scale,
    activeClass:
      'border-[#B45309] bg-[#B45309]/12 text-[#B45309] ring-1 ring-[#B45309]/25 dark:border-[#D99B43] dark:bg-[#D99B43]/15 dark:text-[#D99B43] dark:ring-[#D99B43]/30',
  },
  {
    key: 'GUESS',
    label: 'Blind Guess',
    shortLabel: 'Guess',
    icon: Dices,
    activeClass:
      'border-[#B91C1C] bg-[#B91C1C]/12 text-[#B91C1C] ring-1 ring-[#B91C1C]/25 dark:border-[#E06C65] dark:bg-[#E06C65]/15 dark:text-[#F2ABA6] dark:ring-[#E06C65]/30',
  },
];

export default function ConfidenceSelector({
  confidenceTag,
  isFiftyFiftyAutoActive,
  disabled = false,
  onSelect,
}: ConfidenceSelectorProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pages.quiz;

  return (
    <div className="mt-6 flex flex-col gap-2.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3 dark:border-[#2E2A24] dark:bg-[#141311]/75 sm:flex-row sm:items-center sm:justify-between sm:p-3.5">
      <div className="flex items-center gap-2">
        <span
          className={`text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${
            isHi ? 'font-devanagari' : ''
          }`}
        >
          {copy.confidenceCalibration}
        </span>
        {isFiftyFiftyAutoActive && confidenceTag === 'FIFTY_FIFTY' && (
          <span className="rounded bg-[#B45309]/12 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#B45309] dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
            Auto-set
          </span>
        )}
      </div>

      <div
        className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center sm:gap-2"
        role="group"
        aria-label="Confidence calibration"
      >
        {CONFIDENCE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isActive = confidenceTag === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              disabled={disabled}
              aria-pressed={isActive}
              onClick={() => onSelect(opt.key)}
              className={`inline-flex min-w-0 items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-medium transition active:scale-[0.98] disabled:cursor-default disabled:opacity-60 sm:gap-1.5 sm:px-3 ${
                isActive
                  ? opt.activeClass
                  : 'border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] hover:border-[#1A1815]/35 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate sm:hidden">{opt.shortLabel}</span>
              <span className="hidden whitespace-nowrap sm:inline">
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
