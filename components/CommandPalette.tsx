'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowRight,
  BarChart3,
  BookMarked,
  CalendarClock,
  ClipboardCheck,
  Compass,
  CreditCard,
  Layers,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import gs1FullTaxRaw from '@/data/seeds/gs1-full-taxonomy.json';

interface RawMicroTheme {
  slug: string;
  name: string;
  name_hi?: string | null;
  priority_tier?: string;
}

interface RawTheme {
  slug: string;
  name: string;
  name_hi?: string | null;
  micro_themes: RawMicroTheme[];
}

interface RawSubject {
  slug: string;
  name: string;
  name_hi?: string | null;
  themes: RawTheme[];
}

interface RawTaxonomyFile {
  subjects: RawSubject[];
}

interface IndexedMicroTheme {
  slug: string;
  name: string;
  nameHi: string | null;
  subjectName: string;
  subjectNameHi: string | null;
  themeName: string;
  priorityTier: string;
  searchText: string;
}

interface CorePageEntry {
  id: string;
  href: string;
  en: string;
  hi: string;
  descEn: string;
  descHi: string;
  keywords: string;
  Icon: React.ComponentType<{ className?: string }>;
}

interface PaletteResultItem {
  id: string;
  kind: 'page' | 'micro_theme';
  href: string;
  microThemeSlug?: string;
  title: string;
  subtitle: string;
  badge?: string;
  Icon?: React.ComponentType<{ className?: string }>;
}

const CORE_PAGES: readonly CorePageEntry[] = [
  {
    id: 'page-planner',
    href: '/planner',
    en: 'Prelims Planner',
    hi: 'प्रीलिम्स प्लानर',
    descEn: 'Daily adaptive queue, energy modes & mentor',
    descHi: 'दैनिक स्मार्ट क्यू, एनर्जी मोड और मेंटर',
    keywords: 'planner schedule queue daily study os roadmap',
    Icon: CalendarClock,
  },
  {
    id: 'page-explore',
    href: '/explore',
    en: 'Topic Explorer',
    hi: 'टॉपिक एक्सप्लोरर',
    descEn: '242 canonical GS-1 micro-themes & PYQ bank',
    descHi: '242 कैनोनिकल GS-1 माइक्रो-थीम व PYQ बैंक',
    keywords: 'explore topics micro themes syllabus pyq bank gs1',
    Icon: Layers,
  },
  {
    id: 'page-mapping',
    href: '/mapping',
    en: 'Mapping Atlas',
    hi: 'मैपिंग एटलस',
    descEn: '823+ UPSC pins, rivers, passes & spatial drills',
    descHi: '823+ UPSC लोकेशन, नदियाँ, दर्रे व ड्रिल्स',
    keywords: 'mapping atlas india world rivers passes parks ports',
    Icon: Compass,
  },
  {
    id: 'page-vault',
    href: '/mistake-vault',
    en: 'Mistake Vault',
    hi: 'मिस्टेक वॉल्ट',
    descEn: '-0.66 trap audit & Day 1→21 spaced recall',
    descHi: '-0.66 ट्रैप ऑडिट व स्पेस्ड रिकॉल',
    keywords: 'mistake vault leaks negative marking spaced recall traps',
    Icon: BookMarked,
  },
  {
    id: 'page-tests',
    href: '/tests',
    en: 'Test Library',
    hi: 'टेस्ट लाइब्रेरी',
    descEn: 'GS-1 & CSAT Signature Mocks and official PYQs',
    descHi: 'GS-1 व CSAT मॉक्स और आधिकारिक PYQs',
    keywords: 'tests mocks csat gs1 exam full length quiz',
    Icon: ClipboardCheck,
  },
  {
    id: 'page-reports',
    href: '/weekly-reports',
    en: 'Weekly Reports',
    hi: 'वीकली रिपोर्ट्स',
    descEn: 'Sunday diagnostic progress & accuracy audit',
    descHi: 'संडे प्रोग्रेस व एक्यूरेसी ऑडिट',
    keywords: 'weekly reports analytics progress audit accuracy',
    Icon: BarChart3,
  },
  {
    id: 'page-pricing',
    href: '/pricing',
    en: 'Pricing & Plans',
    hi: 'प्राइसिंग व प्लान्स',
    descEn: 'One-time passes (₹399 GS-1 / ₹699 Complete)',
    descHi: 'वन-टाइम पास (₹399 GS-1 / ₹699 कम्प्लीट)',
    keywords: 'pricing plans upgrade pro pass razorpay coupon 399 699',
    Icon: CreditCard,
  },
];

// Build flat static index of all 242 canonical GS-1 micro-themes once (zero DB calls)
const MICRO_THEME_INDEX: readonly IndexedMicroTheme[] = (() => {
  const tax = gs1FullTaxRaw as unknown as RawTaxonomyFile;
  const rows: IndexedMicroTheme[] = [];
  for (const subj of tax.subjects) {
    for (const theme of subj.themes) {
      for (const mt of theme.micro_themes) {
        rows.push({
          slug: mt.slug,
          name: mt.name,
          nameHi: mt.name_hi ?? null,
          subjectName: subj.name,
          subjectNameHi: subj.name_hi ?? null,
          themeName: theme.name,
          priorityTier: mt.priority_tier ?? 'medium',
          searchText: [
            mt.name,
            mt.name_hi ?? '',
            mt.slug.replace(/-/g, ' '),
            subj.name,
            subj.name_hi ?? '',
            theme.name,
          ]
            .join(' ')
            .toLowerCase(),
        });
      }
    }
  }
  return rows;
})();

const DEFAULT_FEATURED_MICRO_THEMES: readonly IndexedMicroTheme[] =
  MICRO_THEME_INDEX.filter((m) => m.priorityTier === 'high').slice(0, 6);

function scoreFuzzyMatch(text: string, titleLower: string, query: string): number {
  if (!query) return 1;
  if (titleLower === query) return 120;
  if (titleLower.startsWith(query)) return 100;
  const wordStartIdx = titleLower.indexOf(` ${query}`);
  if (wordStartIdx >= 0) return 85;
  if (titleLower.includes(query)) return 70;
  if (text.includes(query)) return 50;

  // Multi-token match (all words present anywhere in text)
  const tokens = query.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((tok) => text.includes(tok))) {
    return 45;
  }

  // Ordered subsequence fuzzy match against title for short typos/abbreviations
  if (query.length >= 2) {
    let qi = 0;
    for (let i = 0; i < titleLower.length && qi < query.length; i += 1) {
      if (titleLower[i] === query[qi]) {
        qi += 1;
      }
    }
    if (qi === query.length) {
      return 25;
    }
  }

  return 0;
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (nextOpen: boolean) => void;
}

export default function CommandPalette({
  open,
  onOpenChange,
}: CommandPaletteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari' : '';

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [open, onOpenChange]);

  // Reset query and focus input whenever modal opens
  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 10);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  // Close when route changes
  useEffect(() => {
    onOpenChange(false);
  }, [pathname, onOpenChange]);

  const results = useMemo<PaletteResultItem[]>(() => {
    const q = query.trim().toLowerCase();

    if (!q) {
      const pageItems: PaletteResultItem[] = CORE_PAGES.map((p) => ({
        id: p.id,
        kind: 'page',
        href: p.href,
        title: isHi ? p.hi : p.en,
        subtitle: isHi ? p.descHi : p.descEn,
        Icon: p.Icon,
      }));
      const mtItems: PaletteResultItem[] = DEFAULT_FEATURED_MICRO_THEMES.map(
        (mt) => ({
          id: `mt-${mt.slug}`,
          kind: 'micro_theme',
          href: `/explore?microTheme=${encodeURIComponent(mt.slug)}`,
          microThemeSlug: mt.slug,
          title: isHi && mt.nameHi ? mt.nameHi : mt.name,
          subtitle: `${isHi && mt.subjectNameHi ? mt.subjectNameHi : mt.subjectName} · ${mt.themeName}`,
          badge: mt.priorityTier === 'high' ? 'Tier 1' : undefined,
        })
      );
      return [...pageItems, ...mtItems];
    }

    const scoredPages = CORE_PAGES.map((p) => {
      const titleLower = `${p.en} ${p.hi}`.toLowerCase();
      const hay = `${p.en} ${p.hi} ${p.descEn} ${p.descHi} ${p.keywords}`.toLowerCase();
      return {
        page: p,
        score: scoreFuzzyMatch(hay, titleLower, q),
      };
    })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map<PaletteResultItem>(({ page }) => ({
        id: page.id,
        kind: 'page',
        href: page.href,
        title: isHi ? page.hi : page.en,
        subtitle: isHi ? page.descHi : page.descEn,
        Icon: page.Icon,
      }));

    const scoredMts = MICRO_THEME_INDEX.map((mt) => {
      const titleLower = `${mt.name} ${mt.nameHi ?? ''}`.toLowerCase();
      return {
        mt,
        score: scoreFuzzyMatch(mt.searchText, titleLower, q),
      };
    })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.mt.priorityTier === 'high' && b.mt.priorityTier !== 'high') {
          return -1;
        }
        if (b.mt.priorityTier === 'high' && a.mt.priorityTier !== 'high') {
          return 1;
        }
        return a.mt.name.localeCompare(b.mt.name);
      })
      .slice(0, 12)
      .map<PaletteResultItem>(({ mt }) => ({
        id: `mt-${mt.slug}`,
        kind: 'micro_theme',
        href: `/explore?microTheme=${encodeURIComponent(mt.slug)}`,
        microThemeSlug: mt.slug,
        title: isHi && mt.nameHi ? mt.nameHi : mt.name,
        subtitle: `${isHi && mt.subjectNameHi ? mt.subjectNameHi : mt.subjectName} · ${mt.themeName}`,
        badge:
          mt.priorityTier === 'high'
            ? 'Tier 1'
            : mt.priorityTier === 'medium'
              ? 'Tier 2'
              : 'Tier 3',
      }));

    return [...scoredPages, ...scoredMts];
  }, [query, isHi]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const el = itemRefs.current[activeIndex];
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const handleSelectItem = useCallback(
    (item: PaletteResultItem) => {
      onOpenChange(false);
      if (
        item.kind === 'micro_theme' &&
        item.microThemeSlug &&
        pathname === '/explore'
      ) {
        window.dispatchEvent(
          new CustomEvent('sahitick:select-micro-theme', {
            detail: { slug: item.microThemeSlug },
          })
        );
        router.replace(item.href);
        return;
      }
      router.push(item.href);
    },
    [onOpenChange, pathname, router]
  );

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = results[activeIndex];
      if (target) {
        handleSelectItem(target);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onOpenChange(false);
    }
  };

  if (!open) return null;

  const pageResults = results.filter((r) => r.kind === 'page');
  const mtResults = results.filter((r) => r.kind === 'micro_theme');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isHi ? 'क्विक स्विचर' : 'Quick Switcher'}
      onClick={() => onOpenChange(false)}
      className="fixed inset-0 z-[70] flex items-start justify-center bg-[#1A1815]/45 px-4 pt-[10vh] backdrop-blur-[3px] dark:bg-black/65"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in w-full max-w-xl overflow-hidden rounded-2xl border border-stone-200/80 bg-[#FBF8F1] shadow-[0_18px_48px_rgba(26,24,21,0.16)] dark:border-zinc-800/80 dark:bg-[#1D1B18] dark:shadow-[0_24px_56px_rgba(0,0,0,0.55)]"
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-2.5 border-b border-[#DED5C3]/85 px-4 py-3 dark:border-[#2E2A24]">
          <Search className="h-4 w-4 shrink-0 text-[#5C564C] dark:text-[#A39B8E]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={
              isHi
                ? 'पेज या 242 GS-1 माइक्रो-थीम खोजें (जैसे Writs, RBI, Monsoon)…'
                : 'Jump to page or search 242 GS-1 micro-themes (Writs, RBI, Monsoon)…'
            }
            className={`w-full bg-transparent text-sm text-[#1A1815] placeholder:text-[#5C564C] focus:outline-none dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E] ${langFont}`}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="rounded-md p-1 text-[#5C564C] transition hover:bg-[#EDE6D6] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#26231E] dark:hover:text-[#F3EFE6]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] sm:inline-block">
            Esc
          </kbd>
        </div>

        {/* Scrollable Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p
                className={`text-xs font-medium text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
              >
                {isHi
                  ? `"${query}" से कोई पेज या माइक्रो-थीम नहीं मिली`
                  : `No pages or micro-themes matching "${query}"`}
              </p>
              <p className="mt-1 font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
                Try Polity, Writs, Monetary Policy, Monsoon, Tiger Reserves…
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {pageResults.length > 0 && (
                <div>
                  <div className="px-2.5 pb-1 pt-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                    {isHi ? 'मुख्य पेज' : 'Core Pages'}
                  </div>
                  <div className="space-y-0.5">
                    {pageResults.map((item) => {
                      const idx = results.findIndex((r) => r.id === item.id);
                      const isActive = idx === activeIndex;
                      const Icon = item.Icon;
                      return (
                        <button
                          key={item.id}
                          ref={(el) => {
                            itemRefs.current[idx] = el;
                          }}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => handleSelectItem(item)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                            isActive
                              ? 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                              : 'text-[#1A1815] hover:bg-[#EDE6D6]/65 dark:text-[#F3EFE6] dark:hover:bg-[#26231E]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                                isActive
                                  ? 'border-[#14532D]/30 bg-[#FBF8F1] text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#141311] dark:text-[#6EE7B7]'
                                  : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                              }`}
                            >
                              {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
                            </span>
                            <div className="min-w-0">
                              <div
                                className={`truncate text-xs font-semibold ${langFont}`}
                              >
                                {item.title}
                              </div>
                              <div
                                className={`truncate text-[11px] text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
                              >
                                {item.subtitle}
                              </div>
                            </div>
                          </div>
                          <ArrowRight
                            className={`h-3.5 w-3.5 shrink-0 transition-opacity ${
                              isActive ? 'opacity-100' : 'opacity-0'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {mtResults.length > 0 && (
                <div>
                  <div className="flex items-center justify-between px-2.5 pb-1 pt-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                    <span>
                      {query.trim()
                        ? isHi
                          ? 'GS-1 माइक्रो-थीम'
                          : 'GS-1 Micro-Themes'
                        : isHi
                          ? 'हाई-यील्ड माइक्रो-थीम'
                          : 'High-Yield Micro-Themes'}
                    </span>
                    <span className="metric-num">
                      {MICRO_THEME_INDEX.length} indexed
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {mtResults.map((item) => {
                      const idx = results.findIndex((r) => r.id === item.id);
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={item.id}
                          ref={(el) => {
                            itemRefs.current[idx] = el;
                          }}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => handleSelectItem(item)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                            isActive
                              ? 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                              : 'text-[#1A1815] hover:bg-[#EDE6D6]/65 dark:text-[#F3EFE6] dark:hover:bg-[#26231E]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                                isActive
                                  ? 'border-[#14532D]/30 bg-[#FBF8F1] text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#141311] dark:text-[#6EE7B7]'
                                  : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                              }`}
                            >
                              <Sparkles className="h-3 w-3" />
                            </span>
                            <div className="min-w-0">
                              <div
                                className={`truncate text-xs font-semibold ${langFont}`}
                              >
                                {item.title}
                              </div>
                              <div
                                className={`truncate text-[10.5px] text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
                              >
                                {item.subtitle}
                              </div>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {item.badge && (
                              <span className="metric-num rounded border border-[#DED5C3] bg-[#F6F1E7] px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]">
                                {item.badge}
                              </span>
                            )}
                            <ArrowRight
                              className={`h-3.5 w-3.5 transition-opacity ${
                                isActive ? 'opacity-100' : 'opacity-0'
                              }`}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Minimalist Footer Shortcut Legend */}
        <div className="flex items-center justify-between border-t border-[#DED5C3]/80 bg-[#F6F1E7]/75 px-4 py-2 font-mono text-[10px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311]/70 dark:text-[#A39B8E]">
          <div className="flex items-center gap-3">
            <span>↑↓ navigate</span>
            <span>↵ open</span>
            <span>Esc close</span>
          </div>
          <span className="metric-num">242 GS-1 topics · instant</span>
        </div>
      </div>
    </div>
  );
}
