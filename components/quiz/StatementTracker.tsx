'use client';

import React from 'react';
import { Check, HelpCircle, X } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import type {
  LiveStatementMark,
  StatementMarkEntry,
} from '@/hooks/useQuestionTelemetry';
import { uiCopy } from '@/lib/i18n/uiCopy';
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
  activeClass: string;
}[] = [
  {
    value: 'TRUE',
    label: 'True',
    shortIcon: Check,
    activeClass:
      'border-[#14532D] bg-[#14532D]/12 text-[#14532D] shadow-sm dark:border-[#34A876] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]',
  },
  {
    value: 'FALSE',
    label: 'False',
    shortIcon: X,
    activeClass:
      'border-[#B91C1C] bg-[#B91C1C]/12 text-[#B91C1C] shadow-sm dark:border-[#E06C65] dark:bg-[#E06C65]/18 dark:text-[#F2ABA6]',
  },
  {
    value: 'DOUBT',
    label: 'Doubt',
    shortIcon: HelpCircle,
    activeClass:
      'border-[#B45309] bg-[#B45309]/12 text-[#B45309] shadow-sm dark:border-[#D99B43] dark:bg-[#D99B43]/18 dark:text-[#D99B43]',
  },
];

function getNextCycleMark(current?: LiveStatementMark): LiveStatementMark {
  if (!current) return 'TRUE';
  if (current === 'TRUE') return 'FALSE';
  if (current === 'FALSE') return 'DOUBT';
  return 'DOUBT';
}

export default function StatementTracker({
  statements,
  statementsHi,
  statementMarks,
  trapKeywords,
  isRevealed,
  isPaper = true,
  onToggleMark,
}: StatementTrackerProps) {
  const { lang } = useLanguage();
  const copy = uiCopy[lang].pages.quiz;
  if (statements.length === 0) return null;

  const isHi = lang === 'hi';
  const useHindi =
    isHi && Array.isArray(statementsHi) && statementsHi.length > 0;
  const langFont =
    useHindi ||
    (isHi && statements.some((s) => /[\u0900-\u097F]/.test(s.text)))
      ? 'font-devanagari leading-relaxed'
      : '';

  return (
    <div className="mt-7 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span
          className={`font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E] ${
            isHi ? 'font-devanagari normal-case tracking-normal' : ''
          }`}
        >
          {copy.statementTracker}
        </span>
        <span
          className={`text-[#5C564C] dark:text-[#A39B8E] ${
            isHi ? 'font-devanagari' : ''
          }`}
        >
          {copy.statementHint}
        </span>
      </div>

      <div className="space-y-3">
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

          const cardBorderClass =
            currentMark === 'TRUE'
              ? 'border-[#14532D]/45 bg-[#14532D]/[0.06] dark:border-[#34A876]/45 dark:bg-[#34A876]/10'
              : currentMark === 'FALSE'
                ? 'border-[#B91C1C]/45 bg-[#B91C1C]/[0.06] dark:border-[#E06C65]/45 dark:bg-[#E06C65]/10'
                : currentMark === 'DOUBT'
                  ? 'border-[#B45309]/45 bg-[#B45309]/[0.06] dark:border-[#D99B43]/45 dark:bg-[#D99B43]/10'
                  : 'border-[#DED5C3] bg-[#F6F1E7]/75 hover:border-[#1A1815]/30 dark:border-[#2E2A24] dark:bg-[#141311]/70 dark:hover:border-[#F3EFE6]/25';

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
                    className={`mt-0.5 flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md px-1.5 font-mono text-xs font-semibold ${
                      currentMark === 'TRUE'
                        ? 'bg-[#14532D]/15 text-[#14532D] dark:bg-[#34A876]/20 dark:text-[#6EE7B7]'
                        : currentMark === 'FALSE'
                          ? 'bg-[#B91C1C]/15 text-[#B91C1C] dark:bg-[#E06C65]/20 dark:text-[#F2ABA6]'
                          : currentMark === 'DOUBT'
                            ? 'bg-[#B45309]/15 text-[#B45309] dark:bg-[#D99B43]/20 dark:text-[#D99B43]'
                            : 'bg-[#EDE6D6] text-[#5C564C] dark:bg-[#26231E] dark:text-[#A39B8E]'
                    }`}
                  >
                    {stmt.id}
                  </span>
                  <p
                    className={`text-[15px] leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] sm:text-base ${langFont}`}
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
                  className="flex shrink-0 items-center gap-2 pl-8 sm:pl-0"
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
                        className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-1 rounded-lg border px-3 text-xs font-medium transition active:scale-[0.98] disabled:cursor-default sm:min-h-[48px] sm:flex-none sm:px-3.5 ${
                          isActive
                            ? pill.activeClass
                            : 'border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] hover:border-[#1A1815]/35 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{pill.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Practice Mode Post-Check Ground Truth Strip */}
              {isRevealed && typeof stmt.is_correct === 'boolean' && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[#DED5C3] pl-8 pt-2 text-[11px] dark:border-[#2E2A24]">
                  <span
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono font-semibold ${
                      stmt.is_correct
                        ? 'bg-[#14532D]/12 text-[#14532D] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]'
                        : 'bg-[#B91C1C]/12 text-[#B91C1C] dark:bg-[#E06C65]/18 dark:text-[#F2ABA6]'
                    }`}
                  >
                    {stmt.is_correct ? '✓ Official: TRUE' : '✕ Official: FALSE'}
                  </span>
                  {currentMark && (
                    <span className="text-[#5C564C] dark:text-[#A39B8E]">
                      Your mark:{' '}
                      <strong className="text-[#1A1815] dark:text-[#F3EFE6]">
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
