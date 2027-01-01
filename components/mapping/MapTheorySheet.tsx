'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  Lightbulb,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import {
  MAP_THEORY_CATEGORY_META,
  MAP_THEORY_CATEGORY_ORDER,
  MAP_THEORY_CONCEPTS,
  type MapTheoryCategory,
  type MapTheoryConcept,
} from '@/lib/mapTheoryGlossary';
import { MapConceptDiagram } from './MapConceptDiagrams';

// ============================================================================
// 1. InlineConceptChips — Compact Hairline Pills + Expandable Inline Card
// ============================================================================

export interface InlineConceptChipsProps {
  concepts: MapTheoryConcept[];
  heading?: string;
  compact?: boolean;
  onSelectLocationName?: (name: string) => void;
  hasLocationMatch?: (name: string) => boolean;
}

export function InlineConceptChips({
  concepts,
  heading,
  compact = false,
  onSelectLocationName,
  hasLocationMatch,
}: InlineConceptChipsProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);

  if (concepts.length === 0) return null;

  const activeConcept =
    concepts.find((c) => c.slug === expandedSlug) ?? null;

  return (
    <div
      className={
        compact
          ? 'space-y-2 rounded-xl border border-[#DED5C3]/90 bg-[#FBF8F1]/90 p-2.5 dark:border-[#2E2A24] dark:bg-[#1D1B18]/90'
          : 'space-y-2.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7]/85 p-3 dark:border-[#2E2A24] dark:bg-[#141311]/90'
      }
    >
      {heading && (
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            <span>{heading}</span>
          </span>
          <span className="font-mono text-[9.5px] text-[#5C564C] dark:text-[#A39B8E]">
            {isHi ? 'चित्र व सरल अर्थ हेतु टैप करें' : 'Tap for diagram & intuition'}
          </span>
        </div>
      )}

      {/* Hairline Concept Pills */}
      <div className="flex flex-wrap gap-1.5">
        {concepts.map((concept) => {
          const isOpen = activeConcept?.slug === concept.slug;
          const hasDiagram = Boolean(concept.diagramId);
          return (
            <button
              key={concept.slug}
              type="button"
              aria-expanded={isOpen}
              onClick={() =>
                setExpandedSlug((prev) =>
                  prev === concept.slug ? null : concept.slug
                )
              }
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                isOpen
                  ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] shadow-xs dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                  : 'border-[#DED5C3] bg-[#FBF8F1] text-[#1A1815] hover:border-[#14532D]/50 hover:text-[#14532D] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3] dark:hover:border-[#34A876]/55 dark:hover:text-[#6EE7B7]'
              } ${langFont}`}
            >
              {hasDiagram ? (
                <Eye className="h-3 w-3 shrink-0 opacity-85" />
              ) : (
                <BookOpen className="h-3 w-3 shrink-0 opacity-80" />
              )}
              <span>{isHi ? concept.term_hi : concept.term_en}</span>
            </button>
          );
        })}
      </div>

      {/* Expanded Inline Visual + Intuition Card */}
      {activeConcept && (
        <div className="space-y-2.5 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] p-3 shadow-xs dark:border-[#2E2A24] dark:bg-[#1D1B18]">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                    MAP_THEORY_CATEGORY_META[activeConcept.category].badgeClass
                  }`}
                >
                  {isHi
                    ? MAP_THEORY_CATEGORY_META[activeConcept.category].short_hi
                    : MAP_THEORY_CATEGORY_META[activeConcept.category].short_en}
                </span>
                {activeConcept.diagramId && (
                  <span className="inline-flex items-center gap-0.5 rounded border border-sky-700/25 bg-sky-700/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-sky-900 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-200">
                    <Eye className="h-2.5 w-2.5" />
                    <span>{isHi ? 'चित्र' : 'Visual'}</span>
                  </span>
                )}
              </div>
              <h4
                className={`mt-1 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
              >
                {isHi ? activeConcept.term_hi : activeConcept.term_en}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setExpandedSlug(null)}
              aria-label="Collapse definition"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
            >
              <X className="h-3 w-3" />
            </button>
          </div>

          {/* 1. Visual Concept Diagram (5-Second Visual Grasp) */}
          {activeConcept.diagramId && (
            <MapConceptDiagram
              diagramId={activeConcept.diagramId}
              lang={lang}
            />
          )}

          {/* 2. In Plain Words / आसान भाषा में (Everyday Intuition Callout) */}
          <div className="rounded-lg border border-amber-700/25 bg-[#F6EFE2] p-2.5 dark:border-[#D99B43]/30 dark:bg-[#241F17]">
            <div className="mb-1 inline-flex items-center gap-1 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#9A3412] dark:text-[#FBBF24]">
              <Lightbulb className="h-3 w-3 shrink-0" />
              <span>{isHi ? 'आसान भाषा में' : 'In Plain Words'}</span>
            </div>
            <p
              className={`text-xs font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
            >
              {isHi
                ? activeConcept.simple_analogy_hi
                : activeConcept.simple_analogy_en}
            </p>
          </div>

          {/* 3. UPSC Prelims Trap & Map Examples */}
          <div className="rounded-lg border border-[#B45309]/30 bg-[#B45309]/[0.07] p-2.5 dark:border-[#D99B43]/35 dark:bg-[#D99B43]/10">
            <div className="mb-0.5 inline-flex items-center gap-1 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#9A3412] dark:text-[#FBBF24]">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              <span>{isHi ? 'UPSC प्रीलिम्स ट्रैप' : 'UPSC Prelims Trap'}</span>
            </div>
            <p
              className={`text-[11px] leading-relaxed text-[#5C564C] dark:text-[#D5CEC2] ${langFont}`}
            >
              {isHi ? activeConcept.upsc_trap_hi : activeConcept.upsc_trap_en}
            </p>
          </div>

          {/* Map Examples */}
          {activeConcept.indian_examples.length > 0 && (
            <div>
              <div className="mb-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                {activeConcept.category === 'world_geopolitics' ||
                activeConcept.category === 'oceans_climate'
                  ? isHi
                    ? 'एटलस मानचित्र उदाहरण'
                    : 'Atlas Map Examples'
                  : isHi
                    ? 'भारतीय मानचित्र उदाहरण'
                    : 'Indian Map Examples'}
              </div>
              <div className="flex flex-wrap gap-1">
                {activeConcept.indian_examples.map((ex) => {
                  const canJump =
                    Boolean(onSelectLocationName) &&
                    (hasLocationMatch ? hasLocationMatch(ex) : true);
                  if (canJump && onSelectLocationName) {
                    return (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => onSelectLocationName(ex)}
                        title={
                          isHi
                            ? `मानचित्र पर ${ex} देखें`
                            : `Jump to ${ex} on Atlas`
                        }
                        className="inline-flex items-center gap-0.5 rounded-md border border-[#14532D]/30 bg-[#14532D]/[0.07] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#14532D] transition hover:bg-[#14532D] hover:text-[#FBF8F1] dark:border-[#34A876]/35 dark:bg-[#34A876]/12 dark:text-[#6EE7B7] dark:hover:bg-[#34A876] dark:hover:text-[#141311]"
                      >
                        <MapPin className="h-2.5 w-2.5 shrink-0 opacity-80" />
                        <span>{ex}</span>
                        <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-75" />
                      </button>
                    );
                  }
                  return (
                    <span
                      key={ex}
                      className="rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-1.5 py-0.5 text-[10.5px] font-medium text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#C5BEB2]"
                    >
                      {ex}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. Formal Exam Definition (Clean Secondary Text Below) */}
          <div className="border-t border-[#DED5C3]/75 pt-2 dark:border-[#2E2A24]">
            <div className="mb-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              {isHi ? 'परीक्षा परिभाषा' : 'Exam Definition'}
            </div>
            <p
              className={`text-[11px] leading-relaxed text-[#5C564C] dark:text-[#C5BEB2] ${langFont}`}
            >
              {isHi ? activeConcept.short_def_hi : activeConcept.short_def_en}
            </p>
          </div>

          {/* PYQ Hint */}
          <div className="flex items-center gap-1 border-t border-[#DED5C3]/70 pt-1.5 font-mono text-[9.5px] text-[#5C564C] dark:border-[#2E2A24] dark:text-[#A39B8E]">
            <Sparkles className="h-3 w-3 shrink-0 text-[#B45309] dark:text-[#D99B43]" />
            <span>{activeConcept.pyq_hint}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. MapTheoryDrawer — Searchable Slide-Over UPSC Map-Theory Reference Guide
// ============================================================================

export interface MapTheoryDrawerProps {
  open: boolean;
  onClose: () => void;
  onJumpToLocationName?: (name: string) => void;
  hasLocationMatch?: (name: string) => boolean;
}

export function MapTheoryDrawer({
  open,
  onClose,
  onJumpToLocationName,
  hasLocationMatch,
}: MapTheoryDrawerProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';
  const displayFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<
    'all' | MapTheoryCategory
  >('all');
  const [expandedSlugs, setExpandedSlugs] = useState<Set<string>>(
    () => new Set<string>(['antecedent-river'])
  );

  // Close drawer cleanly on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const categoryCounts = useMemo(() => {
    const counts: Record<MapTheoryCategory, number> = {
      rivers: 0,
      landforms: 0,
      wetlands_coasts: 0,
      ecology: 0,
      world_geopolitics: 0,
      oceans_climate: 0,
      minerals_infra: 0,
      history_culture: 0,
    };
    for (const c of MAP_THEORY_CONCEPTS) {
      counts[c.category] += 1;
    }
    return counts;
  }, []);

  const filteredConcepts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MAP_THEORY_CONCEPTS.filter((c) => {
      if (activeCategory !== 'all' && c.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const hay = [
        c.term_en,
        c.term_hi,
        c.simple_analogy_en,
        c.simple_analogy_hi,
        c.short_def_en,
        c.short_def_hi,
        c.upsc_trap_en,
        c.upsc_trap_hi,
        c.pyq_hint,
        ...c.indian_examples,
        ...c.match_keywords,
      ]
        .join(' ')
        .toLowerCase();
      const parts = q.split(/\s+/).filter(Boolean);
      return parts.every((part) => hay.includes(part));
    });
  }, [query, activeCategory]);

  const toggleCard = (slug: string) => {
    setExpandedSlugs((prev) => {
      const next = new Set(Array.from(prev));
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  if (!open) return null;

  const isSearching = query.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={isHi ? 'UPSC मानचित्र सिद्धांत गाइड' : 'UPSC Map Theory Guide'}
    >
      {/* Subtle Backdrop Scrim */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#1A1815]/40 backdrop-blur-[2px] transition-opacity"
      />

      {/* Slide-Over Editorial Parchment / Obsidian Sheet */}
      <aside className="relative z-10 flex h-full w-full max-w-[468px] flex-col border-l border-[#DED5C3] bg-[#FBF8F1] shadow-[0_0_50px_rgba(26,24,21,0.28)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
        {/* Header */}
        <div className="border-b border-[#DED5C3] p-4 dark:border-[#2E2A24]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>
                  {isHi
                    ? `NCERT · GC LEONG · ${MAP_THEORY_CONCEPTS.length} अवधारणाएँ`
                    : `NCERT · GC LEONG · ${MAP_THEORY_CONCEPTS.length} CONCEPTS`}
                </span>
              </div>
              <h2
                className={`mt-1 text-lg text-[#1A1815] dark:text-[#F3EFE6] ${displayFont}`}
              >
                {isHi
                  ? 'UPSC मानचित्र सिद्धांत गाइड'
                  : 'UPSC Map Theory & Concepts'}
              </h2>
              <p
                className={`mt-0.5 text-xs text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
              >
                {isHi
                  ? 'किसी भी उदाहरण पिन पर टैप करें और सीधे एटलस मानचित्र पर जाएँ।'
                  : 'Tap any Atlas example tag to jump straight to that feature on the map.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close theory guide"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Instant Search Input */}
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isHi
                  ? '"पूर्ववर्ती", "UNCLOS", "धोलावीरा", "सारगैसो", "ESZ" खोजें…'
                  : 'Search "antecedent", "UNCLOS", "Dholavira", "Sargasso", "ESZ"…'
              }
              className="w-full rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-2 pl-9 pr-8 text-xs text-[#1A1815] placeholder:text-[#5C564C]/75 focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E]/70 dark:focus:border-[#34A876]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Horizontally Scrollable Category Filter Pills (Zero Mobile Overflow) */}
          <div className="no-scrollbar -mx-1 mt-2.5 flex flex-nowrap gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                activeCategory === 'all'
                  ? 'border-[#1A1815] bg-[#1A1815] text-[#FBF8F1] dark:border-[#F3EFE6] dark:bg-[#F3EFE6] dark:text-[#141311]'
                  : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
              }`}
            >
              <span>{isHi ? 'सभी' : 'All'}</span>
              <span className="font-mono text-[10px] opacity-75 tabular-nums">
                {MAP_THEORY_CONCEPTS.length}
              </span>
            </button>

            {MAP_THEORY_CATEGORY_ORDER.map((catId) => {
              const meta = MAP_THEORY_CATEGORY_META[catId];
              const active = activeCategory === catId;
              return (
                <button
                  key={catId}
                  type="button"
                  onClick={() => setActiveCategory(catId)}
                  className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                      : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                  }`}
                >
                  <span>{isHi ? meta.short_hi : meta.label_en}</span>
                  <span className="font-mono text-[10px] opacity-75 tabular-nums">
                    {categoryCounts[catId]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Concept List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {filteredConcepts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#DED5C3] bg-[#F6F1E7]/70 p-6 text-center dark:border-[#2E2A24] dark:bg-[#141311]/70">
              <p className="text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                {isHi
                  ? 'इस खोज से कोई अवधारणा नहीं मिली।'
                  : 'No geography concepts match your search.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveCategory('all');
                }}
                className="mt-2.5 rounded-lg border border-[#14532D]/35 bg-[#FBF8F1] px-3 py-1 text-xs font-semibold text-[#14532D] transition hover:bg-[#14532D] hover:text-[#FBF8F1] dark:border-[#34A876]/40 dark:bg-[#1D1B18] dark:text-[#6EE7B7]"
              >
                {isHi ? 'फ़िल्टर रीसेट करें' : 'Reset filters'}
              </button>
            </div>
          ) : (
            filteredConcepts.map((concept) => {
              const isExpanded =
                isSearching || expandedSlugs.has(concept.slug);
              const catMeta = MAP_THEORY_CATEGORY_META[concept.category];

              return (
                <article
                  key={concept.slug}
                  className="overflow-hidden rounded-xl border border-[#DED5C3] bg-[#F6F1E7]/85 transition dark:border-[#2E2A24] dark:bg-[#141311]/90"
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleCard(concept.slug)}
                    className="flex w-full items-start justify-between gap-2.5 p-3 text-left transition hover:bg-[#EDE6D6]/55 dark:hover:bg-[#1D1B18]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${catMeta.badgeClass}`}
                        >
                          {isHi ? catMeta.short_hi : catMeta.short_en}
                        </span>
                        {concept.diagramId && (
                          <span className="inline-flex items-center gap-0.5 rounded border border-sky-700/25 bg-sky-700/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-sky-900 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-200">
                            <Eye className="h-2.5 w-2.5" />
                            <span>{isHi ? 'आरेख' : 'Visual'}</span>
                          </span>
                        )}
                      </div>
                      <h3
                        className={`mt-1 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6] sm:text-[13px] ${langFont}`}
                      >
                        {isHi ? concept.term_hi : concept.term_en}
                      </h3>
                      {!isExpanded && (
                        <p
                          className={`mt-0.5 line-clamp-1 text-[11px] text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
                        >
                          {isHi
                            ? concept.simple_analogy_hi
                            : concept.simple_analogy_en}
                        </p>
                      )}
                    </div>
                    <span className="mt-1 shrink-0 text-[#5C564C] dark:text-[#A39B8E]">
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="space-y-3 border-t border-[#DED5C3]/80 bg-[#FBF8F1] p-3 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
                      {/* 1. Visual Diagram (First!) */}
                      {concept.diagramId && (
                        <MapConceptDiagram
                          diagramId={concept.diagramId}
                          lang={lang}
                        />
                      )}

                      {/* 2. In Plain Words / आसान भाषा में (Warm Soft Callout) */}
                      <div className="rounded-lg border border-amber-700/25 bg-[#F6EFE2] p-2.5 dark:border-[#D99B43]/30 dark:bg-[#241F17]">
                        <div className="mb-1 inline-flex items-center gap-1 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#9A3412] dark:text-[#FBBF24]">
                          <Lightbulb className="h-3 w-3 shrink-0" />
                          <span>
                            {isHi ? 'आसान भाषा में' : 'In Plain Words'}
                          </span>
                        </div>
                        <p
                          className={`text-xs font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                        >
                          {isHi
                            ? concept.simple_analogy_hi
                            : concept.simple_analogy_en}
                        </p>
                      </div>

                      {/* 3. UPSC Trap & Indian Examples */}
                      <div className="rounded-lg border border-[#B45309]/30 bg-[#B45309]/[0.07] p-2.5 dark:border-[#D99B43]/35 dark:bg-[#D99B43]/10">
                        <div className="mb-0.5 inline-flex items-center gap-1 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#9A3412] dark:text-[#FBBF24]">
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          <span>
                            {isHi ? 'UPSC प्रीलिम्स ट्रैप' : 'UPSC Prelims Trap'}
                          </span>
                        </div>
                        <p
                          className={`text-[11px] leading-relaxed text-[#5C564C] dark:text-[#D5CEC2] ${langFont}`}
                        >
                          {isHi ? concept.upsc_trap_hi : concept.upsc_trap_en}
                        </p>
                      </div>

                      {/* Atlas Map Examples */}
                      {concept.indian_examples.length > 0 && (
                        <div>
                          <div className="mb-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                            {concept.category === 'world_geopolitics' ||
                            concept.category === 'oceans_climate'
                              ? isHi
                                ? 'एटलस मानचित्र उदाहरण'
                                : 'Atlas Map Examples'
                              : isHi
                                ? 'भारतीय मानचित्र उदाहरण'
                                : 'Indian Map Examples'}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {concept.indian_examples.map((ex) => {
                              const isJumpable =
                                Boolean(onJumpToLocationName) &&
                                (hasLocationMatch ? hasLocationMatch(ex) : true);
                              if (isJumpable && onJumpToLocationName) {
                                return (
                                  <button
                                    key={ex}
                                    type="button"
                                    onClick={() => onJumpToLocationName(ex)}
                                    title={
                                      isHi
                                        ? `मानचित्र पर ${ex} खोलें`
                                        : `Focus ${ex} on Atlas`
                                    }
                                    className="inline-flex items-center gap-1 rounded-md border border-[#14532D]/35 bg-[#14532D]/[0.08] px-2 py-0.5 text-[11px] font-semibold text-[#14532D] transition hover:bg-[#14532D] hover:text-[#FBF8F1] dark:border-[#34A876]/40 dark:bg-[#34A876]/14 dark:text-[#6EE7B7] dark:hover:bg-[#34A876] dark:hover:text-[#141311]"
                                  >
                                    <MapPin className="h-2.5 w-2.5 shrink-0" />
                                    <span>{ex}</span>
                                    <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-80" />
                                  </button>
                                );
                              }
                              return (
                                <span
                                  key={ex}
                                  className="rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 text-[11px] font-medium text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#C5BEB2]"
                                >
                                  {ex}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* 4. Formal Exam Definition (Clean Secondary Text Below) */}
                      <div className="border-t border-[#DED5C3]/75 pt-2 dark:border-[#2E2A24]">
                        <div className="mb-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                          {isHi ? 'परीक्षा परिभाषा' : 'Formal Exam Definition'}
                        </div>
                        <p
                          className={`text-[11px] leading-relaxed text-[#5C564C] dark:text-[#C5BEB2] ${langFont}`}
                        >
                          {isHi ? concept.short_def_hi : concept.short_def_en}
                        </p>
                      </div>

                      {/* PYQ Hint */}
                      <div className="flex items-center gap-1 border-t border-[#DED5C3]/70 pt-1.5 font-mono text-[9.5px] text-[#5C564C] dark:border-[#2E2A24] dark:text-[#A39B8E]">
                        <Sparkles className="h-3 w-3 shrink-0 text-[#B45309] dark:text-[#D99B43]" />
                        <span>{concept.pyq_hint}</span>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
