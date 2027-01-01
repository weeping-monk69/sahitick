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
import { uiCopy } from '@/lib/i18n/uiCopy';
import { isDroppedUpscQuestion } from '@/lib/diagnosticEngine';
import { GOLDEN_RULE, getQuestionSignals } from '@/lib/signals';
import { getDisplayTrapKeywords } from '@/lib/trapKeywords';
import type { OptionKey, PaperType, Question } from '@/types/diagnostic';

interface PracticeRevealPanelProps {
  question: Question;
  paperType: PaperType;
  selectedOption: OptionKey | null;
  parentPyq: Question | null;
  timeSpentMs: number;
  isPaper?: boolean;
}

function getTierBadgeConfig(tier: Question['selection_tier']) {
  switch (tier) {
    case 'MUST_DO':
      return {
        label: 'MUST-DO ANCHOR',
        className:
          'border-[#14532D]/30 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]',
      };
    case 'FIFTY_FIFTY':
      return {
        label: '50-50 ELIMINATION',
        className:
          'border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]',
      };
    case 'BOUNCER':
      return {
        label: 'BOUNCER (SKIP ZONE)',
        className:
          'border-[#B91C1C]/30 bg-[#B91C1C]/10 text-[#B91C1C] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]',
      };
  }
}

export default function PracticeRevealPanel({
  question,
  paperType,
  selectedOption,
  parentPyq,
  timeSpentMs,
  isPaper = true,
}: PracticeRevealPanelProps) {
  const { lang } = useLanguage();
  const copy = uiCopy[lang].pages.quiz;
  const [signalOpen, setSignalOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);

  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';
  const isDropped = isDroppedUpscQuestion(question);
  const isCorrect = !isDropped && selectedOption === question.correct_option;
  const isSkipped = selectedOption === null;
  const marksRight = paperType === 'CSAT' ? '+2.50' : '+2.00';
  const marksWrong = paperType === 'CSAT' ? '-0.83' : '-0.66';
  const tierConfig = getTierBadgeConfig(question.selection_tier);
  const secondsSpent = (timeSpentMs / 1000).toFixed(1);
  const activeTrapKeywords = getDisplayTrapKeywords(question, lang);
  const signals = getQuestionSignals(question);
  const rawTags = (question as { signal_tags?: unknown }).signal_tags;
  const hasSignalTags = Array.isArray(rawTags) && rawTags.length > 0;
  const showSignals =
    signals.length > 0 && !(paperType === 'CSAT' && !hasSignalTags);

  return (
    <div className="mt-6 space-y-4 rounded-2xl border border-[#DED5C3] bg-[#F6F1E7] p-4 shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#2E2A24] dark:bg-[#141311]/90 sm:p-5">
      {/* Top Verdict + Selection Tier Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED5C3] pb-3.5 dark:border-[#2E2A24]">
        <div className="flex items-center gap-2">
          {isDropped ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DED5C3] bg-[#EDE6D6]/80 px-2.5 py-1 font-mono text-xs font-semibold text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#C5BEB2]">
              UPSC Dropped · 0 Penalty (0.00 Marks)
            </span>
          ) : isCorrect ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14532D] dark:text-[#34A876]">
              <CheckCircle2 className="h-4 w-4" />
              Correct ({marksRight} Marks)
            </span>
          ) : isSkipped ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B45309] dark:text-[#D99B43]">
              <SkipForward className="h-4 w-4" />
              Skipped (0.00) • Answer: {question.correct_option}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B91C1C] dark:text-[#E06C65]">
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
          <span className="rounded-md border border-[#DED5C3] bg-[#FBF8F1] px-2 py-0.5 font-mono text-[11px] text-[#5C564C] tabular-nums dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]">
            Peer {question.peer_accuracy}%
          </span>
          <span className="rounded-md border border-[#DED5C3] bg-[#FBF8F1] px-2 py-0.5 font-mono text-[11px] text-[#5C564C] tabular-nums dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]">
            {secondsSpent}s
          </span>
        </div>
      </div>

      {/* Collapsible Diagnostic & Explanation */}
      <button
        type="button"
        onClick={() => setDetailOpen((prev) => !prev)}
        aria-expanded={detailOpen}
        className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-4 text-left text-sm font-semibold text-[#1A1815] transition hover:bg-[#EDE6D6]/60 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] dark:hover:bg-[#26231E] ${
          isHi ? 'font-devanagari' : ''
        }`}
      >
        <span>
          {isHi ? 'विश्लेषण और समाधान देखें' : 'View Diagnostic & Explanation'}
        </span>
        <ChevronDown
          className={`h-4 w-4 transition-transform ${
            detailOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {detailOpen && (
      <div className="space-y-4">
      {/* STATIC_AROUND_PYQ Parent PYQ Concept Linkage Badge */}
      {question.source_type === 'STATIC_AROUND_PYQ' && question.parent_pyq_id && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#14532D]/25 bg-[#14532D]/[0.06] px-3.5 py-3 text-xs text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/10 dark:text-[#6EE7B7]">
          <Link2 className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">
                Engineered From Historical PYQ Concept
              </span>
              <span className="rounded bg-[#14532D]/12 px-1.5 py-0.5 font-mono text-[10px] dark:bg-[#34A876]/20">
                PYQ #{question.parent_pyq_id.slice(-8)}
              </span>
            </div>
            {parentPyq ? (
              <p className="opacity-90">
                <strong>
                  UPSC {parentPyq.exam_source}{' '}
                  {parentPyq.exam_year ?? parentPyq.year ?? ''}
                </strong>{' '}
                — {parentPyq.topic} ({parentPyq.concept_cluster})
              </p>
            ) : (
              <p className="opacity-90">
                Concept Cluster: {question.concept_cluster}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Trap Keywords Callout */}
      {activeTrapKeywords.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#B91C1C]/25 bg-[#B91C1C]/[0.06] px-3.5 py-2.5 dark:border-[#E06C65]/30 dark:bg-[#E06C65]/10">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#B91C1C] dark:text-[#E06C65]">
            <Flame className="h-3.5 w-3.5" />
            Trap Keywords Highlighted Above:
          </span>
          {activeTrapKeywords.map((kw) => (
            <span
              key={kw}
              className={`rounded bg-[#B91C1C]/12 px-2 py-0.5 font-mono text-[11px] font-medium text-[#991B1B] ring-1 ring-inset ring-[#B91C1C]/25 dark:bg-[#E06C65]/20 dark:text-[#F6C3BF] dark:ring-[#E06C65]/35 ${
                isHi ? 'font-devanagari' : ''
              }`}
            >
              &ldquo;{kw}&rdquo;
            </span>
          ))}
        </div>
      )}

      {/* Official Explanation */}
      <div>
        <div
          className={`mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E] ${
            isHi ? 'font-devanagari normal-case tracking-normal' : ''
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
          {copy.diagnosticExplanation}
        </div>
        <p
          className={`whitespace-pre-line text-sm leading-relaxed text-[#1A1815] dark:text-[#E5DFD3] sm:text-[15px] ${langFont}`}
        >
          {pickLang(lang, question.explanation, question.explanation_hi)}
        </p>
      </div>

      {/* Collapsible SahiTick 8-Signal Insight */}
      {showSignals && (
      <div className="overflow-hidden rounded-xl border border-[#DED5C3] bg-[#FBF8F1] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
        <button
          type="button"
          onClick={() => setSignalOpen((prev) => !prev)}
          aria-expanded={signalOpen}
          className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-[#EDE6D6]/50 dark:hover:bg-[#26231E]"
        >
          <span
            className={`inline-flex items-center gap-2 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${
              isHi ? 'font-devanagari' : ''
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
            {copy.signalInsight}
            <span className="rounded-full bg-[#EDE6D6] px-1.5 py-0.5 font-mono text-[10px] text-[#5C564C] dark:bg-[#26231E] dark:text-[#A39B8E]">
              {signals.length}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[#5C564C] transition-transform dark:text-[#A39B8E] ${
              signalOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {signalOpen && (
          <div className="space-y-3 border-t border-[#DED5C3] px-3.5 py-3 dark:border-[#2E2A24]">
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
              className={`border-t border-[#DED5C3] pt-2 text-[11px] font-medium text-[#5C564C] dark:border-[#2E2A24] dark:text-[#A39B8E] ${
                isHi ? 'font-devanagari' : ''
              }`}
            >
              <span className="text-[#14532D] dark:text-[#34A876]">★</span>{' '}
              {GOLDEN_RULE[lang]}
            </p>
          </div>
        )}
      </div>
      )}
      </div>
      )}
    </div>
  );
}
