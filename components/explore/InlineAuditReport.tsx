'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  ListChecks,
  RotateCcw,
  Scale,
  Share2,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import TrapHighlighter from '@/components/quiz/TrapHighlighter';
import ShareScoreCard from '@/components/report/ShareScoreCard';
import { useTheme } from '@/components/theme/ThemeProvider';
import {
  MISTAKE_CATEGORY_META,
  MISTAKE_PRIORITY_ORDER,
  SELECTION_VERDICT_META,
  type DiagnosticEngineOutput,
} from '@/lib/diagnosticEngine';
import {
  getQuestionBadgeClasses,
  getQuestionSourceBadge,
} from '@/lib/questionBadge';
import { formatQuestionForDisplay } from '@/lib/questionFormatter';
import { getDisplayTrapKeywords } from '@/lib/trapKeywords';
import type { MistakeCategory, Question } from '@/types/diagnostic';

export interface InlineAuditReportProps {
  sessionTitle: string;
  subjectName?: string | null;
  themeName?: string | null;
  microThemeName?: string | null;
  diagnostic: DiagnosticEngineOutput;
  submittedAt: string;
  savedTo: 'supabase+local' | 'local';
  onRetryMistakes?: (mistakeQuestions: Question[]) => void;
  onNextMicroTheme?: () => void;
  nextMicroThemeLabel?: string | null;
  onClose: () => void;
  footerSlot?: React.ReactNode;
}

export default function InlineAuditReport({
  sessionTitle,
  subjectName,
  themeName,
  microThemeName,
  diagnostic,
  submittedAt,
  savedTo,
  onRetryMistakes,
  onNextMicroTheme,
  nextMicroThemeLabel,
  onClose,
  footerSlot,
}: InlineAuditReportProps) {
  const { lang } = useLanguage();
  const { theme } = useTheme();
  const pathname = usePathname();
  const onMappingPage = pathname ? pathname.indexOf('/mapping') === 0 : false;
  const isHi = lang === 'hi';
  const isPaper = theme === 'light';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const [shareOpen, setShareOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const recoverable = Math.max(
    0,
    diagnostic.potential_score - diagnostic.net_score
  );
  const attempted = diagnostic.raw_correct + diagnostic.raw_wrong;
  const accuracyPct =
    attempted > 0 ? Math.round((diagnostic.raw_correct / attempted) * 100) : 0;

  const mistakeQuestions = useMemo(() => {
    return diagnostic.question_results
      .filter(
        (res) =>
          res.is_correct === false || res.telemetry.confidence_tag === 'GUESS'
      )
      .map((res) => res.question);
  }, [diagnostic.question_results]);

  const activeMistakeRows = useMemo(() => {
    return MISTAKE_PRIORITY_ORDER.map((category) => ({
      category,
      count: diagnostic.summary.mistake_breakdown[category] ?? 0,
      meta: MISTAKE_CATEGORY_META[category],
    })).filter((row) => row.count > 0);
  }, [diagnostic.summary.mistake_breakdown]);

  const badgeToneClass = (tone: (typeof MISTAKE_CATEGORY_META)[MistakeCategory]['badgeTone']) => {
    switch (tone) {
      case 'rose':
        return 'border-[#B91C1C]/30 bg-[#B91C1C]/10 text-[#B91C1C] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]';
      case 'amber':
      case 'orange':
        return 'border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]';
      case 'purple':
        return 'border-violet-600/30 bg-violet-600/10 text-violet-700 dark:border-violet-400/35 dark:bg-violet-400/15 dark:text-violet-300';
      case 'sky':
        return 'border-sky-600/30 bg-sky-600/10 text-sky-700 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-300';
      default:
        return 'border-[#DED5C3] bg-[#EDE6D6]/70 text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#C5BEB2]';
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Hero Score Comparison Strip */}
      <div className="relative overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-4 shadow-sm dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#14532D] via-[#B45309] to-[#14532D] dark:from-[#34A876] dark:via-[#D99B43] dark:to-[#34A876]"
        />

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/30 bg-[#14532D]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
              <Sparkles className="h-3 w-3" />
              {isHi ? 'तत्काल 8-Signal ऑडिट रिपोर्ट' : 'Instant 8-Factor Audit Report'}
            </span>
            <h3
              className={`mt-2 text-lg font-semibold tracking-[-0.02em] text-[#1A1815] dark:text-[#F3EFE6] sm:text-xl ${
                isHi ? 'font-devanagari' : 'font-serif'
              }`}
            >
              {sessionTitle}
            </h3>
            {(subjectName || themeName) && (
              <p className="mt-0.5 text-xs text-[#5C564C] dark:text-[#A39B8E]">
                {[subjectName, themeName, microThemeName]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
            <span className="rounded-lg border border-[#14532D]/25 bg-[#14532D]/10 px-2.5 py-1 font-semibold text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
              {diagnostic.raw_correct} ✓
            </span>
            <span className="rounded-lg border border-[#B91C1C]/25 bg-[#B91C1C]/10 px-2.5 py-1 font-semibold text-[#B91C1C] dark:border-[#E06C65]/30 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
              {diagnostic.raw_wrong} ✕
            </span>
            <span className="rounded-lg border border-[#DED5C3] bg-[#EDE6D6]/70 px-2.5 py-1 font-medium text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E]">
              {diagnostic.skipped_count} {isHi ? 'छोड़े' : 'Skip'}
            </span>
          </div>
        </div>

        {/* Actual vs Potential Metrics Grid */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              {isHi ? 'वास्तविक स्कोर' : 'Actual Net Score'}
            </div>
            <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
              <span className="text-2xl font-bold text-[#1A1815] dark:text-[#F3EFE6]">
                {diagnostic.net_score.toFixed(2)}
              </span>
              <span className="text-xs text-[#5C564C] dark:text-[#A39B8E]">
                / {diagnostic.max_score.toFixed(0)}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
              {isHi ? `सटीकता: ${accuracyPct}%` : `Accuracy: ${accuracyPct}%`}
            </div>
          </div>

          <div className="rounded-xl border border-[#14532D]/30 bg-[#14532D]/[0.06] p-3.5 dark:border-[#34A876]/35 dark:bg-[#34A876]/10">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
              {isHi ? 'संभावित स्कोर' : 'Potential Score'}
            </div>
            <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
              <span className="text-2xl font-bold text-[#14532D] dark:text-[#6EE7B7]">
                {diagnostic.potential_score.toFixed(2)}
              </span>
              <span className="text-xs text-[#14532D]/80 dark:text-[#6EE7B7]/80">
                / {diagnostic.max_score.toFixed(0)}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-[#14532D] dark:text-[#6EE7B7]">
              {recoverable > 0
                ? isHi
                  ? `+${recoverable.toFixed(2)} अंक बचाए जा सकते थे`
                  : `+${recoverable.toFixed(2)} marks left on the table`
                : isHi
                  ? 'शून्य सिली/ईगो ट्रैप!'
                  : 'Zero preventable traps!'}
            </div>
          </div>

          <div className="rounded-xl border border-[#B45309]/30 bg-[#B45309]/[0.06] p-3.5 dark:border-[#D99B43]/35 dark:bg-[#D99B43]/10">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#D99B43]">
              {isHi ? '50-50 और ब्लीड ऑडिट' : '50-50 ROI & Negative Bleed'}
            </div>
            <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-2xl font-bold text-[#1A1815] dark:text-[#F3EFE6]">
                -{diagnostic.summary.marks_lost_audit.total_negative_marks_lost.toFixed(2)}
              </span>
              <span className="text-[11px] font-semibold text-[#B91C1C] dark:text-[#F2ABA6]">
                {isHi ? 'नेगेटिव ब्लीड' : 'marks bled'}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#5C564C] dark:text-[#C5BEB2]">
              <Scale className="h-3 w-3 text-[#B45309] dark:text-[#D99B43]" />
              {diagnostic.summary.fifty_fifty_roi.attempted > 0
                ? `50-50: ${diagnostic.summary.fifty_fifty_roi.fifty_fifty_strike_rate.toFixed(0)}% (${diagnostic.summary.fifty_fifty_roi.correct}W/${diagnostic.summary.fifty_fifty_roi.wrong}L)`
                : isHi
                  ? '50-50 ट्रैक करने हेतु 2 विकल्प हटाएँ'
                  : 'Strike 2 options to track 50-50 ROI'}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Mini 8-Factor Negative-Marking Breakdown */}
      <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-4 dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#B45309] dark:text-[#D99B43]" />
            <h4
              className={`text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
            >
              {isHi
                ? 'मिनी 8-फैक्टर नेगेटिव-मार्किंग ब्रेकडाउन'
                : 'Mini 8-Factor Negative-Marking Breakdown'}
            </h4>
          </div>
          {diagnostic.summary.selection_discipline.ego_bouncer_traps > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#B91C1C]/30 bg-[#B91C1C]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#B91C1C] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
              <Flame className="h-3 w-3" />
              {diagnostic.summary.selection_discipline.ego_bouncer_traps} Ego Bouncer Trap
              {diagnostic.summary.selection_discipline.ego_bouncer_traps > 1 ? 's' : ''}
            </span>
          )}
        </div>

        {activeMistakeRows.length === 0 ? (
          <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-[#14532D]/25 bg-[#14532D]/[0.06] px-3.5 py-3 text-xs text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/10 dark:text-[#6EE7B7]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className={langFont}>
              {isHi
                ? 'शानदार अनुशासन! इस सत्र में कोई नेगेटिव-मार्किंग लीक नहीं हुई।'
                : 'Clean discipline run! Zero behavioral negative-marking leaks triggered in this micro-theme session.'}
            </span>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {activeMistakeRows.map(({ category, count, meta }) => (
              <div
                key={category}
                className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3 dark:border-[#2E2A24] dark:bg-[#141311]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${badgeToneClass(
                      meta.badgeTone
                    )}`}
                  >
                    {meta.label}
                  </span>
                  <span className="font-mono text-xs font-bold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                    {count} Q{count > 1 ? 's' : ''}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                  {meta.remedy}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Auto-Sync to Mistake Vault Strip */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#14532D]/25 bg-[#14532D]/[0.06] p-4 dark:border-[#34A876]/30 dark:bg-[#34A876]/10 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5">
          <BookMarked className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
          <div className={`text-xs ${langFont}`}>
            <div className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
              {isHi
                ? 'मिस्टेक वॉल्ट में ऑटो-सिंक पूर्ण'
                : 'Auto-Synced to Your Mistake Vault'}
              <span className="ml-2 rounded bg-[#14532D]/12 px-1.5 py-0.5 font-mono text-[10px] text-[#14532D] dark:bg-[#34A876]/20 dark:text-[#6EE7B7]">
                {savedTo === 'supabase+local' ? 'Cloud + Local' : 'Saved Locally'}
              </span>
            </div>
            <p className="mt-0.5 text-[#5C564C] dark:text-[#C5BEB2]">
              {diagnostic.raw_wrong > 0
                ? isHi
                  ? `${diagnostic.raw_wrong} गलत प्रश्न (${microThemeName ?? sessionTitle}) टैग के साथ मिस्टेक वॉल्ट में सेव हो गए हैं।`
                  : `${diagnostic.raw_wrong} wrong question${diagnostic.raw_wrong === 1 ? '' : 's'} tagged under "${microThemeName ?? sessionTitle}" for targeted revision.`
                : isHi
                  ? 'इस सत्र में कोई गलत उत्तर नहीं था — आपका प्रोग्रेस सेव हो गया है।'
                  : 'Zero wrong answers in this drill — your mastery score has been updated.'}
            </p>
          </div>
        </div>
        <Link
          href="/mistake-vault"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#14532D]/35 bg-[#FBF8F1] px-3.5 py-2 text-xs font-semibold text-[#14532D] transition hover:bg-[#14532D] hover:text-[#FBF8F1] dark:border-[#34A876]/40 dark:bg-[#1D1B18] dark:text-[#6EE7B7] dark:hover:bg-[#34A876] dark:hover:text-[#141311]"
        >
          {isHi ? 'मिस्टेक वॉल्ट खोलें' : 'Open Mistake Vault'}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* 4. Action CTAs Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        {mistakeQuestions.length > 0 && onRetryMistakes && (
          <button
            type="button"
            onClick={() => onRetryMistakes(mistakeQuestions)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B91C1C] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 active:scale-[0.98] dark:bg-[#E06C65] dark:text-[#141311]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isHi
              ? `केवल गलतियाँ दोहराएँ (${mistakeQuestions.length})`
              : `Retry Only Mistakes (${mistakeQuestions.length})`}
          </button>
        )}

        {onNextMicroTheme && (
          <button
            type="button"
            onClick={onNextMicroTheme}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.98] dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B]"
          >
            {isHi
              ? 'अगला माइक्रो-थीम'
              : nextMicroThemeLabel
                ? `Next: ${nextMicroThemeLabel}`
                : 'Next Micro-Theme'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setShareOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-4 py-2.5 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] dark:hover:border-[#34A876]/50"
        >
          <Share2 className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
          {isHi ? 'स्कोर कार्ड शेयर करें' : 'Share Score Card'}
        </button>

        <button
          type="button"
          onClick={() => setReviewOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-4 py-2.5 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6]"
        >
          <ListChecks className="h-3.5 w-3.5" />
          {isHi ? 'प्रश्नवार समीक्षा' : 'Review All Questions'}
          {reviewOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onClose}
          className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#EDE6D6]/70 px-4 py-2.5 text-xs font-semibold text-[#1A1815] transition hover:bg-[#E4DAC5] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#F3EFE6]"
        >
          {isHi ? 'वापस जाएँ' : 'Done'}
        </button>
      </div>

            {/* 4b. Atlas Recall Mode next-step card */}
      {!onMappingPage && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-4 dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:flex-row sm:items-center sm:justify-between">
          <div className={langFont}>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#6EE7B7]">
              2-MIN VISUAL DRILL
            </div>
            <div className="mt-0.5 text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
              Done auditing? Try 2-Minute Atlas Recall Mode
            </div>
            <p className="mt-0.5 text-xs text-[#5C564C] dark:text-[#A39B8E]">
              Pin National Parks, Rivers, Straits &amp; Ramsar Sites asked in UPSC
              PYQs.
            </p>
          </div>
          <Link
            href="/mapping"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1A1815] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2]"
          >
            Open Atlas Recall
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* 5. Contextual Footer Slot (e.g., Phase 4 Inline Upgrade CTA) */}
      {footerSlot}

      {/* 6. Shareable Watermarked PNG Score Card (sahitick.in) */}
      {shareOpen && (
        <ShareScoreCard
          quizTitle={sessionTitle}
          netScore={diagnostic.net_score}
          potentialScore={diagnostic.potential_score}
          maxScore={diagnostic.max_score}
          rawCorrect={diagnostic.raw_correct}
          rawWrong={diagnostic.raw_wrong}
          skippedCount={diagnostic.skipped_count}
          summary={diagnostic.summary}
          submittedAt={submittedAt}
        />
      )}

      {/* 7. Question-by-Question Review Accordion */}
      {reviewOpen && (
        <div className="space-y-3">
          {diagnostic.question_results.map((res, idx) => {
            const q = res.question;
            const formattedQ = formatQuestionForDisplay(q, lang);
            const trapKws = getDisplayTrapKeywords(q, lang, formattedQ);
            const logicSteps =
              isHi && q.step_by_step_logic_hi && q.step_by_step_logic_hi.length > 0
                ? q.step_by_step_logic_hi
                : q.step_by_step_logic ?? [];
            const verdictMeta = SELECTION_VERDICT_META[res.selection_verdict];

            return (
              <div
                key={q.id}
                className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-4 dark:border-[#2E2A24] dark:bg-[#1D1B18]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED5C3] pb-2.5 dark:border-[#2E2A24]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#1A1815] dark:text-[#F3EFE6]">
                      Q{idx + 1}
                    </span>
                    {res.is_correct ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#14532D] dark:text-[#34A876]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Correct ({res.telemetry.selected_option})
                      </span>
                    ) : res.telemetry.selected_option === null ? (
                      <span className="text-xs font-semibold text-[#B45309] dark:text-[#D99B43]">
                        Skipped · Key: {q.correct_option}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] dark:text-[#E06C65]">
                        <XCircle className="h-3.5 w-3.5" />
                        Picked {res.telemetry.selected_option} · Key: {q.correct_option}
                      </span>
                    )}
                    {(() => {
                      const badge = getQuestionSourceBadge({
                        source_type: q.source_type,
                        exam_year: q.exam_year,
                        year: q.year,
                        lang,
                      });
                      if (!badge) return null;
                      return (
                        <span
                          className={getQuestionBadgeClasses(
                            badge.isOfficialPyq
                          )}
                        >
                          {badge.compactLabel}
                        </span>
                      );
                    })()}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {res.mistake_category && (
                      <span className="rounded border border-[#B91C1C]/30 bg-[#B91C1C]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#B91C1C] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                        {MISTAKE_CATEGORY_META[res.mistake_category].shortLabel}
                      </span>
                    )}
                    <span className="rounded border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 font-mono text-[10px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]">
                      {verdictMeta.shortLabel}
                    </span>
                  </div>
                </div>

                <div
                  className={`mt-3 whitespace-pre-line text-sm font-medium text-[#1A1815] dark:text-[#F3EFE6] ${
                    formattedQ.isHindiStem ? langFont : ''
                  }`}
                >
                  <TrapHighlighter
                    text={formattedQ.openingStem}
                    trapKeywords={trapKws}
                    active
                    lightSurface={isPaper}
                  />
                </div>

                {formattedQ.displayStatements.length > 0 && (
                  <div className="mt-2.5 space-y-1.5">
                    {formattedQ.displayStatements.map((stmt) => (
                      <div
                        key={stmt.id}
                        className="flex flex-col gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2 text-xs text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] sm:flex-row sm:items-start sm:justify-between"
                      >
                        <p className={formattedQ.isHindiStatements ? langFont : ''}>
                          <span className="mr-1.5 font-mono font-semibold text-[#14532D] dark:text-[#34A876]">
                            {stmt.id}.
                          </span>
                          <TrapHighlighter
                            text={stmt.text}
                            trapKeywords={trapKws}
                            active
                            lightSurface={isPaper}
                          />
                        </p>
                        {typeof stmt.is_correct === 'boolean' && (
                          <span
                            className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                              stmt.is_correct
                                ? 'border-[#14532D]/30 text-[#14532D] dark:border-[#34A876]/35 dark:text-[#6EE7B7]'
                                : 'border-[#B91C1C]/30 text-[#B91C1C] dark:border-[#E06C65]/35 dark:text-[#F2ABA6]'
                            }`}
                          >
                            {stmt.is_correct ? 'TRUE' : 'FALSE'}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {formattedQ.closingPrompt && (
                  <div
                    className={`mt-2.5 whitespace-pre-line text-sm font-medium text-[#1A1815] dark:text-[#F3EFE6] ${
                      formattedQ.isHindiStem ? langFont : ''
                    }`}
                  >
                    <TrapHighlighter
                      text={formattedQ.closingPrompt}
                      trapKeywords={trapKws}
                      active
                      lightSurface={isPaper}
                    />
                  </div>
                )}

                {logicSteps.length > 0 && (
                  <div className="mt-3 rounded-xl border border-[#B45309]/25 bg-[#B45309]/[0.06] p-3 dark:border-[#D99B43]/30 dark:bg-[#D99B43]/10">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#D99B43]">
                      {isHi ? 'स्टेप-बाय-स्टेप लॉजिक' : 'Step-by-Step Elimination Logic'}
                    </div>
                    <ol className={`mt-1.5 list-decimal space-y-1 pl-4 text-xs text-[#1A1815] dark:text-[#E5DFD3] ${langFont}`}>
                      {logicSteps.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                )}

                <p
                  className={`mt-3 text-xs leading-relaxed text-[#5C564C] dark:text-[#C5BEB2] ${langFont}`}
                >
                  {pickLang(lang, q.explanation, q.explanation_hi)}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
