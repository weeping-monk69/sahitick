'use client';

import React from 'react';
import { CheckCircle2, RotateCcw, Scale, X, XCircle } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { uiCopy } from '@/lib/i18n/uiCopy';
import type { OptionKey, PaperType, QuestionOption } from '@/types/diagnostic';

interface OptionEliminatorProps {
  options: QuestionOption[];
  optionsHi?: QuestionOption[] | null;
  paperType: PaperType;
  selectedOption: OptionKey | null;
  eliminatedOptions: OptionKey[];
  correctOption: OptionKey;
  isRevealed: boolean;
  isDropped?: boolean;
  isPaper?: boolean;
  onSelectOption: (optionKey: OptionKey) => void;
  onToggleEliminate: (optionKey: OptionKey) => void;
  onClearSelection: () => void;
}

export default function OptionEliminator({
  options,
  optionsHi,
  paperType,
  selectedOption,
  eliminatedOptions,
  correctOption,
  isRevealed,
  isDropped = false,
  onSelectOption,
  onToggleEliminate,
  onClearSelection,
}: OptionEliminatorProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pages.quiz;
  const useHindi =
    isHi && Array.isArray(optionsHi) && optionsHi.length > 0;
  const langFont = useHindi ? 'font-devanagari leading-relaxed' : '';

  const isFiftyFiftyActive = eliminatedOptions.length === 2;
  const scoringLabel = isDropped
    ? 'UPSC Dropped · 0 Penalty'
    : paperType === 'CSAT'
      ? '+2.50 / -0.83'
      : '+2.00 / -0.66';

  return (
    <div className="mt-7">
      {/* Section Header + 50-50 Mode Active Indicator */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`text-[11px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E] ${
              isHi ? 'font-devanagari normal-case tracking-normal' : ''
            }`}
          >
            {copy.optionsEngine}
          </span>

          {isFiftyFiftyActive && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#B45309]/40 bg-[#B45309]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309] dark:border-[#D99B43]/45 dark:bg-[#D99B43]/15 dark:text-[#D99B43]"
            >
              <Scale className="h-3 w-3" />
              50-50 Mode Active
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11px]">
          {selectedOption && !isRevealed && (
            <button
              type="button"
              onClick={onClearSelection}
              className="font-medium text-[#5C564C] underline decoration-[#A39B8E] underline-offset-2 transition hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
            >
              Clear response
            </button>
          )}
          <span className="font-mono text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
            {scoringLabel}
          </span>
        </div>
      </div>

      {/* Options List */}
      <div className="grid grid-cols-1 gap-3">
        {options.map((opt, idx) => {
          const hiMatch = useHindi
            ? optionsHi!.find((o) => o.key === opt.key) ?? optionsHi![idx]
            : null;
          const displayText =
            hiMatch && hiMatch.text.trim().length > 0 ? hiMatch.text : opt.text;

          const isEliminated = eliminatedOptions.includes(opt.key);
          const isSelected = selectedOption === opt.key;
          const isCorrectRevealed =
            isRevealed && !isDropped && opt.key === correctOption;
          const isWrongSelected =
            isRevealed && !isDropped && isSelected && opt.key !== correctOption;

          const containerClass = isCorrectRevealed
            ? 'border-[#14532D] bg-[#14532D]/10 shadow-sm dark:border-[#34A876] dark:bg-[#34A876]/15'
            : isWrongSelected
              ? 'border-[#B91C1C] bg-[#B91C1C]/10 dark:border-[#E06C65] dark:bg-[#E06C65]/15'
              : isSelected
                ? 'border-[#14532D] bg-[#14532D]/[0.08] ring-1 ring-[#14532D]/25 dark:border-[#34A876] dark:bg-[#34A876]/12 dark:ring-[#34A876]/30'
                : isEliminated
                  ? 'border-[#DED5C3]/55 bg-[#EDE6D6]/40 dark:border-[#2E2A24]/55 dark:bg-[#141311]/40'
                  : 'border-[#DED5C3] bg-[#F6F1E7]/75 hover:border-[#1A1815]/35 hover:bg-[#FBF8F1] dark:border-[#2E2A24] dark:bg-[#141311]/70 dark:hover:border-[#F3EFE6]/30 dark:hover:bg-[#26231E]';

          const bubbleClass = isCorrectRevealed
            ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] ring-2 ring-[#14532D]/25 dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311] dark:ring-[#34A876]/30'
            : isWrongSelected
              ? 'border-[#B91C1C] bg-[#B91C1C] text-[#FBF8F1] ring-2 ring-[#B91C1C]/25 dark:border-[#E06C65] dark:bg-[#E06C65] dark:text-[#141311] dark:ring-[#E06C65]/30'
              : isSelected
                ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] ring-2 ring-[#14532D]/25 dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311] dark:ring-[#34A876]/30'
                : isEliminated
                  ? 'border-[#DED5C3] bg-[#EDE6D6] text-[#A39B8E] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#5C564C]'
                  : 'border-[#D4C9B4] bg-[#FBF8F1] text-[#5C564C] dark:border-[#3A352D] dark:bg-[#26231E] dark:text-[#A39B8E]';

          return (
            <div
              key={opt.key}
              className={`flex min-h-[48px] items-stretch justify-between gap-2 rounded-xl border p-2.5 transition-all sm:p-3.5 ${containerClass}`}
            >
              {/* Selectable Option Body */}
              <button
                type="button"
                disabled={isEliminated || isRevealed}
                aria-pressed={isSelected}
                onClick={() => onSelectOption(opt.key)}
                className="flex min-h-[48px] flex-1 items-center gap-3 text-left disabled:cursor-not-allowed"
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold transition ${bubbleClass}`}
                >
                  {opt.key}
                </span>

                <span
                  className={`flex-1 text-[15px] leading-relaxed transition sm:text-base ${langFont} ${
                    isEliminated
                      ? 'text-[#5C564C] line-through opacity-40 dark:text-[#A39B8E]'
                      : 'text-[#1A1815] dark:text-[#F3EFE6]'
                  }`}
                >
                  {displayText}
                </span>

                {isCorrectRevealed && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                )}
                {isWrongSelected && (
                  <XCircle className="h-4 w-4 shrink-0 text-[#B91C1C] dark:text-[#E06C65]" />
                )}
              </button>

              {/* Strike-Out Elimination Button */}
              {!isRevealed && (
                <button
                  type="button"
                  onClick={() => onToggleEliminate(opt.key)}
                  aria-label={
                    isEliminated
                      ? `Un-strike option ${opt.key}`
                      : `Strike out option ${opt.key}`
                  }
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-1 self-center rounded-lg border px-3 py-1.5 text-[11px] font-medium transition ${
                    isEliminated
                      ? 'border-[#D4C9B4] bg-[#FBF8F1] text-[#1A1815] hover:border-[#1A1815]/40 dark:border-[#3A352D] dark:bg-[#26231E] dark:text-[#E5DFD3]'
                      : 'border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] hover:border-[#B91C1C]/40 hover:bg-[#B91C1C]/10 hover:text-[#B91C1C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:border-[#E06C65]/40 dark:hover:bg-[#E06C65]/15 dark:hover:text-[#E06C65]'
                  }`}
                >
                  {isEliminated ? (
                    <>
                      <RotateCcw className="h-3 w-3" />
                      <span>Undo</span>
                    </>
                  ) : (
                    <>
                      <X className="h-3 w-3" />
                      <span>Strike</span>
                    </>
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
