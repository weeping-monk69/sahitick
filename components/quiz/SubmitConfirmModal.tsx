'use client';

import React from 'react';
import { AlertTriangle, Send, X } from 'lucide-react';

interface SubmitConfirmModalProps {
  open: boolean;
  isSubmitting: boolean;
  summaryCounts: {
    total: number;
    answered: number;
    unanswered: number;
    markedForReview: number;
    fiftyFiftyActive: number;
  };
  onCancel: () => void;
  onConfirm: () => void;
}

export default function SubmitConfirmModal({
  open,
  isSubmitting,
  summaryCounts,
  onCancel,
  onConfirm,
}: SubmitConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1815]/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Confirm test submission"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 text-[#1A1815] shadow-2xl dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
              Submit Test &amp; Run Behavioral Audit?
            </h3>
            <p className="mt-1 text-xs text-[#5C564C] dark:text-[#A39B8E]">
              We will finalize your timers, compute your 50-50 ROI and 8-factor
              mistake taxonomy, and open your diagnostic report.
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="rounded-lg p-1 text-[#5C564C] transition hover:bg-[#EDE6D6] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#26231E] dark:hover:text-[#F3EFE6]"
            aria-label="Cancel submission"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Attempt Summary Grid */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3 dark:border-[#2E2A24] dark:bg-[#141311]/80">
            <div className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
              Answered
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#14532D] tabular-nums dark:text-[#34A876]">
              {summaryCounts.answered} / {summaryCounts.total}
            </div>
          </div>
          <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3 dark:border-[#2E2A24] dark:bg-[#141311]/80">
            <div className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
              Unanswered
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
              {summaryCounts.unanswered}
            </div>
          </div>
          <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3 dark:border-[#2E2A24] dark:bg-[#141311]/80">
            <div className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
              Marked for Review
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#B45309] tabular-nums dark:text-[#D99B43]">
              {summaryCounts.markedForReview}
            </div>
          </div>
          <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3 dark:border-[#2E2A24] dark:bg-[#141311]/80">
            <div className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
              50-50 Active
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#B45309] tabular-nums dark:text-[#D99B43]">
              {summaryCounts.fiftyFiftyActive}
            </div>
          </div>
        </div>

        {summaryCounts.unanswered > 0 && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#B45309]/30 bg-[#B45309]/10 px-3 py-2.5 text-xs text-[#92400E] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/12 dark:text-[#F3D19B]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-[#D99B43]" />
            <span>
              You have {summaryCounts.unanswered} unanswered{' '}
              {summaryCounts.unanswered === 1 ? 'question' : 'questions'}.
              Strategic skips on Bouncers earn Smart-Skip credit!
            </span>
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-4 py-2.5 text-xs font-semibold text-[#5C564C] transition hover:bg-[#EDE6D6] hover:text-[#1A1815] disabled:opacity-50 dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
          >
            Resume Test
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1815] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] disabled:opacity-50 dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2]"
          >
            <Send className="h-3.5 w-3.5" />
            {isSubmitting ? 'Submitting…' : 'Confirm Submit'}
          </button>
        </div>
      </div>
    </div>
  );
}
