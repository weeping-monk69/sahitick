'use client';

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Link2,
  SkipForward,
  XCircle,
} from 'lucide-react';
import type { OptionKey, PaperType, Question } from '@/types/diagnostic';

interface PracticeRevealPanelProps {
  question: Question;
  paperType: PaperType;
  selectedOption: OptionKey | null;
  parentPyq: Question | null;
  timeSpentMs: number;
}

function getTierBadgeConfig(tier: Question['selection_tier']) {
  switch (tier) {
    case 'MUST_DO':
      return {
        label: 'MUST-DO ANCHOR',
        className:
          'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
      };
    case 'FIFTY_FIFTY':
      return {
        label: '50-50 ELIMINATION',
        className: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
      };
    case 'BOUNCER':
      return {
        label: 'BOUNCER (SKIP ZONE)',
        className: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
      };
  }
}

export default function PracticeRevealPanel({
  question,
  paperType,
  selectedOption,
  parentPyq,
  timeSpentMs,
}: PracticeRevealPanelProps) {
  const isCorrect = selectedOption === question.correct_option;
  const isSkipped = selectedOption === null;
  const marksRight = paperType === 'CSAT' ? '+2.50' : '+2.00';
  const marksWrong = paperType === 'CSAT' ? '-0.83' : '-0.66';
  const tierConfig = getTierBadgeConfig(question.selection_tier);
  const secondsSpent = (timeSpentMs / 1000).toFixed(1);

  return (
    <div className="mt-6 space-y-4 rounded-2xl border border-indigo-500/35 bg-[#0b1326] p-4 shadow-lg shadow-indigo-950/30 sm:p-5">
      {/* Top Verdict + Selection Tier Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-3.5">
        <div className="flex items-center gap-2">
          {isCorrect ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Correct ({marksRight} Marks)
            </span>
          ) : isSkipped ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-300">
              <SkipForward className="h-4 w-4" />
              Skipped (0.00) • Answer: {question.correct_option}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-400">
              <XCircle className="h-4 w-4" />
              Incorrect ({marksWrong} Marks) • Correct Answer:{' '}
              {question.correct_option}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${tierConfig.className}`}
          >
            {tierConfig.label}
          </span>
          <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300 tabular-nums">
            Peer {question.peer_accuracy}%
          </span>
          <span className="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
            {secondsSpent}s
          </span>
        </div>
      </div>

      {/* STATIC_AROUND_PYQ Parent PYQ Concept Linkage Badge */}
      {question.source_type === 'STATIC_AROUND_PYQ' && question.parent_pyq_id && (
        <div className="flex items-start gap-2.5 rounded-xl border border-indigo-500/40 bg-indigo-950/35 px-3.5 py-3 text-xs text-indigo-100">
          <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-indigo-200">
                Engineered From Historical PYQ Concept
              </span>
              <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[10px] text-indigo-300">
                parent_pyq_id: {question.parent_pyq_id.slice(-12)}
              </span>
            </div>
            {parentPyq ? (
              <p className="text-indigo-200/90">
                <strong>
                  UPSC {parentPyq.exam_source} {parentPyq.year ?? ''}
                </strong>{' '}
                — {parentPyq.topic} ({parentPyq.concept_cluster})
              </p>
            ) : (
              <p className="text-indigo-200/90">
                Concept Cluster: {question.concept_cluster}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Red-Highlighted Examiner Trap Keywords Callout */}
      {question.trap_keywords.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-950/20 px-3.5 py-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-rose-300">
            <Flame className="h-3.5 w-3.5 text-rose-400" />
            Trap Keywords Highlighted Above:
          </span>
          {question.trap_keywords.map((kw) => (
            <span
              key={kw}
              className="rounded bg-rose-500/20 px-2 py-0.5 font-mono text-[11px] font-medium text-rose-200 ring-1 ring-inset ring-rose-500/40"
            >
              &ldquo;{kw}&rdquo;
            </span>
          ))}
        </div>
      )}

      {/* Official Explanation */}
      <div>
        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <AlertTriangle className="h-3.5 w-3.5 text-indigo-400" />
          Diagnostic Explanation
        </div>
        <p className="text-sm leading-relaxed text-slate-200">
          {question.explanation}
        </p>
      </div>
    </div>
  );
}
