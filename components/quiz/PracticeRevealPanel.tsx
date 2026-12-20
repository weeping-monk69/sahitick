'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Flame,
  Link2,
  SkipForward,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import { SignalPill } from '@/components/signals/SignalPill';
import { GOLDEN_RULE, getQuestionSignals } from '@/lib/signals';
import type { OptionKey, PaperType, Question } from '@/types/diagnostic';

interface PracticeRevealPanelProps {
  question: Question;
  paperType: PaperType;
  selectedOption: OptionKey | null;
  parentPyq: Question | null;
  timeSpentMs: number;
  isPaper?: boolean;
}

function getTierBadgeConfig(
  tier: Question['selection_tier'],
  isPaper: boolean
) {
  switch (tier) {
    case 'MUST_DO':
      return {
        label: 'MUST-DO ANCHOR',
        className: isPaper
          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
          : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
      };
    case 'FIFTY_FIFTY':
      return {
        label: '50-50 ELIMINATION',
        className: isPaper
          ? 'border-amber-300 bg-amber-50 text-amber-800'
          : 'border-amber-500/40 bg-amber-500/15 text-amber-300',
      };
    case 'BOUNCER':
      return {
        label: 'BOUNCER (SKIP ZONE)',
        className: isPaper
          ? 'border-rose-300 bg-rose-50 text-rose-800'
          : 'border-rose-500/40 bg-rose-500/15 text-rose-300',
      };
  }
}

export default function PracticeRevealPanel({
  question,
  paperType,
  selectedOption,
  parentPyq,
  timeSpentMs,
  isPaper = false,
}: PracticeRevealPanelProps) {
  const { lang } = useLanguage();
  const [signalOpen, setSignalOpen] = useState(false);

  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';
  const isCorrect = selectedOption === question.correct_option;
  const isSkipped = selectedOption === null;
  const marksRight = paperType === 'CSAT' ? '+2.50' : '+2.00';
  const marksWrong = paperType === 'CSAT' ? '-0.83' : '-0.66';
  const tierConfig = getTierBadgeConfig(question.selection_tier, isPaper);
  const secondsSpent = (timeSpentMs / 1000).toFixed(1);
  const activeTrapKeywords =
    isHi && question.trap_keywords_hi && question.trap_keywords_hi.length > 0
      ? question.trap_keywords_hi
      : question.trap_keywords;
  const signals = getQuestionSignals(question);

  return (
    <div
      className={`mt-6 space-y-4 rounded-2xl border p-4 sm:p-5 ${
        isPaper
          ? 'border-[#DDD8CC] bg-[#FAF9F6] shadow-sm'
          : 'border-emerald-500/30 bg-[#0d1118] shadow-lg shadow-black/30'
      }`}
    >
      {/* Top Verdict + Selection Tier Strip */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3.5 ${
          isPaper ? 'border-[#E7E5E0]' : 'border-white/[0.08]'
        }`}
      >
        <div className="flex items-center gap-2">
          {isCorrect ? (
            <span
              className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                isPaper ? 'text-emerald-700' : 'text-emerald-400'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              Correct ({marksRight} Marks)
            </span>
          ) : isSkipped ? (
            <span
              className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                isPaper ? 'text-amber-700' : 'text-amber-300'
              }`}
            >
              <SkipForward className="h-4 w-4" />
              Skipped (0.00) • Answer: {question.correct_option}
            </span>
          ) : (
            <span
              className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                isPaper ? 'text-rose-700' : 'text-rose-400'
              }`}
            >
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
          <span
            className={`rounded-md border px-2 py-0.5 font-mono text-[11px] tabular-nums ${
              isPaper
                ? 'border-[#DDD8CC] bg-white text-[#44403C]'
                : 'border-slate-700 bg-slate-900 text-slate-300'
            }`}
          >
            Peer {question.peer_accuracy}%
          </span>
          <span
            className={`rounded-md border px-2 py-0.5 font-mono text-[11px] tabular-nums ${
              isPaper
                ? 'border-[#E7E5E0] bg-white text-[#57534E]'
                : 'border-slate-800 bg-slate-950 text-slate-400'
            }`}
          >
            {secondsSpent}s
          </span>
        </div>
      </div>

      {/* STATIC_AROUND_PYQ Parent PYQ Concept Linkage Badge */}
      {question.source_type === 'STATIC_AROUND_PYQ' && question.parent_pyq_id && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs ${
            isPaper
              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
              : 'border-emerald-500/30 bg-emerald-950/25 text-emerald-100'
          }`}
        >
          <Link2
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              isPaper ? 'text-emerald-700' : 'text-emerald-400'
            }`}
          />
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-semibold ${
                  isPaper ? 'text-emerald-900' : 'text-emerald-200'
                }`}
              >
                Engineered From Historical PYQ Concept
              </span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  isPaper
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                parent_pyq_id: {question.parent_pyq_id.slice(-12)}
              </span>
            </div>
            {parentPyq ? (
              <p className={isPaper ? 'text-emerald-800' : 'text-emerald-200/90'}>
                <strong>
                  UPSC {parentPyq.exam_source} {parentPyq.year ?? ''}
                </strong>{' '}
                — {parentPyq.topic} ({parentPyq.concept_cluster})
              </p>
            ) : (
              <p className={isPaper ? 'text-emerald-800' : 'text-emerald-200/90'}>
                Concept Cluster: {question.concept_cluster}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Red-Highlighted Examiner Trap Keywords Callout */}
      {activeTrapKeywords.length > 0 && (
        <div
          className={`flex flex-wrap items-center gap-1.5 rounded-xl border px-3.5 py-2.5 ${
            isPaper
              ? 'border-rose-200 bg-rose-50/70'
              : 'border-rose-500/30 bg-rose-950/20'
          }`}
        >
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${
              isPaper ? 'text-rose-700' : 'text-rose-300'
            }`}
          >
            <Flame
              className={`h-3.5 w-3.5 ${
                isPaper ? 'text-rose-600' : 'text-rose-400'
              }`}
            />
            Trap Keywords Highlighted Above:
          </span>
          {activeTrapKeywords.map((kw) => (
            <span
              key={kw}
              className={`rounded px-2 py-0.5 font-mono text-[11px] font-medium ring-1 ring-inset ${
                isPaper
                  ? 'bg-rose-100 text-rose-800 ring-rose-300'
                  : 'bg-rose-500/20 text-rose-200 ring-rose-500/40'
              } ${isHi ? 'font-devanagari' : ''}`}
            >
              &ldquo;{kw}&rdquo;
            </span>
          ))}
        </div>
      )}

      {/* Official Explanation */}
      <div>
        <div
          className={`mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider ${
            isPaper ? 'text-[#57534E]' : 'text-slate-400'
          }`}
        >
          <AlertTriangle
            className={`h-3.5 w-3.5 ${
              isPaper ? 'text-emerald-700' : 'text-emerald-400'
            }`}
          />
          {isHi ? 'विस्तृत व्याख्या' : 'Diagnostic Explanation'}
        </div>
        <p
          className={`text-sm leading-relaxed ${
            isPaper ? 'text-[#292524]' : 'text-slate-200'
          } ${langFont}`}
        >
          {pickLang(lang, question.explanation, question.explanation_hi)}
        </p>
      </div>

      {/* Collapsible SahiTick 8-Signal Insight */}
      <div
        className={`overflow-hidden rounded-xl border ${
          isPaper
            ? 'border-[#E7E5E0] bg-white'
            : 'border-white/[0.08] bg-white/[0.02]'
        }`}
      >
        <button
          type="button"
          onClick={() => setSignalOpen((prev) => !prev)}
          aria-expanded={signalOpen}
          className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition ${
            isPaper ? 'hover:bg-[#FAF9F6]' : 'hover:bg-white/[0.03]'
          }`}
        >
          <span
            className={`inline-flex items-center gap-2 text-xs font-semibold ${
              isPaper ? 'text-[#141413]' : 'text-slate-200'
            } ${isHi ? 'font-devanagari' : ''}`}
          >
            <Sparkles
              className={`h-3.5 w-3.5 ${
                isPaper ? 'text-emerald-600' : 'text-emerald-400'
              }`}
            />
            {isHi ? 'SahiTick 8-सिग्नल विश्लेषण' : 'SahiTick 8-Signal Insight'}
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                isPaper
                  ? 'bg-[#EDEAE2] text-[#57534E]'
                  : 'bg-white/[0.06] text-slate-400'
              }`}
            >
              {signals.length}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${
              signalOpen ? 'rotate-180' : ''
            } ${isPaper ? 'text-[#57534E]' : 'text-slate-400'}`}
          />
        </button>

        {signalOpen && (
          <div
            className={`space-y-3 border-t px-3.5 py-3 ${
              isPaper ? 'border-[#E7E5E0]' : 'border-white/[0.07]'
            }`}
          >
            <div className="space-y-2.5">
              {signals.map((code) => (
                <SignalPill
                  key={code}
                  code={code}
                  lightSurface={isPaper}
                  showRule
                />
              ))}
            </div>
            <p
              className={`border-t pt-2 text-[11px] font-medium ${
                isPaper
                  ? 'border-[#E7E5E0] text-[#57534E]'
                  : 'border-white/[0.06] text-slate-400'
              } ${isHi ? 'font-devanagari' : ''}`}
            >
              <span className={isPaper ? 'text-emerald-700' : 'text-emerald-400'}>
                ★
              </span>{' '}
              {GOLDEN_RULE[lang]}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
