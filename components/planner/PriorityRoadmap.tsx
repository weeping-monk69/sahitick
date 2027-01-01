'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  Loader2,
  PauseCircle,
  RotateCw,
  Search,
} from 'lucide-react';
import {
  TIER_LADDER_META,
  type CanonicalSubjectMeta,
  type HydratedMicroThemeItem,
} from '@/lib/plannerEngine';
import { getNcertGuidanceForTheme } from '@/lib/ncertMapping';
import type { PriorityTier } from '@/types/explore';

interface PriorityRoadmapProps {
  roadmap: HydratedMicroThemeItem[];
  subjects: CanonicalSubjectMeta[];
  markingSlug: string | null;
  flaggingSlug?: string | null;
  onMarkStudied: (slug: string) => void;
  onFlagRecall?: (slug: string) => void;
}

const TIER_ORDER: PriorityTier[] = ['high', 'medium', 'low'];

export default function PriorityRoadmap({
  roadmap,
  subjects,
  markingSlug,
  flaggingSlug = null,
  onMarkStudied,
  onFlagRecall,
}: PriorityRoadmapProps) {
  const [expanded, setExpanded] = useState(false);
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [tierFilter, setTierFilter] = useState<'ALL' | PriorityTier>('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roadmap.filter((item) => {
      if (subjectFilter !== 'ALL' && item.subjectSlug !== subjectFilter) {
        return false;
      }
      if (tierFilter !== 'ALL' && item.priority_tier !== tierFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${item.name} ${item.themeName} ${item.subjectName} ${item.short_note ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [roadmap, subjectFilter, tierFilter, search]);

  const byTier = useMemo(() => {
    return TIER_ORDER.map((tier) => ({
      tier,
      meta: TIER_LADDER_META[tier],
      items: filtered.filter((m) => m.priority_tier === tier),
    })).filter((group) => group.items.length > 0);
  }, [filtered]);

  return (
    <section className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 p-4 text-left sm:p-5"
      >
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#14532D] dark:text-[#34A876]">
            <Layers className="h-3.5 w-3.5" />
            3-TIER ATOMIC PRIORITY LADDER · {roadmap.length} MICRO-THEMES
          </div>
          <h2 className="mt-0.5 font-serif text-lg font-medium text-[#1A1815] dark:text-[#F3EFE6] sm:text-xl">
            Full GS-1 Cutoff Roadmap (Tier 1 → Tier 2 → Tier 3)
          </h2>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2 text-xs font-semibold text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3]">
          {expanded ? 'Collapse' : 'Inspect 242 Topics'}
          {expanded ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-[#DED5C3] p-4 dark:border-[#2E2A24] sm:p-5">
          {/* Compact Dropdown Filters Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[155px] flex-1 sm:flex-none">
              <select
                aria-label="Filter by Priority Tier"
                value={tierFilter}
                onChange={(e) =>
                  setTierFilter(e.target.value as 'ALL' | PriorityTier)
                }
                className="w-full appearance-none rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-1.5 pl-3 pr-8 text-xs font-semibold text-[#1A1815] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
              >
                <option value="ALL">All Tiers ({roadmap.length})</option>
                <option value="high">Tier 1 · Cutoff Pillars</option>
                <option value="medium">Tier 2 · Boosters</option>
                <option value="low">Tier 3 · Low-ROI</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
            </div>

            <div className="relative min-w-[165px] flex-1 sm:flex-none">
              <select
                aria-label="Filter by Subject"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="w-full appearance-none rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-1.5 pl-3 pr-8 text-xs font-medium text-[#1A1815] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
              >
                <option value="ALL">All 7 Subjects</option>
                {subjects.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
            </div>

            <div className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter micro-themes…"
                className="w-full rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-1.5 pl-8 pr-3 text-xs text-[#1A1815] placeholder:text-[#5C564C] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E]"
              />
            </div>
          </div>

          {/* Grouped Tier Sections */}
          <div className="space-y-5">
            {byTier.map(({ tier, meta, items }) => (
              <div key={tier} className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DED5C3] pb-2 dark:border-[#2E2A24]">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                      {meta.title}
                    </h3>
                    <p className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                      {meta.subtitle}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                    {items.length} topic{items.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {items.map((item) => {
                    const isMarking = markingSlug === item.slug;
                    const isFlagging = flaggingSlug === item.slug;
                    const hasFreshnessDot =
                      item.freshness === 'GREEN' ||
                      item.freshness === 'AMBER' ||
                      item.freshness === 'RED';
                    const freshnessDotColor =
                      item.freshness === 'RED'
                        ? 'bg-[#B91C1C] dark:bg-[#E06C65]'
                        : item.freshness === 'AMBER'
                          ? 'bg-[#D97706] dark:bg-[#F59E0B]'
                          : 'bg-[#15803D] dark:bg-[#34A876]';
                    const freshnessTextTone =
                      item.freshness === 'RED'
                        ? 'text-[#B91C1C] font-semibold dark:text-[#F2ABA6]'
                        : item.freshness === 'AMBER'
                          ? 'text-[#92400E] font-semibold dark:text-[#F3D19B]'
                          : 'text-[#14532D] dark:text-[#6EE7B7]';

                    return (
                      <div
                        key={item.slug}
                        className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3 transition ${
                          item.isFalseConfidenceLeak || item.freshness === 'RED'
                            ? 'border-[#B91C1C]/40 bg-[#B91C1C]/[0.05] dark:border-[#E06C65]/40 dark:bg-[#E06C65]/10'
                            : item.isAutoParked
                              ? 'border-[#DED5C3]/70 bg-[#F6F1E7]/50 opacity-75 dark:border-[#2E2A24] dark:bg-[#141311]/50'
                              : 'border-[#DED5C3] bg-[#F6F1E7] dark:border-[#2E2A24] dark:bg-[#141311]'
                        }`}
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                              {item.subjectName}
                            </span>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {hasFreshnessDot && (
                                <span
                                  title={item.freshnessLabel}
                                  className={`metric-num inline-flex items-center gap-1 rounded border border-[#DED5C3]/80 bg-[#FBF8F1] px-1.5 py-0.5 font-mono text-[9.5px] dark:border-[#2E2A24] dark:bg-[#1D1B18] ${freshnessTextTone}`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${freshnessDotColor}`}
                                  />
                                  <span>
                                    {item.compactAgeLabel ?? '0d'}
                                  </span>
                                </span>
                              )}

                              {item.isFalseConfidenceLeak ? (
                                <span className="inline-flex items-center gap-1 rounded bg-[#B91C1C]/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#991B1B] dark:bg-[#E06C65]/20 dark:text-[#F2ABA6]">
                                  <AlertTriangle className="h-2.5 w-2.5" />
                                  False Confidence ({item.accuracy_pct}%)
                                </span>
                              ) : item.isAutoParked ? (
                                <span className="inline-flex items-center gap-1 rounded bg-[#EDE6D6] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#5C564C] dark:bg-[#26231E] dark:text-[#A39B8E]">
                                  <PauseCircle className="h-2.5 w-2.5" />
                                  Auto-Parked
                                </span>
                              ) : item.status === 'pyq_verified' ? (
                                <span className="inline-flex items-center gap-1 rounded bg-[#14532D]/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#14532D] dark:bg-[#34A876]/20 dark:text-[#6EE7B7]">
                                  <CheckCircle2 className="h-2.5 w-2.5" />
                                  PYQ Verified ({item.accuracy_pct}%)
                                </span>
                              ) : item.status === 'self_reported_done' ? (
                                <span className="rounded bg-[#B45309]/12 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#92400E] dark:bg-[#D99B43]/15 dark:text-[#F3D19B]">
                                  Self-Reported
                                </span>
                              ) : (
                                <span className="rounded bg-[#EDE6D6] px-1.5 py-0.5 font-mono text-[9.5px] text-[#5C564C] dark:bg-[#26231E] dark:text-[#A39B8E]">
                                  {item.status === 'in_progress'
                                    ? 'In Progress'
                                    : 'Not Started'}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                            <span>{item.name}</span>
                            {(() => {
                              const ng = getNcertGuidanceForTheme({
                                slug: item.slug,
                                name: item.name,
                                subject: item.subjectName,
                                parent_theme: item.themeName,
                              });
                              let hasSenior = false;
                              for (let i = 0; i < ng.books.length; i++) {
                                if (ng.books[i].classNum >= 11) {
                                  hasSenior = true;
                                  break;
                                }
                              }
                              const isSkip = ng.books.length === 0;
                              const label = isSkip
                                ? 'Skip NCERT'
                                : hasSenior
                                  ? 'NCERT 11–12'
                                  : 'NCERT 6–10';
                              const tip = isSkip
                                ? `Use: ${ng.standard_alt_en}`
                                : ng.books
                                    .map(
                                      (b) =>
                                        `Cl. ${b.classNum} ${b.bookTitle_en} — ${b.chapters}${
                                          b.isPre2023Dropped ? ' (Pre-2023 PDF)' : ''
                                        }`
                                    )
                                    .join('\n');
                              const tone = isSkip
                                ? 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:border-slate-400/30 dark:text-slate-300'
                                : ng.necessity === 'MUST_READ'
                                  ? 'border-emerald-700/30 bg-emerald-700/10 text-emerald-900 dark:border-emerald-400/35 dark:text-emerald-200'
                                  : 'border-amber-700/30 bg-amber-700/10 text-amber-900 dark:border-amber-400/35 dark:text-amber-200';
                              return (
                                <span
                                  title={tip}
                                  className={`rounded border px-1 py-px font-mono text-[9px] font-bold ${tone}`}
                                >
                                  {label}
                                </span>
                              );
                            })()}
                          </div>
                          {(item.attempted > 0 || hasFreshnessDot) && (
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                              {item.attempted > 0 && (
                                <span>
                                  PYQs: {item.correct}/{item.attempted} (
                                  {item.accuracy_pct ?? 0}%)
                                </span>
                              )}
                              {hasFreshnessDot && (
                                <span>
                                  {item.attempted > 0 ? '· ' : ''}
                                  {item.freshnessLabel} · Next{' '}
                                  {item.nextIntervalLabel}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DED5C3]/70 pt-2 dark:border-[#2E2A24]">
                          <Link
                            href={`/explore?microTheme=${encodeURIComponent(item.slug)}&topic=${encodeURIComponent(item.slug)}`}
                            className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-[#14532D] hover:underline dark:text-[#34A876]"
                          >
                            Practice PYQs
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>

                          <div className="flex items-center gap-1.5">
                            {onFlagRecall && (
                              <button
                                type="button"
                                disabled={
                                  isFlagging || Boolean(item.isFlaggedForRecall)
                                }
                                title="Forgot / can't recall? Drop into +1d Revision Queue"
                                onClick={() => onFlagRecall(item.slug)}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] font-semibold transition disabled:opacity-65 ${
                                  item.isFlaggedForRecall
                                    ? 'border-[#B45309]/35 bg-[#B45309]/10 text-[#92400E] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#F3D19B]'
                                    : 'border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] hover:border-[#B45309]/45 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                                }`}
                              >
                                {isFlagging ? (
                                  <Loader2 className="h-2.5 w-2.5 animate-spin" />
                                ) : (
                                  <RotateCw className="h-2.5 w-2.5" />
                                )}
                                {item.isFlaggedForRecall
                                  ? 'Queued +1d'
                                  : 'Flag Recall'}
                              </button>
                            )}

                            {(item.status !== 'pyq_verified' ||
                              item.freshness === 'RED' ||
                              item.freshness === 'AMBER' ||
                              item.isRevisionDue) && (
                              <button
                                type="button"
                                disabled={isMarking}
                                onClick={() => onMarkStudied(item.slug)}
                                className="inline-flex items-center gap-1 rounded-md border border-[#DED5C3] bg-[#FBF8F1] px-2 py-1 font-mono text-[10px] font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3]"
                              >
                                {isMarking ? (
                                  <Loader2 className="h-2.5 w-2.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-2.5 w-2.5" />
                                )}
                                {item.status === 'self_reported_done' ||
                                item.status === 'pyq_verified'
                                  ? 'Mark Revised'
                                  : 'Mark Studied'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
