// SahiTick Deterministic Prelims Readiness & Pass Probability Analytics Engine
// Zero-DB-migration, strict ES5-safe TypeScript (zero `any`, all Map/Set iterations via Array.from).
// Every study action (PYQs, Timed Mocks, 7/11/21 Revision, Mistake Vault, Atlas Recall, NCERT Core)
// dynamically updates Prelims Ready % (0–100%) and Prelims Pass Probability % (capped at 92%).

import { NCERT_BOOKS } from '@/lib/ncertMapping';
import {
  CANONICAL_MICRO_THEMES,
  CANONICAL_SUBJECTS,
} from '@/lib/plannerEngine';

// ============================================================================
// 1. Storage Keys, Live Broadcast Event & Local Study-Progress Helpers
// ============================================================================

export const SAHITICK_READINESS_UPDATED_EVENT = 'sahitick:readiness-updated';

export const READINESS_STORAGE_KEYS = {
  NCERT_READ_BOOKS: 'sahitick_ncert_read_books_v1',
  CUTOFF_CATEGORY: 'sahitick_cutoff_category_v1',
  ATLAS_RECALL_STATS: 'sahitick_atlas_recall_stats_v1',
  READINESS_SNAPSHOT: 'sahitick_readiness_snapshot_v1',
} as const;

export type CutoffCategory = 'GEN' | 'OBC_EWS' | 'SC' | 'ST';

export const CUTOFF_TARGETS: Record<CutoffCategory, number> = {
  GEN: 98,
  OBC_EWS: 92,
  SC: 82,
  ST: 76,
};

export interface CutoffCategoryMeta {
  key: CutoffCategory;
  targetMarks: number;
  label_en: string;
  label_hi: string;
  shortLabel_en: string;
  shortLabel_hi: string;
}

export const CUTOFF_CATEGORY_LIST: ReadonlyArray<CutoffCategoryMeta> = [
  {
    key: 'GEN',
    targetMarks: CUTOFF_TARGETS.GEN,
    label_en: 'General (Safe Target: 98/200)',
    label_hi: 'सामान्य (सुरक्षित लक्ष्य: 98/200)',
    shortLabel_en: 'GEN · 98',
    shortLabel_hi: 'GEN · 98',
  },
  {
    key: 'OBC_EWS',
    targetMarks: CUTOFF_TARGETS.OBC_EWS,
    label_en: 'OBC / EWS (Safe Target: 92/200)',
    label_hi: 'OBC / EWS (सुरक्षित लक्ष्य: 92/200)',
    shortLabel_en: 'OBC/EWS · 92',
    shortLabel_hi: 'OBC/EWS · 92',
  },
  {
    key: 'SC',
    targetMarks: CUTOFF_TARGETS.SC,
    label_en: 'SC (Safe Target: 82/200)',
    label_hi: 'SC (सुरक्षित लक्ष्य: 82/200)',
    shortLabel_en: 'SC · 82',
    shortLabel_hi: 'SC · 82',
  },
  {
    key: 'ST',
    targetMarks: CUTOFF_TARGETS.ST,
    label_en: 'ST (Safe Target: 76/200)',
    label_hi: 'ST (सुरक्षित लक्ष्य: 76/200)',
    shortLabel_en: 'ST · 76',
    shortLabel_hi: 'ST · 76',
  },
];

export const MUST_READ_CORE_NCERT_BOOK_IDS: ReadonlyArray<string> = NCERT_BOOKS
  .filter((book) => book.priority === 'MUST_READ_CORE')
  .map((book) => book.id);

export interface AtlasRecallProgress {
  recalledCount: number;
  totalAttempts: number;
  bestStreak: number;
}

export type CalibrationStatus = 'LOCKED' | 'EARLY_ESTIMATE' | 'CALIBRATED';

export interface CalibrationProgress {
  solved: number;
  target: number;
  subjectsTouched: number;
  targetSubjects: number;
  fullTarget: number;
}

export type NextImpactActionType =
  | 'CALIBRATION'
  | 'TIMED_TEST'
  | 'MISTAKE_LEAK'
  | 'RED_DECAY'
  | 'UNTOUCHED_SUBJECT'
  | 'NCERT_CORE'
  | 'ATLAS_RECALL';

export interface NextImpactAction {
  id: string;
  type: NextImpactActionType;
  priority: number;
  title_en: string;
  title_hi: string;
  impact_en: string;
  impact_hi: string;
  href: string;
}

export interface ReadinessCompactSnapshot {
  updatedAt: string;
  prelimsReadyPct: number;
  passProbabilityPct: number | null;
  calibrationStatus: CalibrationStatus;
  calibrationProgress: CalibrationProgress;
  cutoffCategory: CutoffCategory;
  cutoffTargetMarks: number;
  rawProjectedScore: number;
  effectiveProjectedScore: number;
  timedHaircutMarks: number;
  volatilityHaircutMarks: number;
  uniqueQsSolved: number;
  activeMistakesCount: number;
  redThemesCount: number;
  topNextAction: NextImpactAction | null;
}

function isBrowser(): boolean {
  return (
    typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
  );
}

function readLocalJson<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Gracefully ignore storage quota / privacy mode failures
  }
}

function isValidCutoffCategory(val: unknown): val is CutoffCategory {
  return (
    val === 'GEN' || val === 'OBC_EWS' || val === 'SC' || val === 'ST'
  );
}

/**
 * Broadcasts a live browser event so mounted Readiness widgets/strips across the app
 * immediately recompute or refresh without waiting for a reload. Safe no-op on SSR.
 */
export function notifyReadinessChanged(): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.CustomEvent === 'function') {
      window.dispatchEvent(
        new window.CustomEvent(SAHITICK_READINESS_UPDATED_EVENT, {
          detail: { timestamp: Date.now() },
        })
      );
    } else if (typeof Event === 'function') {
      window.dispatchEvent(new Event(SAHITICK_READINESS_UPDATED_EVENT));
    }
  } catch {
    // Non-blocking in restricted browser contexts
  }
}

/**
 * Returns deduplicated NCERT book IDs marked as Read in localStorage.
 */
export function getReadNcertBookIds(): string[] {
  const raw = readLocalJson<unknown>(
    READINESS_STORAGE_KEYS.NCERT_READ_BOOKS,
    []
  );
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (typeof item === 'string' && item.trim().length > 0 && !seen.has(item)) {
      seen.add(item);
      cleaned.push(item);
    }
  }
  return cleaned;
}

/**
 * Toggles an NCERT book's read status, persists to localStorage, and broadcasts live update.
 */
export function toggleNcertBookRead(bookId: string): string[] {
  const trimmed = bookId.trim();
  if (!trimmed) return getReadNcertBookIds();
  const current = getReadNcertBookIds();
  const exists = current.indexOf(trimmed) !== -1;
  const next = exists
    ? current.filter((id) => id !== trimmed)
    : [...current, trimmed];
  writeLocalJson(READINESS_STORAGE_KEYS.NCERT_READ_BOOKS, next);
  notifyReadinessChanged();
  return next;
}

/**
 * Reads saved UPSC Prelims cutoff category preference (default: 'GEN').
 */
export function getSavedCutoffCategory(): CutoffCategory {
  if (!isBrowser()) return 'GEN';
  try {
    const raw = window.localStorage.getItem(
      READINESS_STORAGE_KEYS.CUTOFF_CATEGORY
    );
    if (!raw) return 'GEN';
    if (isValidCutoffCategory(raw)) return raw;
    const parsed = JSON.parse(raw) as unknown;
    if (isValidCutoffCategory(parsed)) return parsed;
    return 'GEN';
  } catch {
    return 'GEN';
  }
}

/**
 * Saves preferred cutoff category and broadcasts live update.
 */
export function setSavedCutoffCategory(cat: CutoffCategory): void {
  if (!isValidCutoffCategory(cat)) return;
  if (isBrowser()) {
    try {
      window.localStorage.setItem(READINESS_STORAGE_KEYS.CUTOFF_CATEGORY, cat);
    } catch {
      // Non-blocking storage failure
    }
  }
  notifyReadinessChanged();
}

/**
 * Reads local Atlas Recall progress snapshot.
 */
export function getAtlasRecallProgress(): AtlasRecallProgress {
  const fallback: AtlasRecallProgress = {
    recalledCount: 0,
    totalAttempts: 0,
    bestStreak: 0,
  };
  const raw = readLocalJson<unknown>(
    READINESS_STORAGE_KEYS.ATLAS_RECALL_STATS,
    null
  );
  if (!raw || typeof raw !== 'object') return fallback;
  const rec = raw as Record<string, unknown>;
  const recalledCount =
    typeof rec['recalledCount'] === 'number' &&
    Number.isFinite(rec['recalledCount'])
      ? Math.max(0, Math.floor(rec['recalledCount']))
      : 0;
  const totalAttempts =
    typeof rec['totalAttempts'] === 'number' &&
    Number.isFinite(rec['totalAttempts'])
      ? Math.max(0, Math.floor(rec['totalAttempts']))
      : 0;
  const bestStreak =
    typeof rec['bestStreak'] === 'number' &&
    Number.isFinite(rec['bestStreak'])
      ? Math.max(0, Math.floor(rec['bestStreak']))
      : 0;
  return { recalledCount, totalAttempts, bestStreak };
}

/**
 * Increments Atlas Recall progress, persists to localStorage, and broadcasts live update.
 */
export function recordAtlasRecallProgress(
  recalledDelta: number,
  attemptDelta: number,
  currentStreak: number
): void {
  const prev = getAtlasRecallProgress();
  const safeRecalledDelta = Number.isFinite(recalledDelta)
    ? Math.max(0, Math.round(recalledDelta))
    : 0;
  const safeAttemptDelta = Number.isFinite(attemptDelta)
    ? Math.max(0, Math.round(attemptDelta))
    : 0;
  const safeStreak = Number.isFinite(currentStreak)
    ? Math.max(0, Math.round(currentStreak))
    : 0;

  const next: AtlasRecallProgress = {
    recalledCount: prev.recalledCount + safeRecalledDelta,
    totalAttempts: Math.max(
      prev.totalAttempts + safeAttemptDelta,
      prev.recalledCount + safeRecalledDelta
    ),
    bestStreak: Math.max(prev.bestStreak, safeStreak),
  };
  writeLocalJson(READINESS_STORAGE_KEYS.ATLAS_RECALL_STATS, next);
  notifyReadinessChanged();
}

/**
 * Saves compact readiness snapshot for 0ms instant strip rendering on `/tests` and `/mistake-vault`.
 */
export function saveReadinessSnapshot(summary: ReadinessCompactSnapshot): void {
  writeLocalJson(READINESS_STORAGE_KEYS.READINESS_SNAPSHOT, summary);
}

/**
 * Loads compact readiness snapshot from localStorage (returns null if missing/corrupt).
 */
export function loadReadinessSnapshot(): ReadinessCompactSnapshot | null {
  const raw = readLocalJson<unknown>(
    READINESS_STORAGE_KEYS.READINESS_SNAPSHOT,
    null
  );
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  if (
    typeof rec['prelimsReadyPct'] !== 'number' ||
    typeof rec['calibrationStatus'] !== 'string' ||
    typeof rec['effectiveProjectedScore'] !== 'number'
  ) {
    return null;
  }
  return raw as ReadinessCompactSnapshot;
}

// ============================================================================
// 2. Canonical Subject Buckets & UPSC GS-1 Exam Weights (100 Qs / 200 Marks)
// ============================================================================

export type CanonicalSubjectBucket =
  | 'Polity'
  | 'Economy'
  | 'Environment'
  | 'History & Culture'
  | 'Geography'
  | 'Sci-Tech & IR';

export interface CanonicalBucketSpec {
  bucket: CanonicalSubjectBucket;
  weightQs: number;
  maxMarks: number;
  label_en: string;
  label_hi: string;
  exploreSubjectSlug: string;
}

export const UPSC_GS1_BUCKET_WEIGHTS: Record<CanonicalSubjectBucket, number> = {
  Polity: 18,
  Economy: 18,
  Environment: 18,
  'History & Culture': 17,
  Geography: 15,
  'Sci-Tech & IR': 14,
};

/**
 * Normalizes raw subject names, slugs, and aliases into one of the 6 canonical UPSC GS-1 buckets.
 * Returns `null` for CSAT, empty strings, or unmapped non-GS1 labels.
 */
export function normalizeSubjectBucket(
  raw: string | null | undefined
): CanonicalSubjectBucket | null {
  if (!raw) return null;
  const s = raw
    .trim()
    .toLowerCase()
    .replace(/[_/]+/g, ' ')
    .replace(/[-]+/g, ' ')
    .replace(/\s+/g, ' ');

  if (!s) return null;
  if (s.includes('csat') || s.includes('comprehension') || s.includes('aptitude')) {
    return null;
  }

  if (
    s === 'polity' ||
    s.includes('polity') ||
    s.includes('constitution') ||
    s.includes('governance')
  ) {
    return 'Polity';
  }

  if (
    s === 'economy' ||
    s.includes('econom') ||
    s.includes('fiscal') ||
    s.includes('monetary') ||
    s.includes('budget')
  ) {
    return 'Economy';
  }

  if (
    s === 'environment' ||
    s.includes('environment') ||
    s.includes('ecolog') ||
    s.includes('biodiversity') ||
    s.includes('climate')
  ) {
    return 'Environment';
  }

  if (
    s === 'history' ||
    s.includes('history') ||
    s.includes('culture') ||
    s.includes('art') ||
    s.includes('heritage') ||
    s.includes('ancient') ||
    s.includes('medieval') ||
    s.includes('modern india')
  ) {
    return 'History & Culture';
  }

  if (
    s === 'geography' ||
    s.includes('geograph') ||
    s.includes('mapping') ||
    s.includes('atlas')
  ) {
    return 'Geography';
  }

  if (
    s === 'ir' ||
    s === 'sci tech' ||
    s === 'sci tech & ir' ||
    s.includes('sci tech') ||
    s.includes('science') ||
    s.includes('tech') ||
    s.includes('international') ||
    s.includes('current affair') ||
    s.includes('current event') ||
    s.includes('world affairs') ||
    s.includes('defence') ||
    s.includes('space')
  ) {
    return 'Sci-Tech & IR';
  }

  return null;
}

function resolveExploreSlugForBucket(bucket: CanonicalSubjectBucket): string {
  for (let i = 0; i < CANONICAL_SUBJECTS.length; i += 1) {
    const subj = CANONICAL_SUBJECTS[i];
    const mapped =
      normalizeSubjectBucket(subj.slug) ?? normalizeSubjectBucket(subj.name);
    if (mapped === bucket) {
      return subj.slug;
    }
  }
  switch (bucket) {
    case 'Polity':
      return 'indian-polity';
    case 'Economy':
      return 'indian-economy';
    case 'Environment':
      return 'environment-ecology';
    case 'History & Culture':
      return 'history-art-culture';
    case 'Geography':
      return 'geography';
    case 'Sci-Tech & IR':
      return 'science-technology';
  }
}

export const CANONICAL_SUBJECT_BUCKETS: ReadonlyArray<CanonicalBucketSpec> = [
  {
    bucket: 'Polity',
    weightQs: 18,
    maxMarks: 36,
    label_en: 'Polity',
    label_hi: 'राजव्यवस्था',
    exploreSubjectSlug: resolveExploreSlugForBucket('Polity'),
  },
  {
    bucket: 'Economy',
    weightQs: 18,
    maxMarks: 36,
    label_en: 'Economy',
    label_hi: 'अर्थव्यवस्था',
    exploreSubjectSlug: resolveExploreSlugForBucket('Economy'),
  },
  {
    bucket: 'Environment',
    weightQs: 18,
    maxMarks: 36,
    label_en: 'Environment',
    label_hi: 'पर्यावरण एवं पारिस्थितिकी',
    exploreSubjectSlug: resolveExploreSlugForBucket('Environment'),
  },
  {
    bucket: 'History & Culture',
    weightQs: 17,
    maxMarks: 34,
    label_en: 'History & Culture',
    label_hi: 'इतिहास एवं संस्कृति',
    exploreSubjectSlug: resolveExploreSlugForBucket('History & Culture'),
  },
  {
    bucket: 'Geography',
    weightQs: 15,
    maxMarks: 30,
    label_en: 'Geography',
    label_hi: 'भूगोल',
    exploreSubjectSlug: resolveExploreSlugForBucket('Geography'),
  },
  {
    bucket: 'Sci-Tech & IR',
    weightQs: 14,
    maxMarks: 28,
    label_en: 'Sci-Tech & IR',
    label_hi: 'विज्ञान-प्रौद्योगिकी एवं IR',
    exploreSubjectSlug: resolveExploreSlugForBucket('Sci-Tech & IR'),
  },
];

const BUCKET_SPEC_MAP: Record<CanonicalSubjectBucket, CanonicalBucketSpec> = {
  Polity: CANONICAL_SUBJECT_BUCKETS[0],
  Economy: CANONICAL_SUBJECT_BUCKETS[1],
  Environment: CANONICAL_SUBJECT_BUCKETS[2],
  'History & Culture': CANONICAL_SUBJECT_BUCKETS[3],
  Geography: CANONICAL_SUBJECT_BUCKETS[4],
  'Sci-Tech & IR': CANONICAL_SUBJECT_BUCKETS[5],
};

// ============================================================================
// 3. Engine Input & Output Types (Zero `any`, Structurally Compatible)
// ============================================================================

export interface ReadinessMicroThemeLike {
  slug: string;
  name?: string;
  name_hi?: string | null;
  subjectSlug?: string;
  subjectName?: string;
  priority_tier?: string;
  pyq_count?: number | null;
  attempted?: number;
  correct?: number;
  wrong?: number;
  accuracy_pct?: number | null;
  freshness?: string | null;
  status?: string;
  last_studied_at?: string | null;
  last_revised_at?: string | null;
}

export interface ReadinessThemeTelemetryLike {
  micro_theme_slug?: string;
  attempted: number;
  correct: number;
  wrong: number;
  accuracy_pct?: number | null;
  last_attempted_at?: string | null;
}

export interface ReadinessAttemptLike {
  id?: string;
  quiz_id?: string | null;
  session_source?: string | null;
  session_title?: string | null;
  raw_correct?: number | null;
  raw_wrong?: number | null;
  skipped_count?: number | null;
  net_score?: number | null;
  started_at?: string | null;
  submitted_at?: string | null;
}

export interface ReadinessTelemetryLike {
  attempt_id?: string;
  question_id: string;
  selected_option: string | null;
  is_correct: boolean | null;
  confidence_tag?: string | null;
  mistake_category?: string | null;
}

export interface ReadinessQuestionLike {
  id: string;
  subject?: string | null;
  topic?: string | null;
  micro_theme_id?: string | null;
  micro_theme_slug?: string | null;
  paper_type?: string | null;
  source_type?: string | null;
  exam_year?: number | null;
  correct_option?: string | null;
  is_dropped?: boolean | null;
  answer_status?: string | null;
  official_key_status?: string | null;
}

export interface ReadinessMistakeLike {
  question_id: string;
  micro_theme_id?: string | null;
  subject?: string | null;
  recall_stage: string;
  wrong_count?: number | null;
  last_confidence_tag?: string | null;
  last_mistake_category?: string | null;
  fixed_at?: string | null;
}

export interface ReadinessEngineInput {
  /** Hydrated 242-theme roadmap items (e.g. from PlannerDashboardState.roadmap). */
  microThemes?: ReadonlyArray<ReadinessMicroThemeLike>;
  /** Optional per-slug telemetry map (e.g. from Planner). */
  telemetryBySlug?: Record<string, ReadinessThemeTelemetryLike>;
  /** Optional official PYQ count per micro-theme slug for yield weighting. */
  pyqCountBySlug?: Record<string, number>;
  /** Persisted quiz & inline practice attempts. */
  attempts?: ReadonlyArray<ReadinessAttemptLike>;
  /** Flat question telemetry rows across attempts. */
  telemetryRows?: ReadonlyArray<ReadinessTelemetryLike>;
  /** Telemetry rows grouped by attempt_id (e.g. from getAllAttemptsWithTelemetry). */
  telemetryByAttemptId?: Record<string, ReadonlyArray<ReadinessTelemetryLike>>;
  /** Question catalog to resolve subject, PYQ status, dropped status & micro-theme. */
  questions?: ReadonlyArray<ReadinessQuestionLike>;
  /** Optional pre-indexed question lookup map. */
  questionById?: Record<string, ReadinessQuestionLike>;
  /** Mistake Vault records (array or map keyed by question_id). */
  mistakes?:
    | ReadonlyArray<ReadinessMistakeLike>
    | Record<string, ReadinessMistakeLike>;
  /** Cutoff category override; defaults to getSavedCutoffCategory(). */
  cutoffCategory?: CutoffCategory;
  /** NCERT read book IDs override; defaults to getReadNcertBookIds(). */
  readNcertBookIds?: ReadonlyArray<string>;
  /** Atlas Recall snapshot override; defaults to getAtlasRecallProgress(). */
  atlasRecallProgress?: AtlasRecallProgress;
  /** Optional override for count of qualifying timed tests (>= 20 Qs). */
  timedAttemptsCount?: number;
  /** Reference clock for freshness fallback & snapshot timestamp. */
  now?: Date;
}

export type ReadinessPillarKey =
  | 'coverage'
  | 'pyq_mastery'
  | 'memory_freshness'
  | 'foundation_closure';

export interface ReadinessPillar {
  key: ReadinessPillarKey;
  label_en: string;
  label_hi: string;
  score: number;
  maxWeight: number;
  pct: number;
  detail_en: string;
  detail_hi: string;
}

export type SubjectProjectionStatus =
  | 'UNTOUCHED'
  | 'LOW_SAMPLE'
  | 'NEEDS_WORK'
  | 'ON_TRACK'
  | 'STRONG';

export interface SubjectScoreProjection {
  bucket: CanonicalSubjectBucket;
  label_en: string;
  label_hi: string;
  exploreSubjectSlug: string;
  weightQs: number;
  maxMarks: number;
  attempted: number;
  correct: number;
  wrong: number;
  accuracyPct: number | null;
  rawNetPerQ: number | null;
  smoothedNetPerQ: number;
  projectedMarks: number;
  status: SubjectProjectionStatus;
}

export interface ReadinessHaircutBreakdown {
  timedHaircutMarks: number;
  timedHaircutReason_en: string | null;
  timedHaircutReason_hi: string | null;
  volatilityHaircutMarks: number;
  volatilityHaircutReason_en: string | null;
  volatilityHaircutReason_hi: string | null;
  totalHaircutMarks: number;
  qualifyingTimedTestsCount: number;
  riskyWrongRatePct: number;
}

export interface ReadinessFoundationBreakdown {
  mistakeClosurePts: number;
  mistakeClosureMaxPts: number;
  totalLoggedMistakes: number;
  fixedMistakes: number;
  activeMistakes: number;
  ncertPts: number;
  ncertMaxPts: number;
  readMustReadNcertCount: number;
  totalMustReadNcertCount: number;
  atlasPts: number;
  atlasMaxPts: number;
  atlasRecalledCount: number;
  atlasTargetCount: number;
}

export interface ReadinessFreshnessBreakdown {
  greenCount: number;
  amberCount: number;
  redCount: number;
  practicedCount: number;
  totalCatalogThemes: number;
  avgFreshnessRatio: number;
  breadthFactor: number;
}

export interface ReadinessPyqBreakdown {
  uniquePyqsSolved: number;
  pyqCorrect: number;
  pyqWrong: number;
  pyqNetPerQ: number;
  efficiencyNormalized: number;
  volumeFactor: number;
  targetVolume: number;
}

export interface PrelimsReadinessReport {
  computedAt: string;
  prelimsReadyPct: number;
  pillars: ReadonlyArray<ReadinessPillar>;
  calibrationStatus: CalibrationStatus;
  calibrationProgress: CalibrationProgress;
  passProbabilityPct: number | null;
  cutoffCategory: CutoffCategory;
  cutoffTargetMarks: number;
  rawProjectedScore: number;
  effectiveProjectedScore: number;
  haircuts: ReadinessHaircutBreakdown;
  subjectProjections: ReadonlyArray<SubjectScoreProjection>;
  pyqBreakdown: ReadinessPyqBreakdown;
  freshnessBreakdown: ReadinessFreshnessBreakdown;
  foundationBreakdown: ReadinessFoundationBreakdown;
  uniqueQsSolved: number;
  nextActions: ReadonlyArray<NextImpactAction>;
}

// ============================================================================
// 4. Internal Pure Math & Normalization Helpers
// ============================================================================

const CONSERVATIVE_PRIOR_NET_PER_Q = 0.36;
const BAYESIAN_PRIOR_WEIGHT_K = 18;
const SIGMOID_TEMPERATURE = 11.5;
const MAX_PASS_PROBABILITY_PCT = 92;
const MIN_PASS_PROBABILITY_PCT = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function round1(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

function isDroppedQuestion(q: ReadinessQuestionLike | undefined): boolean {
  if (!q) return false;
  if (q.is_dropped === true) return true;
  if (q.correct_option === null) return true;
  const opt =
    typeof q.correct_option === 'string'
      ? q.correct_option.trim().toUpperCase()
      : '';
  if (opt === 'DROPPED' || opt === 'X' || opt === 'NONE' || opt === 'CANCELLED') {
    return true;
  }
  const ansStatus =
    typeof q.answer_status === 'string'
      ? q.answer_status.trim().toLowerCase()
      : '';
  const keyStatus =
    typeof q.official_key_status === 'string'
      ? q.official_key_status.trim().toLowerCase()
      : '';
  return ansStatus === 'dropped' || keyStatus === 'dropped';
}

function isOfficialPyqQuestion(q: ReadinessQuestionLike | undefined): boolean {
  if (!q) return false;
  if (q.paper_type === 'CSAT') return false;
  if (q.source_type === 'PYQ_15YR') return true;
  return typeof q.exam_year === 'number' && Number.isFinite(q.exam_year);
}

function isCsatQuestion(q: ReadinessQuestionLike | undefined): boolean {
  if (!q) return false;
  if (q.paper_type === 'CSAT') return true;
  if (q.subject && q.subject.toLowerCase().includes('csat')) return true;
  return false;
}

function normalizeFreshnessBand(
  raw: string | null | undefined
): 'GREEN' | 'AMBER' | 'RED' | null {
  if (!raw) return null;
  const u = raw.trim().toUpperCase();
  if (u === 'GREEN' || u === 'FRESH') return 'GREEN';
  if (u === 'AMBER' || u === 'DUE' || u === 'DUE_SOON' || u === 'YELLOW') {
    return 'AMBER';
  }
  if (u === 'RED' || u === 'DECAYED' || u === 'OVERDUE') return 'RED';
  return null;
}

function deriveFreshnessFromIso(
  iso: string | null | undefined,
  now: Date
): 'GREEN' | 'AMBER' | 'RED' | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return null;
  const days = Math.max(0, Math.floor((now.getTime() - ts) / DAY_MS));
  if (days <= 7) return 'GREEN';
  if (days <= 14) return 'AMBER';
  return 'RED';
}

function getThemeCoverageCredit(attempted: number, accuracyPct: number): number {
  if (attempted <= 0) return 0;
  if (attempted >= 3 && accuracyPct >= 65) return 1.0;
  if (accuracyPct < 45) return 0.3;
  // Covers 45%–64% (any count) AND 1–2 Qs with >=45% accuracy
  return 0.6;
}

function getFallbackPriorityYield(priorityTier: string | undefined): number {
  if (priorityTier === 'high') return 3;
  if (priorityTier === 'medium') return 2;
  return 1;
}

function getAttemptTimestampMs(attempt: ReadinessAttemptLike | undefined): number {
  if (!attempt) return 0;
  const raw = attempt.submitted_at ?? attempt.started_at ?? null;
  if (!raw) return 0;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
}

function isRiskyWrongTelemetryRow(row: ReadinessTelemetryLike): boolean {
  if (row.selected_option === null || row.is_correct !== false) return false;
  const tag =
    typeof row.confidence_tag === 'string'
      ? row.confidence_tag.trim().toUpperCase()
      : '';
  const cat =
    typeof row.mistake_category === 'string'
      ? row.mistake_category.trim().toUpperCase()
      : '';
  return (
    tag === 'GUESS' ||
    tag === 'FIFTY_FIFTY' ||
    cat === 'BLIND_GUESS_PENALTY' ||
    cat === 'FIFTY_FIFTY_CONVERSION_FAIL' ||
    cat === 'EGO_BOUNCER_TRAP'
  );
}

// ============================================================================
// 5. Compact Snapshot Converter
// ============================================================================

export function toReadinessCompactSnapshot(
  report: PrelimsReadinessReport
): ReadinessCompactSnapshot {
  return {
    updatedAt: report.computedAt,
    prelimsReadyPct: report.prelimsReadyPct,
    passProbabilityPct: report.passProbabilityPct,
    calibrationStatus: report.calibrationStatus,
    calibrationProgress: report.calibrationProgress,
    cutoffCategory: report.cutoffCategory,
    cutoffTargetMarks: report.cutoffTargetMarks,
    rawProjectedScore: report.rawProjectedScore,
    effectiveProjectedScore: report.effectiveProjectedScore,
    timedHaircutMarks: report.haircuts.timedHaircutMarks,
    volatilityHaircutMarks: report.haircuts.volatilityHaircutMarks,
    uniqueQsSolved: report.uniqueQsSolved,
    activeMistakesCount: report.foundationBreakdown.activeMistakes,
    redThemesCount: report.freshnessBreakdown.redCount,
    topNextAction: report.nextActions.length > 0 ? report.nextActions[0] : null,
  };
}

// ============================================================================
// 6. Main Pure Deterministic Engine: `computePrelimsReadiness`
// ============================================================================

export function computePrelimsReadiness(
  input: ReadinessEngineInput = {}
): PrelimsReadinessReport {
  const now = input.now ?? new Date();
  const computedAt = now.toISOString();
  const cutoffCategory: CutoffCategory =
    input.cutoffCategory ?? getSavedCutoffCategory();
  const cutoffTargetMarks = CUTOFF_TARGETS[cutoffCategory];

  const readNcertIds = input.readNcertBookIds
    ? Array.from(new Set(input.readNcertBookIds))
    : getReadNcertBookIds();
  const readNcertSet = new Set<string>(readNcertIds);

  const atlasProgress = input.atlasRecallProgress ?? getAtlasRecallProgress();

  // --------------------------------------------------------------------------
  // A. Index Questions & Canonical Micro-Theme Lookup
  // --------------------------------------------------------------------------
  const questionMap = new Map<string, ReadinessQuestionLike>();
  if (input.questionById) {
    const keys = Object.keys(input.questionById);
    for (let i = 0; i < keys.length; i += 1) {
      const k = keys[i];
      const q = input.questionById[k];
      if (q && q.id) {
        questionMap.set(q.id, q);
      }
    }
  }
  if (input.questions) {
    for (let i = 0; i < input.questions.length; i += 1) {
      const q = input.questions[i];
      if (q && q.id) {
        questionMap.set(q.id, q);
      }
    }
  }

  const canonicalThemeBySlug = new Map<
    string,
    (typeof CANONICAL_MICRO_THEMES)[number]
  >();
  for (let i = 0; i < CANONICAL_MICRO_THEMES.length; i += 1) {
    const mt = CANONICAL_MICRO_THEMES[i];
    canonicalThemeBySlug.set(mt.slug, mt);
  }

  // Count official PYQs per micro-theme slug from question catalog if available
  const derivedPyqCountBySlug = new Map<string, number>();
  const allIndexedQuestions = Array.from(questionMap.values());
  for (let i = 0; i < allIndexedQuestions.length; i += 1) {
    const q = allIndexedQuestions[i];
    if (!isOfficialPyqQuestion(q) || isDroppedQuestion(q)) continue;
    const slug = q.micro_theme_slug ?? q.micro_theme_id ?? null;
    if (slug && canonicalThemeBySlug.has(slug)) {
      derivedPyqCountBySlug.set(
        slug,
        (derivedPyqCountBySlug.get(slug) ?? 0) + 1
      );
    }
  }

  // --------------------------------------------------------------------------
  // B. Assemble Chronologically Ordered Telemetry Stream
  // --------------------------------------------------------------------------
  const attemptById = new Map<string, ReadinessAttemptLike>();
  const attemptsList = input.attempts ? Array.from(input.attempts) : [];
  for (let i = 0; i < attemptsList.length; i += 1) {
    const att = attemptsList[i];
    if (att && att.id) {
      attemptById.set(att.id, att);
    }
  }

  interface StampedTelemetryRow {
    row: ReadinessTelemetryLike;
    ts: number;
    seq: number;
  }

  const stampedRows: StampedTelemetryRow[] = [];
  let seqCounter = 0;

  if (input.telemetryByAttemptId) {
    const attemptIds = Object.keys(input.telemetryByAttemptId);
    for (let i = 0; i < attemptIds.length; i += 1) {
      const attId = attemptIds[i];
      const rows = input.telemetryByAttemptId[attId];
      if (!rows) continue;
      const ts = getAttemptTimestampMs(attemptById.get(attId));
      for (let j = 0; j < rows.length; j += 1) {
        stampedRows.push({
          row: { ...rows[j], attempt_id: rows[j].attempt_id ?? attId },
          ts,
          seq: seqCounter,
        });
        seqCounter += 1;
      }
    }
  }

  if (input.telemetryRows) {
    for (let i = 0; i < input.telemetryRows.length; i += 1) {
      const r = input.telemetryRows[i];
      const ts = r.attempt_id
        ? getAttemptTimestampMs(attemptById.get(r.attempt_id))
        : 0;
      stampedRows.push({ row: r, ts, seq: seqCounter });
      seqCounter += 1;
    }
  }

  // Sort oldest -> newest so latest attempt outcome overwrites earlier attempts per unique question
  stampedRows.sort((a, b) => {
    if (a.ts !== b.ts) return a.ts - b.ts;
    return a.seq - b.seq;
  });

  // Deduplicate answered non-dropped GS-1 questions (latest outcome wins)
  const latestGs1ByQuestionId = new Map<
    string,
    {
      row: ReadinessTelemetryLike;
      question: ReadinessQuestionLike | undefined;
      ts: number;
    }
  >();

  let totalAnsweredGs1Events = 0;
  let totalRiskyWrongEvents = 0;

  for (let i = 0; i < stampedRows.length; i += 1) {
    const item = stampedRows[i];
    const row = item.row;
    if (!row || !row.question_id || row.selected_option === null) continue;
    const q = questionMap.get(row.question_id);
    if (isCsatQuestion(q) || isDroppedQuestion(q)) continue;

    totalAnsweredGs1Events += 1;
    if (isRiskyWrongTelemetryRow(row)) {
      totalRiskyWrongEvents += 1;
    }

    latestGs1ByQuestionId.set(row.question_id, {
      row,
      question: q,
      ts: item.ts,
    });
  }

  // Derive per-slug telemetry & per-subject stats from unique GS-1 questions
  const derivedThemeStatsBySlug = new Map<
    string,
    { attempted: number; correct: number; wrong: number; lastTs: number }
  >();
  const subjectStatsMap = new Map<
    CanonicalSubjectBucket,
    { attempted: number; correct: number; wrong: number }
  >();
  for (let i = 0; i < CANONICAL_SUBJECT_BUCKETS.length; i += 1) {
    subjectStatsMap.set(CANONICAL_SUBJECT_BUCKETS[i].bucket, {
      attempted: 0,
      correct: 0,
      wrong: 0,
    });
  }

  let pyqUniqueSolved = 0;
  let pyqCorrect = 0;
  let pyqWrong = 0;

  const latestGs1Entries = Array.from(latestGs1ByQuestionId.values());
  for (let i = 0; i < latestGs1Entries.length; i += 1) {
    const entry = latestGs1Entries[i];
    const isCorrect = entry.row.is_correct === true;
    const q = entry.question;

    // Official PYQ Mastery aggregation
    if (isOfficialPyqQuestion(q)) {
      pyqUniqueSolved += 1;
      if (isCorrect) pyqCorrect += 1;
      else pyqWrong += 1;
    }

    // Resolve canonical subject bucket from question or linked micro-theme
    const linkedSlug = q?.micro_theme_slug ?? q?.micro_theme_id ?? null;
    const linkedCanonicalMt = linkedSlug
      ? canonicalThemeBySlug.get(linkedSlug)
      : undefined;

    const bucket =
      normalizeSubjectBucket(q?.subject) ??
      (linkedCanonicalMt
        ? normalizeSubjectBucket(linkedCanonicalMt.subjectSlug) ??
          normalizeSubjectBucket(linkedCanonicalMt.subjectName)
        : null);

    if (bucket) {
      const sStats = subjectStatsMap.get(bucket);
      if (sStats) {
        sStats.attempted += 1;
        if (isCorrect) sStats.correct += 1;
        else sStats.wrong += 1;
      }
    }

    if (linkedSlug && canonicalThemeBySlug.has(linkedSlug)) {
      const prev = derivedThemeStatsBySlug.get(linkedSlug) ?? {
        attempted: 0,
        correct: 0,
        wrong: 0,
        lastTs: 0,
      };
      prev.attempted += 1;
      if (isCorrect) prev.correct += 1;
      else prev.wrong += 1;
      if (entry.ts > prev.lastTs) prev.lastTs = entry.ts;
      derivedThemeStatsBySlug.set(linkedSlug, prev);
    }
  }

  // --------------------------------------------------------------------------
  // C. Hydrate 242 Micro-Themes & Compute Pillar 1 (Coverage) + Pillar 3 (Freshness)
  // --------------------------------------------------------------------------
  const inputThemeBySlug = new Map<string, ReadinessMicroThemeLike>();
  if (input.microThemes) {
    for (let i = 0; i < input.microThemes.length; i += 1) {
      const mt = input.microThemes[i];
      if (mt && mt.slug) {
        inputThemeBySlug.set(mt.slug, mt);
      }
    }
  }

  let totalWeightedSum = 0;
  let earnedWeightedSum = 0;
  let coveredThemesCount = 0;
  let masteredThemesCount = 0;

  let greenCount = 0;
  let amberCount = 0;
  let redCount = 0;
  let freshnessCreditSum = 0;

  let themeAttemptedFallbackTotal = 0;
  const fallbackSubjectStats = new Map<
    CanonicalSubjectBucket,
    { attempted: number; correct: number; wrong: number }
  >();
  for (let i = 0; i < CANONICAL_SUBJECT_BUCKETS.length; i += 1) {
    fallbackSubjectStats.set(CANONICAL_SUBJECT_BUCKETS[i].bucket, {
      attempted: 0,
      correct: 0,
      wrong: 0,
    });
  }

  for (let i = 0; i < CANONICAL_MICRO_THEMES.length; i += 1) {
    const canonical = CANONICAL_MICRO_THEMES[i];
    const provided = inputThemeBySlug.get(canonical.slug);
    const slugTel = input.telemetryBySlug
      ? input.telemetryBySlug[canonical.slug]
      : undefined;
    const derivedTel = derivedThemeStatsBySlug.get(canonical.slug);

    // Choose richest available stats for this micro-theme without double-counting
    let attempted = 0;
    let correct = 0;
    let wrong = 0;
    let accuracyPct = 0;

    if (provided && typeof provided.attempted === 'number' && provided.attempted > 0) {
      attempted = provided.attempted;
      correct = provided.correct ?? 0;
      wrong = provided.wrong ?? Math.max(0, attempted - correct);
      accuracyPct =
        typeof provided.accuracy_pct === 'number' &&
        Number.isFinite(provided.accuracy_pct)
          ? provided.accuracy_pct
          : (correct / attempted) * 100;
    } else if (slugTel && slugTel.attempted > 0) {
      attempted = slugTel.attempted;
      correct = slugTel.correct;
      wrong = slugTel.wrong;
      accuracyPct =
        typeof slugTel.accuracy_pct === 'number' &&
        Number.isFinite(slugTel.accuracy_pct)
          ? slugTel.accuracy_pct
          : (correct / attempted) * 100;
    } else if (derivedTel && derivedTel.attempted > 0) {
      attempted = derivedTel.attempted;
      correct = derivedTel.correct;
      wrong = derivedTel.wrong;
      accuracyPct = (correct / attempted) * 100;
    }

    themeAttemptedFallbackTotal += attempted;

    const canonicalBucket =
      normalizeSubjectBucket(canonical.subjectSlug) ??
      normalizeSubjectBucket(canonical.subjectName);
    if (canonicalBucket && attempted > 0) {
      const fb = fallbackSubjectStats.get(canonicalBucket);
      if (fb) {
        fb.attempted += attempted;
        fb.correct += correct;
        fb.wrong += wrong;
      }
    }

    // Official PYQ yield weight: Math.max(1, pyq_count || 1)
    const explicitPyqCount =
      typeof provided?.pyq_count === 'number' &&
      Number.isFinite(provided.pyq_count) &&
      provided.pyq_count > 0
        ? provided.pyq_count
        : input.pyqCountBySlug &&
            typeof input.pyqCountBySlug[canonical.slug] === 'number' &&
            input.pyqCountBySlug[canonical.slug] > 0
          ? input.pyqCountBySlug[canonical.slug]
          : derivedPyqCountBySlug.get(canonical.slug) ??
            getFallbackPriorityYield(canonical.priority_tier);

    const yieldWeight = Math.max(1, explicitPyqCount || 1);
    totalWeightedSum += yieldWeight;

    const credit = getThemeCoverageCredit(attempted, accuracyPct);
    earnedWeightedSum += yieldWeight * credit;

    if (attempted > 0) {
      coveredThemesCount += 1;
      if (credit >= 1.0) {
        masteredThemesCount += 1;
      }
    }

    // Pillar 3: Memory Freshness (Green = 1.0, Amber = 0.55, Red = 0.15)
    let band = normalizeFreshnessBand(provided?.freshness);
    if (!band && attempted > 0) {
      const refIso =
        provided?.last_revised_at ??
        provided?.last_studied_at ??
        slugTel?.last_attempted_at ??
        (derivedTel && derivedTel.lastTs > 0
          ? new Date(derivedTel.lastTs).toISOString()
          : null);
      band = deriveFreshnessFromIso(refIso, now) ?? 'AMBER';
    }

    if (band === 'GREEN') {
      greenCount += 1;
      freshnessCreditSum += 1.0;
    } else if (band === 'AMBER') {
      amberCount += 1;
      freshnessCreditSum += 0.55;
    } else if (band === 'RED') {
      redCount += 1;
      freshnessCreditSum += 0.15;
    }
  }

  // If telemetry rows were not supplied directly, fall back to theme-level subject counts
  const hasQuestionLevelTelemetry = latestGs1ByQuestionId.size > 0;
  if (!hasQuestionLevelTelemetry && themeAttemptedFallbackTotal > 0) {
    const fbEntries = Array.from(fallbackSubjectStats.entries());
    for (let i = 0; i < fbEntries.length; i += 1) {
      const [bucket, stats] = fbEntries[i];
      subjectStatsMap.set(bucket, { ...stats });
    }
  }

  const uniqueQsSolved = hasQuestionLevelTelemetry
    ? latestGs1ByQuestionId.size
    : themeAttemptedFallbackTotal;

  // Pillar 1: Yield-Weighted Syllabus Coverage (35%)
  const coverageRatio =
    totalWeightedSum > 0 ? clamp(earnedWeightedSum / totalWeightedSum, 0, 1) : 0;
  const coverageScoreRaw = 35 * coverageRatio;

  // Pillar 2: Official 2013–2025 PYQ Mastery (25%)
  const pyqAttempted = pyqUniqueSolved;
  const rawPyqNetPerQ =
    pyqAttempted > 0
      ? (2 * pyqCorrect - (2 / 3) * pyqWrong) / pyqAttempted
      : 0;
  const clampedPyqNetPerQ = clamp(rawPyqNetPerQ, 0, 2);
  const efficiencyNormalized = clamp(clampedPyqNetPerQ / 1.25, 0, 1);
  const volumeFactor = Math.min(1, pyqUniqueSolved / 250);
  const pyqMasteryScoreRaw = 25 * efficiencyNormalized * volumeFactor;

  // Pillar 3: Memory Freshness — 7/11/21 Decay (25%)
  const practicedThemeCount = greenCount + amberCount + redCount;
  const avgFreshnessRatio =
    practicedThemeCount > 0 ? freshnessCreditSum / practicedThemeCount : 0;
  const breadthFactor = Math.min(1, practicedThemeCount / 40);
  const memoryFreshnessScoreRaw = 25 * avgFreshnessRatio * breadthFactor;

  // --------------------------------------------------------------------------
  // D. Pillar 4: Mistake Closure & Study Foundation (15% = 9 + 3.5 + 2.5)
  // --------------------------------------------------------------------------
  const mistakeList: ReadinessMistakeLike[] = [];
  if (input.mistakes) {
    if (Array.isArray(input.mistakes)) {
      for (let i = 0; i < input.mistakes.length; i += 1) {
        if (input.mistakes[i]) mistakeList.push(input.mistakes[i]);
      }
    } else {
      const mRecord = input.mistakes as Record<string, ReadinessMistakeLike>;
      const mKeys = Object.keys(mRecord);
      for (let i = 0; i < mKeys.length; i += 1) {
        const rec = mRecord[mKeys[i]];
        if (rec) mistakeList.push(rec);
      }
    }
  }

  // Deduplicate mistakes by question_id
  const uniqueMistakesByQId = new Map<string, ReadinessMistakeLike>();
  for (let i = 0; i < mistakeList.length; i += 1) {
    const m = mistakeList[i];
    if (m && m.question_id) {
      uniqueMistakesByQId.set(m.question_id, m);
    }
  }

  const dedupedMistakes = Array.from(uniqueMistakesByQId.values());
  const totalLoggedMistakes = dedupedMistakes.length;
  let fixedMistakes = 0;
  const activeLeakCountByBucket = new Map<CanonicalSubjectBucket, number>();

  for (let i = 0; i < dedupedMistakes.length; i += 1) {
    const m = dedupedMistakes[i];
    const isFixed = m.recall_stage === 'fixed' || Boolean(m.fixed_at);
    if (isFixed) {
      fixedMistakes += 1;
    } else {
      const q = questionMap.get(m.question_id);
      const linkedMt = m.micro_theme_id
        ? canonicalThemeBySlug.get(m.micro_theme_id)
        : undefined;
      const bucket =
        normalizeSubjectBucket(m.subject) ??
        normalizeSubjectBucket(q?.subject) ??
        (linkedMt
          ? normalizeSubjectBucket(linkedMt.subjectSlug) ??
            normalizeSubjectBucket(linkedMt.subjectName)
          : null);
      if (bucket) {
        activeLeakCountByBucket.set(
          bucket,
          (activeLeakCountByBucket.get(bucket) ?? 0) + 1
        );
      }
    }
  }
  const activeMistakes = Math.max(0, totalLoggedMistakes - fixedMistakes);

  // Sub-signal 4a: Mistake Vault Closure (9 pts)
  let mistakeClosurePts = 0;
  if (totalLoggedMistakes > 0) {
    mistakeClosurePts = 9 * (fixedMistakes / totalLoggedMistakes);
  } else if (uniqueQsSolved >= 20) {
    mistakeClosurePts = 7;
  } else {
    mistakeClosurePts = 7 * (uniqueQsSolved / 20);
  }

  // Sub-signal 4b: Must-Read NCERT Core Progress (3.5 pts)
  const totalMustReadNcertCount = MUST_READ_CORE_NCERT_BOOK_IDS.length;
  let readMustReadNcertCount = 0;
  for (let i = 0; i < MUST_READ_CORE_NCERT_BOOK_IDS.length; i += 1) {
    if (readNcertSet.has(MUST_READ_CORE_NCERT_BOOK_IDS[i])) {
      readMustReadNcertCount += 1;
    }
  }
  const ncertPts =
    totalMustReadNcertCount > 0
      ? 3.5 * (readMustReadNcertCount / totalMustReadNcertCount)
      : 0;

  // Sub-signal 4c: Atlas Recall Mastery (2.5 pts)
  const atlasTargetCount = 35;
  const atlasPts =
    2.5 * Math.min(1, Math.max(0, atlasProgress.recalledCount) / atlasTargetCount);

  const foundationScoreRaw = mistakeClosurePts + ncertPts + atlasPts;

  // Combine 4 pillars -> Prelims Ready % (0–100)
  const prelimsReadyPct = Math.round(
    clamp(
      coverageScoreRaw +
        pyqMasteryScoreRaw +
        memoryFreshnessScoreRaw +
        foundationScoreRaw,
      0,
      100
    )
  );

  const pillars: ReadinessPillar[] = [
    {
      key: 'coverage',
      label_en: 'Yield-Weighted Syllabus Coverage',
      label_hi: 'भारित पाठ्यक्रम कवरेज',
      score: round1(coverageScoreRaw),
      maxWeight: 35,
      pct: Math.round(clamp((coverageScoreRaw / 35) * 100, 0, 100)),
      detail_en: `${coveredThemesCount}/${CANONICAL_MICRO_THEMES.length} themes practiced (${masteredThemesCount} mastered ≥65% on 3+ Qs)`,
      detail_hi: `${coveredThemesCount}/${CANONICAL_MICRO_THEMES.length} थीम्स अभ्यासित (${masteredThemesCount} में ≥65% निपुणता)`,
    },
    {
      key: 'pyq_mastery',
      label_en: 'Official 2013–2025 PYQ Mastery',
      label_hi: 'आधिकारिक 2013–2025 PYQ निपुणता',
      score: round1(pyqMasteryScoreRaw),
      maxWeight: 25,
      pct: Math.round(clamp((pyqMasteryScoreRaw / 25) * 100, 0, 100)),
      detail_en:
        pyqUniqueSolved > 0
          ? `${pyqUniqueSolved}/250 maturity PYQs · ${round2(rawPyqNetPerQ)} net marks/Q`
          : 'Solve official 2013–2025 UPSC PYQs to build mastery score',
      detail_hi:
        pyqUniqueSolved > 0
          ? `${pyqUniqueSolved}/250 परिपक्वता PYQs · ${round2(rawPyqNetPerQ)} शुद्ध अंक/प्रश्न`
          : 'निपुणता स्कोर बनाने हेतु आधिकारिक 2013–2025 UPSC PYQs हल करें',
    },
    {
      key: 'memory_freshness',
      label_en: 'Memory Freshness (7/11/21)',
      label_hi: 'स्मृति ताज़गी (7/11/21 चक्र)',
      score: round1(memoryFreshnessScoreRaw),
      maxWeight: 25,
      pct: Math.round(clamp((memoryFreshnessScoreRaw / 25) * 100, 0, 100)),
      detail_en:
        practicedThemeCount > 0
          ? `${greenCount} Green · ${amberCount} Amber · ${redCount} Red (breadth ${Math.min(practicedThemeCount, 40)}/40)`
          : 'Practice & revise themes on 7/11/21 intervals to lock retention',
      detail_hi:
        practicedThemeCount > 0
          ? `${greenCount} ग्रीन · ${amberCount} एम्बर · ${redCount} रेड (विस्तार ${Math.min(practicedThemeCount, 40)}/40)`
          : 'स्मृति बनाए रखने हेतु 7/11/21 अंतराल पर थीम्स दोहराएँ',
    },
    {
      key: 'foundation_closure',
      label_en: 'Mistake Closure & Study Foundation',
      label_hi: 'त्रुटि सुधार एवं मूल आधार',
      score: round1(foundationScoreRaw),
      maxWeight: 15,
      pct: Math.round(clamp((foundationScoreRaw / 15) * 100, 0, 100)),
      detail_en: `Vault ${fixedMistakes}/${totalLoggedMistakes} fixed · NCERT ${readMustReadNcertCount}/${totalMustReadNcertCount} core · Atlas ${atlasProgress.recalledCount}/${atlasTargetCount}`,
      detail_hi: `वॉल्ट ${fixedMistakes}/${totalLoggedMistakes} ठीक · NCERT ${readMustReadNcertCount}/${totalMustReadNcertCount} कोर · एटलस ${atlasProgress.recalledCount}/${atlasTargetCount}`,
    },
  ];

  // --------------------------------------------------------------------------
  // E. Subject-Weighted Projected GS-1 Score (0–200 Marks, Bayesian Smoothed)
  // --------------------------------------------------------------------------
  const subjectProjections: SubjectScoreProjection[] = [];
  let rawProjectedSum = 0;
  let subjectsTouched = 0;

  for (let i = 0; i < CANONICAL_SUBJECT_BUCKETS.length; i += 1) {
    const spec = CANONICAL_SUBJECT_BUCKETS[i];
    const stats = subjectStatsMap.get(spec.bucket) ?? {
      attempted: 0,
      correct: 0,
      wrong: 0,
    };

    const attempted = stats.attempted;
    const correct = stats.correct;
    const wrong = stats.wrong;

    let rawNetPerQ: number | null = null;
    let smoothedNetPerQ = CONSERVATIVE_PRIOR_NET_PER_Q;
    let accuracyPct: number | null = null;
    let status: SubjectProjectionStatus = 'UNTOUCHED';

    if (attempted > 0) {
      subjectsTouched += 1;
      accuracyPct = round1((correct / attempted) * 100);
      rawNetPerQ = (2 * correct - (2 / 3) * wrong) / attempted;
      smoothedNetPerQ =
        (attempted * rawNetPerQ +
          BAYESIAN_PRIOR_WEIGHT_K * CONSERVATIVE_PRIOR_NET_PER_Q) /
        (attempted + BAYESIAN_PRIOR_WEIGHT_K);

      if (attempted < 10) {
        status = 'LOW_SAMPLE';
      } else if (smoothedNetPerQ >= 1.05) {
        status = 'STRONG';
      } else if (smoothedNetPerQ >= 0.72) {
        status = 'ON_TRACK';
      } else {
        status = 'NEEDS_WORK';
      }
    }

    const clampedSmoothed = clamp(smoothedNetPerQ, -0.2, 1.85);
    const projectedMarks = spec.weightQs * clampedSmoothed;
    rawProjectedSum += projectedMarks;

    subjectProjections.push({
      bucket: spec.bucket,
      label_en: spec.label_en,
      label_hi: spec.label_hi,
      exploreSubjectSlug: spec.exploreSubjectSlug,
      weightQs: spec.weightQs,
      maxMarks: spec.maxMarks,
      attempted,
      correct,
      wrong,
      accuracyPct,
      rawNetPerQ: rawNetPerQ !== null ? round2(rawNetPerQ) : null,
      smoothedNetPerQ: round2(clampedSmoothed),
      projectedMarks: round1(projectedMarks),
      status,
    });
  }

  const rawProjectedScore = round1(clamp(rawProjectedSum, 0, 200));

  // --------------------------------------------------------------------------
  // F. Realism Haircuts (-0.66 Volatility + Timed-Test Reality Check)
  // --------------------------------------------------------------------------
  let qualifyingTimedTestsCount = 0;
  if (
    typeof input.timedAttemptsCount === 'number' &&
    Number.isFinite(input.timedAttemptsCount)
  ) {
    qualifyingTimedTestsCount = Math.max(
      0,
      Math.floor(input.timedAttemptsCount)
    );
  } else {
    for (let i = 0; i < attemptsList.length; i += 1) {
      const att = attemptsList[i];
      if (!att) continue;
      const isInlinePractice =
        att.session_source === 'MICRO_THEME' || att.session_source === 'MAPPING';
      const hasQuizId =
        typeof att.quiz_id === 'string' && att.quiz_id.trim().length > 0;
      if (!hasQuizId || isInlinePractice) continue;

      const countFromSummary =
        (att.raw_correct ?? 0) +
        (att.raw_wrong ?? 0) +
        (att.skipped_count ?? 0);
      const countFromTelemetry =
        att.id && input.telemetryByAttemptId && input.telemetryByAttemptId[att.id]
          ? input.telemetryByAttemptId[att.id].length
          : 0;
      const totalQsInAttempt = Math.max(countFromSummary, countFromTelemetry);
      if (totalQsInAttempt >= 20) {
        qualifyingTimedTestsCount += 1;
      }
    }
  }

  const timedHaircutMarks = qualifyingTimedTestsCount === 0 ? 6 : 0;
  const timedHaircutReason_en =
    timedHaircutMarks > 0
      ? 'Take 1 Timed Test (20+ Qs) to remove un-timed practice bias'
      : null;
  const timedHaircutReason_hi =
    timedHaircutMarks > 0
      ? 'बिना टाइमर अभ्यास का पूर्वाग्रह हटाने के लिए 1 टाइम्ड टेस्ट (20+ प्रश्न) दें'
      : null;

  const riskyWrongRate =
    totalAnsweredGs1Events > 0
      ? totalRiskyWrongEvents / totalAnsweredGs1Events
      : 0;
  const riskyWrongRatePct = round1(riskyWrongRate * 100);

  const activeMistakeHaircut =
    activeMistakes > 10
      ? Math.min(6, 2 + ((activeMistakes - 10) / 15) * 4)
      : 0;
  const riskyGuessHaircut =
    riskyWrongRate > 0.22
      ? Math.min(6, 2 + ((riskyWrongRate - 0.22) / 0.18) * 4)
      : 0;
  const volatilityHaircutMarks = round1(
    Math.max(activeMistakeHaircut, riskyGuessHaircut)
  );

  let volatilityHaircutReason_en: string | null = null;
  let volatilityHaircutReason_hi: string | null = null;
  if (volatilityHaircutMarks > 0) {
    if (activeMistakeHaircut >= riskyGuessHaircut && activeMistakes > 10) {
      volatilityHaircutReason_en = `${activeMistakes} unresolved -0.66 mistakes in Vault (-${volatilityHaircutMarks.toFixed(1)} marks volatility haircut)`;
      volatilityHaircutReason_hi = `वॉल्ट में ${activeMistakes} अनसुलझी -0.66 त्रुटियाँ (-${volatilityHaircutMarks.toFixed(1)} अंक अस्थिरता कटौती)`;
    } else {
      volatilityHaircutReason_en = `${riskyWrongRatePct}% blind-guess / 50-50 wrong rate (-${volatilityHaircutMarks.toFixed(1)} marks volatility haircut)`;
      volatilityHaircutReason_hi = `${riskyWrongRatePct}% अंधा-अनुमान / 50-50 गलत दर (-${volatilityHaircutMarks.toFixed(1)} अंक अस्थिरता कटौती)`;
    }
  }

  const totalHaircutMarks = round1(timedHaircutMarks + volatilityHaircutMarks);
  const effectiveProjectedScore = round1(
    clamp(rawProjectedScore - totalHaircutMarks, 0, 200)
  );

  // --------------------------------------------------------------------------
  // G. 3-Stage Calibration Lock + Logistic Sigmoid Probability (Capped at 92%)
  // --------------------------------------------------------------------------
  const calibrationProgress: CalibrationProgress = {
    solved: uniqueQsSolved,
    target: 50,
    subjectsTouched,
    targetSubjects: 4,
    fullTarget: 150,
  };

  let calibrationStatus: CalibrationStatus;
  if (uniqueQsSolved < 50) {
    calibrationStatus = 'LOCKED';
  } else if (uniqueQsSolved < 150 || subjectsTouched < 4) {
    calibrationStatus = 'EARLY_ESTIMATE';
  } else {
    calibrationStatus = 'CALIBRATED';
  }

  let passProbabilityPct: number | null = null;
  if (calibrationStatus !== 'LOCKED') {
    const exponent = -(effectiveProjectedScore - cutoffTargetMarks) / SIGMOID_TEMPERATURE;
    const sigmoid = 1 / (1 + Math.exp(exponent));
    passProbabilityPct = Math.round(
      clamp(sigmoid * 100, MIN_PASS_PROBABILITY_PCT, MAX_PASS_PROBABILITY_PCT)
    );
  }

  // --------------------------------------------------------------------------
  // H. Dynamic "What Moves This Number Next?" Action Engine (Top 3 Ranked)
  // --------------------------------------------------------------------------
  const candidateActions: NextImpactAction[] = [];

  // 1. Calibration Lock Action
  if (calibrationStatus === 'LOCKED') {
    const remainingQs = Math.max(1, 50 - uniqueQsSolved);
    candidateActions.push({
      id: 'unlock-calibration',
      type: 'CALIBRATION',
      priority: 1,
      title_en: `Solve ${remainingQs} more PYQs across core subjects to unlock Pass Probability`,
      title_hi: `पास संभावना अनलॉक करने के लिए मुख्य विषयों में ${remainingQs} और PYQs हल करें`,
      impact_en: 'Unlocks Pass Probability %',
      impact_hi: 'पास संभावना % अनलॉक होगा',
      href: '/explore',
    });
  }

  // 2. Timed Test Reality Check Action
  if (timedHaircutMarks > 0) {
    candidateActions.push({
      id: 'remove-untimed-bias',
      type: 'TIMED_TEST',
      priority: 2,
      title_en: `Complete 1 Timed Test to remove the -${timedHaircutMarks.toFixed(1)} mark untimed bias`,
      title_hi: `-${timedHaircutMarks.toFixed(1)} अंक का बिना-टाइमर पूर्वाग्रह हटाने हेतु 1 टाइम्ड टेस्ट दें`,
      impact_en: `+${timedHaircutMarks.toFixed(1)} projected marks`,
      impact_hi: `+${timedHaircutMarks.toFixed(1)} अनुमानित अंक`,
      href: '/tests',
    });
  }

  // 3. Active Mistake Vault -0.66 Leak Surgery Action
  if (activeMistakes >= 3) {
    let topLeakBucket: CanonicalSubjectBucket | null = null;
    let topLeakCount = 0;
    const leakEntries = Array.from(activeLeakCountByBucket.entries());
    for (let i = 0; i < leakEntries.length; i += 1) {
      const [bucket, count] = leakEntries[i];
      if (count > topLeakCount) {
        topLeakBucket = bucket;
        topLeakCount = count;
      }
    }

    const displayCount = topLeakCount > 0 ? topLeakCount : activeMistakes;
    const subjectEn = topLeakBucket
      ? BUCKET_SPEC_MAP[topLeakBucket].label_en
      : 'GS-1';
    const subjectHi = topLeakBucket
      ? BUCKET_SPEC_MAP[topLeakBucket].label_hi
      : 'GS-1';
    const estMarksGain = round1(
      Math.min(
        12,
        displayCount * 0.66 +
          (volatilityHaircutMarks > 0
            ? Math.min(2.5, volatilityHaircutMarks * 0.5)
            : 0)
      )
    );

    candidateActions.push({
      id: 'fix-mistake-leaks',
      type: 'MISTAKE_LEAK',
      priority: 3,
      title_en: `Fix ${displayCount} active -0.66 leaks in ${subjectEn}`,
      title_hi: `${subjectHi} में ${displayCount} सक्रिय -0.66 लीक ठीक करें`,
      impact_en: `+${estMarksGain.toFixed(1)} projected marks`,
      impact_hi: `+${estMarksGain.toFixed(1)} अनुमानित अंक`,
      href: '/mistake-vault',
    });
  }

  // 4. Red (Decayed) 7/11/21 Themes Revision Action
  if (redCount >= 2) {
    const estFreshnessGain = round1(
      Math.max(
        0.8,
        25 *
          ((redCount * 0.85) / Math.max(1, practicedThemeCount)) *
          Math.min(1, practicedThemeCount / 40)
      )
    );
    candidateActions.push({
      id: 'revise-red-themes',
      type: 'RED_DECAY',
      priority: 4,
      title_en: `Revise ${redCount} Red (decayed) 7/11/21 themes`,
      title_hi: `${redCount} रेड (क्षीण) 7/11/21 थीम्स का पुनरीक्षण करें`,
      impact_en: `+${estFreshnessGain.toFixed(1)}% readiness`,
      impact_hi: `+${estFreshnessGain.toFixed(1)}% तैयारी`,
      href: '/planner',
    });
  }

  // 5. Untouched High-Yield Subject Action
  const untouchedSubjects = subjectProjections
    .filter((s) => s.status === 'UNTOUCHED')
    .sort((a, b) => b.weightQs - a.weightQs);

  if (untouchedSubjects.length > 0) {
    const topUntouched = untouchedSubjects[0];
    const estSubjectMarksGain = round1(topUntouched.weightQs * 0.45);
    candidateActions.push({
      id: `practice-untouched-${topUntouched.exploreSubjectSlug}`,
      type: 'UNTOUCHED_SUBJECT',
      priority: 5,
      title_en: `Practice untouched high-yield ${topUntouched.label_en} (${topUntouched.weightQs} Qs in Prelims)`,
      title_hi: `अछूते उच्च-भार विषय ${topUntouched.label_hi} का अभ्यास करें (प्रीलिम्स में ${topUntouched.weightQs} प्रश्न)`,
      impact_en: `+${estSubjectMarksGain.toFixed(1)} projected marks`,
      impact_hi: `+${estSubjectMarksGain.toFixed(1)} अनुमानित अंक`,
      href: `/explore?subject=${encodeURIComponent(topUntouched.exploreSubjectSlug)}`,
    });
  }

  // 6. Subtle Secondary Foundation Boosters (NCERT Core / Atlas Recall)
  if (
    totalMustReadNcertCount > 0 &&
    readMustReadNcertCount / totalMustReadNcertCount < 0.5
  ) {
    const remNcertPts = round1(
      3.5 *
        ((totalMustReadNcertCount - readMustReadNcertCount) /
          totalMustReadNcertCount)
    );
    candidateActions.push({
      id: 'boost-ncert-core',
      type: 'NCERT_CORE',
      priority: 6,
      title_en: `Tick off Must-Read Core NCERTs (${readMustReadNcertCount}/${totalMustReadNcertCount} done)`,
      title_hi: `अनिवार्य कोर NCERTs पूरे करें (${readMustReadNcertCount}/${totalMustReadNcertCount} पूर्ण)`,
      impact_en: `+${remNcertPts.toFixed(1)}% readiness`,
      impact_hi: `+${remNcertPts.toFixed(1)}% तैयारी`,
      href: '/explore?tab=ncert',
    });
  }

  if (atlasProgress.recalledCount < 15) {
    const pinsNeeded = Math.min(10, 15 - atlasProgress.recalledCount);
    const estAtlasGain = round1(2.5 * (pinsNeeded / atlasTargetCount));
    candidateActions.push({
      id: 'boost-atlas-recall',
      type: 'ATLAS_RECALL',
      priority: 7,
      title_en: `Complete ${pinsNeeded} Atlas Recall pins on the map`,
      title_hi: `मानचित्र पर ${pinsNeeded} एटलस रिकॉल पिन पूरे करें`,
      impact_en: `+${Math.max(0.4, estAtlasGain).toFixed(1)}% readiness`,
      impact_hi: `+${Math.max(0.4, estAtlasGain).toFixed(1)}% तैयारी`,
      href: '/mapping',
    });
  }

  const nextActions: NextImpactAction[] = candidateActions
    .slice(0, 3)
    .map((action, idx) => ({
      ...action,
      priority: idx + 1,
    }));

  return {
    computedAt,
    prelimsReadyPct,
    pillars,
    calibrationStatus,
    calibrationProgress,
    passProbabilityPct,
    cutoffCategory,
    cutoffTargetMarks,
    rawProjectedScore,
    effectiveProjectedScore,
    haircuts: {
      timedHaircutMarks,
      timedHaircutReason_en,
      timedHaircutReason_hi,
      volatilityHaircutMarks,
      volatilityHaircutReason_en,
      volatilityHaircutReason_hi,
      totalHaircutMarks,
      qualifyingTimedTestsCount,
      riskyWrongRatePct,
    },
    subjectProjections,
    pyqBreakdown: {
      uniquePyqsSolved: pyqUniqueSolved,
      pyqCorrect,
      pyqWrong,
      pyqNetPerQ: round2(rawPyqNetPerQ),
      efficiencyNormalized: round2(efficiencyNormalized),
      volumeFactor: round2(volumeFactor),
      targetVolume: 250,
    },
    freshnessBreakdown: {
      greenCount,
      amberCount,
      redCount,
      practicedCount: practicedThemeCount,
      totalCatalogThemes: CANONICAL_MICRO_THEMES.length,
      avgFreshnessRatio: round2(avgFreshnessRatio),
      breadthFactor: round2(breadthFactor),
    },
    foundationBreakdown: {
      mistakeClosurePts: round1(mistakeClosurePts),
      mistakeClosureMaxPts: 9,
      totalLoggedMistakes,
      fixedMistakes,
      activeMistakes,
      ncertPts: round1(ncertPts),
      ncertMaxPts: 3.5,
      readMustReadNcertCount,
      totalMustReadNcertCount,
      atlasPts: round1(atlasPts),
      atlasMaxPts: 2.5,
      atlasRecalledCount: atlasProgress.recalledCount,
      atlasTargetCount,
    },
    uniqueQsSolved,
    nextActions,
  };
}
