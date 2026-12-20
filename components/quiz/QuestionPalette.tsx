'use client';

import React, { useState } from 'react';
import { Bookmark, Scale, Send, X } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import type { LiveQuestionTelemetry } from '@/hooks/useQuestionTelemetry';
import { uiCopy } from '@/lib/i18n/uiCopy';
import type { Question, RoundTag } from '@/types/diagnostic';

type PaletteFilter = 'ALL' | 'R1' | 'R2' | 'R3' | 'REVIEW';

interface QuestionPaletteProps {
  questions: Question[];
  currentIndex: number;
  telemetryByQuestionId: Record<string, LiveQuestionTelemetry>;
  roundTags?: Record<string, RoundTag>;
  isPaper?: boolean;
  summaryCounts: {
    total: number;
    answered: number;
    unanswered: number;
    markedForReview: number;
    fiftyFiftyActive: number;
    skipped: number;
  };
  isSubmitting: boolean;
  onSelectQuestion: (index: number) => void;
  onRequestSubmit: () => void;
  onCloseMobile?: () => void;
}

const FILTER_OPTIONS: { key: PaletteFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'R1', label: 'R1' },
  { key: 'R2', label: 'R2' },
  { key: 'R3', label: 'R3' },
  { key: 'REVIEW', label: 'Review' },
];

export default function QuestionPalette({
  questions,
  currentIndex,
  telemetryByQuestionId,
  roundTags,
  summaryCounts,
  isSubmitting,
  onSelectQuestion,
  onRequestSubmit,
  onCloseMobile,
}: QuestionPaletteProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pages.quiz;
  const [activeFilter, setActiveFilter] = useState<PaletteFilter>('ALL');

  const indexedQuestions = questions.map((q, idx) => ({ q, idx }));
  const filteredQuestions = indexedQuestions.filter(({ q }) => {
    const t = telemetryByQuestionId[q.id];
    const rTag = roundTags ? roundTags[q.id] : t?.round_tag ?? null;
    if (activeFilter === 'R1') return rTag === 1;
    if (activeFilter === 'R2') return rTag === 2;
    if (activeFilter === 'R3') return rTag === 3;
    if (activeFilter === 'REVIEW') return Boolean(t?.marked_for_review);
    return true;
  });

  return (
    <div className="flex h-full flex-col rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-4 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#DED5C3] pb-3 dark:border-[#2E2A24]">
        <div>
          <h2
            className={`text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${
              isHi ? 'font-devanagari' : ''
            }`}
          >
            {copy.paletteTitle}
          </h2>
          <p className="mt-0.5 font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
            {summaryCounts.answered} / {summaryCounts.total} {copy.answered}
          </p>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-[#5C564C] transition hover:bg-[#EDE6D6] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#26231E] dark:hover:text-[#F3EFE6] lg:hidden"
            aria-label="Close palette"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Live Status Legend & Counters */}
      <div className="mt-3.5 grid grid-cols-2 gap-2 text-[11px]">
        <div className="flex items-center justify-between rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 dark:border-[#2E2A24] dark:bg-[#141311]/70">
          <span className="inline-flex items-center gap-1.5 text-[#5C564C] dark:text-[#A39B8E]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#14532D] dark:bg-[#34A876]" />
            Answered
          </span>
          <span className="font-mono font-semibold text-[#14532D] tabular-nums dark:text-[#34A876]">
            {summaryCounts.answered}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 dark:border-[#2E2A24] dark:bg-[#141311]/70">
          <span className="inline-flex items-center gap-1.5 text-[#5C564C] dark:text-[#A39B8E]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#B45309] dark:bg-[#D99B43]" />
            Review
          </span>
          <span className="font-mono font-semibold text-[#B45309] tabular-nums dark:text-[#D99B43]">
            {summaryCounts.markedForReview}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 dark:border-[#2E2A24] dark:bg-[#141311]/70">
          <span className="inline-flex items-center gap-1.5 text-[#5C564C] dark:text-[#A39B8E]">
            <span className="h-2.5 w-2.5 rounded-sm border border-[#B91C1C]/60 bg-[#B91C1C]/15 dark:border-[#E06C65]/60 dark:bg-[#E06C65]/20" />
            Skipped
          </span>
          <span className="font-mono font-semibold text-[#B91C1C] tabular-nums dark:text-[#E06C65]">
            {summaryCounts.skipped}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 dark:border-[#2E2A24] dark:bg-[#141311]/70">
          <span className="inline-flex items-center gap-1.5 text-[#5C564C] dark:text-[#A39B8E]">
            <Scale className="h-3 w-3 text-[#B45309] dark:text-[#D99B43]" />
            50-50
          </span>
          <span className="font-mono font-semibold text-[#B45309] tabular-nums dark:text-[#D99B43]">
            {summaryCounts.fiftyFiftyActive}
          </span>
        </div>
      </div>

      {/* Round & Review Filter Pills */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1">
        {FILTER_OPTIONS.map((opt) => {
          const isActive = activeFilter === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setActiveFilter(opt.key)}
              className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold transition ${
                isActive
                  ? 'bg-[#1A1815] text-[#FBF8F1] shadow-sm dark:bg-[#F3EFE6] dark:text-[#141311]'
                  : 'bg-[#EDE6D6] text-[#5C564C] hover:text-[#1A1815] dark:bg-[#26231E] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Question Number Grid */}
      <div className="mt-3.5 flex-1 overflow-y-auto pr-0.5">
        {filteredQuestions.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#5C564C] dark:text-[#A39B8E]">
            No questions match this filter.
          </p>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {filteredQuestions.map(({ q, idx }) => {
              const t = telemetryByQuestionId[q.id];
              const isCurrent = idx === currentIndex;
              const isAnswered =
                t?.selected_option !== null && t?.selected_option !== undefined;
              const isReview = Boolean(t?.marked_for_review);
              const isFiftyFifty = (t?.eliminated_options.length ?? 0) === 2;
              const isSkipped = Boolean(t?.visited) && !isAnswered;
              const rTag = roundTags ? roundTags[q.id] : t?.round_tag ?? null;

              let tileStyle =
                'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#1A1815]/35 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311]/70 dark:text-[#A39B8E] dark:hover:border-[#F3EFE6]/30 dark:hover:text-[#F3EFE6]';

              if (isReview && isAnswered) {
                tileStyle =
                  'border-[#B45309] bg-[#14532D]/12 text-[#14532D] dark:border-[#D99B43] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]';
              } else if (isReview) {
                tileStyle =
                  'border-[#B45309]/55 bg-[#B45309]/12 text-[#92400E] dark:border-[#D99B43]/55 dark:bg-[#D99B43]/15 dark:text-[#F3D19B]';
              } else if (isAnswered) {
                tileStyle =
                  'border-[#14532D]/45 bg-[#14532D]/12 text-[#14532D] dark:border-[#34A876]/50 dark:bg-[#34A876]/18 dark:text-[#6EE7B7]';
              } else if (isSkipped) {
                tileStyle =
                  'border-[#B91C1C]/35 bg-[#B91C1C]/10 text-[#B91C1C] dark:border-[#E06C65]/40 dark:bg-[#E06C65]/12 dark:text-[#F2ABA6]';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    onSelectQuestion(idx);
                    onCloseMobile?.();
                  }}
                  aria-label={`Go to question ${idx + 1}${
                    isAnswered ? ', answered' : isSkipped ? ', skipped' : ''
                  }${isReview ? ', marked for review' : ''}${
                    isFiftyFifty ? ', 50-50 mode active' : ''
                  }${rTag ? `, Round ${rTag}` : ''}`}
                  className={`relative flex h-10 items-center justify-center rounded-lg border font-mono text-xs font-semibold tabular-nums transition ${tileStyle} ${
                    isCurrent
                      ? 'ring-2 ring-[#14532D] ring-offset-2 ring-offset-[#FBF8F1] dark:ring-[#34A876] dark:ring-offset-[#1D1B18]'
                      : ''
                  }`}
                >
                  <span>{idx + 1}</span>

                  {/* Round Tag Micro-Indicator */}
                  {rTag && (
                    <span
                      title={`Round ${rTag}`}
                      className={`absolute left-1 top-0.5 font-mono text-[8px] font-bold leading-none ${
                        rTag === 1
                          ? 'text-[#14532D] dark:text-[#34A876]'
                          : rTag === 2
                            ? 'text-[#B45309] dark:text-[#D99B43]'
                            : 'text-[#5C564C] dark:text-[#A39B8E]'
                      }`}
                    >
                      R{rTag}
                    </span>
                  )}

                  {/* 50-50 Active Brass Dot */}
                  {isFiftyFifty && (
                    <span
                      title="50-50 Mode Active"
                      className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#B45309] dark:bg-[#D99B43]"
                    />
                  )}

                  {/* Marked for Review Micro-Bookmark */}
                  {isReview && (
                    <Bookmark className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 fill-[#B45309] text-[#B45309] dark:fill-[#D99B43] dark:text-[#D99B43]" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Submit Action */}
      <div className="mt-4 border-t border-[#DED5C3] pt-3.5 dark:border-[#2E2A24]">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => {
            onCloseMobile?.();
            onRequestSubmit();
          }}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1A1815] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#2E2A25] disabled:opacity-50 dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${
            isHi ? 'font-devanagari' : ''
          }`}
        >
          <Send className="h-3.5 w-3.5" />
          {isSubmitting ? copy.submitting : copy.finishSubmit}
        </button>
      </div>
    </div>
  );
}
