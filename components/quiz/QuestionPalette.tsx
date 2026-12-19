'use client';

import React from 'react';
import { Bookmark, Scale, Send, X } from 'lucide-react';
import type { LiveQuestionTelemetry } from '@/hooks/useQuestionTelemetry';
import type { Question } from '@/types/diagnostic';

interface QuestionPaletteProps {
  questions: Question[];
  currentIndex: number;
  telemetryByQuestionId: Record<string, LiveQuestionTelemetry>;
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

export default function QuestionPalette({
  questions,
  currentIndex,
  telemetryByQuestionId,
  summaryCounts,
  isSubmitting,
  onSelectQuestion,
  onRequestSubmit,
  onCloseMobile,
}: QuestionPaletteProps) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-800/90 bg-[#0b1120] p-4 shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h2 className="text-sm font-semibold text-white">Question Palette</h2>
          <p className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
            {summaryCounts.answered} / {summaryCounts.total} Answered
          </p>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close palette"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Live Status Legend & Counters */}
      <div className="mt-3.5 grid grid-cols-2 gap-2 text-[11px]">
        <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            Answered
          </span>
          <span className="font-mono font-semibold text-emerald-300 tabular-nums">
            {summaryCounts.answered}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="h-2.5 w-2.5 rounded-sm bg-violet-500" />
            Review
          </span>
          <span className="font-mono font-semibold text-violet-300 tabular-nums">
            {summaryCounts.markedForReview}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="h-2.5 w-2.5 rounded-sm border border-rose-400/70 bg-rose-500/20" />
            Skipped
          </span>
          <span className="font-mono font-semibold text-rose-300 tabular-nums">
            {summaryCounts.skipped}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <Scale className="h-3 w-3 text-amber-400" />
            50-50
          </span>
          <span className="font-mono font-semibold text-amber-300 tabular-nums">
            {summaryCounts.fiftyFiftyActive}
          </span>
        </div>
      </div>

      {/* Question Number Grid */}
      <div className="mt-4 flex-1 overflow-y-auto pr-0.5">
        <div className="grid grid-cols-5 gap-2">
          {questions.map((q, idx) => {
            const t = telemetryByQuestionId[q.id];
            const isCurrent = idx === currentIndex;
            const isAnswered = t?.selected_option !== null && t?.selected_option !== undefined;
            const isReview = Boolean(t?.marked_for_review);
            const isFiftyFifty = (t?.eliminated_options.length ?? 0) === 2;
            const isSkipped = Boolean(t?.visited) && !isAnswered;

            let tileStyle =
              'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-600 hover:text-slate-200';
            if (isReview && isAnswered) {
              tileStyle =
                'border-violet-400/70 bg-emerald-500/20 text-emerald-200';
            } else if (isReview) {
              tileStyle =
                'border-violet-500/60 bg-violet-500/20 text-violet-200';
            } else if (isAnswered) {
              tileStyle =
                'border-emerald-500/50 bg-emerald-500/20 text-emerald-200';
            } else if (isSkipped) {
              tileStyle =
                'border-rose-500/40 bg-rose-500/10 text-rose-200';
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
                }`}
                className={`relative flex h-10 items-center justify-center rounded-lg border font-mono text-xs font-semibold tabular-nums transition ${tileStyle} ${
                  isCurrent
                    ? 'ring-2 ring-indigo-400 ring-offset-2 ring-offset-[#0b1120]'
                    : ''
                }`}
              >
                <span>{idx + 1}</span>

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
      </div>

      {/* Footer Submit Action */}
      <div className="mt-4 border-t border-slate-800 pt-3.5">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => {
            onCloseMobile?.();
            onRequestSubmit();
          }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-950/60 transition hover:bg-indigo-500 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          {isSubmitting ? 'Computing Diagnostic Audit…' : 'Finish & Submit Test'}
        </button>
      </div>
    </div>
  );
}
