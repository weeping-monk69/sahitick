'use client';

import React, { useMemo } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Filter,
  GitBranch,
  History,
  MinusCircle,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import TrapHighlighter from '@/components/quiz/TrapHighlighter';
import { SignalPill } from '@/components/signals/SignalPill';
import {
  getQuestionBadgeClasses,
  getQuestionSourceBadge,
} from '@/lib/questionBadge';
import { formatQuestionForDisplay } from '@/lib/questionFormatter';
import { getDisplayTrapKeywords } from '@/lib/trapKeywords';
import { getQuestionSignals } from '@/lib/signals';
import {
  formatOptionTimeline,
  MISTAKE_CATEGORY_META,
  MISTAKE_PRIORITY_ORDER,
  SELECTION_VERDICT_META,
  type AnalyzedQuestionResult,
} from '@/lib/diagnosticEngine';
import type {
  MistakeCategory,
  Question,
  SelectionTier,
} from '@/types/diagnostic';

interface QuestionReviewSectionProps {
  results: AnalyzedQuestionResult[];
  questionLookup: Map<string, Question>;
  mistakeFilter: 'ALL' | 'WRONG_ONLY' | MistakeCategory;
  onMistakeFilterChange: (val: 'ALL' | 'WRONG_ONLY' | MistakeCategory) => void;
  tierFilter: 'ALL' | SelectionTier;
  onTierFilterChange: (val: 'ALL' | SelectionTier) => void;
}

function getTierBadgeClasses(tier: SelectionTier): string {
  if (tier === 'MUST_DO') {
    return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
  }
  if (tier === 'FIFTY_FIFTY') {
    return 'border-amber-500/30 bg-amber-500/10 text-amber-300';
  }
  return 'border-rose-500/30 bg-rose-500/10 text-rose-300';
}

function getVerdictClasses(
  tone: 'emerald' | 'indigo' | 'amber' | 'rose' | 'slate'
): string {
  switch (tone) {
    case 'emerald':
      return 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300';
    case 'indigo':
      return 'border-indigo-500/35 bg-indigo-500/10 text-indigo-300';
    case 'amber':
      return 'border-amber-500/35 bg-amber-500/10 text-amber-300';
    case 'rose':
      return 'border-rose-500/35 bg-rose-500/10 text-rose-300';
    default:
      return 'border-slate-700 bg-slate-800/80 text-slate-300';
  }
}

export default function QuestionReviewSection({
  results,
  questionLookup,
  mistakeFilter,
  onMistakeFilterChange,
  tierFilter,
  onTierFilterChange,
}: QuestionReviewSectionProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const wrongCount = useMemo(
    () => results.filter((r) => r.is_correct === false).length,
    [results]
  );

  const presentMistakeCategories = useMemo(() => {
    const counts = new Map<MistakeCategory, number>();
    for (const r of results) {
      if (r.mistake_category) {
        counts.set(r.mistake_category, (counts.get(r.mistake_category) ?? 0) + 1);
      }
    }
    return MISTAKE_PRIORITY_ORDER.filter((cat) => (counts.get(cat) ?? 0) > 0).map(
      (cat) => ({
        category: cat,
        count: counts.get(cat) ?? 0,
      })
    );
  }, [results]);

  const filteredResults = useMemo(() => {
    return results.filter((res) => {
      if (tierFilter !== 'ALL' && res.question.selection_tier !== tierFilter) {
        return false;
      }
      if (mistakeFilter === 'WRONG_ONLY') {
        return res.is_correct === false;
      }
      if (mistakeFilter !== 'ALL') {
        return res.mistake_category === mistakeFilter;
      }
      return true;
    });
  }, [results, mistakeFilter, tierFilter]);

  return (
    <section
      id="question-review"
      className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-rose-400">
            <ShieldAlert className="h-3.5 w-3.5" />
            Trap-Highlighted Question Review
          </div>
          <h2 className="mt-1 text-base font-semibold text-white sm:text-lg">
            Clickstream Replay, Trap Keywords &amp; PYQ Lineage
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Examiner <span className="font-semibold text-rose-300">trap keywords</span>{' '}
            are highlighted inline in red. Inspect your exact option-switch
            timeline and parent PYQ cluster for each question.
          </p>
        </div>

        <span className="font-mono text-xs text-slate-400 tabular-nums">
          Showing {filteredResults.length} of {results.length} questions
        </span>
      </div>

      {/* Filter Bar */}
      <div className="mt-5 space-y-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5">
        {/* Mistake Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-slate-500">
            <Filter className="h-3 w-3" />
            Mistake:
          </span>
          <button
            type="button"
            onClick={() => onMistakeFilterChange('ALL')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              mistakeFilter === 'ALL'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
            }`}
          >
            All ({results.length})
          </button>
          <button
            type="button"
            onClick={() => onMistakeFilterChange('WRONG_ONLY')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              mistakeFilter === 'WRONG_ONLY'
                ? 'bg-rose-600 text-white'
                : 'border border-slate-800 bg-slate-900 text-rose-300 hover:border-rose-500/40'
            }`}
          >
            Wrong Only ({wrongCount})
          </button>
          {presentMistakeCategories.map(({ category, count }) => (
            <button
              key={category}
              type="button"
              onClick={() => onMistakeFilterChange(category)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                mistakeFilter === category
                  ? 'bg-rose-600 text-white'
                  : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
              }`}
            >
              {MISTAKE_CATEGORY_META[category].shortLabel} ({count})
            </button>
          ))}
        </div>

        {/* Selection Tier Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/70 pt-2.5">
          <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-slate-500">
            Selection Tier:
          </span>
          {(['ALL', 'MUST_DO', 'FIFTY_FIFTY', 'BOUNCER'] as const).map(
            (tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => onTierFilterChange(tier)}
                className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-medium transition ${
                  tierFilter === tier
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                }`}
              >
                {tier === 'ALL'
                  ? 'All Tiers'
                  : tier === 'MUST_DO'
                    ? 'Must-Do'
                    : tier === 'FIFTY_FIFTY'
                      ? '50-50'
                      : 'Bouncer'}
              </button>
            )
          )}
        </div>
      </div>

      {/* Question Cards */}
      {filteredResults.length === 0 ? (
        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/50 p-8 text-center">
          <p className="text-sm font-medium text-slate-300">
            No questions match the current filters.
          </p>
          <button
            type="button"
            onClick={() => {
              onMistakeFilterChange('ALL');
              onTierFilterChange('ALL');
            }}
            className="mt-3 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {filteredResults.map((res) => {
            const { question, telemetry } = res;
            const verdictMeta = SELECTION_VERDICT_META[res.selection_verdict];
            const mistakeMeta = res.mistake_category
              ? MISTAKE_CATEGORY_META[res.mistake_category]
              : null;
            const timelineSteps = formatOptionTimeline(
              telemetry.option_switch_history,
              telemetry.first_click_ms
            );
            const parentPyq = question.parent_pyq_id
              ? questionLookup.get(question.parent_pyq_id) ?? null
              : null;
            const signals = getQuestionSignals(question);
            const formattedQ = formatQuestionForDisplay(question, lang);
            const activeTrapKeywords = getDisplayTrapKeywords(
              question,
              lang,
              formattedQ
            );
            const useHindiOpts =
              isHi &&
              Array.isArray(question.options_hi) &&
              question.options_hi.length > 0;

            return (
              <article
                key={question.id}
                className={`rounded-2xl border p-4 sm:p-5 ${
                  res.is_correct === false
                    ? 'border-rose-500/30 bg-[#0d1222]'
                    : res.is_correct === true
                      ? 'border-emerald-500/25 bg-[#0a1320]'
                      : 'border-slate-800 bg-slate-950/60'
                }`}
              >
                {/* Header Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-6 items-center rounded-md bg-slate-800 px-2 font-mono text-xs font-bold text-white tabular-nums">
                      Q{telemetry.question_order + 1}
                    </span>
                    <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                      {question.subject} • {question.topic}
                    </span>
                    {(() => {
                      const badge = getQuestionSourceBadge({
                        source_type: question.source_type,
                        exam_year: question.exam_year,
                        year: question.year,
                        lang,
                      });
                      if (!badge) return null;
                      return (
                        <span
                          className={getQuestionBadgeClasses(
                            badge.isOfficialPyq,
                            'slate'
                          )}
                        >
                          {badge.compactLabel}
                        </span>
                      );
                    })()}
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${getTierBadgeClasses(
                        question.selection_tier
                      )}`}
                    >
                      {question.selection_tier.replace('_', '-')}
                    </span>
                    {signals.map((code) => (
                      <SignalPill key={code} code={code} />
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${getVerdictClasses(
                        verdictMeta.tone
                      )}`}
                    >
                      {verdictMeta.shortLabel}
                    </span>

                    {mistakeMeta && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-200">
                        <AlertCircle className="h-3 w-3" />
                        {mistakeMeta.label}
                      </span>
                    )}

                    <span
                      className={`inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums ${
                        res.marks_delta > 0
                          ? 'text-emerald-400'
                          : res.marks_delta < 0
                            ? 'text-rose-400'
                            : 'text-slate-400'
                      }`}
                    >
                      {res.is_correct === true ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : res.is_correct === false ? (
                        <XCircle className="h-3.5 w-3.5" />
                      ) : (
                        <MinusCircle className="h-3.5 w-3.5" />
                      )}
                      {res.marks_delta > 0 ? '+' : ''}
                      {res.marks_delta.toFixed(2)} M
                    </span>
                  </div>
                </div>

                {/* Clickstream Timeline Strip */}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-slate-800/80 bg-slate-950/70 px-3 py-2 text-[11px] text-slate-300">
                  <span className="inline-flex items-center gap-1 font-mono text-slate-300 tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-indigo-400" />
                    Time: {(telemetry.time_spent_ms / 1000).toFixed(1)}s
                  </span>

                  {timelineSteps.length > 0 ? (
                    <span className="inline-flex flex-wrap items-center gap-1.5 font-mono">
                      <History className="h-3.5 w-3.5 text-amber-400" />
                      {timelineSteps.map((step, i) => (
                        <React.Fragment key={i}>
                          <span
                            className={
                              res.mistake_category === 'SECOND_GUESSING_TRAP' &&
                              step.startsWith('Switched')
                                ? 'rounded bg-rose-500/20 px-1.5 py-0.5 font-semibold text-rose-200'
                                : 'text-slate-200'
                            }
                          >
                            {step}
                          </span>
                          {i < timelineSteps.length - 1 && (
                            <span className="text-slate-600">•</span>
                          )}
                        </React.Fragment>
                      ))}
                    </span>
                  ) : (
                    <span className="font-mono text-slate-500">
                      Skipped without selecting an option
                    </span>
                  )}

                  {telemetry.eliminated_options.length > 0 && (
                    <span className="font-mono text-amber-300">
                      Struck: {telemetry.eliminated_options.join(', ')}
                    </span>
                  )}
                </div>

                {/* Question Stem & Statements with Inline Red Trap Keywords */}
                <div className="mt-4">
                  <p
                    className={`whitespace-pre-line text-sm font-medium leading-relaxed text-slate-100 ${
                      formattedQ.isHindiStem ? langFont : ''
                    }`}
                  >
                    <TrapHighlighter
                      text={formattedQ.openingStem}
                      trapKeywords={activeTrapKeywords}
                      active={true}
                    />
                  </p>

                  {formattedQ.displayStatements.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {formattedQ.displayStatements.map((stmt, sIdx) => {
                        const stmtNum = Number(stmt.id) || sIdx + 1;
                        const userMark =
                          telemetry.statement_marks[String(stmtNum)] ??
                          telemetry.statement_marks[stmt.id];

                        return (
                          <div
                            key={stmt.id}
                            className="flex flex-col gap-1.5 rounded-xl border border-slate-800/80 bg-slate-900/50 p-3 sm:flex-row sm:items-start sm:justify-between"
                          >
                            <p
                              className={`text-xs leading-relaxed text-slate-200 ${
                                formattedQ.isHindiStatements ? langFont : ''
                              }`}
                            >
                              <span className="mr-2 font-mono font-bold text-indigo-300">
                                {stmt.id}.
                              </span>
                              <TrapHighlighter
                                text={stmt.text}
                                trapKeywords={activeTrapKeywords}
                                active={true}
                              />
                            </p>

                            <div className="flex shrink-0 items-center gap-1.5 font-mono text-[10px]">
                              {userMark && (
                                <span
                                  className={`rounded px-1.5 py-0.5 font-semibold ${
                                    userMark === 'TRUE'
                                      ? 'bg-emerald-500/15 text-emerald-300'
                                      : userMark === 'FALSE'
                                        ? 'bg-rose-500/15 text-rose-300'
                                        : 'bg-amber-500/15 text-amber-300'
                                  }`}
                                >
                                  You: {userMark}
                                </span>
                              )}
                              {typeof stmt.is_correct === 'boolean' && (
                                <span
                                  className={`rounded border px-1.5 py-0.5 font-semibold ${
                                    stmt.is_correct
                                      ? 'border-emerald-500/30 text-emerald-300'
                                      : 'border-rose-500/30 text-rose-300'
                                  }`}
                                >
                                  Key: {stmt.is_correct ? 'TRUE' : 'FALSE'}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {formattedQ.closingPrompt && (
                    <p
                      className={`mt-3 whitespace-pre-line text-sm font-medium leading-relaxed text-slate-100 ${
                        formattedQ.isHindiStem ? langFont : ''
                      }`}
                    >
                      <TrapHighlighter
                        text={formattedQ.closingPrompt}
                        trapKeywords={activeTrapKeywords}
                        active={true}
                      />
                    </p>
                  )}
                </div>

                {/* Options Grid */}
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {question.options.map((opt, oIdx) => {
                    const hiOpt = useHindiOpts
                      ? question.options_hi!.find((o) => o.key === opt.key) ??
                        question.options_hi![oIdx]
                      : null;
                    const optText =
                      hiOpt && hiOpt.text.trim().length > 0
                        ? hiOpt.text
                        : opt.text;
                    const isOfficial = opt.key === question.correct_option;
                    const isSelected = opt.key === telemetry.selected_option;
                    const isEliminated = telemetry.eliminated_options.includes(
                      opt.key
                    );

                    let optStyle =
                      'border-slate-800 bg-slate-950/60 text-slate-300';
                    if (isOfficial) {
                      optStyle =
                        'border-emerald-500/50 bg-emerald-500/10 text-emerald-100';
                    } else if (isSelected && !isOfficial) {
                      optStyle =
                        'border-rose-500/50 bg-rose-500/10 text-rose-100';
                    }

                    return (
                      <div
                        key={opt.key}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${optStyle}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold">
                            ({opt.key})
                          </span>
                          <span
                            className={`${langFont} ${
                              isEliminated ? 'line-through opacity-60' : ''
                            }`}
                          >
                            {optText}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1 font-mono text-[10px]">
                          {isEliminated && (
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-400">
                              Struck
                            </span>
                          )}
                          {isSelected && (
                            <span
                              className={`rounded px-1.5 py-0.5 font-semibold ${
                                isOfficial
                                  ? 'bg-emerald-500/25 text-emerald-200'
                                  : 'bg-rose-500/25 text-rose-200'
                              }`}
                            >
                              Yours
                            </span>
                          )}
                          {isOfficial && (
                            <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 font-semibold text-emerald-200">
                              Correct
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Explanation + Linked Parent PYQ Concept */}
                <div className="mt-4 space-y-3 border-t border-slate-800/80 pt-3.5">
                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3.5">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                      <BookOpen className="h-3.5 w-3.5" />
                      Examiner Explanation &amp; Concept Cluster:{' '}
                      <span className="text-slate-200">
                        {question.concept_cluster}
                      </span>
                    </div>
                    <p
                      className={`mt-1.5 text-xs leading-relaxed text-slate-300 ${langFont}`}
                    >
                      {pickLang(
                        lang,
                        question.explanation,
                        question.explanation_hi
                      )}
                    </p>
                  </div>

                  {parentPyq && (
                    <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-3.5">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                        <GitBranch className="h-3.5 w-3.5" />
                        Linked Parent UPSC CSE PYQ (
                        {parentPyq.exam_year ?? parentPyq.year ?? 'Archive'}) —{' '}
                        {parentPyq.topic}
                      </div>
                      <p className="mt-1 text-xs text-slate-300">
                        {parentPyq.question_text}{' '}
                        {parentPyq.statements[0]?.text
                          ? `"${parentPyq.statements[0].text.slice(0, 140)}…"`
                          : ''}
                      </p>
                      {question.peripheral_angles.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {question.peripheral_angles.map((angle) => (
                            <span
                              key={angle}
                              className="rounded-md border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[10px] text-indigo-200"
                            >
                              {angle}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
