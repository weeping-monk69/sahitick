'use client';

import React from 'react';
import {
  AlertTriangle,
  Flame,
  Loader2,
  Scale,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { LeakDetectorMetrics } from '@/lib/mistakeVaultEngine';

interface LeakDetectorPanelProps {
  metrics: LeakDetectorMetrics;
  dueCount: number;
  fixedCount: number;
  activeCount: number;
  launchingFixLeaks: boolean;
  fixLeaksError: string | null;
  onLaunchFixMyLeaks: () => void;
}

export default function LeakDetectorPanel({
  metrics,
  dueCount,
  fixedCount,
  activeCount,
  launchingFixLeaks,
  fixLeaksError,
  onLaunchFixMyLeaks,
}: LeakDetectorPanelProps) {
  const hasTelemetry = metrics.questionsAttempted > 0;
  const whatIf = metrics.whatIfScore;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#B91C1C] via-[#B45309] to-[#14532D] dark:from-[#E06C65] dark:via-[#D99B43] dark:to-[#34A876]"
      />

      {/* Top Row: Heading + 1-Click Fix-My-Leaks Drill CTA */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#B91C1C]/30 bg-[#B91C1C]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
            <Flame className="h-3 w-3" />
            -0.66 LEAK DETECTOR &amp; SPACED RECALL ({dueCount} DUE ·{' '}
            {activeCount} ACTIVE · {fixedCount} FIXED)
          </div>
          <h2 className="mt-2 font-serif text-xl font-medium tracking-[-0.02em] text-[#1A1815] dark:text-[#F3EFE6] sm:text-2xl">
            Where Your Prelims Marks Actually Bleed
          </h2>
        </div>

        <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
          <button
            type="button"
            disabled={launchingFixLeaks}
            onClick={onLaunchFixMyLeaks}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#14532D] px-5 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.98] disabled:opacity-60 dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B]"
          >
            {launchingFixLeaks ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            <span>
              {launchingFixLeaks
                ? 'Assembling Targeted Drill…'
                : 'Fix-My-Leaks Drill (10–15 Qs)'}
            </span>
          </button>
          <span className="font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
            Pulls due Vault cards + weakest atomic micro-themes
          </span>
        </div>
      </div>

      {fixLeaksError && (
        <div className="mt-3 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 px-3.5 py-2 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
          {fixLeaksError}
        </div>
      )}

      {/* 4 Crisp Diagnostic Metric Tiles + What-If Score */}
      {hasTelemetry ? (
        <>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Tile 1: Total -0.66 Marks Lost */}
            <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                Total -0.66 Bleed
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#B91C1C] tabular-nums dark:text-[#F2ABA6]">
                -{metrics.totalNegativeMarksLost.toFixed(2)}
              </div>
              <div className="mt-0.5 font-mono text-[10.5px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                {metrics.totalWrong} wrong across {metrics.questionsAttempted}{' '}
                attempts
              </div>
            </div>

            {/* Tile 2: 50-50 Hit Rate & Actual EV */}
            <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]">
              <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                <span>50-50 Hit Rate &amp; EV</span>
                <Scale className="h-3 w-3 text-[#B45309] dark:text-[#D99B43]" />
              </div>
              <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                <span className="text-2xl font-bold text-[#1A1815] dark:text-[#F3EFE6]">
                  {metrics.fiftyFifty.attempted > 0
                    ? `${metrics.fiftyFifty.hitRatePct.toFixed(0)}%`
                    : '—'}
                </span>
                {metrics.fiftyFifty.attempted > 0 && (
                  <span
                    className={`text-xs font-bold ${
                      metrics.fiftyFifty.actualEvPerQuestion >= 0
                        ? 'text-[#14532D] dark:text-[#6EE7B7]'
                        : 'text-[#B91C1C] dark:text-[#F2ABA6]'
                    }`}
                  >
                    EV {metrics.fiftyFifty.actualEvPerQuestion >= 0 ? '+' : ''}
                    {metrics.fiftyFifty.actualEvPerQuestion.toFixed(2)}/Q
                  </span>
                )}
              </div>
              <div className="mt-0.5 font-mono text-[10.5px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                {metrics.fiftyFifty.attempted > 0
                  ? `${metrics.fiftyFifty.correct}W / ${metrics.fiftyFifty.wrong}L (Net ${metrics.fiftyFifty.netMarks >= 0 ? '+' : ''}${metrics.fiftyFifty.netMarks})`
                  : 'Eliminate 2 options to track EV'}
              </div>
            </div>

            {/* Tile 3: Blind-Guess Drag & Switch Regret */}
            <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]">
              <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                <span>Blind-Guess Drag</span>
                <AlertTriangle className="h-3 w-3 text-[#B45309] dark:text-[#D99B43]" />
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#B45309] tabular-nums dark:text-[#D99B43]">
                -{metrics.blindGuess.marksLost.toFixed(2)}
              </div>
              <div className="mt-0.5 font-mono text-[10.5px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                {metrics.blindGuess.wrong} blind miss
                {metrics.blindGuess.wrong === 1 ? '' : 'es'} ·{' '}
                {metrics.optionSwitchRegret.count} R→W flip
                {metrics.optionSwitchRegret.count === 1 ? '' : 's'}
              </div>
            </div>

            {/* Tile 4: What-If Score Delta Card */}
            <div className="rounded-xl border border-[#14532D]/35 bg-[#14532D]/[0.07] p-3.5 dark:border-[#34A876]/35 dark:bg-[#34A876]/12">
              <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
                <span>What-If Score</span>
                <TrendingUp className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                <span className="text-lg font-semibold text-[#5C564C] dark:text-[#A39B8E]">
                  {whatIf.currentNetAvg.toFixed(1)}
                </span>
                <span className="text-xs text-[#5C564C] dark:text-[#A39B8E]">
                  →
                </span>
                <span className="text-2xl font-bold text-[#14532D] dark:text-[#6EE7B7]">
                  {whatIf.whatIfNetAvg.toFixed(1)}
                </span>
              </div>
              <div className="mt-0.5 font-mono text-[10.5px] font-semibold text-[#14532D] tabular-nums dark:text-[#6EE7B7]">
                {whatIf.deltaPerAttempt > 0
                  ? `+${whatIf.deltaPerAttempt.toFixed(2)} / test without blind & trap leaks`
                  : 'Clean discipline — minimal avoidable drag'}
              </div>
            </div>
          </div>

          {/* Top Recurring Trap Keywords & Signal Tags */}
          {metrics.topRecurringTraps.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#DED5C3] pt-3.5 dark:border-[#2E2A24]">
              <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                <Sparkles className="h-3 w-3 text-[#B45309] dark:text-[#D99B43]" />
                Top Recurring Traps:
              </span>
              {metrics.topRecurringTraps.map((trap) => (
                <span
                  key={`${trap.kind}:${trap.label}`}
                  className="inline-flex items-center gap-1 rounded-md border border-[#B45309]/30 bg-[#B45309]/[0.08] px-2 py-0.5 font-mono text-[10.5px] text-[#92400E] tabular-nums dark:border-[#D99B43]/35 dark:bg-[#D99B43]/12 dark:text-[#F3D19B]"
                >
                  <span className="font-semibold">{trap.label}</span>
                  <span className="opacity-75">
                    ({trap.wrongCount}× · -{trap.marksLost.toFixed(2)})
                  </span>
                </span>
              ))}
            </div>
          )}
        </>
      ) : (
        <p className="mt-3 text-xs text-[#5C564C] dark:text-[#A39B8E]">
          Complete any full mock or `/explore` micro-theme drill to populate
          your real `-0.66` bleed, 50-50 Expected Value, and What-If Score
          analytics.
        </p>
      )}
    </section>
  );
}
