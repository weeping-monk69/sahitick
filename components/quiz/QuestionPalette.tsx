'use client';

import React, { useState } from 'react';
import { Bookmark, Scale, Send, X } from 'lucide-react';
import type { LiveQuestionTelemetry } from '@/hooks/useQuestionTelemetry';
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
  isPaper = false,
  summaryCounts,
  isSubmitting,
  onSelectQuestion,
  onRequestSubmit,
  onCloseMobile,
}: QuestionPaletteProps) {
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
    <div
      className={`flex h-full flex-col rounded-2xl border p-4 ${
        isPaper
          ? 'border-[#E7E5E0] bg-white shadow-sm'
          : 'border-slate-800/90 bg-[#0b1120] shadow-xl'
      }`}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between border-b pb-3 ${
          isPaper ? 'border-[#E7E5E0]' : 'border-slate-800'
        }`}
      >
        <div>
          <h2
            className={`text-sm font-semibold ${
              isPaper ? 'text-[#141413]' : 'text-white'
            }`}
          >
            Question Palette
          </h2>
          <p
            className={`mt-0.5 font-mono text-[11px] tabular-nums ${
              isPaper ? 'text-[#57534E]' : 'text-slate-400'
            }`}
          >
            {summaryCounts.answered} / {summaryCounts.total} Answered
          </p>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className={`rounded-lg p-1.5 transition lg:hidden ${
              isPaper
                ? 'text-[#57534E] hover:bg-[#EDEAE2] hover:text-[#141413]'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
            aria-label="Close palette"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Live Status Legend & Counters */}
      <div className="mt-3.5 grid grid-cols-2 gap-2 text-[11px]">
        <div
          className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${
            isPaper
              ? 'border-[#E7E5E0] bg-[#FAF9F6]'
              : 'border-slate-800/80 bg-slate-950/60'
          }`}
        >
          <span
            className={`inline-flex items-center gap-1.5 ${
              isPaper ? 'text-[#44403C]' : 'text-slate-300'
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            Answered
          </span>
          <span
            className={`font-mono font-semibold tabular-nums ${
              isPaper ? 'text-emerald-700' : 'text-emerald-300'
            }`}
          >
            {summaryCounts.answered}
          </span>
        </div>

        <div
          className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${
            isPaper
              ? 'border-[#E7E5E0] bg-[#FAF9F6]'
              : 'border-slate-800/80 bg-slate-950/60'
          }`}
        >
          <span
            className={`inline-flex items-center gap-1.5 ${
              isPaper ? 'text-[#44403C]' : 'text-slate-300'
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-sm bg-violet-500" />
            Review
          </span>
          <span
            className={`font-mono font-semibold tabular-nums ${
              isPaper ? 'text-violet-700' : 'text-violet-300'
            }`}
          >
            {summaryCounts.markedForReview}
          </span>
        </div>

        <div
          className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${
            isPaper
              ? 'border-[#E7E5E0] bg-[#FAF9F6]'
              : 'border-slate-800/80 bg-slate-950/60'
          }`}
        >
          <span
            className={`inline-flex items-center gap-1.5 ${
              isPaper ? 'text-[#44403C]' : 'text-slate-300'
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-sm border border-rose-400/70 bg-rose-500/20" />
            Skipped
          </span>
          <span
            className={`font-mono font-semibold tabular-nums ${
              isPaper ? 'text-rose-700' : 'text-rose-300'
            }`}
          >
            {summaryCounts.skipped}
          </span>
        </div>

        <div
          className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${
            isPaper
              ? 'border-[#E7E5E0] bg-[#FAF9F6]'
              : 'border-slate-800/80 bg-slate-950/60'
          }`}
        >
          <span
            className={`inline-flex items-center gap-1.5 ${
              isPaper ? 'text-[#44403C]' : 'text-slate-300'
            }`}
          >
            <Scale className="h-3 w-3 text-amber-500" />
            50-50
          </span>
          <span
            className={`font-mono font-semibold tabular-nums ${
              isPaper ? 'text-amber-700' : 'text-amber-300'
            }`}
          >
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
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : isPaper
                    ? 'bg-[#EDEAE2] text-[#57534E] hover:text-[#141413]'
                    : 'bg-white/[0.04] text-slate-400 hover:bg-white/[0.08] hover:text-slate-200'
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
          <p
            className={`py-6 text-center text-xs ${
              isPaper ? 'text-[#78716C]' : 'text-slate-500'
            }`}
          >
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

              let tileStyle = isPaper
                ? 'border-[#E7E5E0] bg-[#FAF9F6] text-[#57534E] hover:border-[#BDB6A8] hover:text-[#141413]'
                : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-600 hover:text-slate-200';

              if (isReview && isAnswered) {
                tileStyle = isPaper
                  ? 'border-violet-400 bg-emerald-50 text-emerald-800'
                  : 'border-violet-400/70 bg-emerald-500/20 text-emerald-200';
              } else if (isReview) {
                tileStyle = isPaper
                  ? 'border-violet-400 bg-violet-50 text-violet-800'
                  : 'border-violet-500/60 bg-violet-500/20 text-violet-200';
              } else if (isAnswered) {
                tileStyle = isPaper
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                  : 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200';
              } else if (isSkipped) {
                tileStyle = isPaper
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-200';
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
                      ? isPaper
                        ? 'ring-2 ring-emerald-600 ring-offset-2 ring-offset-white'
                        : 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-[#0b1120]'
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
                          ? isPaper
                            ? 'text-emerald-700'
                            : 'text-emerald-300'
                          : rTag === 2
                            ? isPaper
                              ? 'text-amber-700'
                              : 'text-amber-300'
                            : isPaper
                              ? 'text-sky-700'
                              : 'text-sky-300'
                      }`}
                    >
                      R{rTag}
                    </span>
                  )}

                  {/* 50-50 Active Amber Dot */}
                  {isFiftyFifty && (
                    <span
                      title="50-50 Mode Active"
                      className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-amber-400"
                    />
                  )}

                  {/* Marked for Review Micro-Bookmark */}
                  {isReview && (
                    <Bookmark className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 fill-violet-400 text-violet-400" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Submit Action */}
      <div
        className={`mt-4 border-t pt-3.5 ${
          isPaper ? 'border-[#E7E5E0]' : 'border-slate-800'
        }`}
      >
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => {
            onCloseMobile?.();
            onRequestSubmit();
          }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          {isSubmitting ? 'Computing Diagnostic Audit…' : 'Finish & Submit Test'}
        </button>
      </div>
    </div>
  );
}
