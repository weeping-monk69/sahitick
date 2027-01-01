'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Loader2,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  DailyLogOutcome,
  DailyPlannerLog,
  DailySlotItem,
  EnergyMode,
  TodayOverride,
} from '@/lib/plannerEngine';

interface TodayQueueSectionProps {
  items: DailySlotItem[];
  activeEnergyMode: EnergyMode;
  todayOverride: TodayOverride | null;
  todayBudgetMinutes: number;
  todayPlannedMinutes: number;
  isConsolidationDay: boolean;
  todayLog: DailyPlannerLog | null;
  togglingSlotId: string | null;
  flaggingSlug?: string | null;
  switchingEnergy: boolean;
  closingDayOutcome: DailyLogOutcome | null;
  onToggleSlotDone: (slot: DailySlotItem, done: boolean) => void;
  onFlagRecall?: (microThemeSlug: string) => void;
  onSelectEnergy: (mode: EnergyMode) => void;
  onResetOverride: () => void;
  onCloseDay: (outcome: 'done' | 'partial' | 'skipped') => void;
}

const ENERGY_PILLS: Array<{ mode: EnergyMode; label: string }> = [
  { mode: 'light', label: 'Light (1–2h)' },
  { mode: 'normal', label: 'Normal' },
  { mode: 'deep', label: 'Deep (6h+)' },
  { mode: 'revision_only', label: 'Revision Only' },
];

function formatMinutesCompact(mins: number): string {
  const safe = Math.max(0, Math.round(mins));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function getSlotIcon(slotType: DailySlotItem['slot_type']) {
  switch (slotType) {
    case 'monday_autopsy':
    case 'false_confidence_fix':
    case 'mistake_recall':
      return AlertTriangle;
    case 'revision_lock':
      return RotateCw;
    case 'mapping_anchor':
      return Compass;
    case 'csat_shield':
      return ShieldCheck;
    case 'consolidation_review':
      return CalendarCheck2;
    case 'core_static_pyq':
    default:
      return Target;
  }
}

export default function TodayQueueSection({
  items,
  activeEnergyMode,
  todayOverride,
  todayBudgetMinutes,
  todayPlannedMinutes,
  isConsolidationDay,
  todayLog,
  togglingSlotId,
  flaggingSlug = null,
  switchingEnergy,
  closingDayOutcome,
  onToggleSlotDone,
  onFlagRecall,
  onSelectEnergy,
  onResetOverride,
  onCloseDay,
}: TodayQueueSectionProps) {
  const [editingClosure, setEditingClosure] = useState(false);
  const [expandedHow, setExpandedHow] = useState<Record<string, boolean>>({});

  const confirmedLog =
    todayLog && todayLog.outcome !== 'in_progress' && !editingClosure
      ? todayLog
      : null;

  const hasActiveEnergyOverride = Boolean(
    todayOverride &&
      (todayOverride.energy_mode !== undefined ||
        todayOverride.hours_override !== undefined ||
        (todayOverride.focus_subjects &&
          todayOverride.focus_subjects.length > 0) ||
        (todayOverride.avoid_subjects &&
          todayOverride.avoid_subjects.length > 0) ||
        Boolean(todayOverride.mentor_note))
  );

  const totalSlots = items.length;
  const completedSlots =
    todayLog?.outcome === 'done'
      ? totalSlots
      : items.filter((it) => Boolean(it.completed || it.alreadyStudiedToday))
          .length;
  const completionPct =
    totalSlots > 0 ? Math.round((completedSlots / totalSlots) * 100) : 0;

  const toggleHow = (id: string) => {
    setExpandedHow((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section aria-label="Today's UPSC Prelims Queue" className="space-y-3">
      {/* Slim Energy Pill Row + Time Budget + Smooth Daily Progress Bar */}
      <div className="rounded-xl border border-stone-200/80 bg-[#FBF8F1] px-3 py-2.5 dark:border-zinc-800/80 dark:bg-[#1D1B18]">
        <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
            Energy:
          </span>
          {ENERGY_PILLS.map((pill) => {
            const active = activeEnergyMode === pill.mode;
            return (
              <button
                key={pill.mode}
                type="button"
                disabled={switchingEnergy}
                onClick={() => onSelectEnergy(pill.mode)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition disabled:opacity-60 ${
                  active
                    ? 'bg-[#14532D] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]'
                    : 'border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
          {isConsolidationDay && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#14532D]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
              <CalendarCheck2 className="h-3 w-3" />
              Consolidation
            </span>
          )}
          {activeEnergyMode === 'warmup' && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#B45309]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#92400E] dark:bg-[#D99B43]/15 dark:text-[#F3D19B]">
              <Sparkles className="h-3 w-3" />
              Warm-Up
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {switchingEnergy && (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#14532D] dark:text-[#34A876]" />
          )}
          <span className="metric-num inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#5C564C] dark:text-[#A39B8E]">
            <Clock className="h-3 w-3 text-[#14532D] dark:text-[#34A876]" />
            {formatMinutesCompact(todayPlannedMinutes)} /{' '}
            {formatMinutesCompact(todayBudgetMinutes)}
          </span>
          {hasActiveEnergyOverride && (
            <button
              type="button"
              disabled={switchingEnergy}
              onClick={onResetOverride}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5C564C] transition hover:text-[#1A1815] disabled:opacity-55 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Reset
            </button>
          )}
        </div>
        </div>

        {/* Calm Daily Progress Track */}
        {totalSlots > 0 && (
          <div className="mt-2.5 flex items-center gap-2.5 border-t border-[#DED5C3]/70 pt-2 dark:border-[#2E2A24]/80">
            <div
              role="progressbar"
              aria-valuenow={completionPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Today's queue progress"
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EDE6D6] dark:bg-[#26231E]"
            >
              <div
                className="h-full rounded-full bg-[#14532D] transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] dark:bg-[#34A876]"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <span className="metric-num shrink-0 font-mono text-[10.5px] font-medium text-[#5C564C] dark:text-[#A39B8E]">
              {completedSlots}/{totalSlots} done · {completionPct}%
            </span>
          </div>
        )}
      </div>

      {todayOverride?.mentor_note && (
        <p className="px-1 text-xs text-[#5C564C] dark:text-[#A39B8E]">
          {todayOverride.mentor_note}
        </p>
      )}

      {/* Today's 3-4 Focus Slots (Airy & Scannable) */}
      <div className="space-y-2.5">
        {items.map((item) => {
          const Icon = getSlotIcon(item.slot_type);
          const isToggling = togglingSlotId === item.id;
          const isHowOpen = Boolean(expandedHow[item.id]);
          const isSlotDone =
            Boolean(item.completed || item.alreadyStudiedToday) ||
            todayLog?.outcome === 'done';

          const borderAccent =
            item.tone === 'rose'
              ? 'border-[#B91C1C]/35 dark:border-[#E06C65]/35'
              : item.tone === 'amber'
                ? 'border-[#B45309]/35 dark:border-[#D99B43]/35'
                : 'border-stone-200/80 dark:border-zinc-800/80';

          return (
            <article
              key={item.id}
              className={`editorial-card rounded-2xl border bg-[#FBF8F1] p-4 transition-all duration-150 hover:border-[#14532D]/40 dark:bg-[#1D1B18] dark:hover:border-[#34A876]/40 ${borderAccent} ${
                isSlotDone ? 'opacity-70' : 'opacity-100'
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  {/* Quiet Metadata Line */}
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold uppercase tracking-wider ${
                        item.slot_type === 'monday_autopsy'
                          ? 'text-[#B91C1C] dark:text-[#F2ABA6]'
                          : 'text-[#14532D] dark:text-[#6EE7B7]'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {item.slotLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="metric-num">
                      {item.estimated_minutes}m
                    </span>
                    {item.reasonBadge && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            item.freshness === 'RED' ||
                            item.slot_type === 'monday_autopsy'
                              ? 'bg-[#B91C1C]/12 text-[#991B1B] dark:bg-[#E06C65]/20 dark:text-[#F2ABA6]'
                              : item.freshness === 'AMBER'
                                ? 'bg-[#B45309]/12 text-[#92400E] dark:bg-[#D99B43]/18 dark:text-[#F3D19B]'
                                : 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                          }`}
                        >
                          {(item.freshness === 'RED' ||
                            item.freshness === 'AMBER' ||
                            item.freshness === 'GREEN') && (
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                item.freshness === 'RED'
                                  ? 'bg-[#B91C1C] dark:bg-[#E06C65]'
                                  : item.freshness === 'AMBER'
                                    ? 'bg-[#D97706] dark:bg-[#F59E0B]'
                                    : 'bg-[#15803D] dark:bg-[#34A876]'
                              }`}
                            />
                          )}
                          {item.reasonBadge}
                        </span>
                      </>
                    )}
                    {item.truthBadge === 'FALSE_CONFIDENCE' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#B91C1C] dark:text-[#F2ABA6]">
                          False-Confidence Leak
                        </span>
                      </>
                    )}
                    {item.isCarriedForward && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#B45309] dark:text-[#D99B43]">
                          Carried Over
                        </span>
                      </>
                    )}
                  </div>

                  {/* Title */}
                  <h3
                    className={`mt-1 text-base font-semibold tracking-[-0.015em] transition-colors duration-150 ${
                      isSlotDone
                        ? 'text-[#5C564C] line-through decoration-[#5C564C]/55 dark:text-[#A39B8E] dark:decoration-[#A39B8E]/55'
                        : 'text-[#1A1815] dark:text-[#F3EFE6]'
                    }`}
                  >
                    {item.title}
                  </h3>

                  {/* Crisp 1-Line Why Today */}
                  <p className="mt-1 text-xs leading-relaxed text-[#5C564C] dark:text-[#B5AEA1]">
                    {item.why_today}
                  </p>

                  {/* Tucked Expandable "How to Execute" Cue */}
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => toggleHow(item.id)}
                      className="inline-flex items-center gap-1 font-mono text-[10.5px] font-medium text-[#5C564C] transition hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                    >
                      <span>
                        {isHowOpen ? 'Hide execution plan' : 'How to execute'}
                      </span>
                      <ChevronDown
                        className={`h-3 w-3 transition-transform ${
                          isHowOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isHowOpen && (
                      <p className="animate-disclosure-in mt-1.5 rounded-xl border border-[#DED5C3]/80 bg-[#F6F1E7] px-3 py-2 text-xs leading-relaxed text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3]">
                        {item.how_to_execute}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Action Buttons */}
                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
                  <Link
                    href={item.actionHref}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#114526] active:scale-[0.98] dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B]"
                  >
                    <span>{item.actionLabel.replace(/\s*→$/, '')}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>

                  <button
                    type="button"
                    disabled={isToggling}
                    aria-pressed={isSlotDone}
                    onClick={() => onToggleSlotDone(item, !isSlotDone)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-65 ${
                      isSlotDone
                        ? 'border-[#14532D]/35 bg-[#14532D]/10 text-[#14532D] hover:bg-[#14532D]/15 dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7] dark:hover:bg-[#34A876]/25'
                        : 'border-[#DED5C3] bg-[#F6F1E7] text-[#1A1815] hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] dark:hover:border-[#34A876]/45'
                    }`}
                  >
                    {isToggling ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {isSlotDone ? 'Done Today' : 'Mark Done'}
                  </button>

                  {item.microThemeSlug && onFlagRecall && (
                    <button
                      type="button"
                      disabled={
                        flaggingSlug === item.microThemeSlug ||
                        Boolean(item.isFlaggedForRecall)
                      }
                      title="Can't recall this concept cleanly? Queue urgent +1d recall"
                      onClick={() => onFlagRecall(item.microThemeSlug!)}
                      className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2.5 py-1 font-mono text-[10.5px] font-semibold transition disabled:opacity-70 ${
                        item.isFlaggedForRecall
                          ? 'border-[#B45309]/35 bg-[#B45309]/10 text-[#92400E] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#F3D19B]'
                          : 'border-transparent text-[#5C564C] hover:border-[#DED5C3] hover:bg-[#F6F1E7] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:border-[#2E2A24] dark:hover:bg-[#141311] dark:hover:text-[#F3EFE6]'
                      }`}
                    >
                      {flaggingSlug === item.microThemeSlug ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RotateCw className="h-3 w-3" />
                      )}
                      <span>
                        {item.isFlaggedForRecall
                          ? 'Queued +1d'
                          : 'Flag Recall'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* 10-Second End-of-Day Closure Strip */}
      <div className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] px-4 py-3 dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:flex-row sm:items-center">
        {confirmedLog ? (
          <>
            <div className="flex items-center gap-2 text-xs text-[#1A1815] dark:text-[#F3EFE6]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
              <span>
                {confirmedLog.outcome === 'done'
                  ? 'Day closed as All Done. Tomorrow starts fresh.'
                  : confirmedLog.outcome === 'partial'
                    ? `Day closed as Partial${
                        confirmedLog.carried_forward_slugs.length > 0
                          ? ` — unfinished slot queued for tomorrow's Slot 1.`
                          : ' — horizon adjusted smoothly.'
                      }`
                    : 'Today logged as Skipped — remaining days auto-rebalanced with zero backlog.'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setEditingClosure(true)}
              className="shrink-0 self-start font-mono text-[10.5px] font-semibold text-[#5C564C] underline-offset-2 hover:text-[#1A1815] hover:underline dark:text-[#A39B8E] dark:hover:text-[#F3EFE6] sm:self-auto"
            >
              Update
            </button>
          </>
        ) : (
          <>
            <div className="text-xs font-medium text-[#5C564C] dark:text-[#A39B8E]">
              Wrapping up for today?
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={closingDayOutcome !== null}
                onClick={() => {
                  setEditingClosure(false);
                  onCloseDay('done');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#14532D]/35 bg-[#14532D]/10 px-3 py-1.5 text-xs font-semibold text-[#14532D] transition hover:bg-[#14532D] hover:text-[#FBF8F1] disabled:opacity-55 dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7] dark:hover:bg-[#34A876] dark:hover:text-[#141311]"
              >
                {closingDayOutcome === 'done' && (
                  <Loader2 className="h-3 w-3 animate-spin" />
                )}
                All Done
              </button>

              <button
                type="button"
                disabled={closingDayOutcome !== null}
                onClick={() => {
                  setEditingClosure(false);
                  onCloseDay('partial');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-1.5 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 disabled:opacity-55 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3]"
              >
                {closingDayOutcome === 'partial' && (
                  <Loader2 className="h-3 w-3 animate-spin" />
                )}
                Partial
              </button>

              <button
                type="button"
                disabled={closingDayOutcome !== null}
                onClick={() => {
                  setEditingClosure(false);
                  onCloseDay('skipped');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-1.5 text-xs font-medium text-[#5C564C] transition hover:text-[#1A1815] disabled:opacity-55 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
              >
                {closingDayOutcome === 'skipped' && (
                  <Loader2 className="h-3 w-3 animate-spin" />
                )}
                Skip Today
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
