import type { SupabaseClient } from '@supabase/supabase-js';
import gs1FullTaxRaw from '@/data/seeds/gs1-full-taxonomy.json';
import { round2 } from '@/lib/diagnosticEngine';
import type { TaxonomySeedFile } from '@/lib/seedSchemas';
import type {
  QuizTier,
  WeeklyAutopsyLeak,
  WeeklyDecayRadarItem,
  WeeklyRevisionDigest,
  WeeklySundayAutopsy,
} from '@/types/diagnostic';
import type { PriorityTier } from '@/types/explore';

// ============================================================================
// Constants — Standard UPSC Retention Ladder (+1 / +3 / +7 / +11 / +21 Days)
// ============================================================================

export const REVISION_INTERVALS_DAYS = [3, 7, 11, 21] as const;
export const EMERGENCY_RECALL_INTERVAL_DAYS = 1 as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

/**
 * 0 = Stage 0 Emergency / Fast-Track Recall (+1d or Due Today)
 * 1 = Stage 1 (+3d)
 * 2 = Stage 2 (+7d)
 * 3 = Stage 3 (+11d)
 * 4 = Stage 4 (+21d Maintenance Loop)
 */
export type RevisionStage = 0 | 1 | 2 | 3 | 4;

export type MemoryFreshness = 'GREEN' | 'AMBER' | 'RED' | 'UNTOUCHED';

export type RevisionTriggerCode =
  | 'studied'
  | 'high_accuracy'
  | 'wrong_leak'
  | 'multi_wrong_today'
  | 'manual_flag'
  | 'sunday_autopsy'
  | 'decay_recovery';

export interface RevisionMicroThemeMeta {
  slug: string;
  name: string;
  subjectSlug: string;
  subjectName: string;
  themeSlug: string;
  themeName: string;
  priority_tier: PriorityTier;
  sort_order: number;
}

export interface RevisionProgressRow {
  user_id?: string;
  micro_theme_id: string; // canonical micro-theme slug
  status:
    | 'not_started'
    | 'in_progress'
    | 'self_reported_done'
    | 'pyq_verified';
  effort_remaining_pct: number;
  last_studied_at: string | null;
  next_review_at: string | null;
  revision_stage?: number | null;
  last_revised_at?: string | null;
  decay_flagged_at?: string | null;
  revision_trigger?: RevisionTriggerCode | string | null;
  revision_count?: number | null;
  updated_at?: string;
}

export interface TopicFreshnessState {
  freshness: MemoryFreshness;
  daysSinceLastRevised: number | null;
  overdueDays: number;
  isDueToday: boolean;
  isQueued: boolean;
  isFlaggedForRecall: boolean;
  currentStage: RevisionStage;
  nextStageOnComplete: RevisionStage;
  nextIntervalDays: 3 | 7 | 11 | 21;
  nextIntervalLabel: '+3d' | '+7d' | '+11d' | '+21d';
  freshnessLabel: string;
  compactAgeLabel: string | null;
  triggerBadge: string | null;
  slotReasonBadge: string | null;
}

export interface RevisionQueueItem {
  microThemeSlug: string;
  microThemeName: string;
  subjectSlug: string;
  subjectName: string;
  themeName: string;
  priorityTier: PriorityTier;
  freshness: MemoryFreshness;
  daysSinceLastRevised: number | null;
  overdueDays: number;
  isDueToday: boolean;
  isFlaggedForRecall: boolean;
  currentStage: RevisionStage;
  nextIntervalDays: 3 | 7 | 11 | 21;
  nextIntervalLabel: '+3d' | '+7d' | '+11d' | '+21d';
  nextReviewAt: string | null;
  dueInDays: number;
  triggerCode: RevisionTriggerCode;
  triggerLabel: string;
  slotReasonBadge: string;
  freshnessLabel: string;
  exploreHref: string;
}

export interface RevisionQueueSummary {
  dueTodayCount: number;
  upcoming7dCount: number;
  freshGreenCount: number;
  fadingAmberCount: number;
  decayingRedCount: number;
  touchedCount: number;
  queueItems: RevisionQueueItem[];
}

// ============================================================================
// Canonical 242 Taxonomy Index (Self-Contained, Zero Circular Imports)
// ============================================================================

const gs1Seed = gs1FullTaxRaw as unknown as TaxonomySeedFile;

export const REVISION_TAXONOMY_LIST: ReadonlyArray<RevisionMicroThemeMeta> =
  (() => {
    const items: RevisionMicroThemeMeta[] = [];
    for (const subject of gs1Seed.subjects) {
      for (const theme of subject.themes) {
        for (const mt of theme.micro_themes) {
          items.push({
            slug: mt.slug,
            name: mt.name,
            subjectSlug: subject.slug,
            subjectName: subject.name,
            themeSlug: theme.slug,
            themeName: theme.name,
            priority_tier: mt.priority_tier,
            sort_order: mt.sort_order,
          });
        }
      }
    }
    return items;
  })();

export const REVISION_TAXONOMY_BY_SLUG = new Map<
  string,
  RevisionMicroThemeMeta
>(REVISION_TAXONOMY_LIST.map((m) => [m.slug, m]));

// ============================================================================
// Pure IST Calendar Helpers (Asia/Kolkata, UTC+05:30)
// ============================================================================

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toISTDateString(now: Date = new Date()): string {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  return `${ist.getUTCFullYear()}-${pad2(ist.getUTCMonth() + 1)}-${pad2(
    ist.getUTCDate()
  )}`;
}

export function parseIsoToISTDateString(
  iso: string | null | undefined
): string | null {
  if (!iso) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return toISTDateString(new Date(ms));
}

export function getISTWeekdayNumber(date: Date = new Date()): number {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return ist.getUTCDay(); // 0 = Sunday, 1 = Monday ... 6 = Saturday
}

export function diffISTDays(
  earlierYYYYMMDD: string,
  laterYYYYMMDD: string
): number {
  const a = Date.parse(`${earlierYYYYMMDD}T00:00:00Z`);
  const b = Date.parse(`${laterYYYYMMDD}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / DAY_MS);
}

export function computeDaysSinceIST(
  iso: string | null | undefined,
  now: Date = new Date()
): number | null {
  const d = parseIsoToISTDateString(iso);
  if (!d) return null;
  return Math.max(0, diffISTDays(d, toISTDateString(now)));
}

// ============================================================================
// Spaced-Repetition Stage State Machine (+1 / +3 / +7 / +11 / +21 Days)
// ============================================================================

export function inferRevisionStage(
  row:
    | Pick<
        RevisionProgressRow,
        | 'revision_stage'
        | 'last_revised_at'
        | 'last_studied_at'
        | 'next_review_at'
        | 'decay_flagged_at'
        | 'revision_trigger'
      >
    | null
    | undefined
): RevisionStage {
  if (!row) return 0;

  if (
    typeof row.revision_stage === 'number' &&
    row.revision_stage >= 1 &&
    row.revision_stage <= 4
  ) {
    return row.revision_stage as RevisionStage;
  }

  if (
    row.revision_stage === 0 &&
    (Boolean(row.decay_flagged_at) ||
      row.revision_trigger === 'wrong_leak' ||
      row.revision_trigger === 'multi_wrong_today' ||
      row.revision_trigger === 'manual_flag' ||
      row.revision_trigger === 'sunday_autopsy')
  ) {
    return 0;
  }

  // Graceful inference when DB column `revision_stage` has not been migrated yet
  const anchorIso = row.last_revised_at ?? row.last_studied_at ?? null;
  if (anchorIso && row.next_review_at) {
    const anchorMs = Date.parse(anchorIso);
    const nextMs = Date.parse(row.next_review_at);
    if (Number.isFinite(anchorMs) && Number.isFinite(nextMs)) {
      const spanDays = (nextMs - anchorMs) / DAY_MS;
      if (spanDays <= 1.6) return 0;
      if (spanDays <= 4.6) return 1;
      if (spanDays <= 9.2) return 2;
      if (spanDays <= 16.0) return 3;
      return 4;
    }
  }

  return 0;
}

export function getStageIntervalDays(
  stage: RevisionStage
): 1 | 3 | 7 | 11 | 21 {
  switch (stage) {
    case 0:
      return 1;
    case 1:
      return 3;
    case 2:
      return 7;
    case 3:
      return 11;
    case 4:
      return 21;
  }
}

export function formatNextIntervalLabel(
  days: 3 | 7 | 11 | 21
): '+3d' | '+7d' | '+11d' | '+21d' {
  switch (days) {
    case 3:
      return '+3d';
    case 7:
      return '+7d';
    case 11:
      return '+11d';
    case 21:
      return '+21d';
  }
}

/**
 * Computes the next retention stage along `3d -> 7d -> 11d -> 21d -> 21d`:
 * - New topic done: `+3` days (Stage 1), or `+7` days (Stage 2) when `accuracyPct >= 85`.
 * - Completed active/due revision: advances `0 -> 1 -> 2 -> 3 -> 4 -> 4 (21d loop)`.
 */
export function resolveNextRevisionStage(params: {
  currentStage: RevisionStage;
  hasPriorRevision: boolean;
  accuracyPct?: number | null;
}): {
  nextStage: RevisionStage;
  intervalDays: 3 | 7 | 11 | 21;
} {
  const { currentStage, hasPriorRevision, accuracyPct = null } = params;
  const isHighAccuracy =
    typeof accuracyPct === 'number' &&
    Number.isFinite(accuracyPct) &&
    accuracyPct >= 85;

  if (!hasPriorRevision) {
    return isHighAccuracy
      ? { nextStage: 2, intervalDays: 7 }
      : { nextStage: 1, intervalDays: 3 };
  }

  switch (currentStage) {
    case 0:
      return isHighAccuracy
        ? { nextStage: 2, intervalDays: 7 }
        : { nextStage: 1, intervalDays: 3 };
    case 1:
      return { nextStage: 2, intervalDays: 7 };
    case 2:
      return { nextStage: 3, intervalDays: 11 };
    case 3:
      return { nextStage: 4, intervalDays: 21 };
    case 4:
      return { nextStage: 4, intervalDays: 21 };
  }
}

/**
 * Auto-Trigger A: Topic Completed / Studied / Marked Revised (or >= 70% practice drill).
 */
export function buildCompletedTopicRevisionUpdate(params: {
  userId?: string;
  microThemeSlug: string;
  existing?: Partial<RevisionProgressRow> | null;
  accuracyPct?: number | null;
  attemptedCount?: number;
  now?: Date;
}): RevisionProgressRow & { intervalDays: 3 | 7 | 11 | 21 } {
  const {
    userId,
    microThemeSlug,
    existing = null,
    accuracyPct = null,
    attemptedCount = 0,
    now = new Date(),
  } = params;

  const nowIso = now.toISOString();
  const hasPriorRevision = Boolean(
    existing &&
      (existing.last_revised_at ||
        existing.last_studied_at ||
        existing.next_review_at ||
        (typeof existing.revision_count === 'number' &&
          existing.revision_count > 0))
  );

  const currentStage = inferRevisionStage(
    existing
      ? {
          revision_stage: existing.revision_stage ?? null,
          last_revised_at: existing.last_revised_at ?? null,
          last_studied_at: existing.last_studied_at ?? null,
          next_review_at: existing.next_review_at ?? null,
          decay_flagged_at: existing.decay_flagged_at ?? null,
          revision_trigger: existing.revision_trigger ?? null,
        }
      : null
  );

  const { nextStage, intervalDays } = resolveNextRevisionStage({
    currentStage,
    hasPriorRevision,
    accuracyPct,
  });

  const nextReviewAt = new Date(
    now.getTime() + intervalDays * DAY_MS
  ).toISOString();

  const meetsPyqVerified =
    existing?.status === 'pyq_verified' ||
    (attemptedCount >= 3 &&
      typeof accuracyPct === 'number' &&
      accuracyPct >= 70);

  const nextStatus: RevisionProgressRow['status'] = meetsPyqVerified
    ? 'pyq_verified'
    : 'self_reported_done';

  const trigger: RevisionTriggerCode =
    typeof accuracyPct === 'number' && accuracyPct >= 85
      ? 'high_accuracy'
      : 'studied';

  return {
    ...(userId ? { user_id: userId } : {}),
    micro_theme_id: microThemeSlug,
    status: nextStatus,
    effort_remaining_pct: nextStatus === 'pyq_verified' ? 0 : 25,
    last_studied_at: nowIso,
    last_revised_at: nowIso,
    next_review_at: nextReviewAt,
    revision_stage: nextStage,
    decay_flagged_at: null,
    revision_trigger: trigger,
    revision_count: (existing?.revision_count ?? 0) + 1,
    updated_at: nowIso,
    intervalDays,
  };
}

/**
 * Auto-Trigger B: Wrong Question / Trap Leak (Immediate Queue Injection).
 * - 1 error in session -> `+1` day urgent recall (`wrong_leak`)
 * - >= 2 errors in same micro-theme in one session (or Sunday Autopsy) -> Due Today (`multi_wrong_today` / `sunday_autopsy`)
 */
export function buildWrongLeakRevisionUpdate(params: {
  userId?: string;
  microThemeSlug: string;
  existing?: Partial<RevisionProgressRow> | null;
  wrongCountInSession: number;
  source?: 'quiz_leak' | 'sunday_autopsy';
  now?: Date;
}): RevisionProgressRow {
  const {
    userId,
    microThemeSlug,
    existing = null,
    wrongCountInSession,
    source = 'quiz_leak',
    now = new Date(),
  } = params;

  const nowIso = now.toISOString();
  const isDueImmediately =
    source === 'sunday_autopsy' || wrongCountInSession >= 2;
  const nextReviewAt = isDueImmediately
    ? nowIso
    : new Date(
        now.getTime() + EMERGENCY_RECALL_INTERVAL_DAYS * DAY_MS
      ).toISOString();

  const trigger: RevisionTriggerCode =
    source === 'sunday_autopsy'
      ? 'sunday_autopsy'
      : wrongCountInSession >= 2
        ? 'multi_wrong_today'
        : 'wrong_leak';

  const prevStatus = existing?.status ?? 'not_started';
  const nextStatus: RevisionProgressRow['status'] =
    prevStatus === 'not_started' ? 'in_progress' : prevStatus;

  const nextEffort =
    prevStatus === 'pyq_verified'
      ? 35
      : typeof existing?.effort_remaining_pct === 'number'
        ? Math.max(35, existing.effort_remaining_pct)
        : 65;

  return {
    ...(userId ? { user_id: userId } : {}),
    micro_theme_id: microThemeSlug,
    status: nextStatus,
    effort_remaining_pct: nextEffort,
    last_studied_at: existing?.last_studied_at ?? null,
    last_revised_at:
      existing?.last_revised_at ?? existing?.last_studied_at ?? null,
    next_review_at: nextReviewAt,
    revision_stage: 0,
    decay_flagged_at: nowIso,
    revision_trigger: trigger,
    revision_count: existing?.revision_count ?? 0,
    updated_at: nowIso,
  };
}

/**
 * Manual Trigger C: 1-Click "Forgot / Flag Recall" (`↻`) button on `/planner`.
 * Immediately drops micro-theme into Revision Queue (`Due Tomorrow / +1d`, Amber tag).
 */
export function buildManualFlagRevisionUpdate(params: {
  userId?: string;
  microThemeSlug: string;
  existing?: Partial<RevisionProgressRow> | null;
  now?: Date;
}): RevisionProgressRow {
  const { userId, microThemeSlug, existing = null, now = new Date() } = params;
  const nowIso = now.toISOString();
  const tomorrowIso = new Date(
    now.getTime() + EMERGENCY_RECALL_INTERVAL_DAYS * DAY_MS
  ).toISOString();

  const prevStatus = existing?.status ?? 'not_started';
  const nextStatus: RevisionProgressRow['status'] =
    prevStatus === 'not_started' ? 'in_progress' : prevStatus;

  return {
    ...(userId ? { user_id: userId } : {}),
    micro_theme_id: microThemeSlug,
    status: nextStatus,
    effort_remaining_pct:
      typeof existing?.effort_remaining_pct === 'number'
        ? Math.max(30, existing.effort_remaining_pct)
        : 50,
    last_studied_at: existing?.last_studied_at ?? null,
    last_revised_at:
      existing?.last_revised_at ?? existing?.last_studied_at ?? null,
    next_review_at: tomorrowIso,
    revision_stage: 0,
    decay_flagged_at: nowIso,
    revision_trigger: 'manual_flag',
    revision_count: existing?.revision_count ?? 0,
    updated_at: nowIso,
  };
}

// ============================================================================
// Memory Freshness Decay Engine (Green 0-10d -> Amber 11-14d -> Red 15-21d+)
// ============================================================================

export function computeTopicFreshness(params: {
  progress?: Partial<RevisionProgressRow> | null;
  lastAttemptedAt?: string | null;
  now?: Date;
}): TopicFreshnessState {
  const { progress = null, lastAttemptedAt = null, now = new Date() } = params;

  const anchorIso =
    progress?.last_revised_at ??
    progress?.last_studied_at ??
    lastAttemptedAt ??
    null;
  const daysSinceLastRevised = computeDaysSinceIST(anchorIso, now);

  const nextReviewIso = progress?.next_review_at ?? null;
  const nextReviewMs = nextReviewIso ? Date.parse(nextReviewIso) : NaN;
  const hasNextReview = Number.isFinite(nextReviewMs);
  const todayIST = toISTDateString(now);
  const nextReviewIST = hasNextReview
    ? toISTDateString(new Date(nextReviewMs))
    : null;

  const isDueToday = Boolean(
    hasNextReview &&
      (nextReviewMs <= now.getTime() ||
        (nextReviewIST !== null && nextReviewIST <= todayIST))
  );

  const overdueDays =
    hasNextReview && nextReviewIST !== null && nextReviewIST < todayIST
      ? Math.max(0, diffISTDays(nextReviewIST, todayIST))
      : 0;

  const rawTrigger = progress?.revision_trigger ?? null;
  const isFlaggedForRecall = Boolean(
    progress?.decay_flagged_at ||
      rawTrigger === 'manual_flag' ||
      rawTrigger === 'wrong_leak' ||
      rawTrigger === 'multi_wrong_today' ||
      rawTrigger === 'sunday_autopsy'
  );

  const isTouched =
    anchorIso !== null || hasNextReview || isFlaggedForRecall;

  if (!isTouched) {
    return {
      freshness: 'UNTOUCHED',
      daysSinceLastRevised: null,
      overdueDays: 0,
      isDueToday: false,
      isQueued: false,
      isFlaggedForRecall: false,
      currentStage: 0,
      nextStageOnComplete: 1,
      nextIntervalDays: 3,
      nextIntervalLabel: '+3d',
      freshnessLabel: 'Not Revised Yet',
      compactAgeLabel: null,
      triggerBadge: null,
      slotReasonBadge: null,
    };
  }

  const currentStage = inferRevisionStage(
    progress
      ? {
          revision_stage: progress.revision_stage ?? null,
          last_revised_at: progress.last_revised_at ?? null,
          last_studied_at: progress.last_studied_at ?? null,
          next_review_at: progress.next_review_at ?? null,
          decay_flagged_at: progress.decay_flagged_at ?? null,
          revision_trigger: progress.revision_trigger ?? null,
        }
      : null
  );

  const { nextStage, intervalDays } = resolveNextRevisionStage({
    currentStage,
    hasPriorRevision: Boolean(anchorIso || hasNextReview),
  });
  const nextIntervalLabel = formatNextIntervalLabel(intervalDays);

  let freshness: Exclude<MemoryFreshness, 'UNTOUCHED'>;
  if (
    (daysSinceLastRevised !== null && daysSinceLastRevised >= 15) ||
    overdueDays >= 5
  ) {
    freshness = 'RED';
  } else if (
    (daysSinceLastRevised !== null &&
      daysSinceLastRevised >= 11 &&
      daysSinceLastRevised <= 14) ||
    (overdueDays >= 1 && overdueDays <= 4) ||
    isFlaggedForRecall
  ) {
    freshness = 'AMBER';
  } else {
    freshness = 'GREEN';
  }

  let freshnessLabel: string;
  if (freshness === 'RED') {
    freshnessLabel =
      daysSinceLastRevised !== null && daysSinceLastRevised >= 15
        ? `Decay · ${daysSinceLastRevised}d ago`
        : `Decay · ${overdueDays}d overdue`;
  } else if (freshness === 'AMBER') {
    if (daysSinceLastRevised !== null && daysSinceLastRevised >= 11) {
      freshnessLabel = `Fading · ${daysSinceLastRevised}d ago`;
    } else if (rawTrigger === 'manual_flag') {
      freshnessLabel = 'Flagged · +1d Recall';
    } else if (rawTrigger === 'multi_wrong_today') {
      freshnessLabel = 'Wrong Q Leak · Due Today';
    } else if (rawTrigger === 'wrong_leak') {
      freshnessLabel = 'Wrong Q Leak · +1d';
    } else if (rawTrigger === 'sunday_autopsy') {
      freshnessLabel = 'Mock Autopsy Leak';
    } else if (overdueDays >= 1) {
      freshnessLabel = `Fading · ${overdueDays}d overdue`;
    } else {
      freshnessLabel = 'Fading · Due Recall';
    }
  } else {
    freshnessLabel =
      daysSinceLastRevised === null || daysSinceLastRevised === 0
        ? 'Fresh · Today'
        : `Fresh · ${daysSinceLastRevised}d ago`;
  }

  const compactAgeLabel =
    daysSinceLastRevised !== null
      ? `${daysSinceLastRevised}d`
      : isFlaggedForRecall
        ? '+1d'
        : null;

  let triggerBadge: string;
  let slotReasonBadge: string;

  if (rawTrigger === 'sunday_autopsy') {
    triggerBadge = 'Monday Autopsy';
    slotReasonBadge = 'Monday Autopsy Leak';
  } else if (
    rawTrigger === 'multi_wrong_today' ||
    rawTrigger === 'wrong_leak'
  ) {
    triggerBadge = 'Wrong Q Leak';
    slotReasonBadge =
      rawTrigger === 'multi_wrong_today'
        ? 'Missed in Quiz · Due Today'
        : 'Missed in Quiz · +1d Recall';
  } else if (rawTrigger === 'manual_flag') {
    triggerBadge = 'Flagged';
    slotReasonBadge = 'Flagged Recall · +1d';
  } else if (freshness === 'RED') {
    triggerBadge =
      daysSinceLastRevised !== null
        ? `${daysSinceLastRevised}d Decay`
        : `${overdueDays}d Overdue`;
    slotReasonBadge =
      daysSinceLastRevised !== null
        ? `Decaying · ${daysSinceLastRevised}d ago`
        : `Decaying · ${overdueDays}d overdue`;
  } else if (
    freshness === 'AMBER' &&
    daysSinceLastRevised !== null &&
    daysSinceLastRevised >= 11
  ) {
    triggerBadge = `${daysSinceLastRevised}d Fading`;
    slotReasonBadge = `Fading · ${daysSinceLastRevised}d ago`;
  } else if (currentStage === 1) {
    triggerBadge = 'Day 3 Recall';
    slotReasonBadge = '3-Day Lock';
  } else if (currentStage === 2) {
    triggerBadge = 'Day 7 Recall';
    slotReasonBadge = '7-Day Lock';
  } else if (currentStage === 3) {
    triggerBadge = 'Day 11 Recall';
    slotReasonBadge = '11-Day Lock';
  } else if (currentStage === 4) {
    triggerBadge = 'Day 21 Recall';
    slotReasonBadge = '21-Day Lock';
  } else {
    triggerBadge = 'Day 1 Recall';
    slotReasonBadge = 'Urgent +1d Recall';
  }

  const isEffectiveDue = isDueToday || freshness === 'RED';
  const isQueued =
    hasNextReview || freshness === 'RED' || freshness === 'AMBER';

  return {
    freshness,
    daysSinceLastRevised,
    overdueDays,
    isDueToday: isEffectiveDue,
    isQueued,
    isFlaggedForRecall,
    currentStage,
    nextStageOnComplete: nextStage,
    nextIntervalDays: intervalDays,
    nextIntervalLabel,
    freshnessLabel,
    compactAgeLabel,
    triggerBadge,
    slotReasonBadge,
  };
}

export function buildRevisionQueueSummary(params: {
  progressRows: ReadonlyArray<RevisionProgressRow>;
  lastAttemptedBySlug?: Record<string, string | null>;
  taxonomy?: ReadonlyArray<RevisionMicroThemeMeta>;
  now?: Date;
}): RevisionQueueSummary {
  const {
    progressRows,
    lastAttemptedBySlug = {},
    taxonomy = REVISION_TAXONOMY_LIST,
    now = new Date(),
  } = params;

  const todayIST = toISTDateString(now);
  const progressMap = new Map<string, RevisionProgressRow>();
  for (const r of progressRows) {
    if (r.micro_theme_id) {
      progressMap.set(r.micro_theme_id, r);
    }
  }

  let dueTodayCount = 0;
  let upcoming7dCount = 0;
  let freshGreenCount = 0;
  let fadingAmberCount = 0;
  let decayingRedCount = 0;
  let touchedCount = 0;
  const queueItems: RevisionQueueItem[] = [];

  for (const mt of taxonomy) {
    const prog = progressMap.get(mt.slug) ?? null;
    const lastAtt = lastAttemptedBySlug[mt.slug] ?? null;
    const state = computeTopicFreshness({
      progress: prog,
      lastAttemptedAt: lastAtt,
      now,
    });

    if (state.freshness === 'UNTOUCHED') continue;
    touchedCount += 1;

    if (state.freshness === 'GREEN') freshGreenCount += 1;
    else if (state.freshness === 'AMBER') fadingAmberCount += 1;
    else if (state.freshness === 'RED') decayingRedCount += 1;

    if (state.isDueToday) {
      dueTodayCount += 1;
    }

    const nextReviewIso = prog?.next_review_at ?? null;
    const nextReviewIST = parseIsoToISTDateString(nextReviewIso);
    const dueInDays =
      nextReviewIST !== null
        ? diffISTDays(todayIST, nextReviewIST)
        : state.freshness === 'RED'
          ? 0
          : state.freshness === 'AMBER'
            ? 1
            : 7;

    if (state.isDueToday || (state.isQueued && dueInDays <= 7)) {
      upcoming7dCount += 1;
    }

    if (
      state.isDueToday ||
      state.freshness === 'RED' ||
      state.freshness === 'AMBER' ||
      (nextReviewIST !== null && dueInDays <= 21)
    ) {
      const rawTrig = prog?.revision_trigger;
      const triggerCode: RevisionTriggerCode =
        rawTrig === 'studied' ||
        rawTrig === 'high_accuracy' ||
        rawTrig === 'wrong_leak' ||
        rawTrig === 'multi_wrong_today' ||
        rawTrig === 'manual_flag' ||
        rawTrig === 'sunday_autopsy' ||
        rawTrig === 'decay_recovery'
          ? rawTrig
          : state.freshness === 'RED'
            ? 'decay_recovery'
            : 'studied';

      queueItems.push({
        microThemeSlug: mt.slug,
        microThemeName: mt.name,
        subjectSlug: mt.subjectSlug,
        subjectName: mt.subjectName,
        themeName: mt.themeName,
        priorityTier: mt.priority_tier,
        freshness: state.freshness,
        daysSinceLastRevised: state.daysSinceLastRevised,
        overdueDays: state.overdueDays,
        isDueToday: state.isDueToday,
        isFlaggedForRecall: state.isFlaggedForRecall,
        currentStage: state.currentStage,
        nextIntervalDays: state.nextIntervalDays,
        nextIntervalLabel: state.nextIntervalLabel,
        nextReviewAt: nextReviewIso,
        dueInDays,
        triggerCode,
        triggerLabel: state.triggerBadge ?? 'Active Recall',
        slotReasonBadge: state.slotReasonBadge ?? '7-Day Lock',
        freshnessLabel: state.freshnessLabel,
        exploreHref: `/explore?topic=${encodeURIComponent(mt.slug)}`,
      });
    }
  }

  const tierRank = (t: PriorityTier): number =>
    t === 'high' ? 0 : t === 'medium' ? 1 : 2;

  const urgencyBucket = (item: RevisionQueueItem): number => {
    if (item.triggerCode === 'sunday_autopsy' && item.isDueToday) return 0;
    if (item.triggerCode === 'multi_wrong_today' && item.isDueToday) return 1;
    if (item.freshness === 'RED') return 2;
    if (
      (item.triggerCode === 'wrong_leak' ||
        item.triggerCode === 'manual_flag') &&
      item.dueInDays <= 1
    ) {
      return 3;
    }
    if (item.isDueToday) return 4;
    if (item.freshness === 'AMBER') return 5;
    return 6;
  };

  queueItems.sort((a, b) => {
    const ua = urgencyBucket(a);
    const ub = urgencyBucket(b);
    if (ua !== ub) return ua - ub;
    if (a.dueInDays !== b.dueInDays) return a.dueInDays - b.dueInDays;
    const da = a.daysSinceLastRevised ?? 0;
    const db = b.daysSinceLastRevised ?? 0;
    if (da !== db) return db - da;
    if (tierRank(a.priorityTier) !== tierRank(b.priorityTier)) {
      return tierRank(a.priorityTier) - tierRank(b.priorityTier);
    }
    return a.microThemeName.localeCompare(b.microThemeName);
  });

  return {
    dueTodayCount,
    upcoming7dCount,
    freshGreenCount,
    fadingAmberCount,
    decayingRedCount,
    touchedCount,
    queueItems,
  };
}

// ============================================================================
// Question -> Canonical 242 Micro-Theme Slug Resolver
// ============================================================================

const SUBJECT_NAME_TO_SLUG: Record<string, string> = {
  'indian polity': 'indian-polity',
  polity: 'indian-polity',
  'indian economy': 'indian-economy',
  economy: 'indian-economy',
  'environment & ecology': 'environment-ecology',
  environment: 'environment-ecology',
  geography: 'geography',
  'history, art & culture': 'history-art-culture',
  'history & art and culture': 'history-art-culture',
  history: 'history-art-culture',
  'ancient india': 'history-art-culture',
  'medieval india': 'history-art-culture',
  'modern india': 'history-art-culture',
  'art & culture': 'history-art-culture',
  'science & technology': 'science-technology',
  'science and technology': 'science-technology',
  'international relations & ca': 'international-relations-ca',
  'international relations': 'international-relations-ca',
  'current affairs': 'international-relations-ca',
};

function tokenizeWords(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && w !== 'and' && w !== 'the' && w !== 'india');
}

export function resolveMicroThemeSlugForQuestion(params: {
  microThemeId?: string | null;
  microThemeSlug?: string | null;
  topic?: string | null;
  conceptCluster?: string | null;
  subject?: string | null;
  mtIdToSlug?: ReadonlyMap<string, string>;
  taxonomy?: ReadonlyArray<RevisionMicroThemeMeta>;
}): string | null {
  const {
    microThemeId = null,
    microThemeSlug = null,
    topic = null,
    conceptCluster = null,
    subject = null,
    mtIdToSlug,
    taxonomy = REVISION_TAXONOMY_LIST,
  } = params;

  if (microThemeSlug && REVISION_TAXONOMY_BY_SLUG.has(microThemeSlug)) {
    return microThemeSlug;
  }

  if (microThemeId) {
    if (REVISION_TAXONOMY_BY_SLUG.has(microThemeId)) {
      return microThemeId;
    }
    if (microThemeId.startsWith('local-mt:')) {
      const parts = microThemeId.split(':');
      const extracted = parts[3];
      if (extracted && REVISION_TAXONOMY_BY_SLUG.has(extracted)) {
        return extracted;
      }
    }
    const mapped = mtIdToSlug?.get(microThemeId);
    if (mapped && REVISION_TAXONOMY_BY_SLUG.has(mapped)) {
      return mapped;
    }
  }

  // Fallback fuzzy lexical match against canonical 242 micro-themes (handles seed/demo Qs)
  const hay = `${topic ?? ''} ${conceptCluster ?? ''}`.toLowerCase().trim();
  if (!hay) return null;

  const normalizedSubjectSlug = subject
    ? SUBJECT_NAME_TO_SLUG[subject.trim().toLowerCase()] ?? null
    : null;

  const pool = normalizedSubjectSlug
    ? taxonomy.filter((m) => m.subjectSlug === normalizedSubjectSlug)
    : taxonomy;

  let bestSlug: string | null = null;
  let bestScore = 0;

  for (const candidate of pool) {
    let score = 0;
    const slugPhrase = candidate.slug.replace(/-/g, ' ');
    if (hay.includes(slugPhrase)) {
      score += 12;
    }
    const tokens = tokenizeWords(`${candidate.name} ${slugPhrase}`);
    for (const tok of tokens) {
      if (hay.includes(tok)) {
        score += tok.length >= 6 ? 4 : 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestSlug = candidate.slug;
    }
  }

  return bestScore >= 4 ? bestSlug : pool[0]?.slug ?? null;
}

// ============================================================================
// Part 3.1: Sunday Mock Autopsy Engine (`computeSundayMockAutopsy`)
// ============================================================================

export interface AutopsyAttemptInput {
  id: string;
  submitted_at?: string | null;
  started_at?: string | null;
  at?: string | null;
  net_score?: number | null;
  raw_correct?: number | null;
  raw_wrong?: number | null;
  skipped_count?: number | null;
  quiz_tier?: QuizTier | string | null;
  session_source?: 'QUIZ' | 'MICRO_THEME' | 'MAPPING' | string | null;
  session_title?: string | null;
  quiz_title?: string | null;
  telemetry?: ReadonlyArray<AutopsyTelemetryInput>;
}

export interface AutopsyTelemetryInput {
  attempt_id: string;
  question_id: string;
  selected_option: string | null;
  is_correct: boolean | null;
}

export interface AutopsyQuestionInput {
  id: string;
  micro_theme_id?: string | null;
  micro_theme_slug?: string | null;
  topic?: string | null;
  concept_cluster?: string | null;
  subject?: string | null;
  paper_type?: 'GS_1' | 'CSAT' | string | null;
}

export interface SundayMockAutopsyLeak {
  microThemeSlug: string;
  microThemeName: string;
  subjectSlug: string;
  subjectName: string;
  priorityTier: PriorityTier;
  wrongCount: number;
  attemptedCount: number;
  negativeMarksLost: number;
  recoverableSwingMarks: number;
  exploreHref: string;
}

export interface SundayMockAutopsyResult {
  attemptId: string;
  attemptTitle: string;
  submittedAt: string;
  isSundayMock: boolean;
  totalQuestions: number;
  netScore: number | null;
  totalNegativeMarksLost: number;
  top3NegativeMarksLost: number;
  topLeaks: SundayMockAutopsyLeak[];
}

export function computeSundayMockAutopsy(
  attempts: ReadonlyArray<AutopsyAttemptInput>,
  questions: ReadonlyArray<AutopsyQuestionInput>,
  taxonomy?: ReadonlyArray<RevisionMicroThemeMeta>,
  options?: {
    telemetry?: ReadonlyArray<AutopsyTelemetryInput>;
    mtIdToSlug?: ReadonlyMap<string, string>;
    now?: Date;
  }
): SundayMockAutopsyResult | null {
  const activeTaxonomy = taxonomy ?? REVISION_TAXONOMY_LIST;
  const taxBySlug = new Map<string, RevisionMicroThemeMeta>(
    activeTaxonomy.map((t) => [t.slug, t])
  );
  const now = options?.now ?? new Date();
  const windowStartMs = now.getTime() - 7 * DAY_MS;

  const telemetryByAttempt = new Map<string, AutopsyTelemetryInput[]>();
  for (const att of attempts) {
    if (Array.isArray(att.telemetry) && att.telemetry.length > 0) {
      telemetryByAttempt.set(att.id, att.telemetry.slice());
    }
  }
  if (options?.telemetry) {
    for (const row of options.telemetry) {
      const list = telemetryByAttempt.get(row.attempt_id) ?? [];
      list.push(row);
      telemetryByAttempt.set(row.attempt_id, list);
    }
  }

  interface ScoredCandidate {
    att: AutopsyAttemptInput;
    atIso: string;
    atMs: number;
    isSunday: boolean;
    totalQs: number;
    rankScore: number;
    rows: AutopsyTelemetryInput[];
  }

  const candidates: ScoredCandidate[] = [];

  for (const att of attempts) {
    if (
      att.session_source === 'MICRO_THEME' ||
      att.session_source === 'MAPPING'
    ) {
      continue;
    }

    const atIso = att.submitted_at ?? att.at ?? att.started_at ?? null;
    if (!atIso) continue;
    const atMs = Date.parse(atIso);
    if (!Number.isFinite(atMs) || atMs < windowStartMs || atMs > now.getTime() + 60_000) {
      continue;
    }

    const rows = telemetryByAttempt.get(att.id) ?? [];
    const countedTotal =
      (Number(att.raw_correct) || 0) +
      (Number(att.raw_wrong) || 0) +
      (Number(att.skipped_count) || 0);
    const totalQs = Math.max(rows.length, countedTotal);
    const isSunday = getISTWeekdayNumber(new Date(atMs)) === 0;
    const isFullOrModuleTier =
      att.quiz_tier === 'FULL_MOCK' || att.quiz_tier === 'MODULE_TEST';
    const qualifies =
      totalQs >= 20 ||
      att.quiz_tier === 'FULL_MOCK' ||
      (isSunday && (totalQs >= 10 || isFullOrModuleTier));

    if (!qualifies || rows.length === 0) continue;

    // Prioritize Sunday mocks first, then FULL_MOCK / >=20 Qs, then most recent timestamp
    const rankScore =
      (isSunday ? 1_000_000 : 0) +
      (att.quiz_tier === 'FULL_MOCK' ? 200_000 : 0) +
      (totalQs >= 20 ? 100_000 : 0);

    candidates.push({
      att,
      atIso,
      atMs,
      isSunday,
      totalQs,
      rankScore,
      rows,
    });
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => b.rankScore - a.rankScore || b.atMs - a.atMs);
  const chosen = candidates[0];

  const questionById = new Map<string, AutopsyQuestionInput>(
    questions.map((q) => [q.id, q])
  );

  const leakAcc = new Map<
    string,
    { attempted: number; wrong: number; negativeMarks: number; swingMarks: number }
  >();
  let totalNegativeMarksLost = 0;

  for (const row of chosen.rows) {
    if (row.selected_option === null) continue;
    const q = questionById.get(row.question_id);
    if (q?.paper_type === 'CSAT') continue;

    const slug = resolveMicroThemeSlugForQuestion({
      microThemeId: q?.micro_theme_id ?? null,
      microThemeSlug: q?.micro_theme_slug ?? null,
      topic: q?.topic ?? null,
      conceptCluster: q?.concept_cluster ?? null,
      subject: q?.subject ?? null,
      mtIdToSlug: options?.mtIdToSlug,
      taxonomy: activeTaxonomy,
    });
    if (!slug || !taxBySlug.has(slug)) continue;

    const cur = leakAcc.get(slug) ?? {
      attempted: 0,
      wrong: 0,
      negativeMarks: 0,
      swingMarks: 0,
    };
    cur.attempted += 1;

    if (row.is_correct === false) {
      cur.wrong += 1;
      cur.negativeMarks = round2(cur.negativeMarks + 0.66);
      cur.swingMarks = round2(cur.swingMarks + 2.66);
      totalNegativeMarksLost = round2(totalNegativeMarksLost + 0.66);
    }

    leakAcc.set(slug, cur);
  }

  const tierPriority = (t: PriorityTier): number =>
    t === 'high' ? 0 : t === 'medium' ? 1 : 2;

  const allLeaks: SundayMockAutopsyLeak[] = Array.from(leakAcc.entries())
    .filter(([, st]) => st.wrong > 0)
    .map(([slug, st]) => {
      const meta = taxBySlug.get(slug)!;
      return {
        microThemeSlug: slug,
        microThemeName: meta.name,
        subjectSlug: meta.subjectSlug,
        subjectName: meta.subjectName,
        priorityTier: meta.priority_tier,
        wrongCount: st.wrong,
        attemptedCount: st.attempted,
        negativeMarksLost: round2(st.wrong * 0.66),
        recoverableSwingMarks: round2(st.wrong * 2.66),
        exploreHref: `/explore?topic=${encodeURIComponent(slug)}`,
      };
    })
    .sort((a, b) => {
      if (b.negativeMarksLost !== a.negativeMarksLost) {
        return b.negativeMarksLost - a.negativeMarksLost;
      }
      if (b.wrongCount !== a.wrongCount) {
        return b.wrongCount - a.wrongCount;
      }
      if (tierPriority(a.priorityTier) !== tierPriority(b.priorityTier)) {
        return tierPriority(a.priorityTier) - tierPriority(b.priorityTier);
      }
      return a.microThemeSlug.localeCompare(b.microThemeSlug);
    });

  if (allLeaks.length === 0) return null;

  const topLeaks = allLeaks.slice(0, 3);
  const top3NegativeMarksLost = round2(
    topLeaks.reduce((sum, l) => sum + l.negativeMarksLost, 0)
  );

  const attemptTitle =
    chosen.att.quiz_title?.trim() ||
    chosen.att.session_title?.trim() ||
    (chosen.isSunday ? 'Sunday Prelims Mock' : 'Recent Prelims Mock');

  return {
    attemptId: chosen.att.id,
    attemptTitle,
    submittedAt: chosen.atIso,
    isSundayMock: chosen.isSunday,
    totalQuestions: chosen.totalQs,
    netScore:
      typeof chosen.att.net_score === 'number' ? chosen.att.net_score : null,
    totalNegativeMarksLost,
    top3NegativeMarksLost,
    topLeaks,
  };
}

export function formatWeeklyAutopsyPayload(
  autopsy: SundayMockAutopsyResult | null,
  baseUrl = 'https://sahitick.in'
): WeeklySundayAutopsy | null {
  if (!autopsy) return null;
  const cleanBase = baseUrl.replace(/\/$/, '');
  const leaks: WeeklyAutopsyLeak[] = autopsy.topLeaks.map((leak) => ({
    micro_theme_slug: leak.microThemeSlug,
    micro_theme_name: leak.microThemeName,
    subject_name: leak.subjectName,
    wrong_count: leak.wrongCount,
    attempted_count: leak.attemptedCount,
    negative_marks_lost: leak.negativeMarksLost,
    recoverable_swing_marks: leak.recoverableSwingMarks,
    explore_url: `${cleanBase}/explore?topic=${encodeURIComponent(
      leak.microThemeSlug
    )}`,
  }));

  return {
    attempt_id: autopsy.attemptId,
    attempt_title: autopsy.attemptTitle,
    submitted_at: autopsy.submittedAt,
    is_sunday_mock: autopsy.isSundayMock,
    total_questions: autopsy.totalQuestions,
    net_score: autopsy.netScore,
    top3_negative_marks_lost: autopsy.top3NegativeMarksLost,
    leaks,
  };
}

export function buildWeeklyDecayAndDigestPayload(params: {
  summary: RevisionQueueSummary;
  baseUrl?: string;
}): {
  decayRadar: WeeklyDecayRadarItem[];
  revisionDigest: WeeklyRevisionDigest;
} {
  const cleanBase = (params.baseUrl ?? 'https://sahitick.in').replace(/\/$/, '');
  const { summary } = params;

  const decayRadar: WeeklyDecayRadarItem[] = summary.queueItems
    .filter(
      (item): item is RevisionQueueItem & { freshness: 'AMBER' | 'RED' } =>
        item.freshness === 'RED' || item.freshness === 'AMBER'
    )
    .sort((a, b) => {
      if (a.freshness !== b.freshness) {
        return a.freshness === 'RED' ? -1 : 1;
      }
      return (b.daysSinceLastRevised ?? 0) - (a.daysSinceLastRevised ?? 0);
    })
    .slice(0, 5)
    .map((item) => ({
      micro_theme_slug: item.microThemeSlug,
      micro_theme_name: item.microThemeName,
      subject_name: item.subjectName,
      freshness: item.freshness,
      days_since_revised: item.daysSinceLastRevised ?? 0,
      overdue_days: item.overdueDays,
      status_label: item.freshnessLabel,
      explore_url: `${cleanBase}/explore?topic=${encodeURIComponent(
        item.microThemeSlug
      )}`,
    }));

  const revisionDigest: WeeklyRevisionDigest = {
    due_now_count: summary.dueTodayCount,
    upcoming_7d_count: summary.upcoming7dCount,
    fresh_green_count: summary.freshGreenCount,
    fading_amber_count: summary.fadingAmberCount,
    decaying_red_count: summary.decayingRedCount,
    upcoming_items: summary.queueItems.slice(0, 6).map((item) => ({
      micro_theme_slug: item.microThemeSlug,
      micro_theme_name: item.microThemeName,
      subject_name: item.subjectName,
      next_interval_label: item.nextIntervalLabel,
      trigger_label: item.triggerLabel,
      is_due_now: item.isDueToday,
    })),
  };

  return { decayRadar, revisionDigest };
}

// ============================================================================
// Zero-Crash Supabase Accessors (Graceful Pre-Migration Column Fallback)
// ============================================================================

const EXTENDED_PROGRESS_SELECT =
  'micro_theme_id, status, effort_remaining_pct, last_studied_at, next_review_at, revision_stage, last_revised_at, decay_flagged_at, revision_trigger, revision_count, updated_at';

const LEGACY_PROGRESS_SELECT =
  'micro_theme_id, status, effort_remaining_pct, last_studied_at, next_review_at, updated_at';

function isMissingColumnError(err: {
  code?: string;
  message?: string;
} | null): boolean {
  if (!err) return false;
  if (err.code === '42703' || err.code === 'PGRST204') return true;
  const msg = (err.message ?? '').toLowerCase();
  return (
    msg.includes('revision_stage') ||
    msg.includes('last_revised_at') ||
    msg.includes('decay_flagged_at') ||
    msg.includes('revision_trigger') ||
    msg.includes('revision_count') ||
    (msg.includes('column') && msg.includes('does not exist'))
  );
}

export async function selectProgressRowsGraceful(
  supabase: SupabaseClient,
  userId: string
): Promise<RevisionProgressRow[]> {
  const extended = await supabase
    .from('user_micro_theme_progress')
    .select(EXTENDED_PROGRESS_SELECT)
    .eq('user_id', userId);

  if (!extended.error) {
    return (extended.data ?? []) as unknown as RevisionProgressRow[];
  }

  if (isMissingColumnError(extended.error)) {
    const legacy = await supabase
      .from('user_micro_theme_progress')
      .select(LEGACY_PROGRESS_SELECT)
      .eq('user_id', userId);
    return (legacy.data ?? []) as unknown as RevisionProgressRow[];
  }

  return [];
}

export async function upsertProgressRowsGraceful(
  supabase: SupabaseClient,
  userId: string,
  rows: ReadonlyArray<RevisionProgressRow>
): Promise<{ error: { code?: string; message: string } | null }> {
  if (rows.length === 0) return { error: null };

  const fullPayload = rows.map((r) => ({
    user_id: userId,
    micro_theme_id: r.micro_theme_id,
    status: r.status,
    effort_remaining_pct: r.effort_remaining_pct,
    last_studied_at: r.last_studied_at,
    next_review_at: r.next_review_at,
    revision_stage: r.revision_stage ?? 0,
    last_revised_at: r.last_revised_at ?? r.last_studied_at ?? null,
    decay_flagged_at: r.decay_flagged_at ?? null,
    revision_trigger: r.revision_trigger ?? null,
    revision_count: r.revision_count ?? 0,
    ...(r.updated_at ? { updated_at: r.updated_at } : {}),
  }));

  const primary = await supabase
    .from('user_micro_theme_progress')
    .upsert(fullPayload, { onConflict: 'user_id,micro_theme_id' });

  if (!primary.error) {
    return { error: null };
  }

  if (isMissingColumnError(primary.error)) {
    const legacyPayload = rows.map((r) => ({
      user_id: userId,
      micro_theme_id: r.micro_theme_id,
      status: r.status,
      effort_remaining_pct: r.effort_remaining_pct,
      last_studied_at: r.last_studied_at ?? r.last_revised_at ?? null,
      next_review_at: r.next_review_at,
      ...(r.updated_at ? { updated_at: r.updated_at } : {}),
    }));

    const fallback = await supabase
      .from('user_micro_theme_progress')
      .upsert(legacyPayload, { onConflict: 'user_id,micro_theme_id' });

    return {
      error: fallback.error
        ? { code: fallback.error.code, message: fallback.error.message }
        : null,
    };
  }

  return {
    error: { code: primary.error.code, message: primary.error.message },
  };
}
