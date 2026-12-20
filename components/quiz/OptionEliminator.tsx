'use client';

import React from 'react';
import { CheckCircle2, RotateCcw, Scale, X, XCircle } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import type { OptionKey, PaperType, QuestionOption } from '@/types/diagnostic';

interface OptionEliminatorProps {
  options: QuestionOption[];
  optionsHi?: QuestionOption[] | null;
  paperType: PaperType;
  selectedOption: OptionKey | null;
  eliminatedOptions: OptionKey[];
  correctOption: OptionKey;
  isRevealed: boolean;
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
  isPaper = false,
  onSelectOption,
  onToggleEliminate,
  onClearSelection,
}: OptionEliminatorProps) {
  const { lang } = useLanguage();
  const useHindi =
    lang === 'hi' && Array.isArray(optionsHi) && optionsHi.length > 0;
  const langFont = useHindi ? 'font-devanagari leading-relaxed' : '';

  const isFiftyFiftyActive = eliminatedOptions.length === 2;
  const scoringLabel =
    paperType === 'CSAT' ? '+2.50 / -0.83' : '+2.00 / -0.66';

  return (
    <div className="mt-6">
      {/* Section Header + 50-50 Mode Active Indicator */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`text-[11px] font-semibold uppercase tracking-wider ${
              isPaper ? 'text-[#57534E]' : 'text-slate-400'
            }`}
          >
            Options &amp; Elimination Engine
          </span>

          {isFiftyFiftyActive && (
            <span
              role="status"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                isPaper
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-amber-400/50 bg-amber-500/15 text-amber-200 shadow-sm shadow-amber-950/40'
              }`}
            >
              <Scale
                className={`h-3 w-3 ${
                  isPaper ? 'text-amber-600' : 'text-amber-300'
                }`}
              />
              50-50 Mode Active
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11px]">
          {selectedOption && !isRevealed && (
            <button
              type="button"
              onClick={onClearSelection}
              className={`font-medium underline underline-offset-2 transition ${
                isPaper
                  ? 'text-[#57534E] decoration-[#A8A29E] hover:text-[#141413]'
                  : 'text-slate-400 decoration-slate-600 hover:text-slate-200'
              }`}
            >
              Clear response
            </button>
          )}
          <span
            className={`font-mono tabular-nums ${
              isPaper ? 'text-[#78716C]' : 'text-slate-500'
            }`}
          >
            {scoringLabel}
          </span>
        </div>
      </div>

      {/* Options List */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {options.map((opt, idx) => {
          const hiMatch = useHindi
            ? optionsHi!.find((o) => o.key === opt.key) ?? optionsHi![idx]
            : null;
          const displayText =
            hiMatch && hiMatch.text.trim().length > 0 ? hiMatch.text : opt.text;

          const isEliminated = eliminatedOptions.includes(opt.key);
          const isSelected = selectedOption === opt.key;
          const isCorrectRevealed = isRevealed && opt.key === correctOption;
          const isWrongSelected =
            isRevealed && isSelected && opt.key !== correctOption;

          const containerClass = isPaper
            ? isCorrectRevealed
              ? 'border-emerald-500 bg-emerald-50 shadow-sm'
              : isWrongSelected
                ? 'border-rose-500 bg-rose-50'
                : isSelected
                  ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-500/25'
                  : isEliminated
                    ? 'border-[#E7E5E0] bg-[#F5F3EE]/60'
                    : 'border-[#E7E5E0] bg-[#FAF9F6] hover:border-[#D6D3CD] hover:bg-white'
            : isCorrectRevealed
              ? 'border-emerald-500 bg-emerald-500/15 shadow-sm shadow-emerald-950/40'
              : isWrongSelected
                ? 'border-rose-500 bg-rose-500/15'
                : isSelected
                  ? 'border-emerald-500/70 bg-emerald-500/10 ring-1 ring-emerald-500/25'
                  : isEliminated
                    ? 'border-slate-800/60 bg-slate-950/40'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-900/90';

          const bubbleClass = isCorrectRevealed
            ? 'bg-emerald-600 border-emerald-500 text-white ring-2 ring-emerald-500/30'
            : isWrongSelected
              ? 'bg-rose-600 border-rose-500 text-white ring-2 ring-rose-500/30'
              : isSelected
                ? 'bg-emerald-600 border-emerald-500 text-white ring-2 ring-emerald-500/30'
                : isEliminated
                  ? isPaper
                    ? 'border-[#DDD8CC] bg-[#EDEAE2] text-[#A8A29E]'
                    : 'border-slate-800 bg-slate-900 text-slate-600'
                  : isPaper
                    ? 'border-[#D6D3CD] bg-white text-[#44403C]'
                    : 'border-slate-700 bg-slate-800/80 text-slate-300';

          return (
            <div
              key={opt.key}
              className={`flex items-stretch justify-between gap-2 rounded-xl border p-2.5 transition-all sm:p-3 ${containerClass}`}
            >
              {/* Selectable Option Body */}
              <button
                type="button"
                disabled={isEliminated || isRevealed}
                aria-pressed={isSelected}
                onClick={() => onSelectOption(opt.key)}
                className="flex flex-1 items-center gap-3 text-left disabled:cursor-not-allowed"
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold transition ${bubbleClass}`}
                >
                  {opt.key}
                </span>

                <span
                  className={`flex-1 text-sm leading-snug transition ${langFont} ${
                    isEliminated
                      ? isPaper
                        ? 'text-[#78716C] line-through opacity-35'
                        : 'text-slate-400 line-through opacity-35'
                      : isPaper
                        ? 'text-[#141413]'
                        : 'text-slate-100'
                  }`}
                >
                  {displayText}
                </span>

                {isCorrectRevealed && (
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      isPaper ? 'text-emerald-600' : 'text-emerald-400'
                    }`}
                  />
                )}
                {isWrongSelected && (
                  <XCircle
                    className={`h-4 w-4 shrink-0 ${
                      isPaper ? 'text-rose-600' : 'text-rose-400'
                    }`}
                  />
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
                  className={`inline-flex shrink-0 items-center gap-1 self-center rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
                    isEliminated
                      ? isPaper
                        ? 'border-[#D6D3CD] bg-white text-[#44403C] hover:border-[#A8A29E]'
                        : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500'
                      : isPaper
                        ? 'border-[#E7E5E0] bg-white text-[#57534E] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700'
                        : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300'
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
