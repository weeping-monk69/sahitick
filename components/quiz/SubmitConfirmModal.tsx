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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Confirm test submission"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#0b1120] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white">
              Submit Test &amp; Run Behavioral Audit?
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              We will finalize your timers, compute your 50-50 ROI and 8-factor
              mistake taxonomy, and open your diagnostic report.
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Cancel submission"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Attempt Summary Grid */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Answered</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-emerald-400 tabular-nums">
              {summaryCounts.answered} / {summaryCounts.total}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Unanswered</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-slate-200 tabular-nums">
              {summaryCounts.unanswered}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Marked for Review</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-violet-300 tabular-nums">
              {summaryCounts.markedForReview}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">50-50 Active</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-amber-300 tabular-nums">
              {summaryCounts.fiftyFiftyActive}
            </div>
          </div>
        </div>

        {summaryCounts.unanswered > 0 && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-950/20 px-3 py-2.5 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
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
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
          >
            Resume Test
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {isSubmitting ? 'Submitting…' : 'Confirm Submit'}
          </button>
        </div>
      </div>
    </div>
  );
}
