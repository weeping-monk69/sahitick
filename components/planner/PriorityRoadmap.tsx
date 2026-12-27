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
  Search,
} from 'lucide-react';
import {
  TIER_LADDER_META,
  type CanonicalSubjectMeta,
  type HydratedMicroThemeItem,
} from '@/lib/plannerEngine';
import type { PriorityTier } from '@/types/explore';

interface PriorityRoadmapProps {
  roadmap: HydratedMicroThemeItem[];
  subjects: CanonicalSubjectMeta[];
  markingSlug: string | null;
  onMarkStudied: (slug: string) => void;
}

const TIER_ORDER: PriorityTier[] = ['high', 'medium', 'low'];

export default function PriorityRoadmap({
  roadmap,
  subjects,
  markingSlug,
  onMarkStudied,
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
                    return (
                      <div
                        key={item.slug}
                        className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3 transition ${
                          item.isFalseConfidenceLeak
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

                          <div className="mt-1 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                            {item.name}
                          </div>
                          {item.attempted > 0 && (
                            <div className="mt-0.5 font-mono text-[10px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                              PYQs: {item.correct}/{item.attempted} (
                              {item.accuracy_pct ?? 0}%)
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-[#DED5C3]/70 pt-2 dark:border-[#2E2A24]">
                          <Link
                            href={`/explore?microTheme=${encodeURIComponent(item.slug)}`}
                            className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-[#14532D] hover:underline dark:text-[#34A876]"
                          >
                            Practice PYQs
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>

                          {item.status !== 'pyq_verified' && (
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
                              {item.status === 'self_reported_done'
                                ? 'Studied Again'
                                : 'Mark Studied'}
                            </button>
                          )}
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
