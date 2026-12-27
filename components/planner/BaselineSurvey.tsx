'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  CANONICAL_MICRO_THEMES,
  CANONICAL_SUBJECTS,
  CONSOLIDATION_DAY_OPTIONS,
  createDefaultSubjectBaselines,
  DEFAULT_TARGET_EXAM_DATE,
  FOCUS_LEAK_OPTIONS,
  MOCK_SCORE_BAND_OPTIONS,
  type AttemptStage,
  type ConsolidationDay,
  type DailyHoursOption,
  type MockScoreBand,
  type PlannerSurveyPayload,
  type SubjectBaselineLevel,
} from '@/lib/plannerEngine';

interface BaselineSurveyProps {
  initialValues?: Partial<PlannerSurveyPayload> | null;
  isRecalibrating?: boolean;
  submitting: boolean;
  errorMsg?: string | null;
  onSubmit: (payload: PlannerSurveyPayload) => Promise<void> | void;
  onCancel?: () => void;
}

const STAGE_OPTIONS: Array<{
  value: AttemptStage;
  label: string;
  detail: string;
}> = [
  {
    value: 'first_attempt',
    label: 'First Serious Attempt',
    detail: 'Building static pillars + PYQ trap sense from scratch',
  },
  {
    value: 'repeater',
    label: 'Repeater (Missed Cutoff)',
    detail: 'Need surgical -0.66 leak control & Tier-1 PYQ verification',
  },
  {
    value: 'restarting_after_gap',
    label: 'Restarting After Gap',
    detail: 'Need crisp recall checks to separate real memory from illusions',
  },
];

const HOURS_OPTIONS: Array<{
  value: DailyHoursOption;
  label: string;
  slots: string;
}> = [
  { value: 2, label: '2 hrs / day', slots: '3 focused slots (Working / College)' },
  { value: 4, label: '4 hrs / day', slots: '4 balanced slots (Core Prelims Pace)' },
  { value: 6, label: '6 hrs / day', slots: '5 full-throttle slots (Dedicated Prep)' },
];

const BASELINE_OPTIONS: Array<{
  value: SubjectBaselineLevel;
  shortLabel: string;
}> = [
  { value: 'not_started', shortLabel: 'Not Started' },
  { value: 'basic_done', shortLabel: 'Basic Read' },
  { value: 'revised_once', shortLabel: 'Revised 1×' },
  { value: 'strong', shortLabel: 'Strong' },
];

export default function BaselineSurvey({
  initialValues,
  isRecalibrating = false,
  submitting,
  errorMsg,
  onSubmit,
  onCancel,
}: BaselineSurveyProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [targetDate, setTargetDate] = useState<string>(
    initialValues?.target_exam_date ?? DEFAULT_TARGET_EXAM_DATE
  );
  const [dailyHours, setDailyHours] = useState<DailyHoursOption>(
    initialValues?.daily_hours ?? 4
  );
  const [attemptStage, setAttemptStage] = useState<AttemptStage>(
    initialValues?.attempt_stage ?? 'first_attempt'
  );
  const [subjectBaselines, setSubjectBaselines] = useState<
    Record<string, SubjectBaselineLevel>
  >(() => ({
    ...createDefaultSubjectBaselines(),
    ...(initialValues?.subject_baselines ?? {}),
  }));
  const [expandedSubjectSlug, setExpandedSubjectSlug] = useState<string | null>(
    null
  );
  const [checkedSlugs, setCheckedSlugs] = useState<Set<string>>(
    () => new Set(initialValues?.checked_micro_theme_slugs ?? [])
  );
  const [focusLeaks, setFocusLeaks] = useState<string[]>(
    initialValues?.focus_leaks ?? ['negative_marking', 'fifty_fifty_misfires']
  );
  const [csatShieldEnabled, setCsatShieldEnabled] = useState<boolean>(
    initialValues?.csat_shield_enabled ?? false
  );
  const [mockScoreBand, setMockScoreBand] = useState<MockScoreBand>(
    initialValues?.mock_score_band ?? 'not_taken'
  );
  const [consolidationDay, setConsolidationDay] = useState<ConsolidationDay>(
    initialValues?.consolidation_day ?? 0
  );

  const microThemesBySubject = useMemo(() => {
    const map = new Map<string, typeof CANONICAL_MICRO_THEMES>();
    for (const mt of CANONICAL_MICRO_THEMES) {
      const existing = map.get(mt.subjectSlug) ?? [];
      existing.push(mt);
      map.set(mt.subjectSlug, existing);
    }
    return map;
  }, []);

  const toggleCheckedSlug = (slug: string) => {
    setCheckedSlugs((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  const toggleFocusLeak = (key: string) => {
    setFocusLeaks((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      target_exam_date: targetDate,
      daily_hours: dailyHours,
      attempt_stage: attemptStage,
      subject_baselines: subjectBaselines,
      focus_leaks: focusLeaks,
      csat_shield_enabled: csatShieldEnabled,
      mock_score_band: mockScoreBand,
      consolidation_day: consolidationDay,
      checked_micro_theme_slugs: Array.from(checkedSlugs),
    });
  };

  return (
    <section className="mx-auto max-w-3xl">
      <div className="relative overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-[0_6px_28px_rgba(26,24,21,0.06)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#14532D] via-[#B45309] to-[#14532D] dark:from-[#34A876] dark:via-[#D99B43] dark:to-[#34A876]"
        />

        {/* Top Step Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED5C3] pb-4 dark:border-[#2E2A24]">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#14532D] dark:text-[#34A876]">
              <Sparkles className="h-3 w-3" />
              {isRecalibrating
                ? 'RECALIBRATE PRELIMS OS · 60 SECONDS'
                : '60-SECOND BASELINE CALIBRATION · 242 ATOMIC MICRO-THEMES'}
            </span>
            <h1 className="mt-1.5 font-serif text-2xl font-medium tracking-[-0.02em] text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl">
              {step === 1
                ? 'Lock your exam horizon & daily bandwidth'
                : step === 2
                  ? 'Honest baseline across all 7 GS-1 subjects'
                  : 'Pinpoint your -0.66 leaks & CSAT guardrail'}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold tabular-nums">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setStep(n as 1 | 2 | 3)}
                className={`flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                  step === n
                    ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                    : n < step
                      ? 'border-[#14532D]/35 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                      : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleFinalSubmit} className="mt-6 space-y-6">
          {/* STEP 1: Target Exam Date, Daily Hours (2/4/6), Attempt Stage */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="target-exam-date"
                  className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5C564C] dark:text-[#A39B8E]"
                >
                  <Calendar className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                  Target UPSC Prelims Date
                </label>
                <div className="mt-2 flex flex-wrap items-center gap-2.5">
                  <input
                    id="target-exam-date"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    required
                    className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3.5 py-2.5 font-mono text-sm font-semibold text-[#1A1815] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:focus:border-[#34A876]"
                  />
                  <button
                    type="button"
                    onClick={() => setTargetDate('2027-05-23')}
                    className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-medium transition ${
                      targetDate === '2027-05-23'
                        ? 'border-[#14532D] bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                        : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                    }`}
                  >
                    Prelims 2027 (May 23)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetDate('2028-05-28')}
                    className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-medium transition ${
                      targetDate === '2028-05-28'
                        ? 'border-[#14532D] bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                        : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                    }`}
                  >
                    Prelims 2028
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5C564C] dark:text-[#A39B8E]">
                  <Clock className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                  Realistic Daily Prelims Study Bandwidth
                </div>
                <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {HOURS_OPTIONS.map((opt) => {
                    const active = dailyHours === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDailyHours(opt.value)}
                        className={`rounded-xl border p-3.5 text-left transition ${
                          active
                            ? 'border-[#14532D] bg-[#14532D]/10 ring-1 ring-[#14532D]/30 dark:border-[#34A876] dark:bg-[#34A876]/15 dark:ring-[#34A876]/35'
                            : 'border-[#DED5C3] bg-[#F6F1E7] hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#141311]'
                        }`}
                      >
                        <div className="font-mono text-base font-bold text-[#1A1815] dark:text-[#F3EFE6]">
                          {opt.label}
                        </div>
                        <div className="mt-1 text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                          {opt.slots}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5C564C] dark:text-[#A39B8E]">
                  Current Attempt Stage
                </div>
                <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {STAGE_OPTIONS.map((opt) => {
                    const active = attemptStage === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setAttemptStage(opt.value)}
                        className={`rounded-xl border p-3.5 text-left transition ${
                          active
                            ? 'border-[#14532D] bg-[#14532D]/10 ring-1 ring-[#14532D]/30 dark:border-[#34A876] dark:bg-[#34A876]/15 dark:ring-[#34A876]/35'
                            : 'border-[#DED5C3] bg-[#F6F1E7] hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#141311]'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                          {opt.label}
                        </div>
                        <div className="mt-1 text-[11px] leading-snug text-[#5C564C] dark:text-[#A39B8E]">
                          {opt.detail}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5C564C] dark:text-[#A39B8E]">
                    Weekly Consolidation Day (Optional)
                  </span>
                  <span className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                    0 new static — lock weekly reading + Mistake Vault
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {CONSOLIDATION_DAY_OPTIONS.map((opt) => {
                    const active = consolidationDay === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setConsolidationDay(opt.value)}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                          active
                            ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                            : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: 7 GS-1 Subjects 1-Tap Status + Optional Micro-Theme Drawer */}
          {step === 2 && (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                Tap your honest preparation level for each GS-1 subject. Anything
                marked <strong>Revised 1×</strong> or <strong>Strong</strong>{' '}
                starts as <span className="font-mono">Self-Reported</span> until
                verified at ≥70% across 3+ PYQs.
              </p>

              <div className="space-y-2.5">
                {CANONICAL_SUBJECTS.map((subj) => {
                  const current = subjectBaselines[subj.slug] ?? 'basic_done';
                  const isDrawerOpen = expandedSubjectSlug === subj.slug;
                  const subjMts = microThemesBySubject.get(subj.slug) ?? [];
                  const checkedInSubject = subjMts.filter((m) =>
                    checkedSlugs.has(m.slug)
                  ).length;

                  return (
                    <div
                      key={subj.slug}
                      className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]"
                    >
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                              {subj.name}
                            </span>
                            <span className="font-mono text-[10px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                              {subj.tier1Count} Tier-1 · {subj.microThemeCount}{' '}
                              total
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSubjectSlug(
                                isDrawerOpen ? null : subj.slug
                              )
                            }
                            className="mt-1 inline-flex items-center gap-1 font-mono text-[10.5px] font-medium text-[#14532D] hover:underline dark:text-[#34A876]"
                          >
                            {isDrawerOpen ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                            Tick specific covered micro-themes (optional
                            {checkedInSubject > 0
                              ? ` · ${checkedInSubject} ticked`
                              : ''}
                            )
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
                          {BASELINE_OPTIONS.map((opt) => {
                            const active = current === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() =>
                                  setSubjectBaselines((prev) => ({
                                    ...prev,
                                    [subj.slug]: opt.value,
                                  }))
                                }
                                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                                  active
                                    ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                                    : 'border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]'
                                }`}
                              >
                                {opt.shortLabel}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {isDrawerOpen && (
                        <div className="mt-3 max-h-52 overflow-y-auto rounded-lg border border-[#DED5C3] bg-[#FBF8F1] p-2.5 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
                          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                            {subjMts.map((mt) => {
                              const checked = checkedSlugs.has(mt.slug);
                              return (
                                <button
                                  key={mt.slug}
                                  type="button"
                                  onClick={() => toggleCheckedSlug(mt.slug)}
                                  className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${
                                    checked
                                      ? 'border-[#14532D]/45 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/45 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                                      : 'border-[#DED5C3]/70 bg-[#F6F1E7]/60 text-[#1A1815] hover:border-[#14532D]/35 dark:border-[#2E2A24] dark:bg-[#141311]/70 dark:text-[#E5DFD3]'
                                  }`}
                                >
                                  <span className="truncate">{mt.name}</span>
                                  <span className="flex shrink-0 items-center gap-1 font-mono text-[9.5px] uppercase opacity-75">
                                    {mt.priority_tier === 'high' ? 'T1' : mt.priority_tier === 'medium' ? 'T2' : 'T3'}
                                    {checked && <Check className="h-3 w-3" />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: Mock Score Band, Focus Leaks & CSAT Shield Toggle */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5C564C] dark:text-[#A39B8E]">
                    Current GS-1 Mock Score Band (Optional)
                  </span>
                  <span className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                    Calibrates static vs -0.66 leak surgery vs Tier-2 boosters
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {MOCK_SCORE_BAND_OPTIONS.map((opt) => {
                    const active = mockScoreBand === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setMockScoreBand(opt.value)}
                        title={opt.hint}
                        className={`rounded-xl border px-3.5 py-2 font-mono text-xs font-semibold transition ${
                          active
                            ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                            : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5C564C] dark:text-[#A39B8E]">
                  Primary Exam-Hall Leaks To Plug (Select all that apply)
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {FOCUS_LEAK_OPTIONS.map((opt) => {
                    const active = focusLeaks.includes(opt.key);
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => toggleFocusLeak(opt.key)}
                        className={`flex items-start justify-between gap-2 rounded-xl border p-3.5 text-left transition ${
                          active
                            ? 'border-[#14532D] bg-[#14532D]/10 dark:border-[#34A876] dark:bg-[#34A876]/15'
                            : 'border-[#DED5C3] bg-[#F6F1E7] hover:border-[#14532D]/35 dark:border-[#2E2A24] dark:bg-[#141311]'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                            {opt.label}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                            {opt.hint}
                          </div>
                        </div>
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            active
                              ? 'border-[#14532D] bg-[#14532D] text-white dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                              : 'border-[#DED5C3] dark:border-[#3A352D]'
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CSAT Shield Guardrail Toggle */}
              <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-4 dark:border-[#2E2A24] dark:bg-[#141311]">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                      <ShieldCheck className="h-4 w-4 text-[#14532D] dark:text-[#34A876]" />
                      Enable Daily 15-Min CSAT Shield (Slot D)
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                      Adds a crisp 15-minute daily CSAT safety block (RC +
                      Quant/Reasoning) to defend the 66.67/200 qualifying floor
                      without bloating your GS-1 queue.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={csatShieldEnabled}
                    onClick={() => setCsatShieldEnabled((prev) => !prev)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                      csatShieldEnabled
                        ? 'bg-[#14532D] dark:bg-[#34A876]'
                        : 'bg-[#DED5C3] dark:bg-[#2E2A24]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                        csatShieldEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 px-3.5 py-2.5 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
              {errorMsg}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DED5C3] pt-4 dark:border-[#2E2A24]">
            <div className="flex items-center gap-2">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-4 py-2.5 text-xs font-semibold text-[#1A1815] transition hover:bg-[#EDE6D6] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
              ) : onCancel ? (
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-4 py-2.5 text-xs font-semibold text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]"
                >
                  Cancel
                </button>
              ) : (
                <span className="font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                  Step {step} of 3
                </span>
              )}
            </div>

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1815] px-5 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2]"
              >
                Continue
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#14532D] px-6 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] disabled:opacity-55 dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B]"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isRecalibrating
                  ? 'Update Prelims Command Center'
                  : 'Generate My Daily Queue'}
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
