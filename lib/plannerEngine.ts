import gs1FullTaxRaw from '@/data/seeds/gs1-full-taxonomy.json';
import {
  buildRevisionQueueSummary,
  computeTopicFreshness,
  type MemoryFreshness,
  type RevisionQueueSummary,
  type RevisionStage,
  type RevisionTriggerCode,
  type SundayMockAutopsyLeak,
  type SundayMockAutopsyResult,
} from '@/lib/revisionEngine';
import type { TaxonomySeedFile } from '@/lib/seedSchemas';
import type { PriorityTier } from '@/types/explore';

// ============================================================================
// Domain Types — Dynamic UPSC Prelims Command Center (/planner)
// ============================================================================

export type DailyHoursOption = 2 | 4 | 6;

export type AttemptStage =
  | 'first_attempt'
  | 'repeater'
  | 'restarting_after_gap';

export type SubjectBaselineLevel =
  | 'not_started'
  | 'basic_done'
  | 'revised_once'
  | 'strong';

export type MockScoreBand =
  | 'not_taken'
  | 'below_70'
  | '70_to_85'
  | '85_to_100'
  | 'above_100';

/** 0 = Sunday, 6 = Saturday, -1 = None */
export type ConsolidationDay = -1 | 0 | 6;

export type EnergyMode =
  | 'light'
  | 'normal'
  | 'deep'
  | 'warmup'
  | 'revision_only';

export type SubjectPace = 'slow' | 'normal' | 'pyq_only';

export interface TodayOverride {
  date: string; // IST YYYY-MM-DD
  energy_mode?: EnergyMode;
  hours_override?: number;
  focus_subjects?: string[];
  avoid_subjects?: string[];
  mentor_note?: string;
  completed_slot_ids?: string[];
}

export type DailyLogOutcome = 'in_progress' | 'done' | 'partial' | 'skipped';

export interface DailyPlannerLog {
  id?: string;
  log_date: string; // YYYY-MM-DD
  energy_mode: string;
  slots_planned: number;
  slots_completed: number;
  outcome: DailyLogOutcome;
  carried_forward_slugs: string[];
  updated_at?: string;
}

export type PlannerCheckinIntent =
  | 'low_time_or_tired'
  | 'missed_days_gap'
  | 'mock_prep_focus'
  | 'subject_struggle'
  | 'subject_completed'
  | 'general_guidance';

export interface PlannerCheckinRecord {
  id: string;
  checkin_date: string;
  user_message: string;
  parsed_intent: PlannerCheckinIntent;
  applied_actions: unknown[];
  mentor_reply: string;
  used_llm: boolean;
  created_at: string;
}

export type GapRecoveryPresetId = 'warmup' | 'normal' | 'catchup';

export interface GapRecoveryPreset {
  id: GapRecoveryPresetId;
  label: string;
  durationLabel: string;
  description: string;
}

export interface GapRecoveryState {
  daysMissed: number;
  severity: 'short_1_3' | 'medium_4_7' | 'long_8_plus';
  calmMessage: string;
  presets: GapRecoveryPreset[];
}

export type MicroThemeProgressStatus =
  | 'not_started'
  | 'in_progress'
  | 'self_reported_done'
  | 'pyq_verified';

export type PlannerMode =
  | 'FOUNDATION_LOCK'
  | 'CUTOFF_LOCK'
  | 'FINAL_CUTOFF_SPRINT';

export type PaceGpsStatus = 'SURPLUS' | 'ON_TRACK' | 'BEHIND';

export type FocusLeakKey =
  | 'negative_marking'
  | 'fifty_fifty_misfires'
  | 'option_switching'
  | 'revision_forgetting'
  | 'mapping_blindspots'
  | 'csat_fear';

export type SlotType =
  | 'core_static_pyq'
  | 'false_confidence_fix'
  | 'mistake_recall'
  | 'mapping_anchor'
  | 'consolidation_review'
  | 'csat_shield'
  | 'revision_lock'
  | 'monday_autopsy';

export interface UserStudyPlan {
  user_id: string;
  target_exam_date: string; // YYYY-MM-DD
  daily_hours: DailyHoursOption;
  attempt_stage: AttemptStage;
  subject_baselines: Record<string, SubjectBaselineLevel>;
  focus_leaks: string[];
  csat_shield_enabled: boolean;
  last_rebalanced_at: string | null;
  mock_score_band?: MockScoreBand;
  consolidation_day?: ConsolidationDay;
  last_active_at?: string | null;
  today_override?: TodayOverride | null;
  pace_preferences?: Record<string, SubjectPace>;
  created_at?: string;
  updated_at?: string;
}

export interface UserMicroThemeProgressRow {
  micro_theme_id: string; // canonical slug or DB UUID
  status: MicroThemeProgressStatus;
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

export interface MicroThemeTelemetryStats {
  micro_theme_slug: string;
  attempted: number;
  correct: number;
  wrong: number;
  accuracy_pct: number | null;
  last_attempted_at: string | null;
}

export interface CanonicalSubjectMeta {
  slug: string;
  name: string;
  name_hi: string | null;
  icon: string;
  sort_order: number;
  microThemeCount: number;
  tier1Count: number;
}

export interface CanonicalMicroTheme {
  slug: string;
  name: string;
  name_hi: string | null;
  subjectSlug: string;
  subjectName: string;
  themeSlug: string;
  themeName: string;
  priority_tier: PriorityTier;
  is_free_sample: boolean;
  short_note: string | null;
  sort_order: number;
}

export interface HydratedMicroThemeItem extends CanonicalMicroTheme {
  status: MicroThemeProgressStatus;
  effort_remaining_pct: number;
  last_studied_at: string | null;
  last_revised_at: string | null;
  next_review_at: string | null;
  attempted: number;
  correct: number;
  wrong: number;
  accuracy_pct: number | null;
  isFalseConfidenceLeak: boolean;
  isDay7ReviewDue: boolean;
  isAutoParked: boolean;
  freshness: MemoryFreshness;
  daysSinceLastRevised: number | null;
  overdueDays: number;
  isRevisionDue: boolean;
  isFlaggedForRecall: boolean;
  revisionStage: RevisionStage;
  nextIntervalLabel: '+3d' | '+7d' | '+11d' | '+21d';
  freshnessLabel: string;
  compactAgeLabel: string | null;
  triggerBadge: string | null;
  slotReasonBadge: string | null;
  truthBadge:
    | 'PYQ_VERIFIED'
    | 'FALSE_CONFIDENCE'
    | 'SELF_REPORTED'
    | 'IN_PROGRESS'
    | 'NOT_STARTED';
}

export interface DailySlotItem {
  id: string;
  slotCode: 'SLOT_A' | 'SLOT_B' | 'SLOT_C' | 'SLOT_D';
  slot_type: SlotType;
  slotLabel: string;
  title: string;
  subtitle: string;
  estimated_minutes: number;
  estimatedMinutes: number;
  why_today: string;
  how_to_execute: string;
  actionLabel: string;
  actionHref: string;
  microThemeSlug?: string;
  subjectSlug?: string;
  priorityTier?: PriorityTier;
  truthBadge?: HydratedMicroThemeItem['truthBadge'];
  reasonBadge?: string | null;
  freshness?: MemoryFreshness;
  isFlaggedForRecall?: boolean;
  nextIntervalLabel?: '+3d' | '+7d' | '+11d' | '+21d';
  canMarkStudied: boolean;
  alreadyStudiedToday?: boolean;
  completed?: boolean;
  isCarriedForward?: boolean;
  tone: 'emerald' | 'amber' | 'rose' | 'slate';
}

export interface PlannerModeMeta {
  mode: PlannerMode;
  label: string;
  shortLabel: string;
  allocationSummary: string;
  warningBanner: string | null;
}

export interface PaceGpsSummary {
  status: PaceGpsStatus;
  deltaDays: number;
  label: string;
  detail: string;
  tier1Total: number;
  tier1Locked: number;
  tier1Verified: number;
  tier2Total: number;
  tier2Locked: number;
  tier3Total: number;
  tier3ParkedCount: number;
  falseConfidenceCount: number;
  requiredDailyMicroThemes: number;
}

export interface PlannerDashboardState {
  plan: UserStudyPlan;
  todayIST: string;
  daysLeft: number;
  modeMeta: PlannerModeMeta;
  paceGps: PaceGpsSummary;
  activeEnergyMode: EnergyMode;
  todayOverride: TodayOverride | null;
  todayBudgetMinutes: number;
  todayPlannedMinutes: number;
  isConsolidationDay: boolean;
  gapRecovery: GapRecoveryState | null;
  todayLog: DailyPlannerLog | null;
  recentCheckins: PlannerCheckinRecord[];
  todayQueue: DailySlotItem[];
  roadmap: HydratedMicroThemeItem[];
  subjects: CanonicalSubjectMeta[];
  dueVaultCount: number;
  totalVaultCount: number;
  revisionSummary: RevisionQueueSummary;
  sundayAutopsy: SundayMockAutopsyResult | null;
}

export interface PlannerSurveyPayload {
  target_exam_date: string;
  daily_hours: DailyHoursOption;
  attempt_stage: AttemptStage;
  subject_baselines: Record<string, SubjectBaselineLevel>;
  focus_leaks: string[];
  csat_shield_enabled: boolean;
  mock_score_band?: MockScoreBand;
  consolidation_day?: ConsolidationDay;
  checked_micro_theme_slugs?: string[];
}

// ============================================================================
// Canonical 242 Micro-Themes Loader (Zero Drift from gs1-full-taxonomy.json)
// ============================================================================

const gs1Tax = gs1FullTaxRaw as unknown as TaxonomySeedFile;

export const CANONICAL_MICRO_THEMES: CanonicalMicroTheme[] = (() => {
  const list: CanonicalMicroTheme[] = [];
  for (const subject of gs1Tax.subjects) {
    for (const theme of subject.themes) {
      for (const mt of theme.micro_themes) {
        list.push({
          slug: mt.slug,
          name: mt.name,
          name_hi: mt.name_hi ?? null,
          subjectSlug: subject.slug,
          subjectName: subject.name,
          themeSlug: theme.slug,
          themeName: theme.name,
          priority_tier: mt.priority_tier,
          is_free_sample: Boolean(mt.is_free_sample),
          short_note: mt.short_note ?? null,
          sort_order: mt.sort_order,
        });
      }
    }
  }
  return list;
})();

export const CANONICAL_SUBJECTS: CanonicalSubjectMeta[] = gs1Tax.subjects.map(
  (s) => {
    const mts = s.themes.flatMap((t) => t.micro_themes);
    return {
      slug: s.slug,
      name: s.name,
      name_hi: s.name_hi ?? null,
      icon: s.icon,
      sort_order: s.sort_order,
      microThemeCount: mts.length,
      tier1Count: mts.filter((m) => m.priority_tier === 'high').length,
    };
  }
);

export const CANONICAL_SUBJECT_BY_SLUG = new Map<string, CanonicalSubjectMeta>(
  CANONICAL_SUBJECTS.map((s) => [s.slug, s])
);

export const CANONICAL_MICRO_THEME_BY_SLUG = new Map<
  string,
  CanonicalMicroTheme
>(CANONICAL_MICRO_THEMES.map((mt) => [mt.slug, mt]));

export const DEFAULT_TARGET_EXAM_DATE = '2027-05-23';

export const HEAVY_CORE_SUBJECT_SLUGS = new Set<string>([
  'indian-polity',
  'indian-economy',
  'environment-ecology',
  'history-art-culture',
]);

export const MOCK_SCORE_BAND_OPTIONS: Array<{
  value: MockScoreBand;
  label: string;
  hint: string;
}> = [
  {
    value: 'not_taken',
    label: 'Not taken yet',
    hint: 'Build Tier-1 static floor + foundational PYQ sense first',
  },
  {
    value: 'below_70',
    label: '< 70',
    hint: 'Prioritize Tier-1 core concepts & eliminate blind guesswork',
  },
  {
    value: '70_to_85',
    label: '70–85',
    hint: 'Cutoff-crossing zone: surgical -0.66 leak & False-Confidence fixes',
  },
  {
    value: '85_to_100',
    label: '85–100',
    hint: 'Precision zone: PYQ trap drills, Tier-2 boosters & mapping',
  },
  {
    value: 'above_100',
    label: '100+',
    hint: 'Defense zone: timed elimination, Tier-2 safety & trap sharpness',
  },
];

export const CONSOLIDATION_DAY_OPTIONS: Array<{
  value: ConsolidationDay;
  label: string;
  hint: string;
}> = [
  {
    value: 0,
    label: 'Sunday',
    hint: '0 new static; Mistake Vault, weekly recall & mock',
  },
  {
    value: 6,
    label: 'Saturday',
    hint: 'Lock weekly reading on Saturday; fresh cycle Sunday',
  },
  {
    value: -1,
    label: 'None',
    hint: 'Keep regular balanced daily queue all 7 days',
  },
];

export const TIER_LADDER_META: Record<
  PriorityTier,
  {
    tierNumber: 1 | 2 | 3;
    title: string;
    subtitle: string;
    badge: string;
  }
> = {
  high: {
    tierNumber: 1,
    title: 'Tier 1 — Cutoff Pillars',
    subtitle:
      'Recurring high-weightage Prelims micro-themes. Lock these first to build an 85+ safe floor.',
    badge: 'Tier 1 · Cutoff Pillar',
  },
  medium: {
    tierNumber: 2,
    title: 'Tier 2 — Score Boosters',
    subtitle:
      'Secondary safety margin once Tier-1 pillars stabilize and hold ≥70% PYQ accuracy.',
    badge: 'Tier 2 · Score Booster',
  },
  low: {
    tierNumber: 3,
    title: 'Tier 3 — Low-ROI / End-Stage',
    subtitle:
      'Sparse Prelims recurrence. Parked at bottom and auto-deferred when behind pace or under 60 days.',
    badge: 'Tier 3 · Low-ROI',
  },
};

export const FOCUS_LEAK_OPTIONS: Array<{
  key: FocusLeakKey;
  label: string;
  hint: string;
}> = [
  {
    key: 'negative_marking',
    label: '-0.66 Negative Bleed',
    hint: 'Too many risky attempts wiping out right answers',
  },
  {
    key: 'fifty_fifty_misfires',
    label: '50-50 Conversion Misfires',
    hint: 'Narrowing down to 2 options and picking the wrong one',
  },
  {
    key: 'option_switching',
    label: 'Right → Wrong Overthinking',
    hint: 'Changing correct first instincts during review',
  },
  {
    key: 'revision_forgetting',
    label: 'Day-7 Recall Decay',
    hint: 'Reading notes once but blanking out on Prelims qualifiers',
  },
  {
    key: 'mapping_blindspots',
    label: 'Atlas & Order Blindspots',
    hint: 'Missing N→S / W→E rivers, parks, passes, and straits',
  },
  {
    key: 'csat_fear',
    label: 'CSAT 66.67 Safety Anxiety',
    hint: 'Need a calm daily guardrail without derailing GS-1',
  },
];

// Rotating High-Yield Atlas Anchors (Slot C)
const ATLAS_ANCHOR_ROTATION: Array<{
  id: string;
  title: string;
  subtitle: string;
  href: string;
  whyPrefix: string;
  howToExecute: string;
}> = [
  {
    id: 'atlas-himalayan-peaks',
    title: 'Himalayan W→E Peaks & Passes',
    subtitle: 'Atlas Anchor · India Relief & Strategic Passes',
    href: '/mapping?tab=india_geo&layer=mountains_passes',
    whyPrefix:
      'UPSC asks 2–3 spatial W→E / N→S relief traps almost every year — active pin recall locks 4+ marks with zero reading overload.',
    howToExecute:
      'Trace 6 passes W→E on the map (5m) → run 5 quick pin-drop recall checks without peeking (5m).',
  },
  {
    id: 'atlas-indian-rivers',
    title: 'Indus, Ganga & Peninsular Rivers',
    subtitle: 'Atlas Anchor · Left/Right Tributaries & Confluences',
    href: '/mapping?tab=india_geo&layer=rivers',
    whyPrefix:
      'Tributary origin & river-park overlap questions recur across GS-1 Geography and Environment — short visual drills beat passive reading.',
    howToExecute:
      'Locate left vs right bank tributaries of 2 river basins (5m) → test N→S river order on active recall (5m).',
  },
  {
    id: 'atlas-ports-corridors',
    title: 'Major Ports & Mineral/Industrial Corridors',
    subtitle: 'Atlas Anchor · Coastline N→S & Critical Resources',
    href: '/mapping?tab=human_econ&layer=ports_waterways',
    whyPrefix:
      'Port sequencing, natural vs artificial harbours, and mineral belts appear as easy 2-mark eliminators once visually anchored.',
    howToExecute:
      'Sequence West vs East coast major ports N→S (5m) → verify 4 tidal/natural harbour exceptions (5m).',
  },
  {
    id: 'atlas-national-parks',
    title: 'National Parks, Tiger Reserves & Passing Rivers',
    subtitle: 'Atlas Anchor · Protected Area ↔ River Match Pairs',
    href: '/mapping?tab=environment&layer=tiger_reserves',
    whyPrefix:
      'Environment protected-area pair questions have high negative-marking bleed; spatial pairing prevents blind guesses.',
    howToExecute:
      'Match 6 Tiger Reserves to their state & passing river (6m) → flag any confused pair in notes (4m).',
  },
  {
    id: 'atlas-world-chokepoints',
    title: 'World Straits, Bordering Seas & Chokepoints',
    subtitle: 'Atlas Anchor · West Asia, Red Sea & Global Hotspots',
    href: '/mapping?tab=world&layer=straits_seas',
    whyPrefix:
      'Current-affairs conflict & trade corridors directly convert into bordering-country and strait Prelims MCQs.',
    howToExecute:
      'Pin 5 straits & their bordering nations (5m) → close map and recite Red Sea / Black Sea littoral states (5m).',
  },
];

// ============================================================================
// Strict Asia/Kolkata (IST, UTC+05:30) Date & Weekday Utilities
// ============================================================================

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function getTodayISTDateString(now: Date = new Date()): string {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  return `${ist.getUTCFullYear()}-${pad2(ist.getUTCMonth() + 1)}-${pad2(
    ist.getUTCDate()
  )}`;
}

export function getISTDateStringFromIso(
  iso: string | null | undefined
): string | null {
  if (!iso) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return getTodayISTDateString(new Date(ms));
}

/** 0 = Sunday, 1 = Monday ... 6 = Saturday strictly in Asia/Kolkata */
export function getISTWeekday(now: Date = new Date()): number {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  return ist.getUTCDay();
}

export function getISTDayOfYear(now: Date = new Date()): number {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const startOfYearUtc = Date.UTC(ist.getUTCFullYear(), 0, 1);
  const todayUtc = Date.UTC(
    ist.getUTCFullYear(),
    ist.getUTCMonth(),
    ist.getUTCDate()
  );
  return Math.max(0, Math.floor((todayUtc - startOfYearUtc) / DAY_MS));
}

export function diffISTCalendarDays(
  earlierYYYYMMDD: string,
  laterYYYYMMDD: string
): number {
  const earlierMs = Date.parse(`${earlierYYYYMMDD}T00:00:00Z`);
  const laterMs = Date.parse(`${laterYYYYMMDD}T00:00:00Z`);
  if (!Number.isFinite(earlierMs) || !Number.isFinite(laterMs)) return 0;
  return Math.round((laterMs - earlierMs) / DAY_MS);
}

export function isSameISTDay(
  iso: string | null | undefined,
  now: Date = new Date()
): boolean {
  const d = getISTDateStringFromIso(iso);
  if (!d) return false;
  return d === getTodayISTDateString(now);
}

export function computeDaysLeft(
  targetExamDate: string,
  now: Date = new Date()
): number {
  const todayIST = getTodayISTDateString(now);
  const diff = diffISTCalendarDays(todayIST, targetExamDate);
  if (!Number.isFinite(diff)) return 180;
  return Math.max(0, diff);
}

function daysSinceIsoIST(
  iso: string | null | undefined,
  now: Date
): number | null {
  const d = getISTDateStringFromIso(iso);
  if (!d) return null;
  return Math.max(0, diffISTCalendarDays(d, getTodayISTDateString(now)));
}

// ============================================================================
// Automatic Inactivity Gap Detection (Zero-Guilt Re-Entry)
// ============================================================================

export function detectInactivityGap(params: {
  lastActiveAt?: string | null;
  latestLogDate?: string | null;
  latestAttemptAt?: string | null;
  todayOverride?: TodayOverride | null;
  now?: Date;
}): GapRecoveryState | null {
  const {
    lastActiveAt,
    latestLogDate,
    latestAttemptAt,
    todayOverride,
    now = new Date(),
  } = params;

  const todayIST = getTodayISTDateString(now);

  // If the user already acknowledged or set a gear override today, don't nag again today
  if (todayOverride && todayOverride.date === todayIST) {
    return null;
  }

  const candidateDates: string[] = [];
  const lastActiveIST = getISTDateStringFromIso(lastActiveAt);
  if (lastActiveIST) candidateDates.push(lastActiveIST);

  const latestLogIST = getISTDateStringFromIso(latestLogDate);
  if (latestLogIST) candidateDates.push(latestLogIST);

  const latestAttemptIST = getISTDateStringFromIso(latestAttemptAt);
  if (latestAttemptIST) candidateDates.push(latestAttemptIST);

  if (candidateDates.length === 0) {
    return null;
  }

  // Pick the most recent recorded active date (never future-dated)
  let mostRecent = candidateDates[0];
  for (let i = 1; i < candidateDates.length; i += 1) {
    if (candidateDates[i] > mostRecent) {
      mostRecent = candidateDates[i];
    }
  }

  const calendarDiff = diffISTCalendarDays(mostRecent, todayIST);
  // Active today (0) or yesterday (1) means 0 missed days
  const daysMissed = Math.max(0, calendarDiff - 1);

  if (daysMissed < 1) {
    return null;
  }

  const severity: GapRecoveryState['severity'] =
    daysMissed <= 3
      ? 'short_1_3'
      : daysMissed <= 7
        ? 'medium_4_7'
        : 'long_8_plus';

  const dayWord = daysMissed === 1 ? '1-day' : `${daysMissed}-day`;
  const calmMessage =
    severity === 'short_1_3'
      ? `${dayWord} gap — completely normal in Prelims prep. Don't try to cram missed hours; pick today's re-entry gear:`
      : severity === 'medium_4_7'
        ? `${dayWord} pause — zero guilt. Those days are silently absorbed into your remaining horizon; pick how you want to restart today:`
        : `${daysMissed} days away — welcome back. Let's rebuild rhythm calmly without touching Tier-3 clutter; pick today's gear:`;

  return {
    daysMissed,
    severity,
    calmMessage,
    presets: [
      {
        id: 'warmup',
        label: 'Warm-Up (60m)',
        durationLabel: '55–60 min',
        description:
          'Low-friction momentum restart: 1 high-yield revision + 10m mapping + light recall.',
      },
      {
        id: 'normal',
        label: 'Normal Rhythm',
        durationLabel: 'Regular pace',
        description:
          'Balanced daily queue from today; missed days are silently absorbed.',
      },
      {
        id: 'catchup',
        label: 'Tier-1 Catch-Up',
        durationLabel: '+1 Core Slot',
        description:
          'Focused Tier-1 sprint today with zero low-ROI Tier-3 clutter.',
      },
    ],
  };
}

// ============================================================================
// Pure Prelims Scheduling & Truth Engine
// ============================================================================

export function resolvePlannerMode(daysLeft: number): PlannerModeMeta {
  if (daysLeft > 120) {
    return {
      mode: 'FOUNDATION_LOCK',
      label: 'Foundation + Lock Mode',
      shortLabel: 'Foundation + Lock',
      allocationSummary:
        '60% Tier-1 Core · 20% PYQ Trap Lock · 10% Mapping · 10% Spaced Revision',
      warningBanner: null,
    };
  }
  if (daysLeft >= 60) {
    return {
      mode: 'CUTOFF_LOCK',
      label: 'Cutoff-Lock Mode',
      shortLabel: 'Cutoff-Lock',
      allocationSummary:
        '50% Tier-1/Tier-2 · 30% PYQ & Mistake Vault Surgery · 20% Revision & Mapping',
      warningBanner: null,
    };
  }
  return {
    mode: 'FINAL_CUTOFF_SPRINT',
    label: 'Final Cutoff Sprint',
    shortLabel: 'Final Cutoff Sprint',
    allocationSummary:
      '100% Cutoff Defense: Tier-1 Pillars + Mistake Vault Recall + High-Yield Mapping',
    warningBanner:
      'Under 60 days to Prelims: Low-ROI Tier-3 micro-themes have been auto-parked so every hour protects your Tier-1 cutoff pillars and -0.66 Mistake Vault.',
  };
}

function getBaselineInitialEffort(
  level: SubjectBaselineLevel | undefined
): number {
  switch (level) {
    case 'strong':
      return 20;
    case 'revised_once':
      return 35;
    case 'basic_done':
      return 65;
    case 'not_started':
    default:
      return 100;
  }
}

function getBaselineLabel(level: SubjectBaselineLevel | undefined): string {
  switch (level) {
    case 'strong':
      return 'Strong';
    case 'revised_once':
      return 'Revised Once';
    case 'basic_done':
      return 'Basic Reading Only';
    case 'not_started':
    default:
      return 'Not Started';
  }
}

function getMockBandLabel(band: MockScoreBand): string {
  switch (band) {
    case 'below_70':
      return '<70 mock band';
    case '70_to_85':
      return '70–85 cutoff-crossing band';
    case '85_to_100':
      return '85–100 precision band';
    case 'above_100':
      return '100+ safety band';
    case 'not_taken':
    default:
      return 'foundation phase';
  }
}

function buildExecutionProtocol(params: {
  mt: HydratedMicroThemeItem;
  pace: SubjectPace;
  mockBand: MockScoreBand;
  isRevisionOnly: boolean;
  isCarriedForward: boolean;
  minutes: number;
}): string {
  const { mt, pace, mockBand, isRevisionOnly, isCarriedForward, minutes } =
    params;

  if (mt.isFalseConfidenceLeak) {
    return `Review your wrong PYQs first (10m) → note the exact trap qualifier → re-solve 6 ${mt.name} PYQs strictly avoiding 50-50 guesses.`;
  }

  if (pace === 'pyq_only') {
    return `Skip textbook re-reading → solve 12 linked PYQs under timer (${Math.max(
      20,
      minutes - 10
    )}m) & tag every 50-50 trap.`;
  }

  if (pace === 'slow') {
    return `Read slowly + make 5-bullet anchor notes (${Math.max(
      25,
      minutes - 15
    )}m) before attempting 5 linked PYQs (15m).`;
  }

  if (isCarriedForward) {
    return `Finish the remaining 20% notes (${Math.max(
      15,
      Math.round(minutes * 0.45)
    )}m) → lock 6 linked PYQs (${Math.max(
      15,
      Math.round(minutes * 0.55)
    )}m) so half-done work sticks.`;
  }

  if (isRevisionOnly) {
    return `Rapid active recall of key qualifiers (${Math.max(
      10,
      Math.round(minutes * 0.35)
    )}m) → solve 8–10 linked PYQs under clock & lock traps.`;
  }

  if (mockBand === '85_to_100' || mockBand === 'above_100') {
    return `Skim exception notes only (10m) → timed 10-PYQ trap drill (${Math.max(
      15,
      minutes - 10
    )}m) focusing on elimination precision.`;
  }

  if (mockBand === '70_to_85') {
    return `Tight short-note review (${Math.round(
      minutes * 0.45
    )}m) → solve 8 linked PYQs (${Math.round(
      minutes * 0.55
    )}m) & log any -0.66 slip into Mistake Vault.`;
  }

  // not_taken / below_70
  const readMins = Math.max(20, Math.round(minutes * 0.55));
  const pyqMins = Math.max(15, minutes - readMins);
  return `Build core notes (${readMins}m) → solve 6–8 foundational PYQs (${pyqMins}m) & note UPSC trap phrasing.`;
}

function buildWhyTodayText(params: {
  mt: HydratedMicroThemeItem;
  baseline: SubjectBaselineLevel;
  pace: SubjectPace;
  mockBand: MockScoreBand;
  modeMeta: PlannerModeMeta;
  isCarriedForward: boolean;
  isFocusSubject: boolean;
  isRevisionOnly: boolean;
  now: Date;
}): string {
  const {
    mt,
    baseline,
    pace,
    mockBand,
    modeMeta,
    isCarriedForward,
    isFocusSubject,
    isRevisionOnly,
    now,
  } = params;

  if (isCarriedForward) {
    return "Carried over from your last session — finish the last 20% and lock its PYQs so half-done reading doesn't fade.";
  }

  const baselineText = getBaselineLabel(baseline);

  if (mt.isFalseConfidenceLeak) {
    const bandSuffix =
      mockBand === '70_to_85'
        ? ' In the 70–85 band, fixing these leaks is the fastest +8 to +15 mark jump.'
        : ' Plugging this illusion prevents a -0.66 surprise.';
    return `False-Confidence Leak: ${mt.subjectName} is marked "${baselineText}", yet your PYQ accuracy on ${mt.name} is ${mt.accuracy_pct ?? 0}% (${mt.correct}/${mt.attempted}).${bandSuffix}`;
  }

  if (isFocusSubject) {
    return isRevisionOnly
      ? `Prioritized for your ${mt.subjectName} revision focus: high-recurrence Prelims pillar (${mt.attempted > 0 ? `${mt.accuracy_pct ?? 0}% PYQ accuracy` : 'unverified PYQ lock'}) to sharpen recall before your test.`
      : `Prioritized per your ${mt.subjectName} focus today — locking ${mt.name} protects direct cutoff marks in your target subject.`;
  }

  if (pace === 'pyq_only') {
    return `PYQ-Only mode active for ${mt.subjectName}: skipping textbook re-reads and testing ${mt.name} directly against real UPSC trap wording.`;
  }

  if (pace === 'slow') {
    return `Gentle single-theme pace for ${mt.subjectName}: focusing cleanly on ${mt.name} (Tier-1 foundation) with extra buffer so concepts actually stick.`;
  }

  if (mt.isDay7ReviewDue) {
    const daysAgo = daysSinceIsoIST(mt.last_studied_at, now) ?? 7;
    return `Day-${daysAgo} retention drop: you marked ${mt.name} studied without PYQ verification. Locking 5–8 PYQs today converts passive reading into exam-hall recall.`;
  }

  if (modeMeta.mode === 'FINAL_CUTOFF_SPRINT') {
    return `Under-60-day cutoff triage: ${mt.name} is an unverified Tier-1 Cutoff Pillar in ${mt.subjectName} (${baselineText}). Tier-3 topics are parked so this slot directly defends your 85+ floor.`;
  }

  if (
    (mockBand === '85_to_100' || mockBand === 'above_100') &&
    mt.priority_tier === 'medium'
  ) {
    return `${getMockBandLabel(mockBand)} calibration: unlocking Tier-2 Score Booster (${mt.name}) to widen your safety buffer above the GS-1 cutoff.`;
  }

  if (mt.status === 'self_reported_done') {
    return `Self-Reported → PYQ Verification: ${mt.subjectName} is rated "${baselineText}", but ${mt.name} has ${mt.attempted}/3 PYQs verified. Hit ≥70% on 3+ PYQs to lock it permanently.`;
  }

  return `High Prelims recurrence (${mt.priority_tier === 'high' ? 'Tier-1 Cutoff Pillar' : 'Tier-2 Booster'} in ${mt.subjectName}, currently ${baselineText}). Locking static boundaries + UPSC trap wording here protects +2 reliable marks.`;
}

function makeSlot(
  slot: Omit<DailySlotItem, 'estimatedMinutes'>
): DailySlotItem {
  return {
    ...slot,
    estimatedMinutes: slot.estimated_minutes,
  };
}

export function buildPlannerDashboard(params: {
  plan: UserStudyPlan;
  progressRows: UserMicroThemeProgressRow[];
  telemetryBySlug: Record<string, MicroThemeTelemetryStats>;
  dueVaultCount: number;
  totalVaultCount: number;
  todayLog?: DailyPlannerLog | null;
  previousLog?: DailyPlannerLog | null;
  recentCheckins?: PlannerCheckinRecord[];
  latestAttemptAt?: string | null;
  sundayAutopsy?: SundayMockAutopsyResult | null;
  now?: Date;
}): PlannerDashboardState {
  const {
    plan,
    progressRows,
    telemetryBySlug,
    dueVaultCount,
    totalVaultCount,
    todayLog = null,
    previousLog = null,
    recentCheckins = [],
    latestAttemptAt = null,
    sundayAutopsy = null,
    now = new Date(),
  } = params;

  const todayIST = getTodayISTDateString(now);
  const daysLeft = computeDaysLeft(plan.target_exam_date, now);
  const modeMeta = resolvePlannerMode(daysLeft);
  const mockBand: MockScoreBand = plan.mock_score_band ?? 'not_taken';
  const consolidationDay: ConsolidationDay =
    plan.consolidation_day === -1 ||
    plan.consolidation_day === 0 ||
    plan.consolidation_day === 6
      ? plan.consolidation_day
      : 0;
  const pacePreferences: Record<string, SubjectPace> =
    plan.pace_preferences ?? {};

  // Strictly validate today_override against today's IST date
  const rawOverride = plan.today_override ?? null;
  const activeOverride: TodayOverride | null =
    rawOverride && rawOverride.date === todayIST ? rawOverride : null;

  // Detect inactivity gap BEFORE mutating last_active_at
  const gapRecovery = detectInactivityGap({
    lastActiveAt: plan.last_active_at ?? plan.updated_at ?? null,
    latestLogDate: previousLog?.log_date ?? null,
    latestAttemptAt,
    todayOverride: activeOverride,
    now,
  });

  const progressBySlug = new Map<string, UserMicroThemeProgressRow>();
  for (const row of progressRows) {
    if (row.micro_theme_id) {
      progressBySlug.set(row.micro_theme_id, row);
    }
  }

  // First pass: hydrate all 242 canonical micro-themes with Truth Engine status
  const rawHydrated: HydratedMicroThemeItem[] = CANONICAL_MICRO_THEMES.map(
    (mt) => {
      const saved = progressBySlug.get(mt.slug);
      const tel = telemetryBySlug[mt.slug];
      const baseline = plan.subject_baselines[mt.subjectSlug] ?? 'not_started';

      const attempted = tel?.attempted ?? 0;
      const correct = tel?.correct ?? 0;
      const wrong = tel?.wrong ?? 0;
      const accuracy_pct = tel?.accuracy_pct ?? null;

      let status: MicroThemeProgressStatus =
        saved?.status ??
        (baseline === 'strong' || baseline === 'revised_once'
          ? 'self_reported_done'
          : baseline === 'basic_done'
            ? 'in_progress'
            : 'not_started');

      const meetsPyqVerified =
        attempted >= 3 && accuracy_pct !== null && accuracy_pct >= 70;
      if (meetsPyqVerified) {
        status = 'pyq_verified';
      }

      const claimsConfidence =
        status === 'self_reported_done' ||
        baseline === 'strong' ||
        baseline === 'revised_once';
      const isFalseConfidenceLeak =
        attempted >= 2 &&
        accuracy_pct !== null &&
        accuracy_pct < 50 &&
        claimsConfidence;

      if (isFalseConfidenceLeak && status === 'pyq_verified') {
        status = 'in_progress';
      }

      const lastStudiedAt = saved?.last_studied_at ?? null;
      const lastRevisedAt = saved?.last_revised_at ?? lastStudiedAt ?? null;
      const nextReviewAt = saved?.next_review_at ?? null;
      const daysSinceStudied = daysSinceIsoIST(lastStudiedAt, now);
      const nextReviewDue =
        nextReviewAt !== null &&
        Number.isFinite(Date.parse(nextReviewAt)) &&
        Date.parse(nextReviewAt) <= now.getTime();
      const isDay7ReviewDue =
        status === 'self_reported_done' &&
        !meetsPyqVerified &&
        (nextReviewDue || (daysSinceStudied !== null && daysSinceStudied >= 7));

      const freshnessState = computeTopicFreshness({
        progress: saved ?? null,
        lastAttemptedAt: tel?.last_attempted_at ?? null,
        now,
      });

      const effortRemaining = meetsPyqVerified
        ? 0
        : isFalseConfidenceLeak
          ? 70
          : typeof saved?.effort_remaining_pct === 'number'
            ? saved.effort_remaining_pct
            : getBaselineInitialEffort(baseline);

      let truthBadge: HydratedMicroThemeItem['truthBadge'];
      if (isFalseConfidenceLeak) {
        truthBadge = 'FALSE_CONFIDENCE';
      } else if (status === 'pyq_verified') {
        truthBadge = 'PYQ_VERIFIED';
      } else if (status === 'self_reported_done') {
        truthBadge = 'SELF_REPORTED';
      } else if (status === 'in_progress') {
        truthBadge = 'IN_PROGRESS';
      } else {
        truthBadge = 'NOT_STARTED';
      }

      return {
        ...mt,
        status,
        effort_remaining_pct: effortRemaining,
        last_studied_at: lastStudiedAt,
        last_revised_at: lastRevisedAt,
        next_review_at: nextReviewAt,
        attempted,
        correct,
        wrong,
        accuracy_pct,
        isFalseConfidenceLeak,
        isDay7ReviewDue,
        isAutoParked: false,
        freshness: freshnessState.freshness,
        daysSinceLastRevised: freshnessState.daysSinceLastRevised,
        overdueDays: freshnessState.overdueDays,
        isRevisionDue: freshnessState.isDueToday,
        isFlaggedForRecall: freshnessState.isFlaggedForRecall,
        revisionStage: freshnessState.currentStage,
        nextIntervalLabel: freshnessState.nextIntervalLabel,
        freshnessLabel: freshnessState.freshnessLabel,
        compactAgeLabel: freshnessState.compactAgeLabel,
        triggerBadge: freshnessState.triggerBadge,
        slotReasonBadge: freshnessState.slotReasonBadge,
        truthBadge,
      };
    }
  );

  // Compute Pace GPS before finalizing auto-parking of Tier-3
  const tier1Items = rawHydrated.filter((m) => m.priority_tier === 'high');
  const tier2Items = rawHydrated.filter((m) => m.priority_tier === 'medium');
  const tier3Items = rawHydrated.filter((m) => m.priority_tier === 'low');

  const tier1Total = tier1Items.length;
  const tier1Locked = tier1Items.filter(
    (m) =>
      (m.status === 'pyq_verified' || m.status === 'self_reported_done') &&
      !m.isFalseConfidenceLeak
  ).length;
  const tier1Verified = tier1Items.filter(
    (m) => m.status === 'pyq_verified'
  ).length;
  const tier2Total = tier2Items.length;
  const tier2Locked = tier2Items.filter(
    (m) =>
      (m.status === 'pyq_verified' || m.status === 'self_reported_done') &&
      !m.isFalseConfidenceLeak
  ).length;
  const falseConfidenceCount = rawHydrated.filter(
    (m) => m.isFalseConfidenceLeak
  ).length;

  const remainingTier1 = Math.max(0, tier1Total - tier1Locked);
  const remainingTier2 = Math.max(0, tier2Total - tier2Locked);

  const sustainableDailyRate =
    plan.daily_hours === 6 ? 2.8 : plan.daily_hours === 4 ? 2.0 : 1.1;

  const effectiveStudyDays = Math.max(1, Math.floor(daysLeft * 0.8));
  const coreWorkload =
    modeMeta.mode === 'FINAL_CUTOFF_SPRINT'
      ? remainingTier1
      : remainingTier1 + Math.round(remainingTier2 * 0.65);

  const daysNeededAtRate = Math.ceil(coreWorkload / sustainableDailyRate);
  const deltaDays = effectiveStudyDays - daysNeededAtRate;

  let paceStatus: PaceGpsStatus;
  let paceLabel: string;
  let paceDetail: string;
  if (deltaDays >= 7) {
    paceStatus = 'SURPLUS';
    paceLabel = `Surplus +${deltaDays}d`;
    paceDetail = `You have ${deltaDays} buffer days ahead of Tier-1 cutoff lock at ${plan.daily_hours}h/day.`;
  } else if (deltaDays >= -5) {
    paceStatus = 'ON_TRACK';
    paceLabel = 'On-Track';
    paceDetail = `Steady velocity for ${daysLeft} days left — protect Tier-1 verification daily.`;
  } else {
    paceStatus = 'BEHIND';
    paceLabel = `Behind ${deltaDays}d`;
    paceDetail = `Low-ROI Tier-3 topics are auto-parked so every daily slot defends your Tier-1 cutoff pillars.`;
  }

  const shouldParkTier3 =
    modeMeta.mode === 'FINAL_CUTOFF_SPRINT' || paceStatus === 'BEHIND';

  const roadmap: HydratedMicroThemeItem[] = rawHydrated.map((item) => ({
    ...item,
    isAutoParked:
      shouldParkTier3 &&
      item.priority_tier === 'low' &&
      item.status !== 'pyq_verified',
  }));

  const roadmapBySlug = new Map<string, HydratedMicroThemeItem>(
    roadmap.map((m) => [m.slug, m])
  );

  const lastAttemptedBySlug: Record<string, string | null> = {};
  for (const slug of Object.keys(telemetryBySlug)) {
    lastAttemptedBySlug[slug] = telemetryBySlug[slug]?.last_attempted_at ?? null;
  }

  const revisionSummary = buildRevisionQueueSummary({
    progressRows,
    lastAttemptedBySlug,
    now,
  });

  const tier3ParkedCount = roadmap.filter((m) => m.isAutoParked).length;
  const requiredDailyMicroThemes =
    Math.round((coreWorkload / Math.max(1, effectiveStudyDays)) * 10) / 10;

  const paceGps: PaceGpsSummary = {
    status: paceStatus,
    deltaDays,
    label: paceLabel,
    detail: paceDetail,
    tier1Total,
    tier1Locked,
    tier1Verified,
    tier2Total,
    tier2Locked,
    tier3Total: tier3Items.length,
    tier3ParkedCount,
    falseConfidenceCount,
    requiredDailyMicroThemes,
  };

  // ==========================================================================
  // Resolve Today's Energy Mode, Consolidation Rhythm & Minute Budget
  // ==========================================================================

  const focusSubjects = (activeOverride?.focus_subjects ?? []).filter((s) =>
    CANONICAL_SUBJECT_BY_SLUG.has(s)
  );
  const focusSubjectSet = new Set<string>(focusSubjects);
  const avoidSubjectSet = new Set<string>(
    (activeOverride?.avoid_subjects ?? []).filter((s) =>
      CANONICAL_SUBJECT_BY_SLUG.has(s)
    )
  );

  const isScheduledConsolidationWeekday =
    consolidationDay !== -1 && getISTWeekday(now) === consolidationDay;

  // Consolidation day stays active unless overridden by explicit subject mock focus or deep catch-up
  const isConsolidationDay =
    isScheduledConsolidationWeekday &&
    focusSubjects.length === 0 &&
    activeOverride?.energy_mode !== 'deep' &&
    activeOverride?.energy_mode !== 'warmup';

  const activeEnergyMode: EnergyMode =
    activeOverride?.energy_mode ??
    (isConsolidationDay ? 'revision_only' : 'normal');

  const rawBudgetHours =
    typeof activeOverride?.hours_override === 'number' &&
    Number.isFinite(activeOverride.hours_override)
      ? Math.max(0.75, Math.min(8, activeOverride.hours_override))
      : activeEnergyMode === 'warmup'
        ? 1
        : activeEnergyMode === 'light'
          ? 2
          : activeEnergyMode === 'deep'
            ? Math.max(plan.daily_hours, 6)
            : activeEnergyMode === 'revision_only'
              ? Math.min(plan.daily_hours, 4)
              : plan.daily_hours;

  const todayBudgetMinutes = Math.round(rawBudgetHours * 60);

  const dayOfYear = getISTDayOfYear(now);
  const atlasAnchor =
    ATLAS_ANCHOR_ROTATION[dayOfYear % ATLAS_ANCHOR_ROTATION.length];

  // ==========================================================================
  // Helper: Build Mistake Recall / Reality Check Slot (Slot B)
  // ==========================================================================
  const buildMistakeOrRealitySlot = (maxMins: number): DailySlotItem => {
    if (dueVaultCount > 0) {
      const baseMins =
        mockBand === '70_to_85'
          ? Math.min(40, Math.max(20, dueVaultCount * 4))
          : Math.min(30, Math.max(15, dueVaultCount * 3));
      const est = Math.min(maxMins, baseMins);
      const bandNote =
        mockBand === '70_to_85'
          ? ' In the 70–85 mock band, plugging -0.66 leaks adds +8 to +15 marks faster than reading new chapters.'
          : '';
      return makeSlot({
        id: 'slot-b-vault-recall',
        slotCode: 'SLOT_B',
        slot_type: 'mistake_recall',
        slotLabel: 'Mistake Recall · -0.66 Surgery',
        title: `Clear ${dueVaultCount} Due Mistake${dueVaultCount === 1 ? '' : 's'}`,
        subtitle: `${totalVaultCount} tracked in Mistake Vault · 1→3→7→21 spaced cycle`,
        estimated_minutes: est,
        why_today: `Every unfixed Prelims trap repeats on exam day as -0.66 negative bleed. Clearing ${dueVaultCount} due item${dueVaultCount === 1 ? '' : 's'} today recovers +${(dueVaultCount * 0.66).toFixed(2)} to +${(dueVaultCount * 2.66).toFixed(2)} net marks.${bandNote}`,
        how_to_execute:
          'Attempt each due card blind first → read the exact trap qualifier → mark Fixed only if you got the elimination logic right.',
        actionLabel: 'Open Mistake Vault →',
        actionHref: '/mistake-vault',
        canMarkStudied: false,
        tone: 'amber',
      });
    }

    // Empty Vault -> 5-Q Reality Check Drill on confident or focused subject
    const confidentSubjects = CANONICAL_SUBJECTS.filter((s) => {
      if (avoidSubjectSet.has(s.slug)) return false;
      if (focusSubjectSet.size > 0) return focusSubjectSet.has(s.slug);
      const lvl = plan.subject_baselines[s.slug];
      return lvl === 'strong' || lvl === 'revised_once';
    });
    const realitySubject =
      confidentSubjects[0] ??
      CANONICAL_SUBJECTS.find((s) => !avoidSubjectSet.has(s.slug)) ??
      CANONICAL_SUBJECTS[0];
    const realityMt =
      roadmap.find(
        (m) =>
          m.subjectSlug === realitySubject.slug &&
          m.priority_tier === 'high' &&
          m.status !== 'pyq_verified'
      ) ??
      roadmap.find((m) => m.subjectSlug === realitySubject.slug) ??
      roadmap[0];

    const ratedLevel = getBaselineLabel(
      plan.subject_baselines[realitySubject.slug]
    );
    const est = Math.min(maxMins, 15);

    return makeSlot({
      id: `slot-b-reality-check-${realityMt?.slug ?? 'core'}`,
      slotCode: 'SLOT_B',
      slot_type: 'mistake_recall',
      slotLabel: '5-Q Reality Check Drill',
      title: `Reality Check: ${realityMt ? realityMt.name : realitySubject.name}`,
      subtitle: `${realitySubject.name} · Self-rated "${ratedLevel}" · 5 PYQs`,
      estimated_minutes: est,
      why_today:
        confidentSubjects.length > 0
          ? `Your Mistake Vault has 0 due items right now, and you rated ${realitySubject.name} "${ratedLevel}". A 5-question PYQ Reality Check verifies whether that confidence holds under UPSC trap wording.`
          : `Your Mistake Vault is empty — run a fast 5-question Tier-1 diagnostic on ${realityMt?.name ?? 'Polity'} to seed your personal -0.66 leak detector.`,
      how_to_execute:
        'Solve 5 PYQs in 7 mins without looking up notes → log every wrong or 50-50 guess straight into your Mistake Vault.',
      actionLabel: 'Start 5-Q Reality Check →',
      actionHref: realityMt
        ? `/explore?microTheme=${encodeURIComponent(realityMt.slug)}`
        : '/explore',
      microThemeSlug: realityMt?.slug,
      subjectSlug: realityMt?.subjectSlug,
      priorityTier: realityMt?.priority_tier,
      truthBadge: realityMt?.truthBadge,
      canMarkStudied: false,
      tone: 'amber',
    });
  };

  // ==========================================================================
  // Helper: Build Mapping Anchor Slot (Slot C)
  // ==========================================================================
  const buildMappingSlot = (minutes: number): DailySlotItem =>
    makeSlot({
      id: `slot-c-${atlasAnchor.id}`,
      slotCode: 'SLOT_C',
      slot_type: 'mapping_anchor',
      slotLabel: `${minutes}-Min Atlas Anchor`,
      title: atlasAnchor.title,
      subtitle: atlasAnchor.subtitle,
      estimated_minutes: minutes,
      why_today: plan.focus_leaks.includes('mapping_blindspots')
        ? `Flagged as your active leak: ${atlasAnchor.whyPrefix}`
        : atlasAnchor.whyPrefix,
      how_to_execute: atlasAnchor.howToExecute,
      actionLabel: 'Open Atlas Drill →',
      actionHref: atlasAnchor.href,
      canMarkStudied: false,
      tone: 'slate',
    });

  // ==========================================================================
  // Helper: Build CSAT Shield Slot (Slot D)
  // ==========================================================================
  const buildCsatSlot = (): DailySlotItem =>
    makeSlot({
      id: 'slot-d-csat-shield',
      slotCode: 'SLOT_D',
      slot_type: 'csat_shield',
      slotLabel: '15-Min CSAT Guardrail',
      title: 'Daily CSAT 66.67 Safety Block',
      subtitle: '2 RC Passages + 4 Quant/Reasoning Sets · Zero-Panic Pacing',
      estimated_minutes: 15,
      why_today:
        daysLeft < 60
          ? 'Under 60 days left: CSAT eliminates strong GS-1 candidates every year. 15 minutes daily keeps your 66.67/200 qualifying floor automatic without stealing GS-1 revision.'
          : 'CSAT Shield is active: 15 minutes daily builds calm RC inference & Number System speed months ahead so you never panic in May.',
      how_to_execute:
        'Time 2 RC passages (8m) + 3 Number System / Syllogism PYQs (7m) — stop strictly at 15m.',
      actionLabel: 'Open CSAT Vault →',
      actionHref: '/tests',
      canMarkStudied: false,
      tone: 'slate',
    });

  // ==========================================================================
  // Helper: Rank & Pick Micro-Themes with Mock Calibration + Smart Interleaving
  // ==========================================================================
  const allowTier2 =
    modeMeta.mode !== 'FINAL_CUTOFF_SPRINT' &&
    (mockBand === '85_to_100' ||
      mockBand === 'above_100' ||
      tier1Locked >= Math.floor(tier1Total * 0.75));

  const tierRank = (t: PriorityTier) =>
    t === 'high' ? 0 : t === 'medium' ? 1 : 2;

  const sortCandidates = (
    items: HydratedMicroThemeItem[],
    revisionOnly: boolean
  ): HydratedMicroThemeItem[] => {
    return items.slice().sort((a, b) => {
      // 0. Explicit focus_subjects come first when active
      if (focusSubjectSet.size > 0) {
        const aFocus = focusSubjectSet.has(a.subjectSlug) ? 0 : 1;
        const bFocus = focusSubjectSet.has(b.subjectSlug) ? 0 : 1;
        if (aFocus !== bFocus) return aFocus - bFocus;
      }

      // 1. False-Confidence Leaks ALWAYS surface first (especially in 70-85 band)
      if (a.isFalseConfidenceLeak !== b.isFalseConfidenceLeak) {
        return a.isFalseConfidenceLeak ? -1 : 1;
      }

      // 2. Red Memory Decay (15d+ / 5d+ overdue) & Due Spaced-Revision items
      const aRed = a.freshness === 'RED';
      const bRed = b.freshness === 'RED';
      if (aRed !== bRed) {
        return aRed ? -1 : 1;
      }

      if (a.isRevisionDue !== b.isRevisionDue) {
        return a.isRevisionDue ? -1 : 1;
      }

      // 3. Day-7 retention decay review before new topics
      if (a.isDay7ReviewDue !== b.isDay7ReviewDue) {
        return a.isDay7ReviewDue ? -1 : 1;
      }

      // 3. In revision_only mode, prefer already-touched/self-reported topics over brand-new
      if (revisionOnly) {
        const revRank = (s: MicroThemeProgressStatus) =>
          s === 'self_reported_done'
            ? 0
            : s === 'in_progress'
              ? 1
              : s === 'not_started'
                ? 2
                : 3;
        if (revRank(a.status) !== revRank(b.status)) {
          return revRank(a.status) - revRank(b.status);
        }
      }

      // 4. Mock-score band calibration
      if (mockBand === '85_to_100' || mockBand === 'above_100') {
        // High scorers: prioritize unverified Tier-1/2 PYQ drills over pure not_started basics
        const aUnverifiedAttempted =
          a.attempted > 0 && a.status !== 'pyq_verified' ? 0 : 1;
        const bUnverifiedAttempted =
          b.attempted > 0 && b.status !== 'pyq_verified' ? 0 : 1;
        if (aUnverifiedAttempted !== bUnverifiedAttempted) {
          return aUnverifiedAttempted - bUnverifiedAttempted;
        }
      }

      // 5. Tier priority (Tier-1 ahead of Tier-2)
      if (tierRank(a.priority_tier) !== tierRank(b.priority_tier)) {
        return tierRank(a.priority_tier) - tierRank(b.priority_tier);
      }

      // 6. Status rank: in_progress -> not_started -> self_reported_done
      const statusRank = (s: MicroThemeProgressStatus) =>
        s === 'in_progress'
          ? 0
          : s === 'not_started'
            ? 1
            : s === 'self_reported_done'
              ? 2
              : 3;
      if (statusRank(a.status) !== statusRank(b.status)) {
        return statusRank(a.status) - statusRank(b.status);
      }

      // 7. Avoid picking items already studied today if alternatives exist
      const aToday = isSameISTDay(a.last_studied_at, now) ? 1 : 0;
      const bToday = isSameISTDay(b.last_studied_at, now) ? 1 : 0;
      if (aToday !== bToday) return aToday - bToday;

      return a.sort_order - b.sort_order;
    });
  };

  /**
   * Smart Subject Interleaving Picker:
   * - Never picks two heavy static-reading subjects back-to-back unless focus_subjects requests it
   * - Enforces max 1 slot for subjects marked `pace === 'slow'`
   * - Pairs 1 Heavy Core Pillar with a distinct/complementary subject when picking multiple slots
   */
  const pickInterleavedThemes = (
    candidates: HydratedMicroThemeItem[],
    count: number,
    seedItem?: HydratedMicroThemeItem | null
  ): HydratedMicroThemeItem[] => {
    const picked: HydratedMicroThemeItem[] = [];
    const pickedSlugs = new Set<string>();
    const subjectCounts = new Map<string, number>();

    const register = (item: HydratedMicroThemeItem) => {
      picked.push(item);
      pickedSlugs.add(item.slug);
      subjectCounts.set(
        item.subjectSlug,
        (subjectCounts.get(item.subjectSlug) ?? 0) + 1
      );
    };

    if (seedItem) {
      register(seedItem);
    }

    const allowSameSubject = focusSubjectSet.size === 1;

    while (picked.length < count) {
      const prev = picked.length > 0 ? picked[picked.length - 1] : null;
      const prevWasHeavy =
        prev !== null && HEAVY_CORE_SUBJECT_SLUGS.has(prev.subjectSlug);

      const eligible = candidates.filter((c) => {
        if (pickedSlugs.has(c.slug)) return false;
        const pace = pacePreferences[c.subjectSlug] ?? 'normal';
        if (pace === 'slow' && (subjectCounts.get(c.subjectSlug) ?? 0) >= 1) {
          return false;
        }
        return true;
      });

      if (eligible.length === 0) break;

      let chosen: HydratedMicroThemeItem | undefined;

      if (!allowSameSubject && prev) {
        // First try: different subject AND complementary anchor if previous was a heavy core pillar
        if (prevWasHeavy) {
          chosen = eligible.find(
            (c) =>
              c.subjectSlug !== prev.subjectSlug &&
              !HEAVY_CORE_SUBJECT_SLUGS.has(c.subjectSlug) &&
              (subjectCounts.get(c.subjectSlug) ?? 0) === 0
          );
        }
        // Second try: any unused subject distinct from previous
        if (!chosen) {
          chosen = eligible.find(
            (c) =>
              c.subjectSlug !== prev.subjectSlug &&
              (subjectCounts.get(c.subjectSlug) ?? 0) === 0
          );
        }
        // Third try: any subject distinct from previous
        if (!chosen) {
          chosen = eligible.find((c) => c.subjectSlug !== prev.subjectSlug);
        }
      }

      // Fallback: top eligible candidate
      if (!chosen) {
        chosen = eligible[0];
      }

      register(chosen);
    }

    return picked;
  };

  // Check if previous day had a partial carry-forward micro-theme
  let carriedForwardTheme: HydratedMicroThemeItem | null = null;
  if (
    previousLog &&
    previousLog.outcome === 'partial' &&
    Array.isArray(previousLog.carried_forward_slugs) &&
    previousLog.carried_forward_slugs.length > 0
  ) {
    for (const slug of previousLog.carried_forward_slugs) {
      const found = roadmap.find(
        (m) =>
          m.slug === slug &&
          m.status !== 'pyq_verified' &&
          !avoidSubjectSet.has(m.subjectSlug) &&
          !isSameISTDay(m.last_studied_at, now)
      );
      if (found) {
        carriedForwardTheme = found;
        break;
      }
    }
  }

  // ==========================================================================
  // Priority Auto-Injections: Monday Mock Autopsy + Due 7/11/21 Revision Lock
  // ==========================================================================
  const completedSlotIdSet = new Set<string>(
    Array.isArray(activeOverride?.completed_slot_ids)
      ? activeOverride.completed_slot_ids
      : []
  );
  const usedMicroThemeSlugs = new Set<string>();

  const buildTopicHref = (slug: string): string =>
    `/explore?microTheme=${encodeURIComponent(slug)}&topic=${encodeURIComponent(slug)}`;

  const mondayAutopsySlots: DailySlotItem[] = [];
  if (
    sundayAutopsy &&
    sundayAutopsy.topLeaks.length > 0 &&
    !isConsolidationDay &&
    (getISTWeekday(now) === 1 || sundayAutopsy.isSundayMock)
  ) {
    const maxAutopsySlots =
      activeEnergyMode === 'warmup'
        ? 1
        : activeEnergyMode === 'light'
          ? 2
          : 3;
    const mockMs = Date.parse(sundayAutopsy.submittedAt);

    for (const leak of sundayAutopsy.topLeaks as SundayMockAutopsyLeak[]) {
      if (mondayAutopsySlots.length >= maxAutopsySlots) break;
      const mt = roadmapBySlug.get(leak.microThemeSlug);
      if (!mt || avoidSubjectSet.has(mt.subjectSlug)) continue;

      const slotId = `monday-autopsy-${mt.slug}`;
      const saved = progressBySlug.get(mt.slug);
      const lastRevIso =
        saved?.last_revised_at ?? saved?.last_studied_at ?? null;
      const revMs = lastRevIso ? Date.parse(lastRevIso) : NaN;
      const revisedAfterMock =
        Number.isFinite(mockMs) &&
        Number.isFinite(revMs) &&
        revMs > mockMs + 1000;
      const revisedToday =
        (revisedAfterMock && isSameISTDay(lastRevIso, now)) ||
        completedSlotIdSet.has(slotId);

      // Skip leaks already fixed on an earlier day after the mock
      if (revisedAfterMock && !revisedToday) {
        continue;
      }

      usedMicroThemeSlugs.add(mt.slug);
      mondayAutopsySlots.push(
        makeSlot({
          id: slotId,
          slotCode: 'SLOT_A',
          slot_type: 'monday_autopsy',
          slotLabel: `MONDAY AUTOPSY · -${leak.negativeMarksLost.toFixed(2)} LEAK`,
          title: mt.name,
          subtitle: `${mt.subjectName} · ${sundayAutopsy.attemptTitle}`,
          estimated_minutes: activeEnergyMode === 'warmup' ? 30 : 35,
          why_today: `Leaked -${leak.negativeMarksLost.toFixed(2)} negative marks (${leak.wrongCount}/${leak.attemptedCount} wrong) in ${sundayAutopsy.attemptTitle}. Plugging this concept boundary recovers +${leak.recoverableSwingMarks.toFixed(2)} swing marks.`,
          how_to_execute: `Audit your ${leak.wrongCount} missed MCQ${leak.wrongCount === 1 ? '' : 's'} first (10m) → revise boundary exceptions (10m) → solve 6 linked PYQs blind (15m).`,
          actionLabel: 'Fix Autopsy Leak →',
          actionHref: buildTopicHref(mt.slug),
          microThemeSlug: mt.slug,
          subjectSlug: mt.subjectSlug,
          priorityTier: mt.priority_tier,
          truthBadge: mt.truthBadge,
          reasonBadge: `${leak.wrongCount} Wrong · +${leak.recoverableSwingMarks.toFixed(2)} Swing`,
          freshness: mt.freshness,
          isFlaggedForRecall: mt.isFlaggedForRecall,
          nextIntervalLabel: mt.nextIntervalLabel,
          canMarkStudied: true,
          alreadyStudiedToday: revisedToday,
          tone: 'rose',
        })
      );
    }
  }

  const queueItemBySlug = new Map(
    revisionSummary.queueItems.map((q) => [q.microThemeSlug, q])
  );

  const maxRevLockSlots =
    activeEnergyMode === 'warmup'
      ? mondayAutopsySlots.length > 0
        ? 0
        : 1
      : activeEnergyMode === 'deep' || activeEnergyMode === 'revision_only'
        ? Math.max(0, 2 - Math.min(2, mondayAutopsySlots.length))
        : mondayAutopsySlots.length >= 2
          ? 0
          : 1;

  const revisionLockCandidateSlugs: string[] = [];
  for (const completedId of Array.from(completedSlotIdSet)) {
    if (completedId.startsWith('revision-lock-')) {
      const slug = completedId.slice('revision-lock-'.length);
      if (
        roadmapBySlug.has(slug) &&
        !usedMicroThemeSlugs.has(slug) &&
        !revisionLockCandidateSlugs.includes(slug)
      ) {
        revisionLockCandidateSlugs.push(slug);
      }
    }
  }

  const urgentQueueItems = revisionSummary.queueItems.filter(
    (item) =>
      !usedMicroThemeSlugs.has(item.microThemeSlug) &&
      !avoidSubjectSet.has(item.subjectSlug) &&
      (item.isDueToday ||
        item.freshness === 'RED' ||
        ((item.triggerCode === 'wrong_leak' ||
          item.triggerCode === 'manual_flag') &&
          item.dueInDays <= 1))
  );

  if (focusSubjectSet.size > 0) {
    urgentQueueItems.sort((a, b) => {
      const af = focusSubjectSet.has(a.subjectSlug) ? 0 : 1;
      const bf = focusSubjectSet.has(b.subjectSlug) ? 0 : 1;
      return af - bf;
    });
  }

  for (const item of urgentQueueItems) {
    if (!revisionLockCandidateSlugs.includes(item.microThemeSlug)) {
      revisionLockCandidateSlugs.push(item.microThemeSlug);
    }
  }

  const revisionLockSlots: DailySlotItem[] = [];
  for (const slug of revisionLockCandidateSlugs) {
    if (revisionLockSlots.length >= maxRevLockSlots) break;
    const mt = roadmapBySlug.get(slug);
    if (!mt) continue;
    const qItem = queueItemBySlug.get(slug);
    const slotId = `revision-lock-${mt.slug}`;
    const reasonBadge =
      qItem?.slotReasonBadge ?? mt.slotReasonBadge ?? '7-Day Lock';

    let whyText: string;
    if (mt.freshness === 'RED') {
      whyText = `Memory Decay Alert (${mt.freshnessLabel}): active PYQ recall today resets retention to Green and advances your cycle to ${mt.nextIntervalLabel}.`;
    } else if (
      qItem?.triggerCode === 'multi_wrong_today' ||
      qItem?.triggerCode === 'wrong_leak'
    ) {
      whyText = `Shaky concept boundary detected in recent practice (${reasonBadge}). Immediate recall seals the UPSC trap before -0.66 habits form.`;
    } else if (qItem?.triggerCode === 'manual_flag' || mt.isFlaggedForRecall) {
      whyText = `You flagged ${mt.name} for active recall. A focused 25–30m PYQ lock restores sharp recall and advances it to ${mt.nextIntervalLabel}.`;
    } else {
      whyText = `Scheduled spaced-repetition checkpoint (${reasonBadge}). Completing recall advances ${mt.name} along the 3→7→11→21 retention ladder to ${mt.nextIntervalLabel}.`;
    }

    usedMicroThemeSlugs.add(mt.slug);
    revisionLockSlots.push(
      makeSlot({
        id: slotId,
        slotCode: 'SLOT_A',
        slot_type: 'revision_lock',
        slotLabel: 'REVISION LOCK · 7/11/21 RECALL',
        title: mt.name,
        subtitle: `${mt.subjectName} · ${mt.themeName} · Next ${mt.nextIntervalLabel}`,
        estimated_minutes: 30,
        why_today: whyText,
        how_to_execute:
          'Close notes and recall 5 core qualifiers (8m) → solve 8 linked PYQs under clock (15m) → verify any 50-50 hesitation (7m).',
        actionLabel: 'Revise Now →',
        actionHref: buildTopicHref(mt.slug),
        microThemeSlug: mt.slug,
        subjectSlug: mt.subjectSlug,
        priorityTier: mt.priority_tier,
        truthBadge: mt.truthBadge,
        reasonBadge,
        freshness: mt.freshness,
        isFlaggedForRecall: mt.isFlaggedForRecall,
        nextIntervalLabel: mt.nextIntervalLabel,
        canMarkStudied: true,
        alreadyStudiedToday: completedSlotIdSet.has(slotId),
        tone:
          mt.freshness === 'RED'
            ? 'rose'
            : mt.freshness === 'AMBER'
              ? 'amber'
              : 'emerald',
      })
    );
  }

  if (
    carriedForwardTheme &&
    usedMicroThemeSlugs.has(carriedForwardTheme.slug)
  ) {
    carriedForwardTheme = null;
  }

  // ==========================================================================
  // Assemble Today's Queue Based on Consolidation Day / Active Energy Mode
  // ==========================================================================
  const todayQueue: DailySlotItem[] = [
    ...mondayAutopsySlots,
    ...revisionLockSlots,
  ];

  if (isConsolidationDay) {
    // Weekly Consolidation & Mock Day: 0 new static topics
    const weeklyReviewCandidates = sortCandidates(
      roadmap.filter(
        (m) =>
          !usedMicroThemeSlugs.has(m.slug) &&
          !m.isAutoParked &&
          !avoidSubjectSet.has(m.subjectSlug) &&
          (m.isFalseConfidenceLeak ||
            m.status === 'in_progress' ||
            m.status === 'self_reported_done' ||
            m.isDay7ReviewDue)
      ),
      true
    );

    const reviewMt =
      revisionLockSlots.length > 0
        ? null
        : carriedForwardTheme ??
          weeklyReviewCandidates[0] ??
          roadmap.find(
            (m) =>
              m.priority_tier === 'high' && !usedMicroThemeSlugs.has(m.slug)
          ) ??
          roadmap[0];

    if (reviewMt) {
      todayQueue.push(
        makeSlot({
          id: `consolidation-review-${reviewMt.slug}`,
          slotCode: 'SLOT_A',
          slot_type: 'consolidation_review',
          slotLabel: 'Weekly Consolidation · Active Re-Drill',
          title: `Re-Lock: ${reviewMt.name}`,
          subtitle: `${reviewMt.subjectName} · ${reviewMt.themeName} · 0 New Static`,
          estimated_minutes: Math.min(
            45,
            Math.max(30, Math.round(todayBudgetMinutes * 0.3))
          ),
          why_today:
            'Weekly consolidation day: locking what you read this week beats piling up new chapters.',
          how_to_execute:
            'Close your notebook for 10m and recall key exceptions → solve 10 linked PYQs under timer → seal weak facts.',
          actionLabel: 'Re-Drill PYQs →',
          actionHref: buildTopicHref(reviewMt.slug),
          microThemeSlug: reviewMt.slug,
          subjectSlug: reviewMt.subjectSlug,
          priorityTier: reviewMt.priority_tier,
          truthBadge: reviewMt.truthBadge,
          reasonBadge: reviewMt.slotReasonBadge,
          freshness: reviewMt.freshness,
          isFlaggedForRecall: reviewMt.isFlaggedForRecall,
          nextIntervalLabel: reviewMt.nextIntervalLabel,
          canMarkStudied: true,
          alreadyStudiedToday: isSameISTDay(reviewMt.last_studied_at, now),
          isCarriedForward: carriedForwardTheme?.slug === reviewMt.slug,
          tone: reviewMt.isFalseConfidenceLeak ? 'rose' : 'emerald',
        })
      );
    }

    if (dueVaultCount > 0) {
      todayQueue.push(buildMistakeOrRealitySlot(35));
    }
    todayQueue.push(buildMappingSlot(15));

    if (todayBudgetMinutes >= 120) {
      todayQueue.push(
        makeSlot({
          id: 'consolidation-sectional-mock',
          slotCode: 'SLOT_A',
          slot_type: 'consolidation_review',
          slotLabel: 'Weekly Benchmark · Mock + Post-Mortem',
          title: 'Sectional / Full Prelims Mock + 15-Min Audit',
          subtitle:
            'Test elimination discipline under clock · Zero new syllabus today',
          estimated_minutes: Math.min(
            90,
            Math.max(45, todayBudgetMinutes - 95)
          ),
          why_today:
            'Weekly consolidation day: one timed simulation + 15-minute mistake audit reveals real -0.66 habits before they calcify.',
          how_to_execute:
            'Take 1 timed drill/mock strictly in 2 rounds → spend 15m tagging Right→Wrong switches & 50-50 traps.',
          actionLabel: 'Open Test Hub →',
          actionHref: '/tests',
          canMarkStudied: false,
          tone: 'emerald',
        })
      );
    }

    if (plan.csat_shield_enabled) {
      todayQueue.push(buildCsatSlot());
    }
  } else if (activeEnergyMode === 'warmup') {
    // Warm-Up Mode: max 2 light slots (~55-60 mins total)
    if (todayQueue.length === 0) {
      const warmupCandidates = sortCandidates(
        roadmap.filter(
          (m) =>
            !usedMicroThemeSlugs.has(m.slug) &&
            !m.isAutoParked &&
            !avoidSubjectSet.has(m.subjectSlug) &&
            m.status !== 'pyq_verified' &&
            (m.priority_tier === 'high' || m.isFalseConfidenceLeak)
        ),
        true
      );
      const warmupMt = carriedForwardTheme ?? warmupCandidates[0] ?? roadmap[0];

      if (warmupMt) {
        const pace = pacePreferences[warmupMt.subjectSlug] ?? 'normal';
        const est = Math.min(40, Math.max(25, todayBudgetMinutes - 20));
        todayQueue.push(
          makeSlot({
            id: `warmup-slot-${warmupMt.slug}`,
            slotCode: 'SLOT_A',
            slot_type: warmupMt.isFalseConfidenceLeak
              ? 'false_confidence_fix'
              : 'consolidation_review',
            slotLabel: 'Warm-Up · High-Yield Momentum Block',
            title: warmupMt.name,
            subtitle: `${warmupMt.subjectName} · ${warmupMt.themeName}`,
            estimated_minutes: est,
            why_today:
              carriedForwardTheme?.slug === warmupMt.slug
                ? "Carried over from your last session — finish the last 20% and lock its PYQs so half-done reading doesn't fade."
                : 'Warm-Up gear active: one familiar Tier-1 pillar + short PYQ set rebuilds study momentum with zero overwhelm.',
            how_to_execute: buildExecutionProtocol({
              mt: warmupMt,
              pace,
              mockBand,
              isRevisionOnly: true,
              isCarriedForward: carriedForwardTheme?.slug === warmupMt.slug,
              minutes: est,
            }),
            actionLabel: 'Practice PYQs →',
            actionHref: buildTopicHref(warmupMt.slug),
            microThemeSlug: warmupMt.slug,
            subjectSlug: warmupMt.subjectSlug,
            priorityTier: warmupMt.priority_tier,
            truthBadge: warmupMt.truthBadge,
            reasonBadge: warmupMt.slotReasonBadge,
            freshness: warmupMt.freshness,
            isFlaggedForRecall: warmupMt.isFlaggedForRecall,
            nextIntervalLabel: warmupMt.nextIntervalLabel,
            canMarkStudied: true,
            alreadyStudiedToday: isSameISTDay(warmupMt.last_studied_at, now),
            isCarriedForward: carriedForwardTheme?.slug === warmupMt.slug,
            tone: warmupMt.isFalseConfidenceLeak ? 'rose' : 'emerald',
          })
        );
      }
    }

    // Slot 2: Mistake recall if due, else 15-min Mapping Anchor (keeps total ~55-60m)
    if (dueVaultCount > 0) {
      todayQueue.push(buildMistakeOrRealitySlot(20));
    } else {
      todayQueue.push(buildMappingSlot(15));
    }
  } else if (activeEnergyMode === 'light') {
    // Light Mode (1-2h): 2-3 low-fatigue slots
    const mistakeSlot =
      dueVaultCount > 0 ? buildMistakeOrRealitySlot(25) : null;
    const mappingSlot = buildMappingSlot(15);

    if (todayQueue.length === 0) {
      const lightCandidates = sortCandidates(
        roadmap.filter(
          (m) =>
            !usedMicroThemeSlugs.has(m.slug) &&
            !m.isAutoParked &&
            !avoidSubjectSet.has(m.subjectSlug) &&
            m.status !== 'pyq_verified' &&
            (m.isFalseConfidenceLeak ||
              m.isDay7ReviewDue ||
              m.status === 'self_reported_done' ||
              m.status === 'in_progress' ||
              m.priority_tier === 'high')
        ),
        true
      );

      const lightMt = carriedForwardTheme ?? lightCandidates[0] ?? roadmap[0];
      if (lightMt) {
        const pace = pacePreferences[lightMt.subjectSlug] ?? 'normal';
        const remainingForRevision = Math.max(
          25,
          Math.min(
            pace === 'slow' ? 55 : 45,
            todayBudgetMinutes -
              (mistakeSlot ? mistakeSlot.estimated_minutes : 0) -
              mappingSlot.estimated_minutes
          )
        );
        todayQueue.push(
          makeSlot({
            id: `light-rev-${lightMt.slug}`,
            slotCode: 'SLOT_A',
            slot_type: lightMt.isFalseConfidenceLeak
              ? 'false_confidence_fix'
              : 'consolidation_review',
            slotLabel: 'Light Mode · Low-Fatigue Revision',
            title: lightMt.name,
            subtitle: `${lightMt.subjectName} · ${lightMt.themeName}`,
            estimated_minutes: remainingForRevision,
            why_today:
              carriedForwardTheme?.slug === lightMt.slug
                ? "Carried over from your last session — finish the last 20% and lock its PYQs so half-done reading doesn't fade."
                : 'Light energy mode: zero heavy new textbooks today — locking a familiar high-yield micro-theme protects continuity without burnout.',
            how_to_execute: buildExecutionProtocol({
              mt: lightMt,
              pace,
              mockBand,
              isRevisionOnly: true,
              isCarriedForward: carriedForwardTheme?.slug === lightMt.slug,
              minutes: remainingForRevision,
            }),
            actionLabel: 'Practice PYQs →',
            actionHref: buildTopicHref(lightMt.slug),
            microThemeSlug: lightMt.slug,
            subjectSlug: lightMt.subjectSlug,
            priorityTier: lightMt.priority_tier,
            truthBadge: lightMt.truthBadge,
            reasonBadge: lightMt.slotReasonBadge,
            freshness: lightMt.freshness,
            isFlaggedForRecall: lightMt.isFlaggedForRecall,
            nextIntervalLabel: lightMt.nextIntervalLabel,
            canMarkStudied: true,
            alreadyStudiedToday: isSameISTDay(lightMt.last_studied_at, now),
            isCarriedForward: carriedForwardTheme?.slug === lightMt.slug,
            tone: lightMt.isFalseConfidenceLeak ? 'rose' : 'emerald',
          })
        );
      }
    }

    if (mistakeSlot) {
      todayQueue.push(mistakeSlot);
    }
    if (
      todayQueue.reduce((s, i) => s + i.estimated_minutes, 0) +
        mappingSlot.estimated_minutes <=
      todayBudgetMinutes + 10
    ) {
      todayQueue.push(mappingSlot);
    }
  } else if (activeEnergyMode === 'revision_only') {
    // Revision Only (e.g., tomorrow's mock prep): 0 new static topics
    const revCandidates = sortCandidates(
      roadmap.filter(
        (m) =>
          !usedMicroThemeSlugs.has(m.slug) &&
          !m.isAutoParked &&
          !avoidSubjectSet.has(m.subjectSlug) &&
          (focusSubjectSet.size > 0
            ? focusSubjectSet.has(m.subjectSlug)
            : m.status !== 'not_started' || m.priority_tier === 'high')
      ),
      true
    );

    const targetRevCount = todayBudgetMinutes >= 150 ? 2 : 1;
    const remainingRevCount = Math.max(0, targetRevCount - todayQueue.length);
    const pickedRev =
      remainingRevCount > 0
        ? pickInterleavedThemes(
            revCandidates,
            remainingRevCount,
            carriedForwardTheme &&
              (focusSubjectSet.size === 0 ||
                focusSubjectSet.has(carriedForwardTheme.subjectSlug))
              ? carriedForwardTheme
              : null
          )
        : [];

    pickedRev.forEach((mt, idx) => {
      const pace = pacePreferences[mt.subjectSlug] ?? 'normal';
      const baseEst =
        pace === 'pyq_only'
          ? 35
          : pace === 'slow'
            ? 50
            : todayBudgetMinutes >= 180
              ? 45
              : 35;
      const isCarried = carriedForwardTheme?.slug === mt.slug;
      todayQueue.push(
        makeSlot({
          id: `rev-slot-${idx + 1}-${mt.slug}`,
          slotCode: 'SLOT_A',
          slot_type: mt.isFalseConfidenceLeak
            ? 'false_confidence_fix'
            : 'consolidation_review',
          slotLabel:
            pickedRev.length > 1
              ? `Revision Lock ${idx + 1} · Active PYQ Recall`
              : 'Revision Lock · Active PYQ Recall',
          title: mt.name,
          subtitle: `${mt.subjectName} · ${mt.themeName}`,
          estimated_minutes: baseEst,
          why_today: buildWhyTodayText({
            mt,
            baseline: plan.subject_baselines[mt.subjectSlug] ?? 'not_started',
            pace,
            mockBand,
            modeMeta,
            isCarriedForward: isCarried,
            isFocusSubject: focusSubjectSet.has(mt.subjectSlug),
            isRevisionOnly: true,
            now,
          }),
          how_to_execute: buildExecutionProtocol({
            mt,
            pace,
            mockBand,
            isRevisionOnly: true,
            isCarriedForward: isCarried,
            minutes: baseEst,
          }),
          actionLabel: 'Drill PYQs →',
          actionHref: buildTopicHref(mt.slug),
          microThemeSlug: mt.slug,
          subjectSlug: mt.subjectSlug,
          priorityTier: mt.priority_tier,
          truthBadge: mt.truthBadge,
          reasonBadge: mt.slotReasonBadge,
          freshness: mt.freshness,
          isFlaggedForRecall: mt.isFlaggedForRecall,
          nextIntervalLabel: mt.nextIntervalLabel,
          canMarkStudied: true,
          alreadyStudiedToday: isSameISTDay(mt.last_studied_at, now),
          isCarriedForward: isCarried,
          tone: mt.isFalseConfidenceLeak ? 'rose' : 'emerald',
        })
      );
    });

    if (dueVaultCount > 0) {
      todayQueue.push(buildMistakeOrRealitySlot(25));
    }
    todayQueue.push(buildMappingSlot(15));
    if (plan.csat_shield_enabled && todayBudgetMinutes >= 120) {
      todayQueue.push(buildCsatSlot());
    }
  } else {
    // Normal (3-4 balanced slots) OR Deep (4-5 slots)
    const isDeep = activeEnergyMode === 'deep';
    const staticCandidates = sortCandidates(
      roadmap.filter(
        (m) =>
          !usedMicroThemeSlugs.has(m.slug) &&
          !m.isAutoParked &&
          !avoidSubjectSet.has(m.subjectSlug) &&
          m.status !== 'pyq_verified' &&
          (m.isFalseConfidenceLeak ||
            m.isDay7ReviewDue ||
            m.priority_tier === 'high' ||
            (focusSubjectSet.size > 0 && focusSubjectSet.has(m.subjectSlug)) ||
            (allowTier2 && m.priority_tier === 'medium'))
      ),
      false
    );

    const baseStaticSlotCount = isDeep
      ? todayBudgetMinutes >= 300
        ? 3
        : 2
      : todayBudgetMinutes <= 135
        ? 1
        : 2;

    const reservedNonTopicSlots =
      (dueVaultCount > 0 ? 1 : 0) + 1 + (plan.csat_shield_enabled ? 1 : 0);
    const maxTopicSlotsAllowed = Math.max(1, 5 - reservedNonTopicSlots);
    const desiredStaticSlots = Math.min(
      Math.max(0, maxTopicSlotsAllowed - todayQueue.length),
      mondayAutopsySlots.length > 0
        ? Math.max(0, baseStaticSlotCount - mondayAutopsySlots.length)
        : revisionLockSlots.length > 0
          ? Math.max(
              todayBudgetMinutes <= 135 ? 0 : 1,
              baseStaticSlotCount - revisionLockSlots.length
            )
          : baseStaticSlotCount
    );

    const pickedStatic =
      desiredStaticSlots > 0
        ? pickInterleavedThemes(
            staticCandidates,
            desiredStaticSlots,
            carriedForwardTheme &&
              (focusSubjectSet.size === 0 ||
                focusSubjectSet.has(carriedForwardTheme.subjectSlug))
              ? carriedForwardTheme
              : null
          )
        : [];

    // Reserve time for Mistake Recall (only when due > 0) + Atlas Anchor (+ CSAT if enabled)
    const csatMins = plan.csat_shield_enabled ? 15 : 0;
    const mapMins = 10;
    const mistakeMaxMins =
      dueVaultCount > 0 ? (mockBand === '70_to_85' ? 30 : 25) : 0;
    const injectedTopicMins = todayQueue.reduce(
      (sum, s) => sum + s.estimated_minutes,
      0
    );
    const availableForStatic = Math.max(
      35,
      todayBudgetMinutes -
        csatMins -
        mapMins -
        mistakeMaxMins -
        injectedTopicMins
    );
    const perStaticDefault = Math.max(
      35,
      Math.min(
        75,
        Math.round(availableForStatic / Math.max(1, pickedStatic.length) / 5) * 5
      )
    );

    pickedStatic.forEach((mt, idx) => {
      const pace = pacePreferences[mt.subjectSlug] ?? 'normal';
      const isCarried = carriedForwardTheme?.slug === mt.slug;
      let est = perStaticDefault;
      if (pace === 'slow') {
        est = Math.min(85, perStaticDefault + 15);
      } else if (pace === 'pyq_only') {
        est = Math.min(40, Math.max(30, perStaticDefault - 15));
      }

      const slotType: SlotType = mt.isFalseConfidenceLeak
        ? 'false_confidence_fix'
        : 'core_static_pyq';

      const slotLabel =
        pace === 'pyq_only'
          ? `Slot A${idx + 1} · PYQ-Only Trap Lock`
          : mt.isFalseConfidenceLeak
            ? `Slot A${idx + 1} · False-Confidence Fix`
            : pickedStatic.length > 1
              ? `Slot A${idx + 1} · Core Static → PYQ Lock`
              : 'Slot A · Core Static → PYQ Lock';

      todayQueue.push(
        makeSlot({
          id: `slot-a-${idx + 1}-${mt.slug}`,
          slotCode: 'SLOT_A',
          slot_type: slotType,
          slotLabel,
          title: mt.name,
          subtitle: `${mt.subjectName} · ${mt.themeName}${
            pace === 'slow'
              ? ' · Slow Pace'
              : pace === 'pyq_only'
                ? ' · PYQ-Only'
                : ''
          }`,
          estimated_minutes: est,
          why_today: buildWhyTodayText({
            mt,
            baseline: plan.subject_baselines[mt.subjectSlug] ?? 'not_started',
            pace,
            mockBand,
            modeMeta,
            isCarriedForward: isCarried,
            isFocusSubject: focusSubjectSet.has(mt.subjectSlug),
            isRevisionOnly: false,
            now,
          }),
          how_to_execute: buildExecutionProtocol({
            mt,
            pace,
            mockBand,
            isRevisionOnly: false,
            isCarriedForward: isCarried,
            minutes: est,
          }),
          actionLabel:
            pace === 'pyq_only' ? 'Start PYQ Drill →' : 'Practice PYQs →',
          actionHref: buildTopicHref(mt.slug),
          microThemeSlug: mt.slug,
          subjectSlug: mt.subjectSlug,
          priorityTier: mt.priority_tier,
          truthBadge: mt.truthBadge,
          reasonBadge: mt.slotReasonBadge,
          freshness: mt.freshness,
          isFlaggedForRecall: mt.isFlaggedForRecall,
          nextIntervalLabel: mt.nextIntervalLabel,
          canMarkStudied: true,
          alreadyStudiedToday: isSameISTDay(mt.last_studied_at, now),
          isCarriedForward: isCarried,
          tone: mt.isFalseConfidenceLeak ? 'rose' : 'emerald',
        })
      );
    });

    if (dueVaultCount > 0) {
      todayQueue.push(buildMistakeOrRealitySlot(mistakeMaxMins));
    }
    todayQueue.push(buildMappingSlot(mapMins));

    if (plan.csat_shield_enabled) {
      todayQueue.push(buildCsatSlot());
    }
  }

  // Final budget sanity trim: cap at 5 slots and keep planned minutes aligned with today's budget
  const finalQueue = todayQueue.slice(0, 5);
  const rawPlannedTotal = finalQueue.reduce(
    (sum, s) => sum + s.estimated_minutes,
    0
  );
  if (rawPlannedTotal > todayBudgetMinutes + 15 && finalQueue.length > 0) {
    const scale = todayBudgetMinutes / rawPlannedTotal;
    for (let i = 0; i < finalQueue.length; i += 1) {
      const scaled = Math.max(
        10,
        Math.round((finalQueue[i].estimated_minutes * scale) / 5) * 5
      );
      finalQueue[i] = {
        ...finalQueue[i],
        estimated_minutes: scaled,
        estimatedMinutes: scaled,
      };
    }
  }

  const todayPlannedMinutes = finalQueue.reduce(
    (sum, s) => sum + s.estimated_minutes,
    0
  );

  // Hydrate per-slot completion from today_override.completed_slot_ids OR linked micro-theme studied today
  const hydratedQueue: DailySlotItem[] = finalQueue.map((slot) => {
    const isCompleted =
      completedSlotIdSet.has(slot.id) || Boolean(slot.alreadyStudiedToday);
    return {
      ...slot,
      completed: isCompleted,
      alreadyStudiedToday: isCompleted,
    };
  });

  return {
    plan: {
      ...plan,
      mock_score_band: mockBand,
      consolidation_day: consolidationDay,
      today_override: activeOverride,
      pace_preferences: pacePreferences,
    },
    todayIST,
    daysLeft,
    modeMeta,
    paceGps,
    activeEnergyMode,
    todayOverride: activeOverride,
    todayBudgetMinutes,
    todayPlannedMinutes,
    isConsolidationDay,
    gapRecovery,
    todayLog,
    recentCheckins,
    todayQueue: hydratedQueue,
    roadmap,
    subjects: CANONICAL_SUBJECTS,
    dueVaultCount,
    totalVaultCount,
    revisionSummary,
    sundayAutopsy,
  };
}

// ============================================================================
// Default Baseline Plan & Guest Survey LocalStorage Handoff
// ============================================================================

export function createDefaultSubjectBaselines(): Record<
  string,
  SubjectBaselineLevel
> {
  const map: Record<string, SubjectBaselineLevel> = {};
  for (const s of CANONICAL_SUBJECTS) {
    map[s.slug] = 'basic_done';
  }
  return map;
}

export const PLANNER_GUEST_SURVEY_KEY = 'sahitick_planner_guest_survey_v1';
export const PLANNER_GUEST_PROGRESS_KEY = 'sahitick_planner_guest_progress_v1';

export function saveGuestPlannerSurveyDraft(
  payload: PlannerSurveyPayload
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      PLANNER_GUEST_SURVEY_KEY,
      JSON.stringify({ ...payload, savedAt: Date.now() })
    );
  } catch {
    // Non-blocking storage error
  }
}

export function loadGuestPlannerSurveyDraft():
  | (PlannerSurveyPayload & { savedAt?: number })
  | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PLANNER_GUEST_SURVEY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlannerSurveyPayload & {
      savedAt?: number;
    };
    if (!parsed || typeof parsed.target_exam_date !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearGuestPlannerSurveyDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PLANNER_GUEST_SURVEY_KEY);
  } catch {
    // Non-blocking
  }
}

export function loadGuestMicroThemeProgress(): UserMicroThemeProgressRow[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PLANNER_GUEST_PROGRESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? (parsed as UserMicroThemeProgressRow[])
      : [];
  } catch {
    return [];
  }
}

export function saveGuestMicroThemeProgress(
  rows: UserMicroThemeProgressRow[]
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      PLANNER_GUEST_PROGRESS_KEY,
      JSON.stringify(rows)
    );
  } catch {
    // Non-blocking
  }
}
