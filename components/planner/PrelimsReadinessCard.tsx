'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Info,
  Lock,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  CUTOFF_CATEGORY_LIST,
  type CutoffCategory,
  type PrelimsReadinessReport,
  type SubjectProjectionStatus,
} from '@/lib/readinessEngine';

export interface PrelimsReadinessCardProps {
  report: PrelimsReadinessReport;
  cutoffCategory: CutoffCategory;
  onCutoffCategoryChange: (cat: CutoffCategory) => void;
  lang: 'en' | 'hi';
}

function EditorialArcGauge({
  pct,
  locked = false,
  tone,
  label,
}: {
  pct: number;
  locked?: boolean;
  tone: 'forest' | 'amber' | 'slate';
  label: string;
}) {
  const safePct = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0));
  const radius = 34;
  const circumference = Math.PI * radius; // Semi-circle arc length
  const dashOffset = circumference * (1 - safePct / 100);

  const strokeClass = locked
    ? 'stroke-[#9A9183] dark:stroke-[#5C564C]'
    : tone === 'forest'
      ? 'stroke-[#14532D] dark:stroke-[#34A876]'
      : tone === 'amber'
        ? 'stroke-[#B45309] dark:stroke-[#D99B43]'
        : 'stroke-[#1A1815] dark:stroke-[#F3EFE6]';

  return (
    <div
      className="relative flex h-[54px] w-[88px] shrink-0 items-end justify-center"
      aria-label={label}
    >
      <svg
        viewBox="0 0 84 48"
        className="h-full w-full overflow-visible"
        role="img"
        aria-hidden="true"
      >
        <path
          d="M 8 42 A 34 34 0 0 1 76 42"
          fill="none"
          strokeWidth="5.5"
          strokeLinecap="round"
          className="stroke-[#E6DEC9] dark:stroke-[#2A2621]"
        />
        <path
          d="M 8 42 A 34 34 0 0 1 76 42"
          fill="none"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={`transition-all duration-500 ease-out ${strokeClass}`}
        />
      </svg>
      <span className="metric-num absolute bottom-0 font-mono text-base font-bold tracking-tight text-[#1A1815] dark:text-[#F3EFE6]">
        {locked ? '—' : `${Math.round(safePct)}%`}
      </span>
    </div>
  );
}

function getSubjectStatusBadge(
  status: SubjectProjectionStatus,
  isHi: boolean
): { label: string; className: string } {
  switch (status) {
    case 'STRONG':
      return {
        label: isHi ? 'मज़बूत' : 'Strong',
        className:
          'border-[#14532D]/30 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]',
      };
    case 'ON_TRACK':
      return {
        label: isHi ? 'सही दिशा' : 'On Track',
        className:
          'border-emerald-700/25 bg-emerald-700/[0.08] text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-400/12 dark:text-emerald-200',
      };
    case 'NEEDS_WORK':
      return {
        label: isHi ? 'सुधार आवश्यक' : 'Needs Work',
        className:
          'border-[#B91C1C]/30 bg-[#B91C1C]/10 text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]',
      };
    case 'LOW_SAMPLE':
      return {
        label: isHi ? 'कम नमूना' : 'Low Sample',
        className:
          'border-[#B45309]/30 bg-[#B45309]/10 text-[#92400E] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#F3D19B]',
      };
    case 'UNTOUCHED':
    default:
      return {
        label: isHi ? 'बेसलाइन' : 'Baseline',
        className:
          'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]',
      };
  }
}

export default function PrelimsReadinessCard({
  report,
  cutoffCategory,
  onCutoffCategoryChange,
  lang,
}: PrelimsReadinessCardProps) {
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';
  const headingFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';

  const [breakdownOpen, setBreakdownOpen] = useState(false);

  const isLocked = report.calibrationStatus === 'LOCKED';
  const isEarly = report.calibrationStatus === 'EARLY_ESTIMATE';
  const remainingToUnlock = Math.max(
    0,
    report.calibrationProgress.target - report.calibrationProgress.solved
  );
  const calibrationPct = Math.min(
    100,
    Math.round(
      (report.calibrationProgress.solved /
        Math.max(1, report.calibrationProgress.target)) *
        100
    )
  );

  const untouchedCount = report.subjectProjections.filter(
    (s) => s.status === 'UNTOUCHED'
  ).length;

  const probTone: 'forest' | 'amber' | 'slate' =
    isLocked || report.passProbabilityPct === null
      ? 'slate'
      : report.passProbabilityPct >= 55
        ? 'forest'
        : 'amber';

  const readyTone: 'forest' | 'amber' | 'slate' =
    report.prelimsReadyPct >= 55
      ? 'forest'
      : report.prelimsReadyPct >= 25
        ? 'amber'
        : 'slate';

  const scoreDelta = report.effectiveProjectedScore - report.cutoffTargetMarks;

  return (
    <section
      aria-label={
        isHi
          ? 'प्रीलिम्स तैयारी और पास प्रोबेबिलिटी'
          : 'Prelims Readiness and Pass Probability'
      }
      className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-4 shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-5"
    >
      {/* 1. Header Row: Title + Stage Switcher + Cutoff Category Pills */}
      <div className="flex flex-col gap-3 border-b border-[#DED5C3]/80 pb-3.5 dark:border-[#2E2A24]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h2
              className={`text-lg text-[#1A1815] dark:text-[#F3EFE6] sm:text-xl ${headingFont}`}
            >
              {isHi
                ? 'प्रीलिम्स तैयारी और पास प्रोबेबिलिटी'
                : 'Prelims Readiness & Pass Probability'}
            </h2>
          </div>

          {/* Stage Pill Switcher */}
          <div
            className="inline-flex items-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] p-0.5 dark:border-[#2E2A24] dark:bg-[#141311]"
            role="tablist"
            aria-label={isHi ? 'परीक्षा चरण' : 'Exam stage'}
          >
            <span
              role="tab"
              aria-selected={true}
              className="rounded-md bg-[#1A1815] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#FBF8F1] dark:bg-[#F3EFE6] dark:text-[#141311]"
            >
              {isHi ? 'प्रीलिम्स GS-1' : 'Prelims GS-1'}
            </span>
            <button
              type="button"
              disabled
              role="tab"
              aria-selected={false}
              title={
                isHi
                  ? 'मेन्स GS 1–4 ट्रैकर जल्द आ रहा है'
                  : 'Mains GS 1–4 tracker coming next'
              }
              className="cursor-not-allowed rounded-md px-2.5 py-1 font-mono text-[10.5px] font-medium text-[#8B8376] opacity-75 dark:text-[#787166]"
            >
              {isHi ? 'मेन्स तैयारी · जल्द' : 'Mains Ready · Soon'}
            </button>
          </div>
        </div>

        {/* Cutoff Category Selector Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              {isHi ? 'कट-ऑफ लक्ष्य:' : 'Cutoff Target:'}
            </span>
            <div className="inline-flex flex-wrap items-center gap-1">
              {CUTOFF_CATEGORY_LIST.map((cat) => {
                const active = cutoffCategory === cat.key;
                const pillLabel =
                  cat.key === 'GEN'
                    ? 'Gen 98'
                    : cat.key === 'OBC_EWS'
                      ? 'OBC/EWS 92'
                      : cat.key === 'SC'
                        ? 'SC 82'
                        : 'ST 76';
                return (
                  <button
                    key={cat.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onCutoffCategoryChange(cat.key)}
                    className={`metric-num rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-semibold transition ${
                      active
                        ? 'border-[#1A1815] bg-[#1A1815] text-[#FBF8F1] dark:border-[#F3EFE6] dark:bg-[#F3EFE6] dark:text-[#141311]'
                        : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#1A1815]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                    }`}
                  >
                    {pillLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <span className="metric-num font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
            {isHi
              ? `${report.uniqueQsSolved} अद्वितीय GS-1 प्रश्न हल`
              : `${report.uniqueQsSolved} unique GS-1 Qs solved`}
          </span>
        </div>
      </div>

      {/* 2. Two Side-by-Side Hero Metrics */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Left: Prelims Ready % (0-100%, Always Live from Day 1) */}
        <div className="flex items-center gap-4 rounded-xl border border-[#DED5C3]/90 bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]">
          <EditorialArcGauge
            pct={report.prelimsReadyPct}
            tone={readyTone}
            label={`Prelims Ready ${report.prelimsReadyPct}%`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.11em] text-[#5C564C] dark:text-[#A39B8E]">
                {isHi ? 'प्रीलिम्स तैयारी' : 'Prelims Ready'}
              </span>
              <span className="rounded border border-[#14532D]/25 bg-[#14532D]/10 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                {isHi ? 'दिन 1 से लाइव' : 'Live'}
              </span>
            </div>
            <div className="metric-num mt-1 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-[#1A1815] dark:text-[#F3EFE6]">
                {report.prelimsReadyPct}%
              </span>
              <span className="font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                / 100%
              </span>
            </div>
            <p
              className={`metric-num mt-1 text-[11.5px] text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
            >
              {isHi
                ? `${report.freshnessBreakdown.practicedCount}/${report.freshnessBreakdown.totalCatalogThemes} थीम्स सक्रिय · ${report.freshnessBreakdown.redCount} रेड बकाया`
                : `${report.freshnessBreakdown.practicedCount}/${report.freshnessBreakdown.totalCatalogThemes} themes active · ${report.freshnessBreakdown.redCount} Red due`}
            </p>
          </div>
        </div>

        {/* Right: Prelims Pass Probability % (Max 92%) */}
        <div className="flex items-center gap-4 rounded-xl border border-[#DED5C3]/90 bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]">
          <EditorialArcGauge
            pct={isLocked ? calibrationPct : (report.passProbabilityPct ?? 0)}
            locked={isLocked}
            tone={probTone}
            label={
              isLocked
                ? `Calibrating ${report.calibrationProgress.solved} of ${report.calibrationProgress.target} questions`
                : `Prelims Pass Probability ${report.passProbabilityPct ?? 0}%`
            }
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.11em] text-[#5C564C] dark:text-[#A39B8E]">
                {isHi ? 'प्रीलिम्स पास प्रोबेबिलिटी' : 'Prelims Pass Probability'}
              </span>
              {isLocked ? (
                <span className="inline-flex items-center gap-1 rounded border border-[#DED5C3] bg-[#FBF8F1] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]">
                  <Lock className="h-2.5 w-2.5" />
                  {isHi ? 'कैलिब्रेटिंग' : 'Calibrating'}
                </span>
              ) : isEarly ? (
                <span className="rounded border border-[#B45309]/35 bg-[#B45309]/10 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#92400E] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#F3D19B]">
                  {isHi ? 'प्रारंभिक अनुमान' : 'Early Estimate'}
                </span>
              ) : (
                <span className="rounded border border-[#14532D]/30 bg-[#14532D]/10 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                  {isHi ? 'कैलिब्रेटेड' : 'Calibrated'}
                </span>
              )}
            </div>

            {isLocked ? (
              <div className="mt-1.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2 font-mono text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                  <span className="metric-num">
                    {isHi
                      ? `कैलिब्रेटिंग · ${report.calibrationProgress.solved} / ${report.calibrationProgress.target} प्रश्न`
                      : `Calibrating · ${report.calibrationProgress.solved} / ${report.calibrationProgress.target} Qs`}
                  </span>
                  <span className="metric-num text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
                    {calibrationPct}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6DEC9] dark:bg-[#2A2621]">
                  <div
                    className="h-full rounded-full bg-[#1A1815] transition-all duration-300 dark:bg-[#F3EFE6]"
                    style={{ width: `${calibrationPct}%` }}
                  />
                </div>
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#14532D] hover:underline dark:text-[#6EE7B7]"
                >
                  <span>
                    {isHi
                      ? `अनलॉक करने के लिए ${remainingToUnlock} प्रश्न हल करें`
                      : `Solve ${remainingToUnlock} Qs to unlock`}
                  </span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ) : (
              <>
                <div className="metric-num mt-1 flex flex-wrap items-baseline gap-2">
                  <span className="font-mono text-2xl font-bold text-[#1A1815] dark:text-[#F3EFE6]">
                    {report.passProbabilityPct}%
                  </span>
                  <span className="font-mono text-[11.5px] font-semibold text-[#1A1815] dark:text-[#E5DFD3]">
                    {report.effectiveProjectedScore.toFixed(1)} / 200
                  </span>
                  <span
                    className={`font-mono text-[10.5px] ${
                      scoreDelta >= 0
                        ? 'text-[#14532D] dark:text-[#6EE7B7]'
                        : 'text-[#B45309] dark:text-[#F3D19B]'
                    }`}
                  >
                    {isHi
                      ? `बनाम ${report.cutoffTargetMarks} लक्ष्य`
                      : `vs ${report.cutoffTargetMarks} target`}
                  </span>
                </div>

                {/* Haircuts / Baseline Assumption Note */}
                {(report.haircuts.totalHaircutMarks > 0 ||
                  untouchedCount > 0) && (
                  <p className="metric-num mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10.5px] text-[#92400E] dark:text-[#F3D19B]">
                    {report.haircuts.timedHaircutMarks > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <ShieldAlert className="h-3 w-3 shrink-0" />
                        {isHi
                          ? `-${report.haircuts.timedHaircutMarks.toFixed(1)} बिना-टाइमर कटौती`
                          : `-${report.haircuts.timedHaircutMarks.toFixed(1)} untimed bias`}
                      </span>
                    )}
                    {report.haircuts.volatilityHaircutMarks > 0 && (
                      <span>
                        {isHi
                          ? `-${report.haircuts.volatilityHaircutMarks.toFixed(1)} लीक अस्थिरता`
                          : `-${report.haircuts.volatilityHaircutMarks.toFixed(1)} leak volatility`}
                      </span>
                    )}
                    {untouchedCount > 0 && (
                      <span className="text-[#5C564C] dark:text-[#A39B8E]">
                        {isHi
                          ? `${untouchedCount} विषयों में बेसलाइन अनुमानित`
                          : `${untouchedCount} ${untouchedCount === 1 ? 'subject' : 'subjects'} baseline assumed`}
                      </span>
                    )}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* 3. Expandable Breakdown Drawer (Collapsed by Default) */}
      <div className="mt-3.5 border-t border-[#DED5C3]/80 pt-3 dark:border-[#2E2A24]">
        <button
          type="button"
          aria-expanded={breakdownOpen}
          onClick={() => setBreakdownOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#1A1815] transition hover:text-[#14532D] dark:text-[#E5DFD3] dark:hover:text-[#6EE7B7]"
        >
          <span>
            {isHi
              ? '4-स्तंभ और 6-विषय GS-1 विवरण देखें'
              : 'View 4-Pillar & 6-Subject Breakdown'}
          </span>
          {breakdownOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {breakdownOpen && (
          <div className="animate-disclosure-in mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* 4 Pillars of Readiness */}
            <div className="space-y-2.5 rounded-xl border border-[#DED5C3]/80 bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                  {isHi ? 'तैयारी के 4 स्तंभ (100%)' : '4 Pillars of Readiness (100%)'}
                </h3>
                <span className="metric-num font-mono text-[10.5px] font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                  {report.prelimsReadyPct}%
                </span>
              </div>

              <div className="space-y-2.5">
                {report.pillars.map((pillar) => (
                  <div key={pillar.key} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span
                        className={`font-medium text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                      >
                        {isHi ? pillar.label_hi : pillar.label_en}{' '}
                        <span className="metric-num font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                          ({pillar.maxWeight}%)
                        </span>
                      </span>
                      <span className="metric-num shrink-0 font-mono text-[11px] font-bold text-[#1A1815] dark:text-[#F3EFE6]">
                        {pillar.score.toFixed(1)} / {pillar.maxWeight}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6DEC9] dark:bg-[#2A2621]">
                      <div
                        className="h-full rounded-full bg-[#14532D] transition-all duration-300 dark:bg-[#34A876]"
                        style={{ width: `${pillar.pct}%` }}
                      />
                    </div>
                    <p
                      className={`metric-num text-[10.5px] text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
                    >
                      {isHi ? pillar.detail_hi : pillar.detail_en}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 6-Subject GS-1 Projection Table */}
            <div className="space-y-2.5 rounded-xl border border-[#DED5C3]/80 bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                  {isHi
                    ? '6-विषय GS-1 अनुमानित स्कोर (200 अंक)'
                    : '6-Subject GS-1 Projection (200 Marks)'}
                </h3>
                <span className="metric-num font-mono text-[10.5px] font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                  {report.rawProjectedScore.toFixed(1)}
                  {report.haircuts.totalHaircutMarks > 0
                    ? ` − ${report.haircuts.totalHaircutMarks.toFixed(1)} = ${report.effectiveProjectedScore.toFixed(1)}`
                    : ''}{' '}
                  / 200
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#DED5C3] font-mono text-[9.5px] uppercase tracking-wider text-[#5C564C] dark:border-[#2E2A24] dark:text-[#A39B8E]">
                      <th className="py-1.5 pr-2 font-semibold">
                        {isHi ? 'विषय (भार)' : 'Subject (Wt)'}
                      </th>
                      <th className="px-2 py-1.5 text-right font-semibold">
                        {isHi ? 'हल' : 'Solved'}
                      </th>
                      <th className="px-2 py-1.5 text-right font-semibold">
                        {isHi ? 'शुद्ध/प्र' : 'Net/Q'}
                      </th>
                      <th className="px-2 py-1.5 text-right font-semibold">
                        {isHi ? 'अंक' : 'Marks'}
                      </th>
                      <th className="py-1.5 pl-2 text-right font-semibold">
                        {isHi ? 'स्थिति' : 'State'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DED5C3]/60 dark:divide-[#2E2A24]/70">
                    {report.subjectProjections.map((subj) => {
                      const badge = getSubjectStatusBadge(subj.status, isHi);
                      return (
                        <tr key={subj.bucket} className="text-[11.5px]">
                          <td className="py-1.5 pr-2">
                            <span
                              className={`font-medium text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                            >
                              {isHi ? subj.label_hi : subj.label_en}
                            </span>{' '}
                            <span className="metric-num font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                              {subj.weightQs}Q
                            </span>
                          </td>
                          <td className="metric-num px-2 py-1.5 text-right font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                            {subj.attempted}
                          </td>
                          <td className="metric-num px-2 py-1.5 text-right font-mono text-[11px] text-[#1A1815] dark:text-[#E5DFD3]">
                            {subj.smoothedNetPerQ.toFixed(2)}
                          </td>
                          <td className="metric-num px-2 py-1.5 text-right font-mono text-[11px] font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                            {subj.projectedMarks.toFixed(1)}
                          </td>
                          <td className="py-1.5 pl-2 text-right">
                            <span
                              className={`inline-block rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {(report.haircuts.timedHaircutReason_en ||
                report.haircuts.volatilityHaircutReason_en) && (
                <div className="space-y-1 rounded-lg border border-[#B45309]/25 bg-[#B45309]/[0.06] px-2.5 py-2 text-[10.5px] text-[#92400E] dark:border-[#D99B43]/30 dark:bg-[#D99B43]/10 dark:text-[#F3D19B]">
                  {report.haircuts.timedHaircutReason_en && (
                    <div className="flex items-start gap-1.5">
                      <Info className="mt-0.5 h-3 w-3 shrink-0" />
                      <span className={langFont}>
                        {isHi
                          ? report.haircuts.timedHaircutReason_hi
                          : report.haircuts.timedHaircutReason_en}
                      </span>
                    </div>
                  )}
                  {report.haircuts.volatilityHaircutReason_en && (
                    <div className="flex items-start gap-1.5">
                      <Info className="mt-0.5 h-3 w-3 shrink-0" />
                      <span className={langFont}>
                        {isHi
                          ? report.haircuts.volatilityHaircutReason_hi
                          : report.haircuts.volatilityHaircutReason_en}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4. "What Moves This Number Next" Action Strip */}
      {report.nextActions.length > 0 && (
        <div className="mt-3.5 border-t border-[#DED5C3]/80 pt-3 dark:border-[#2E2A24]">
          <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
            <Sparkles className="h-3 w-3 text-[#14532D] dark:text-[#34A876]" />
            <span>
              {isHi
                ? 'अगला क्या इस स्कोर को बढ़ाएगा'
                : 'What Moves This Number Next'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {report.nextActions.map((action) => {
              const isAmber =
                action.type === 'TIMED_TEST' ||
                action.type === 'MISTAKE_LEAK' ||
                action.type === 'RED_DECAY';
              return (
                <Link
                  key={action.id}
                  href={action.href}
                  className="group flex flex-col justify-between gap-2 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2.5 transition hover:border-[#14532D]/50 hover:bg-[#FBF8F1] dark:border-[#2E2A24] dark:bg-[#141311] dark:hover:border-[#34A876]/50 dark:hover:bg-[#1A1815]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-xs font-medium text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                    >
                      {isHi ? action.title_hi : action.title_en}
                    </span>
                    <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5C564C] transition-transform group-hover:translate-x-0.5 group-hover:text-[#14532D] dark:text-[#A39B8E] dark:group-hover:text-[#6EE7B7]" />
                  </div>
                  <div>
                    <span
                      className={`metric-num inline-block rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        isAmber
                          ? 'border-[#B45309]/30 bg-[#B45309]/10 text-[#92400E] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#F3D19B]'
                          : 'border-[#14532D]/30 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                      }`}
                    >
                      {isHi ? action.impact_hi : action.impact_en}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Editorial Footnote */}
      <p
        className={`mt-3 font-mono text-[10px] text-[#7A7265] dark:text-[#8E8679] ${langFont}`}
      >
        {isHi
          ? 'केवल GS-1 अनुमान · CSAT (33% क्वालिफाइंग) अलग से ट्रैक किया जाता है · पास प्रोबेबिलिटी अधिकतम 92% पर सीमित है।'
          : 'GS-1 Projection only · CSAT (33% qualifying) tracked separately · Pass Probability capped at 92%.'}
      </p>
    </section>
  );
}
