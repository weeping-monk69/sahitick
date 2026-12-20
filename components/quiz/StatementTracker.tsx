'use client';

import React from 'react';
import { Check, HelpCircle, X } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import type {
  LiveStatementMark,
  StatementMarkEntry,
} from '@/hooks/useQuestionTelemetry';
import type { QuestionStatement } from '@/types/diagnostic';
import TrapHighlighter from './TrapHighlighter';

interface StatementTrackerProps {
  statements: QuestionStatement[];
  statementsHi?: QuestionStatement[] | null;
  statementMarks: Record<number, StatementMarkEntry>;
  trapKeywords: string[];
  isRevealed: boolean;
  isPaper?: boolean;
  onToggleMark: (statementIndex: number, mark: LiveStatementMark) => void;
}

const MARK_PILLS: {
  value: LiveStatementMark;
  label: string;
  shortIcon: React.ComponentType<{ className?: string }>;
  activeDarkClass: string;
  activePaperClass: string;
}[] = [
  {
    value: 'TRUE',
    label: 'True',
    shortIcon: Check,
    activeDarkClass:
      'border-emerald-500/70 bg-emerald-500/20 text-emerald-200 shadow-sm shadow-emerald-950/50',
    activePaperClass:
      'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm',
  },
  {
    value: 'FALSE',
    label: 'False',
    shortIcon: X,
    activeDarkClass:
      'border-rose-500/70 bg-rose-500/20 text-rose-200 shadow-sm shadow-rose-950/50',
    activePaperClass:
      'border-rose-500 bg-rose-50 text-rose-800 shadow-sm',
  },
  {
    value: 'DOUBT',
    label: 'Doubt',
    shortIcon: HelpCircle,
    activeDarkClass:
      'border-amber-500/70 bg-amber-500/20 text-amber-200 shadow-sm shadow-amber-950/50',
    activePaperClass:
      'border-amber-500 bg-amber-50 text-amber-800 shadow-sm',
  },
];

function getNextCycleMark(current?: LiveStatementMark): LiveStatementMark {
  if (!current) return 'TRUE';
  if (current === 'TRUE') return 'FALSE';
  if (current === 'FALSE') return 'DOUBT';
  return 'DOUBT'; // clicking already-DOUBT will toggle off via onToggleMark
}

export default function StatementTracker({
  statements,
  statementsHi,
  statementMarks,
  trapKeywords,
  isRevealed,
  isPaper = false,
  onToggleMark,
}: StatementTrackerProps) {
  const { lang } = useLanguage();
  if (statements.length === 0) return null;

  const useHindi =
    lang === 'hi' && Array.isArray(statementsHi) && statementsHi.length > 0;
  const langFont = useHindi ? 'font-devanagari leading-relaxed' : '';

  return (
    <div className="mt-5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span
          className={`font-semibold uppercase tracking-wider ${
            isPaper ? 'text-[#57534E]' : 'text-slate-400'
          }`}
        >
          Statement-Level Reading Tracker
        </span>
        <span className={isPaper ? 'text-[#78716C]' : 'text-slate-500'}>
          Tap a statement or pill to mark ✓ True / ✕ False / ? Doubt
        </span>
      </div>

      <div className="space-y-2.5">
        {statements.map((stmt, idx) => {
          const stmtNum = Number(stmt.id) || idx + 1;
          const hiMatch = useHindi
            ? statementsHi!.find((s) => s.id === stmt.id) ?? statementsHi![idx]
            : null;
          const displayText =
            hiMatch && hiMatch.text.trim().length > 0
              ? hiMatch.text
              : stmt.text;
          const markEntry = statementMarks[stmtNum];
          const currentMark = markEntry?.mark;

          const cardBorderClass = isPaper
            ? currentMark === 'TRUE'
              ? 'border-emerald-400 bg-emerald-50/70 text-[#141413]'
              : currentMark === 'FALSE'
                ? 'border-rose-400 bg-rose-50/70 text-[#141413]'
                : currentMark === 'DOUBT'
                  ? 'border-amber-400 bg-amber-50/70 text-[#141413]'
                  : 'border-[#E7E5E0] bg-[#FAF9F6] text-[#141413] hover:border-[#D6D3CD]'
            : currentMark === 'TRUE'
              ? 'border-emerald-500/50 bg-emerald-500/[0.06]'
              : currentMark === 'FALSE'
                ? 'border-rose-500/50 bg-rose-500/[0.06]'
                : currentMark === 'DOUBT'
                  ? 'border-amber-500/50 bg-amber-500/[0.06]'
                  : 'border-slate-800/90 bg-slate-900/50 hover:border-slate-700';

          return (
            <div
              key={stmt.id}
              onClick={() => {
                if (isRevealed) return;
                onToggleMark(stmtNum, getNextCycleMark(currentMark));
              }}
              className={`group rounded-xl border p-3.5 transition-all sm:p-4 ${
                isRevealed ? '' : 'cursor-pointer'
              } ${cardBorderClass}`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                {/* Statement Text */}
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ${
                      currentMark === 'TRUE'
                        ? isPaper
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-emerald-500/20 text-emerald-300'
                        : currentMark === 'FALSE'
                          ? isPaper
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-rose-500/20 text-rose-300'
                          : currentMark === 'DOUBT'
                            ? isPaper
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-amber-500/20 text-amber-300'
                            : isPaper
                              ? 'bg-[#EDEAE2] text-[#44403C]'
                              : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {stmt.id}
                  </span>
                  <p
                    className={`text-sm leading-relaxed sm:text-[15px] ${
                      isPaper ? 'text-[#141413]' : 'text-slate-100'
                    } ${langFont}`}
                  >
                    <TrapHighlighter
                      text={displayText}
                      trapKeywords={trapKeywords}
                      active={isRevealed}
                      lightSurface={isPaper}
                    />
                  </p>
                </div>

                {/* Compact 1-Tap Toggle Pills */}
                <div
                  className="flex shrink-0 items-center gap-1.5 pl-8 sm:pl-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {MARK_PILLS.map((pill) => {
                    const Icon = pill.shortIcon;
                    const isActive = currentMark === pill.value;
                    return (
                      <button
                        key={pill.value}
                        type="button"
                        disabled={isRevealed}
                        aria-pressed={isActive}
                        onClick={() => onToggleMark(stmtNum, pill.value)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition active:scale-[0.98] disabled:cursor-default ${
                          isActive
                            ? isPaper
                              ? pill.activePaperClass
                              : pill.activeDarkClass
                            : isPaper
                              ? 'border-[#DDD8CC] bg-white text-[#57534E] hover:border-[#BDB6A8] hover:text-[#141413]'
                              : 'border-slate-700/80 bg-slate-950/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                        }`}
                      >
                        <Icon className="h-3 w-3 shrink-0" />
                        <span>{pill.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Practice Mode Post-Check Ground Truth Strip */}
              {isRevealed && typeof stmt.is_correct === 'boolean' && (
                <div
                  className={`mt-2.5 flex flex-wrap items-center gap-2 border-t pt-2 pl-8 text-[11px] ${
                    isPaper ? 'border-[#E7E5E0]' : 'border-slate-800/70'
                  }`}
                >
                  <span
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono font-semibold ${
                      stmt.is_correct
                        ? isPaper
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-emerald-500/15 text-emerald-300'
                        : isPaper
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {stmt.is_correct ? '✓ Official: TRUE' : '✕ Official: FALSE'}
                  </span>
                  {currentMark && (
                    <span
                      className={isPaper ? 'text-[#57534E]' : 'text-slate-400'}
                    >
                      Your mark:{' '}
                      <strong
                        className={isPaper ? 'text-[#141413]' : 'text-slate-200'}
                      >
                        {currentMark}
                      </strong>
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
