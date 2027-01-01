'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Info,
  Search,
  X,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import {
  getReadNcertBookIds,
  MUST_READ_CORE_NCERT_BOOK_IDS,
  READINESS_STORAGE_KEYS,
  SAHITICK_READINESS_UPDATED_EVENT,
  toggleNcertBookRead,
} from '@/lib/readinessEngine';
import {
  getMainsOnlyNcertBooks,
  getNcertGuidanceForTheme,
  getNcertSummaryStats,
  getThemesCoveredByNcertBook,
  NCERT_BOOKS,
  type MainsPaperTag,
  type NcertBook,
  type NcertNecessity,
  type ThemeNcertGuidance,
} from '@/lib/ncertMapping';

// ============================================================================
// Shared types & helpers
// ============================================================================

export interface NcertGuideTheme {
  slug: string;
  name: string;
  name_hi?: string | null;
  subject: string;
  parent_theme?: string;
  question_count?: number;
  pyq_count?: number;
}

export type NcertExamMode = 'integrated' | 'prelims';
export type NcertBackground = 'first_time' | 'standard_ready';
export type NcertHistoryTrack = 'new' | 'old';

const GS_LABEL: Record<MainsPaperTag, string> = {
  GS1_HISTORY_CULTURE: 'GS-1',
  GS1_SOCIETY: 'GS-1',
  GS1_GEOGRAPHY: 'GS-1',
  GS2_POLITY_GOV: 'GS-2',
  GS2_IR: 'GS-2',
  GS3_ECONOMY: 'GS-3',
  GS3_ENV_DM: 'GS-3',
  GS4_ETHICS_ESSAY: 'GS-4',
};

function gsLabels(papers: MainsPaperTag[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < papers.length; i++) {
    const label = GS_LABEL[papers[i]];
    if (out.indexOf(label) < 0) out.push(label);
  }
  return out;
}

const NECESSITY_META: Record<
  NcertNecessity,
  { en: string; hi: string; icon: string; tone: string }
> = {
  MUST_READ: {
    en: 'NCERT Must-Read',
    hi: 'NCERT अनिवार्य',
    icon: '📘',
    tone: 'border-emerald-700/30 bg-emerald-700/10 text-emerald-900 dark:border-emerald-400/35 dark:bg-emerald-400/15 dark:text-emerald-200',
  },
  SELECTIVE_BEGINNER: {
    en: 'NCERT Selective / Beginner',
    hi: 'NCERT चयनात्मक / शुरुआती',
    icon: '📙',
    tone: 'border-amber-700/30 bg-amber-700/10 text-amber-900 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-200',
  },
  SKIP_USE_STANDARD: {
    en: 'Skip NCERT',
    hi: 'NCERT छोड़ें',
    icon: '⏭',
    tone: 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:border-slate-400/30 dark:bg-slate-400/12 dark:text-slate-300',
  },
};

const PAPER_PILL =
  'rounded border border-[#DED5C3] bg-[#F6F1E7] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]';

function shortBookTitle(title: string): string {
  return title
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .replace(/\s+—.*$/, '')
    .trim();
}

function firstChapterLabel(chapters: string): string {
  const first = chapters.split(';')[0] ?? chapters;
  return first.replace(/\s*\(.*?\)\s*/g, ' ').trim();
}

// ============================================================================
// Inline NCERT + Mains verdict pill (used in /explore micro-theme rows)
// ============================================================================

export interface NcertVerdictPillProps {
  theme: NcertGuideTheme;
  defaultOpen?: boolean;
}

export function NcertVerdictPill({
  theme,
  defaultOpen = false,
}: NcertVerdictPillProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';
  const [open, setOpen] = useState(defaultOpen);

  const g = useMemo(() => getNcertGuidanceForTheme(theme), [theme]);
  const meta = NECESSITY_META[g.necessity];
  const gs = gsLabels(g.mains_papers).join(' / ');
  const primary = g.books.length > 0 ? g.books[0] : null;

  let summary: string;
  if (primary) {
    const pre = primary.isPre2023Dropped ? ' · Pre-2023' : '';
    summary = `Cl. ${primary.classNum} ${shortBookTitle(
      pickLang(lang, primary.bookTitle_en, primary.bookTitle_hi)
    )} (${firstChapterLabel(primary.chapters)}${pre})`;
  } else {
    const alt = pickLang(lang, g.standard_alt_en, g.standard_alt_hi);
    summary = `${isHi ? 'उपयोग करें' : 'Use'} ${alt.split('+')[0].trim()}`;
  }

  return (
    <div className="mt-1.5 max-w-full">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        title={isHi ? 'NCERT विवरण देखें' : 'Toggle NCERT details'}
        className={`inline-flex max-w-full items-center gap-1 rounded-md border px-1.5 py-0.5 text-left font-mono text-[10px] font-semibold transition hover:brightness-95 ${meta.tone} ${langFont}`}
      >
        <span aria-hidden="true">{meta.icon}</span>
        <span className="truncate">
          {isHi ? meta.hi : meta.en} · {summary} · {gs}
        </span>
        {open ? (
          <ChevronUp className="h-2.5 w-2.5 shrink-0" />
        ) : (
          <ChevronDown className="h-2.5 w-2.5 shrink-0" />
        )}
      </button>

      {open && (
        <div
          className={`mt-1.5 space-y-2 rounded-xl border border-[#DED5C3]/80 bg-[#FBF8F1] p-3 text-xs leading-relaxed text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3] ${langFont}`}
        >
          {g.books.length > 0 ? (
            <ul className="space-y-1.5">
              {g.books.map((b) => (
                <li
                  key={`${b.bookId}-${b.chapters}`}
                  className="rounded-lg border border-[#DED5C3]/70 bg-[#F6F1E7] p-2 dark:border-[#2E2A24] dark:bg-[#141311]"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="metric-num rounded bg-[#1A1815] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#FBF8F1] dark:bg-[#F3EFE6] dark:text-[#141311]">
                      Cl. {b.classNum}
                    </span>
                    <span className="font-semibold">
                      {pickLang(lang, b.bookTitle_en, b.bookTitle_hi)}
                    </span>
                    {b.isPre2023Dropped && (
                      <span className="rounded border border-amber-700/30 bg-amber-700/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-900 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-200">
                        Pre-2023 PDF
                      </span>
                    )}
                    {b.isBeginnerOptional && (
                      <span className="rounded border border-slate-500/30 bg-slate-500/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-700 dark:text-slate-300">
                        {isHi ? 'शुरुआती वैकल्पिक' : 'Beginner optional'}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 font-mono text-[10.5px] text-emerald-800 dark:text-emerald-300">
                    {b.chapters}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                    {pickLang(lang, b.focus_en, b.focus_hi)}
                  </div>
                </li>
              ))}
            </ul>
          ) : null}

          <p>
            <strong className="font-mono text-[10px] uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              {g.necessity === 'SKIP_USE_STANDARD'
                ? isHi
                  ? 'क्यों छोड़ें: '
                  : 'Why skip: '
                : isHi
                  ? 'क्यों: '
                  : 'Why: '}
            </strong>
            {pickLang(lang, g.why_en, g.why_hi)}
          </p>
          <p>
            <strong className="font-mono text-[10px] uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
              {isHi ? 'मेन्स लिंक: ' : 'Mains linkage: '}
            </strong>
            {pickLang(lang, g.mains_linkage_en, g.mains_linkage_hi)}
          </p>
          {g.old_history_alt && (
            <p>
              <strong className="font-mono text-[10px] uppercase tracking-wider text-amber-800 dark:text-amber-300">
                {isHi ? 'पुरानी NCERT: ' : 'Old NCERT: '}
              </strong>
              {g.old_history_alt.author} —{' '}
              {pickLang(
                lang,
                g.old_history_alt.bookTitle_en,
                g.old_history_alt.bookTitle_hi
              )}{' '}
              · {pickLang(lang, g.old_history_alt.focus_en, g.old_history_alt.focus_hi)}
            </p>
          )}
          <p>
            <strong className="font-mono text-[10px] uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              {isHi ? 'मानक पुस्तक: ' : 'Standard book: '}
            </strong>
            {pickLang(lang, g.standard_alt_en, g.standard_alt_hi)}
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Main NCERT Guide tab
// ============================================================================

export interface NcertGuideTabProps {
  themes: NcertGuideTheme[];
  onJumpToTheme: (slug: string) => void;
}

type ClassBandFilter = 'all' | 'core' | 'mains' | 'selective';
type SubjectFilter =
  | 'all'
  | 'geography'
  | 'history'
  | 'polity_ir'
  | 'economy'
  | 'society'
  | 'env_sci';
type SubView = 'books' | 'audit';
type NecessityFilter = 'ALL' | NcertNecessity;

function bookSubjectKey(book: NcertBook): SubjectFilter {
  const s = book.subject.toLowerCase();
  if (s.indexOf('geography') >= 0) return 'geography';
  if (s.indexOf('history') >= 0) return 'history';
  if (s.indexOf('polity') >= 0 || s === 'ir') return 'polity_ir';
  if (s.indexOf('economy') >= 0) return 'economy';
  if (s.indexOf('society') >= 0) return 'society';
  return 'env_sci';
}

function segBtn(active: boolean): string {
  return `rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
    active
      ? 'bg-[#1A1815] text-[#FBF8F1] dark:bg-[#F3EFE6] dark:text-[#141311]'
      : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
  }`;
}

function pillBtn(active: boolean): string {
  return `rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition ${
    active
      ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
      : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
  }`;
}

export default function NcertGuideTab({
  themes,
  onJumpToTheme,
}: NcertGuideTabProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';
  const t = (en: string, hi: string): string => (isHi ? hi : en);

  const [examMode, setExamMode] = useState<NcertExamMode>('integrated');
  const [background, setBackground] = useState<NcertBackground>('first_time');
  const [historyTrack, setHistoryTrack] = useState<NcertHistoryTrack>('new');
  const [legendOpen, setLegendOpen] = useState(false);
  const [subView, setSubView] = useState<SubView>('books');

  const [bandFilter, setBandFilter] = useState<ClassBandFilter>('all');
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>('all');
  const [expandedBooks, setExpandedBooks] = useState<Record<string, boolean>>({});
  const [readBookIds, setReadBookIds] = useState<string[]>([]);

  useEffect(() => {
    const syncReadBooks = () => setReadBookIds(getReadNcertBookIds());
    syncReadBooks();
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === READINESS_STORAGE_KEYS.NCERT_READ_BOOKS) {
        syncReadBooks();
      }
    };
    window.addEventListener(SAHITICK_READINESS_UPDATED_EVENT, syncReadBooks);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(
        SAHITICK_READINESS_UPDATED_EVENT,
        syncReadBooks
      );
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const readBookSet = useMemo(() => new Set<string>(readBookIds), [readBookIds]);
  const totalCoreCount = MUST_READ_CORE_NCERT_BOOK_IDS.length;
  const readCoreCount = useMemo(() => {
    let count = 0;
    for (let i = 0; i < MUST_READ_CORE_NCERT_BOOK_IDS.length; i += 1) {
      if (readBookSet.has(MUST_READ_CORE_NCERT_BOOK_IDS[i])) {
        count += 1;
      }
    }
    return count;
  }, [readBookSet]);

  const handleToggleBookRead = (bookId: string) => {
    setReadBookIds(toggleNcertBookRead(bookId));
  };

  const [query, setQuery] = useState('');
  const [necessityFilter, setNecessityFilter] = useState<NecessityFilter>('ALL');
  const [auditLimit, setAuditLimit] = useState(60);

  const stats = useMemo(() => getNcertSummaryStats(themes), [themes]);
  const mainsBooks = useMemo(() => getMainsOnlyNcertBooks(), []);
  const isPrelimsOnly = examMode === 'prelims';

  const guidanceRows = useMemo(
    () =>
      themes.map((theme) => ({
        theme,
        g: getNcertGuidanceForTheme(theme),
      })),
    [themes]
  );

  const visibleBooks = useMemo(() => {
    return NCERT_BOOKS.filter((book) => {
      if (isPrelimsOnly && book.exam_relevance === 'MAINS_CORE') return false;
      if (bandFilter === 'core') {
        if (book.classBand !== 'CLASS_11_12' || book.priority === 'MAINS_GOLDMINE') {
          return false;
        }
      } else if (bandFilter === 'mains') {
        if (book.priority !== 'MAINS_GOLDMINE') return false;
      } else if (bandFilter === 'selective') {
        if (book.classBand !== 'CLASS_6_10') return false;
      }
      if (subjectFilter !== 'all' && bookSubjectKey(book) !== subjectFilter) {
        return false;
      }
      return true;
    });
  }, [isPrelimsOnly, bandFilter, subjectFilter]);

  const coverageByBook = useMemo(() => {
    const out: Record<string, NcertGuideTheme[]> = {};
    for (let i = 0; i < NCERT_BOOKS.length; i++) {
      const id = NCERT_BOOKS[i].id;
      out[id] = getThemesCoveredByNcertBook(id, themes);
    }
    return out;
  }, [themes]);

  const auditRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return guidanceRows.filter(({ theme, g }) => {
      if (necessityFilter !== 'ALL' && g.necessity !== necessityFilter) {
        return false;
      }
      if (!q) return true;
      const hay = [
        theme.name,
        theme.name_hi ?? '',
        theme.subject,
        theme.parent_theme ?? '',
        ...g.books.map((b) => `${b.bookTitle_en} ${b.chapters}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }, [guidanceRows, query, necessityFilter]);

  const toggleBook = (id: string) =>
    setExpandedBooks((prev) => ({ ...prev, [id]: !prev[id] }));

  const renderBookCard = (book: NcertBook) => {
    const isOldTrack = historyTrack === 'old' && Boolean(book.old_ncert_alt);
    const alt = book.old_ncert_alt;
    const dimmed =
      background === 'standard_ready' && book.priority === 'BEGINNER_FOUNDATION';
    const isMains = book.exam_relevance === 'MAINS_CORE';
    const covered = coverageByBook[book.id] ?? [];
    let pyqTotal = 0;
    for (let i = 0; i < covered.length; i++) {
      pyqTotal += covered[i].pyq_count ?? 0;
    }
    const open = Boolean(expandedBooks[book.id]);
    const priorityLabel: Record<NcertBook['priority'], [string, string, string]> = {
      MUST_READ_CORE: [
        'Must-Read Core',
        'अनिवार्य मूल',
        NECESSITY_META.MUST_READ.tone,
      ],
      SELECTIVE_CHAPTERS: [
        'Selective Chapters',
        'चयनात्मक अध्याय',
        NECESSITY_META.SELECTIVE_BEGINNER.tone,
      ],
      MAINS_GOLDMINE: [
        'Mains Goldmine',
        'मेन्स खज़ाना',
        'border-indigo-700/30 bg-indigo-700/10 text-indigo-900 dark:border-indigo-400/35 dark:bg-indigo-400/15 dark:text-indigo-200',
      ],
      BEGINNER_FOUNDATION: [
        'Beginner Foundation',
        'शुरुआती आधार',
        NECESSITY_META.SELECTIVE_BEGINNER.tone,
      ],
    };
    const pr = priorityLabel[book.priority];
    const relevanceLabel: Record<NcertBook['exam_relevance'], [string, string]> = {
      PRELIMS_AND_MAINS: ['Prelims + Mains', 'प्रीलिम्स + मेन्स'],
      PRELIMS_HEAVY: ['Prelims-Heavy', 'प्रीलिम्स-प्रधान'],
      MAINS_CORE: ['Mains Core', 'मेन्स कोर'],
    };

    return (
      <article
        key={book.id}
        className={`rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-4 transition dark:border-[#2E2A24] dark:bg-[#1D1B18] ${
          dimmed ? 'opacity-55' : ''
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="metric-num rounded bg-[#1A1815] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FBF8F1] dark:bg-[#F3EFE6] dark:text-[#141311]">
            {book.classBand === 'CLASS_6_10' && book.classNum === 6
              ? 'Cl. 6–8'
              : book.id === 'sci-6-10-selective'
                ? 'Cl. 8–10'
                : book.id === 'pol-econ-9-10-base'
                  ? 'Cl. 9–10'
                  : `Cl. ${book.classNum}`}
          </span>
          <span
            className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${pr[2]}`}
          >
            {isHi ? pr[1] : pr[0]}
          </span>
          <span className={PAPER_PILL}>
            {isHi
              ? relevanceLabel[book.exam_relevance][1]
              : relevanceLabel[book.exam_relevance][0]}
          </span>
          {gsLabels(book.mains_papers).map((label) => (
            <span key={label} className={PAPER_PILL}>
              {label}
            </span>
          ))}
          {dimmed && (
            <span className="rounded border border-slate-500/30 bg-slate-500/10 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-slate-700 dark:text-slate-300">
              {t('Safe to skip', 'छोड़ना सुरक्षित')}
            </span>
          )}
          <button
            type="button"
            aria-pressed={readBookSet.has(book.id)}
            onClick={() => handleToggleBookRead(book.id)}
            className={`ml-auto inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
              readBookSet.has(book.id)
                ? 'border-[#14532D]/40 bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#14532D]/45 hover:text-[#14532D] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#6EE7B7]'
            }`}
          >
            {readBookSet.has(book.id) && <Check className="h-2.5 w-2.5" />}
            <span>
              {readBookSet.has(book.id)
                ? t('Read', 'पूर्ण')
                : t('Mark Read', 'पढ़ा चिह्नित करें')}
            </span>
          </button>
        </div>

        <h3
          className={`mt-2 text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
        >
          {isOldTrack && alt
            ? pickLang(lang, alt.title_en, alt.title_hi)
            : pickLang(lang, book.title_en, book.title_hi)}
        </h3>
        {isOldTrack && alt && (
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[10.5px] text-amber-800 dark:text-amber-300">
            <span className="rounded border border-amber-700/30 bg-amber-700/10 px-1.5 py-0.5 font-bold">
              {t('Old NCERT', 'पुरानी NCERT')} · {alt.author}
            </span>
            <span className="text-[#5C564C] dark:text-[#A39B8E]">
              {t('New:', 'नई:')} {shortBookTitle(book.title_en)}
            </span>
          </div>
        )}

        <p
          className={`mt-1 text-[11px] text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
        >
          {pickLang(lang, book.who_needs_en, book.who_needs_hi)}
        </p>

        {book.edition_note_en && !isOldTrack && (
          <p
            className={`mt-1.5 text-[11px] leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
          >
            <Info className="mr-1 inline h-3 w-3 align-[-2px]" />
            {pickLang(lang, book.edition_note_en, book.edition_note_hi)}
          </p>
        )}

        {/* Read chapters (or Old NCERT reading focus) */}
        {isOldTrack && alt ? (
          <div className="mt-2.5 space-y-1.5">
            <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              {t('Read focus (Old NCERT)', 'पढ़ने का फोकस (पुरानी NCERT)')}
            </div>
            <p className={`text-xs text-[#1A1815] dark:text-[#E5DFD3] ${langFont}`}>
              {pickLang(lang, alt.read_focus_en, alt.read_focus_hi)}
            </p>
            <p
              className={`rounded-lg border border-amber-700/25 bg-amber-700/[0.07] px-2 py-1.5 text-[11px] text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200 ${langFont}`}
            >
              {pickLang(lang, alt.rule_en, alt.rule_hi)}{' '}
              <em>
                {t(
                  'Tip: Skim New Themes I–III source boxes for Prelims terms.',
                  'सुझाव: प्रीलिम्स शब्दों हेतु नई थीम्स I–III के स्रोत-बॉक्स देखें।'
                )}
              </em>
            </p>
          </div>
        ) : (
          <div className="mt-2.5">
            <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              {t('Read Chapters', 'पढ़ने योग्य अध्याय')}
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {book.read_chapters.map((ch) => (
                <span
                  key={ch}
                  className="rounded border border-emerald-700/25 bg-emerald-700/[0.07] px-1.5 py-0.5 text-[10.5px] font-medium text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200"
                >
                  {ch}
                </span>
              ))}
            </div>
          </div>
        )}

        {book.dropped_but_important && book.dropped_but_important.length > 0 && (
          <div className="mt-2.5 rounded-xl border border-amber-700/30 bg-amber-700/[0.08] p-2.5 dark:border-amber-400/35 dark:bg-amber-400/10">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              {t(
                'Dropped in 2023–26 Rationalisation — Still Tested',
                '2023–26 युक्तिकरण में हटाया गया — फिर भी पूछा जाता है'
              )}
            </div>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-amber-900 dark:text-amber-100">
              {book.dropped_but_important.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
        )}

        {book.skip_chapters.length > 0 && (
          <div className="mt-2.5">
            <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              {t('Safe to Skip', 'छोड़ना सुरक्षित')}
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {book.skip_chapters.map((ch) => (
                <span
                  key={ch}
                  className="rounded border border-slate-500/25 bg-slate-500/[0.07] px-1.5 py-0.5 text-[10.5px] text-slate-600 dark:text-slate-400"
                >
                  {ch}
                </span>
              ))}
            </div>
          </div>
        )}

        <p
          className={`mt-2.5 text-[11.5px] leading-relaxed text-indigo-900 dark:text-indigo-200 ${langFont}`}
        >
          <strong className="font-mono text-[9.5px] uppercase tracking-wider">
            {t('Mains GS Angle: ', 'मेन्स GS कोण: ')}
          </strong>
          {pickLang(lang, book.mains_angle_en, book.mains_angle_hi)}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#DED5C3]/70 pt-2.5 dark:border-[#2E2A24]">
          <span className="metric-num font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
            {isMains && covered.length === 0
              ? t('Mains GS syllabus coverage', 'मेन्स GS पाठ्यक्रम कवरेज')
              : `${t('Covers', 'कवर')} ${covered.length} ${t('Themes', 'थीम')} · ${pyqTotal} PYQs`}
          </span>
          <button
            type="button"
            onClick={() => toggleBook(book.id)}
            aria-expanded={open}
            className="inline-flex items-center gap-1 rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1 text-[11px] font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3]"
          >
            {isMains
              ? t('Mains topics', 'मेन्स विषय')
              : t('Matched themes', 'संबद्ध थीम')}
            {open ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </button>
        </div>

        {open && (
          <div className="mt-2.5 space-y-1.5">
            {isMains && (
              <div className="rounded-lg border border-indigo-700/25 bg-indigo-700/[0.06] p-2.5 dark:border-indigo-400/30 dark:bg-indigo-400/10">
                <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-indigo-900 dark:text-indigo-200">
                  {t('Mains GS syllabus topics covered', 'मेन्स GS पाठ्यक्रम विषय')} ·{' '}
                  {gsLabels(book.mains_papers).join(' / ')}
                </div>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-[#1A1815] dark:text-[#E5DFD3]">
                  {book.read_chapters.map((ch) => (
                    <li key={ch}>{ch}</li>
                  ))}
                </ul>
              </div>
            )}
            {covered.length === 0 && !isMains && (
              <p className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                {t('No loaded micro-themes reference this book.', 'कोई माइक्रो-थीम इस पुस्तक से जुड़ी नहीं है।')}
              </p>
            )}
            {covered.map((theme) => {
              const g = getNcertGuidanceForTheme(theme);
              let chapter = '';
              for (let i = 0; i < g.books.length; i++) {
                if (g.books[i].bookId === book.id) {
                  chapter = g.books[i].chapters;
                  break;
                }
              }
              return (
                <div
                  key={theme.slug}
                  className="flex flex-col justify-between gap-1.5 rounded-lg border border-[#DED5C3]/70 bg-[#F6F1E7] px-2.5 py-2 dark:border-[#2E2A24] dark:bg-[#141311] sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className={`truncate text-xs font-semibold ${langFont}`}>
                      {pickLang(lang, theme.name, theme.name_hi)}
                    </div>
                    <div className="truncate font-mono text-[10.5px] text-emerald-800 dark:text-emerald-300">
                      {chapter}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJumpToTheme(theme.slug)}
                    className="inline-flex shrink-0 items-center gap-1 font-mono text-[10.5px] font-semibold text-[#14532D] hover:underline dark:text-[#34A876]"
                  >
                    {t('Practice PYQs', 'PYQ अभ्यास')}
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </article>
    );
  };

  const renderAuditRow = (
    theme: NcertGuideTheme,
    g: ThemeNcertGuidance
  ) => {
    const meta = NECESSITY_META[g.necessity];
    const useOld =
      historyTrack === 'old' && Boolean(g.old_history_alt) && g.books.length > 0;
    const gs = gsLabels(g.mains_papers);
    return (
      <div
        key={theme.slug}
        className="rounded-xl border border-[#DED5C3] bg-[#FBF8F1] p-3 dark:border-[#2E2A24] dark:bg-[#1D1B18]"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`text-sm font-semibold ${langFont}`}>
            {pickLang(lang, theme.name, theme.name_hi)}
          </span>
          <span className="font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
            {theme.subject}
          </span>
          <span
            className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${meta.tone}`}
          >
            {isHi ? meta.hi : meta.en}
          </span>
          {gs.map((label) => (
            <span key={label} className={PAPER_PILL}>
              {label}
            </span>
          ))}
          {(theme.pyq_count ?? 0) > 0 && (
            <span className="metric-num font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
              {theme.pyq_count} PYQs
            </span>
          )}
        </div>

        {useOld && g.old_history_alt ? (
          <div
            className={`mt-1.5 rounded-lg border border-amber-700/25 bg-amber-700/[0.07] px-2 py-1.5 text-[11px] text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200 ${langFont}`}
          >
            <strong>{g.old_history_alt.author}</strong> —{' '}
            {pickLang(
              lang,
              g.old_history_alt.bookTitle_en,
              g.old_history_alt.bookTitle_hi
            )}
            : {pickLang(lang, g.old_history_alt.focus_en, g.old_history_alt.focus_hi)}
            <div className="mt-0.5 text-[10.5px] opacity-80">
              {t(
                'Tip: Skim New Themes I–III source boxes for Prelims terms.',
                'सुझाव: प्रीलिम्स शब्दों हेतु नई थीम्स I–III के स्रोत-बॉक्स देखें।'
              )}
            </div>
          </div>
        ) : g.books.length > 0 ? (
          <ul className="mt-1.5 space-y-1">
            {g.books.map((b) => {
              const dim =
                background === 'standard_ready' && b.isBeginnerOptional;
              return (
                <li
                  key={`${b.bookId}-${b.chapters}`}
                  className={`text-[11px] ${dim ? 'opacity-50' : ''}`}
                >
                  <span className="metric-num mr-1.5 rounded bg-[#1A1815] px-1 py-0.5 font-mono text-[9px] font-bold text-[#FBF8F1] dark:bg-[#F3EFE6] dark:text-[#141311]">
                    Cl. {b.classNum}
                  </span>
                  <span className={`font-semibold ${langFont}`}>
                    {pickLang(lang, b.bookTitle_en, b.bookTitle_hi)}
                  </span>
                  <span className="font-mono text-emerald-800 dark:text-emerald-300">
                    {' '}
                    · {b.chapters}
                  </span>
                  {b.isPre2023Dropped && (
                    <span className="ml-1.5 rounded border border-amber-700/30 bg-amber-700/10 px-1 py-0.5 font-mono text-[9px] font-bold text-amber-900 dark:text-amber-200">
                      Pre-2023 PDF
                    </span>
                  )}
                  {b.isBeginnerOptional && (
                    <span className="ml-1.5 font-mono text-[9px] text-slate-600 dark:text-slate-400">
                      {t('(beginner optional)', '(शुरुआती वैकल्पिक)')}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p
            className={`mt-1.5 text-[11px] text-slate-700 dark:text-slate-300 ${langFont}`}
          >
            ⏭ {t('Use', 'उपयोग करें')}:{' '}
            {pickLang(lang, g.standard_alt_en, g.standard_alt_hi)}
          </p>
        )}

        <p
          className={`mt-1.5 text-[11px] leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
        >
          {pickLang(lang, g.why_en, g.why_hi)}
        </p>
        <p
          className={`mt-1 text-[11px] leading-relaxed text-indigo-900 dark:text-indigo-200 ${langFont}`}
        >
          <strong className="font-mono text-[9.5px] uppercase tracking-wider">
            {gs.join(' / ')} ·{' '}
          </strong>
          {pickLang(lang, g.mains_linkage_en, g.mains_linkage_hi)}
        </p>

        <div className="mt-2 flex justify-end">
          <button
            type="button"
            onClick={() => onJumpToTheme(theme.slug)}
            className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-[#14532D] hover:underline dark:text-[#34A876]"
          >
            {t('Practice PYQs', 'PYQ अभ्यास')}
            <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <section aria-label="NCERT Guide" className="space-y-4">
      {/* Control Bar */}
      <div className="space-y-2.5 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-3 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              {t('Exam Mode', 'परीक्षा मोड')}
            </span>
            <div className="inline-flex rounded-lg border border-[#DED5C3] bg-[#F6F1E7] p-0.5 dark:border-[#2E2A24] dark:bg-[#141311]">
              <button
                type="button"
                aria-pressed={examMode === 'integrated'}
                onClick={() => setExamMode('integrated')}
                className={segBtn(examMode === 'integrated')}
              >
                {t('Prelims + Mains (Integrated)', 'प्रीलिम्स + मेन्स (एकीकृत)')}
              </button>
              <button
                type="button"
                aria-pressed={examMode === 'prelims'}
                onClick={() => setExamMode('prelims')}
                className={segBtn(examMode === 'prelims')}
              >
                {t('Prelims Focus Only', 'केवल प्रीलिम्स')}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              {t('Background', 'पृष्ठभूमि')}
            </span>
            <div className="inline-flex rounded-lg border border-[#DED5C3] bg-[#F6F1E7] p-0.5 dark:border-[#2E2A24] dark:bg-[#141311]">
              <button
                type="button"
                aria-pressed={background === 'first_time'}
                onClick={() => setBackground('first_time')}
                className={segBtn(background === 'first_time')}
              >
                {t('First-Time / Weak Base', 'पहली बार / कमज़ोर आधार')}
              </button>
              <button
                type="button"
                aria-pressed={background === 'standard_ready'}
                onClick={() => setBackground('standard_ready')}
                className={segBtn(background === 'standard_ready')}
              >
                {t('Standard Books Ready', 'मानक पुस्तकें तैयार')}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              {t('History Track', 'इतिहास ट्रैक')}
            </span>
            <div className="inline-flex rounded-lg border border-[#DED5C3] bg-[#F6F1E7] p-0.5 dark:border-[#2E2A24] dark:bg-[#141311]">
              <button
                type="button"
                aria-pressed={historyTrack === 'new'}
                onClick={() => setHistoryTrack('new')}
                className={segBtn(historyTrack === 'new')}
              >
                {t('New NCERT (Themes I–III)', 'नई NCERT (थीम्स I–III)')}
              </button>
              <button
                type="button"
                aria-pressed={historyTrack === 'old'}
                onClick={() => setHistoryTrack('old')}
                className={segBtn(historyTrack === 'old')}
              >
                {t(
                  'Old NCERT (RS Sharma · Satish · Bipan)',
                  'पुरानी NCERT (आर.एस. शर्मा · सतीश · बिपन)'
                )}
              </button>
            </div>
          </div>
        </div>

        {historyTrack === 'old' && (
          <p className={`text-[11px] text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}>
            {t(
              'Tip: Skim New Themes I–III source boxes for Prelims terms. Non-History subjects always use New NCERTs (+ Pre-2023 dropped chapters).',
              'सुझाव: प्रीलिम्स शब्दों हेतु नई थीम्स I–III के स्रोत-बॉक्स देखें। गैर-इतिहास विषय सदैव नई NCERT (+ पूर्व-2023 हटाए अध्याय) से पढ़ें।'
            )}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            aria-expanded={legendOpen}
            onClick={() => setLegendOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-[#14532D] hover:underline dark:text-[#34A876]"
          >
            <BookOpen className="h-3 w-3" />
            {t('3 Editions Explained', '3 संस्करण समझें')}
            {legendOpen ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </button>
          <span className="metric-num inline-flex items-center gap-1.5 rounded-md border border-[#14532D]/25 bg-[#14532D]/[0.07] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/12 dark:text-[#6EE7B7]">
            <Check className="h-3 w-3" />
            <span>
              {readCoreCount}/{totalCoreCount}{' '}
              {t('Core NCERTs Read', 'कोर NCERT पूर्ण')}
            </span>
          </span>
        </div>
        <div>
          {legendOpen && (
            <ul
              className={`mt-1.5 space-y-1 rounded-lg border border-[#DED5C3]/80 bg-[#F6F1E7] p-2.5 text-[11px] text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] ${langFont}`}
            >
              <li>
                <strong>{t('Classic Old NCERT:', 'क्लासिक पुरानी NCERT:')}</strong>{' '}
                {t(
                  'Pre-2005 History ONLY (R.S. Sharma, Satish Chandra, Bipan Chandra, Arjun Dev).',
                  'केवल 2005-पूर्व इतिहास (आर.एस. शर्मा, सतीश चंद्र, बिपन चंद्र, अर्जुन देव)।'
                )}
              </li>
              <li>
                <strong>{t('Pre-2023 New NCERT:', 'पूर्व-2023 नई NCERT:')}</strong>{' '}
                {t(
                  'Needed ONLY for dropped high-yield chapters (Soils, Environmental Issues, Mughal Courts, Manufacturing Industries, Minerals & Rocks).',
                  'केवल हटाए गए अध्यायों हेतु (मृदा, पर्यावरण के मुद्दे, मुगल दरबार, निर्माण उद्योग, खनिज एवं शैल)।'
                )}
              </li>
              <li>
                <strong>
                  {t('2025–27 Rationalised / NCF NCERT:', '2025–27 युक्तिकृत / NCF NCERT:')}
                </strong>{' '}
                {t(
                  'Current print editions (including Cl. 6–8 Exploring Society).',
                  'वर्तमान मुद्रित संस्करण (कक्षा 6–8 Exploring Society सहित)।'
                )}
              </li>
            </ul>
          )}
        </div>
      </div>

      {/* Summary strip */}
      <div className="metric-num grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl border border-emerald-700/25 bg-emerald-700/[0.07] px-3 py-2 dark:border-emerald-400/30 dark:bg-emerald-400/10">
          <div className="font-mono text-lg font-bold text-emerald-900 dark:text-emerald-200">
            {stats.mustRead}
          </div>
          <div className="text-[10.5px] font-semibold text-emerald-900 dark:text-emerald-200">
            {t('Must-Read NCERT', 'अनिवार्य NCERT')}
          </div>
        </div>
        <div className="rounded-xl border border-amber-700/25 bg-amber-700/[0.07] px-3 py-2 dark:border-amber-400/30 dark:bg-amber-400/10">
          <div className="font-mono text-lg font-bold text-amber-900 dark:text-amber-200">
            {stats.selectiveBeginner}
          </div>
          <div className="text-[10.5px] font-semibold text-amber-900 dark:text-amber-200">
            {t('Selective / Beginner', 'चयनात्मक / शुरुआती')}
          </div>
        </div>
        <div className="rounded-xl border border-slate-500/25 bg-slate-500/[0.07] px-3 py-2 dark:border-slate-400/30 dark:bg-slate-400/10">
          <div className="font-mono text-lg font-bold text-slate-700 dark:text-slate-300">
            {stats.skipStandard}
          </div>
          <div className="text-[10.5px] font-semibold text-slate-700 dark:text-slate-300">
            {t('Skip NCERT → Standard', 'NCERT छोड़ें → मानक')}
          </div>
        </div>
        <div className="rounded-xl border border-indigo-700/25 bg-indigo-700/[0.07] px-3 py-2 dark:border-indigo-400/30 dark:bg-indigo-400/10">
          <div className="font-mono text-lg font-bold text-indigo-900 dark:text-indigo-200">
            {isPrelimsOnly ? 0 : mainsBooks.length}
          </div>
          <div className="text-[10.5px] font-semibold text-indigo-900 dark:text-indigo-200">
            {t('Mains Goldmines (books)', 'मेन्स खज़ाना (पुस्तकें)')}
          </div>
        </div>
      </div>

      {/* Sub-view switch */}
      <div className="inline-flex rounded-lg border border-[#DED5C3] bg-[#F6F1E7] p-0.5 dark:border-[#2E2A24] dark:bg-[#141311]">
        <button
          type="button"
          aria-pressed={subView === 'books'}
          onClick={() => setSubView('books')}
          className={segBtn(subView === 'books')}
        >
          {t('By NCERT Book & Class', 'पुस्तक व कक्षा अनुसार')}
        </button>
        <button
          type="button"
          aria-pressed={subView === 'audit'}
          onClick={() => setSubView('audit')}
          className={segBtn(subView === 'audit')}
        >
          {t(`By ${stats.totalThemes}-Theme Audit`, `${stats.totalThemes}-थीम ऑडिट`)}
        </button>
      </div>

      {subView === 'books' ? (
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(
                [
                  ['all', 'All (6–12)', 'सभी (6–12)'],
                  ['core', 'Class 11–12 Core', 'कक्षा 11–12 कोर'],
                  ['mains', 'Mains Goldmines', 'मेन्स खज़ाना'],
                  ['selective', 'Class 6–10 Selective', 'कक्षा 6–10 चयनात्मक'],
                ] as Array<[ClassBandFilter, string, string]>
              ).map(([key, en, hi]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setBandFilter(key)}
                  className={pillBtn(bandFilter === key)}
                >
                  {isHi ? hi : en}
                </button>
              ))}
            </div>
            <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(
                [
                  ['all', 'All', 'सभी'],
                  ['geography', 'Geography', 'भूगोल'],
                  ['history', 'History & Art', 'इतिहास व कला'],
                  ['polity_ir', 'Polity & IR', 'राजव्यवस्था व IR'],
                  ['economy', 'Economy', 'अर्थव्यवस्था'],
                  ['society', 'Society (GS-1)', 'समाज (GS-1)'],
                  ['env_sci', 'Env & Science', 'पर्यावरण व विज्ञान'],
                ] as Array<[SubjectFilter, string, string]>
              ).map(([key, en, hi]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSubjectFilter(key)}
                  className={pillBtn(subjectFilter === key)}
                >
                  {isHi ? hi : en}
                </button>
              ))}
            </div>
          </div>

          {visibleBooks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DED5C3] p-8 text-center text-xs text-[#5C564C] dark:border-[#2E2A24] dark:text-[#A39B8E]">
              {t('No NCERT books match these filters.', 'इन फ़िल्टरों से कोई पुस्तक नहीं मिली।')}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {visibleBooks.map(renderBookCard)}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setAuditLimit(60);
                }}
                placeholder={
                  isHi
                    ? '"मृदा", "मौद्रिक नीति", "भक्ति" खोजें…'
                    : 'Search "Soils", "Monetary Policy", "Bhakti"…'
                }
                className="w-full rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-2 pl-8 pr-7 text-xs text-[#1A1815] placeholder:text-[#5C564C] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E]"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="flex flex-nowrap gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(
                [
                  ['ALL', `All (${stats.totalThemes})`, `सभी (${stats.totalThemes})`],
                  ['MUST_READ', 'Must-Read', 'अनिवार्य'],
                  ['SELECTIVE_BEGINNER', 'Selective / Beginner', 'चयनात्मक / शुरुआती'],
                  ['SKIP_USE_STANDARD', 'Skip → Standard', 'छोड़ें → मानक'],
                ] as Array<[NecessityFilter, string, string]>
              ).map(([key, en, hi]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setNecessityFilter(key);
                    setAuditLimit(60);
                  }}
                  className={pillBtn(necessityFilter === key)}
                >
                  {isHi ? hi : en}
                </button>
              ))}
            </div>
          </div>

          <div className="metric-num font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
            {auditRows.length} {t('themes', 'थीम')}
          </div>

          {auditRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DED5C3] p-8 text-center text-xs text-[#5C564C] dark:border-[#2E2A24] dark:text-[#A39B8E]">
              {t('No themes match your search.', 'आपकी खोज से कोई थीम नहीं मिली।')}
            </div>
          ) : (
            <div className="space-y-2">
              {auditRows.slice(0, auditLimit).map(({ theme, g }) =>
                renderAuditRow(theme, g)
              )}
              {auditRows.length > auditLimit && (
                <button
                  type="button"
                  onClick={() => setAuditLimit((n) => n + 60)}
                  className="w-full rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-2 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3]"
                >
                  {t('Show more', 'और दिखाएँ')} ({auditRows.length - auditLimit})
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
