'use client';

import React from 'react';
import { CheckCircle2, RotateCcw, Scale, X, XCircle } from 'lucide-react';
import type { OptionKey, PaperType, QuestionOption } from '@/types/diagnostic';

interface OptionEliminatorProps {
  options: QuestionOption[];
  paperType: PaperType;
  selectedOption: OptionKey | null;
  eliminatedOptions: OptionKey[];
  correctOption: OptionKey;
  isRevealed: boolean;
  onSelectOption: (optionKey: OptionKey) => void;
  onToggleEliminate: (optionKey: OptionKey) => void;
  onClearSelection: () => void;
}

export default function OptionEliminator({
  options,
  paperType,
  selectedOption,
  eliminatedOptions,
  correctOption,
  isRevealed,
  onSelectOption,
  onToggleEliminate,
  onClearSelection,
}: OptionEliminatorProps) {
  const isFiftyFiftyActive = eliminatedOptions.length === 2;
  const scoringLabel =
    paperType === 'CSAT' ? '+2.50 / -0.83' : '+2.00 / -0.66';

  return (
    <div className="mt-6">
      {/* Section Header + 50-50 Mode Active Indicator */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Options &amp; Elimination Engine
          </span>

          {isFiftyFiftyActive && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 shadow-sm shadow-amber-950/40"
            >
              <Scale className="h-3 w-3 text-amber-300" />
              50-50 Mode Active
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11px]">
          {selectedOption && !isRevealed && (
            <button
              type="button"
              onClick={onClearSelection}
              className="font-medium text-slate-400 underline decoration-slate-600 underline-offset-2 transition hover:text-slate-200"
            >
              Clear response
            </button>
          )}
          <span className="font-mono text-slate-500 tabular-nums">
            {scoringLabel}
          </span>
        </div>
      </div>

      {/* Options List */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {options.map((opt) => {
          const isEliminated = eliminatedOptions.includes(opt.key);
          const isSelected = selectedOption === opt.key;
          const isCorrectRevealed = isRevealed && opt.key === correctOption;
          const isWrongSelected =
            isRevealed && isSelected && opt.key !== correctOption;

          const containerClass = isCorrectRevealed
            ? 'border-emerald-500 bg-emerald-500/15 shadow-sm shadow-emerald-950/40'
            : isWrongSelected
              ? 'border-rose-500 bg-rose-500/15'
              : isSelected
                ? 'border-indigo-500 bg-indigo-500/15 ring-1 ring-indigo-500/30'
                : isEliminated
                  ? 'border-slate-800/60 bg-slate-950/40 opacity-45'
                  : 'border-slate-800 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-900/90';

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
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition ${
                    isCorrectRevealed
                      ? 'bg-emerald-500 text-slate-950'
                      : isWrongSelected
                        ? 'bg-rose-500 text-white'
                        : isSelected
                          ? 'bg-indigo-500 text-white'
                          : isEliminated
                            ? 'bg-slate-900 text-slate-600'
                            : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {opt.key}
                </span>

                <span
                  className={`flex-1 text-sm leading-snug ${
                    isEliminated
                      ? 'text-slate-500 line-through decoration-rose-400/70 decoration-2'
                      : 'text-slate-100'
                  }`}
                >
                  {opt.text}
                </span>

                {isCorrectRevealed && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                )}
                {isWrongSelected && (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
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
                      ? 'border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500'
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
