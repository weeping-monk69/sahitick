'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart2,
  CheckCircle2,
  ChevronDown,
  CloudUpload,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import Footer from '@/components/Footer';
import SiteNavbar from '@/components/SiteNavbar';
import GuestSignInGateModal from '@/components/auth/GuestSignInGateModal';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { SEED_QUESTIONS } from '@/data/seed_data';
import {
  loadCachedMistakeQuestions,
  STORAGE_KEYS,
} from '@/lib/attemptStore';
import {
  computePrelimsReadiness,
  getSavedCutoffCategory,
  READINESS_STORAGE_KEYS,
  SAHITICK_READINESS_UPDATED_EVENT,
  saveReadinessSnapshot,
  setSavedCutoffCategory,
  toReadinessCompactSnapshot,
  type CutoffCategory,
  type ReadinessAttemptLike,
  type ReadinessMistakeLike,
  type ReadinessQuestionLike,
  type ReadinessTelemetryLike,
} from '@/lib/readinessEngine';
import {
  buildPlannerDashboard,
  CANONICAL_MICRO_THEMES,
  CANONICAL_SUBJECTS,
  clearGuestPlannerSurveyDraft,
  getTodayISTDateString,
  loadGuestMicroThemeProgress,
  loadGuestPlannerSurveyDraft,
  saveGuestMicroThemeProgress,
  saveGuestPlannerSurveyDraft,
  type DailyLogOutcome,
  type DailyPlannerLog,
  type DailySlotItem,
  type EnergyMode,
  type GapRecoveryPresetId,
  type PlannerCheckinRecord,
  type PlannerDashboardState,
  type PlannerSurveyPayload,
  type SubjectPace,
  type TodayOverride,
  type UserMicroThemeProgressRow,
  type UserStudyPlan,
} from '@/lib/plannerEngine';
import {
  applyMentorActionsToPlan,
  runDeterministicPlannerMentor,
} from '@/lib/plannerMentor';
import {
  buildCompletedTopicRevisionUpdate,
  buildManualFlagRevisionUpdate,
} from '@/lib/revisionEngine';
import { isSupabaseConfigured } from '@/lib/supabaseClient';
import BaselineSurvey from './BaselineSurvey';
import GapRecoveryBanner from './GapRecoveryBanner';
import PlannerMentorBar, {
  type LatestMentorFeedback,
} from './PlannerMentorBar';
import PriorityRoadmap from './PriorityRoadmap';
import PrelimsReadinessCard from './PrelimsReadinessCard';
import RevisionQueueStrip from './RevisionQueueStrip';
import SundayMockAutopsyBanner from './SundayMockAutopsyBanner';
import TodayQueueSection from './TodayQueueSection';

// ============================================================================
// Stale-While-Revalidate (`sessionStorage`) Cache (`sahitick_planner_v2:${userId}:${todayIst}`)
// ============================================================================

const PLANNER_CACHE_PREFIX = 'sahitick_planner_v2';
const PLANNER_UID_POINTER_KEY = 'sahitick_planner_uid_v2';

interface CachedPlannerSnapshot {
  userId: string;
  authenticated: boolean;
  todayIst: string;
  dashboard: PlannerDashboardState;
  cachedAt: number;
}

function buildPlannerCacheKey(userId: string, todayIst: string): string {
  return `${PLANNER_CACHE_PREFIX}:${userId}:${todayIst}`;
}

function readCachedPlannerSnapshot(): CachedPlannerSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const todayIst = getTodayISTDateString();
    const lastUid = window.sessionStorage.getItem(PLANNER_UID_POINTER_KEY);
    if (!lastUid) return null;

    const raw = window.sessionStorage.getItem(
      buildPlannerCacheKey(lastUid, todayIst)
    );
    if (!raw) return null;

    const parsed = JSON.parse(raw) as CachedPlannerSnapshot;
    if (
      !parsed ||
      parsed.todayIst !== todayIst ||
      !parsed.dashboard ||
      !parsed.dashboard.revisionSummary ||
      !Array.isArray(parsed.dashboard.todayQueue)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedPlannerSnapshot(
  userId: string,
  authenticated: boolean,
  dashboard: PlannerDashboardState
): void {
  if (typeof window === 'undefined') return;
  try {
    const todayIst = dashboard.todayIST || getTodayISTDateString();
    const payload: CachedPlannerSnapshot = {
      userId,
      authenticated,
      todayIst,
      dashboard,
      cachedAt: Date.now(),
    };
    window.sessionStorage.setItem(PLANNER_UID_POINTER_KEY, userId);
    window.sessionStorage.setItem(
      buildPlannerCacheKey(userId, todayIst),
      JSON.stringify(payload)
    );
  } catch {
    // Non-blocking quota/storage error
  }
}

function clearCachedPlannerSnapshots(): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(`${PLANNER_CACHE_PREFIX}:`)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.sessionStorage.removeItem(k);
    }
  } catch {
    // Non-blocking
  }
}

// ============================================================================
// Layout-Matched Parchment Skeleton (First-Time Cold Visits Only)
// ============================================================================

function PlannerParchmentSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading Prelims Planner"
      className="space-y-4"
    >
      {/* Header Strip Skeleton */}
      <div className="flex flex-col gap-3 border-b border-[#DED5C3]/80 pb-4 dark:border-[#2E2A24] sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="h-8 w-48 animate-pulse rounded-lg bg-[#E9E1D0] dark:bg-[#26231E]" />
            <div className="h-6 w-16 animate-pulse rounded-md bg-[#E9E1D0] dark:bg-[#26231E]" />
            <div className="h-6 w-20 animate-pulse rounded-md bg-[#E9E1D0] dark:bg-[#26231E]" />
          </div>
          <div className="h-3.5 w-72 animate-pulse rounded bg-[#EDE6D6] dark:bg-[#211E1A]" />
        </div>
        <div className="h-9 w-32 animate-pulse rounded-xl border border-[#DED5C3] bg-[#FBF8F1] dark:border-[#2E2A24] dark:bg-[#1D1B18]" />
      </div>

      {/* Freshness & Revision Queue Strip Skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] px-4 py-3 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="h-4 w-24 animate-pulse rounded bg-[#E9E1D0] dark:bg-[#26231E]" />
          <div className="h-4 w-20 animate-pulse rounded bg-[#EDE6D6] dark:bg-[#211E1A]" />
          <div className="h-4 w-28 animate-pulse rounded bg-[#EDE6D6] dark:bg-[#211E1A]" />
          <div className="h-4 w-28 animate-pulse rounded bg-[#EDE6D6] dark:bg-[#211E1A]" />
        </div>
        <div className="h-6 w-44 animate-pulse rounded-xl bg-[#EDE6D6] dark:bg-[#211E1A]" />
      </div>

      {/* Mentor Bar Skeleton */}
      <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-4 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
        <div className="h-3.5 w-40 animate-pulse rounded bg-[#E9E1D0] dark:bg-[#26231E]" />
        <div className="mt-2.5 h-10 w-full animate-pulse rounded-xl bg-[#F6F1E7] dark:bg-[#141311]" />
      </div>

      {/* Energy Bar + 3 Daily Slot Card Skeletons */}
      <div className="space-y-2.5">
        <div className="rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-3 py-3 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <div className="h-6 w-20 animate-pulse rounded-lg bg-[#E9E1D0] dark:bg-[#26231E]" />
              <div className="h-6 w-16 animate-pulse rounded-lg bg-[#EDE6D6] dark:bg-[#211E1A]" />
              <div className="h-6 w-20 animate-pulse rounded-lg bg-[#EDE6D6] dark:bg-[#211E1A]" />
            </div>
            <div className="h-4 w-20 animate-pulse rounded bg-[#EDE6D6] dark:bg-[#211E1A]" />
          </div>
          <div className="mt-2.5 h-1.5 w-full animate-pulse rounded-full bg-[#EDE6D6] dark:bg-[#26231E]" />
        </div>

        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-4 dark:border-[#2E2A24] dark:bg-[#1D1B18]"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-3 w-52 animate-pulse rounded bg-[#E9E1D0] dark:bg-[#26231E]" />
                <div className="h-5 w-64 animate-pulse rounded bg-[#E9E1D0] dark:bg-[#26231E]" />
                <div className="h-3.5 w-full max-w-xl animate-pulse rounded bg-[#EDE6D6] dark:bg-[#211E1A]" />
              </div>
              <div className="flex shrink-0 gap-2 sm:flex-col">
                <div className="h-8 w-32 animate-pulse rounded-xl bg-[#14532D]/20 dark:bg-[#34A876]/20" />
                <div className="h-8 w-28 animate-pulse rounded-xl bg-[#EDE6D6] dark:bg-[#211E1A]" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Guest Preview Dashboard Builder
// ============================================================================

interface GuestRuntimeState {
  lastRebalancedAt: string | null;
  todayOverride: TodayOverride | null;
  pacePreferences: Record<string, SubjectPace>;
  todayLog: DailyPlannerLog | null;
  recentCheckins: PlannerCheckinRecord[];
}

function buildLocalGuestDashboard(
  draft: PlannerSurveyPayload,
  progressRows: UserMicroThemeProgressRow[],
  runtime: GuestRuntimeState
): PlannerDashboardState {
  const plan: UserStudyPlan = {
    user_id: 'guest-local',
    target_exam_date: draft.target_exam_date,
    daily_hours: draft.daily_hours,
    attempt_stage: draft.attempt_stage,
    subject_baselines: draft.subject_baselines,
    focus_leaks: draft.focus_leaks,
    csat_shield_enabled: draft.csat_shield_enabled,
    mock_score_band: draft.mock_score_band ?? 'not_taken',
    consolidation_day: draft.consolidation_day ?? 0,
    last_rebalanced_at: runtime.lastRebalancedAt,
    last_active_at: new Date().toISOString(),
    today_override: runtime.todayOverride,
    pace_preferences: runtime.pacePreferences,
  };

  const merged = new Map<string, UserMicroThemeProgressRow>();
  for (const r of progressRows) {
    merged.set(r.micro_theme_id, r);
  }
  const now = new Date();
  for (const slug of draft.checked_micro_theme_slugs ?? []) {
    if (!merged.has(slug)) {
      const seeded = buildCompletedTopicRevisionUpdate({
        microThemeSlug: slug,
        existing: null,
        now,
      });
      merged.set(slug, seeded);
    }
  }

  return buildPlannerDashboard({
    plan,
    progressRows: Array.from(merged.values()),
    telemetryBySlug: {},
    dueVaultCount: 0,
    totalVaultCount: 0,
    todayLog: runtime.todayLog,
    recentCheckins: runtime.recentCheckins,
    now,
  });
}

const INITIAL_GUEST_RUNTIME: GuestRuntimeState = {
  lastRebalancedAt: null,
  todayOverride: null,
  pacePreferences: {},
  todayLog: null,
  recentCheckins: [],
};

function readLocalSignalsForPlanner(
  authenticated: boolean,
  userId: string,
  totalVaultCount: number
): {
  attempts: ReadinessAttemptLike[];
  telemetryByAttemptId: Record<string, ReadinessTelemetryLike[]>;
  mistakes: ReadinessMistakeLike[];
  questions: ReadinessQuestionLike[];
} {
  const empty = {
    attempts: [] as ReadinessAttemptLike[],
    telemetryByAttemptId: {} as Record<string, ReadinessTelemetryLike[]>,
    mistakes: [] as ReadinessMistakeLike[],
    questions: SEED_QUESTIONS as ReadinessQuestionLike[],
  };
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return empty;
  }

  let attempts: ReadinessAttemptLike[] = [];
  const telemetryByAttemptId: Record<string, ReadinessTelemetryLike[]> = {};
  const mistakes: ReadinessMistakeLike[] = [];

  try {
    const rawAttempts = window.localStorage.getItem(STORAGE_KEYS.ATTEMPTS);
    if (rawAttempts) {
      const parsed = JSON.parse(rawAttempts) as Array<
        ReadinessAttemptLike & { user_id?: string | null }
      >;
      if (Array.isArray(parsed)) {
        attempts = authenticated
          ? parsed.filter((a) => a && a.user_id === userId)
          : parsed.filter((a) => Boolean(a));
      }
    }
  } catch {
    // Non-blocking
  }

  try {
    const rawTel = window.localStorage.getItem(STORAGE_KEYS.TELEMETRY);
    if (rawTel) {
      const parsed = JSON.parse(rawTel) as Record<
        string,
        ReadinessTelemetryLike[]
      >;
      if (parsed && typeof parsed === 'object') {
        const allowedAttemptIds = new Set<string>(
          attempts
            .map((a) => a.id)
            .filter((id): id is string => typeof id === 'string' && id.length > 0)
        );
        const keys = Object.keys(parsed);
        for (let i = 0; i < keys.length; i += 1) {
          const k = keys[i];
          if (
            (!authenticated || allowedAttemptIds.has(k)) &&
            Array.isArray(parsed[k])
          ) {
            telemetryByAttemptId[k] = parsed[k];
          }
        }
      }
    }
  } catch {
    // Non-blocking
  }

  try {
    const rawMistakes = window.localStorage.getItem(
      STORAGE_KEYS.USER_MISTAKES_V2
    );
    if (rawMistakes) {
      const parsed = JSON.parse(rawMistakes) as Record<
        string,
        ReadinessMistakeLike & { user_id?: string | null }
      >;
      if (parsed && typeof parsed === 'object') {
        const keys = Object.keys(parsed);
        for (let i = 0; i < keys.length; i += 1) {
          const rec = parsed[keys[i]];
          if (!rec || !rec.question_id) continue;
          if (authenticated && rec.user_id && rec.user_id !== userId) continue;
          mistakes.push(rec);
        }
      }
    }
  } catch {
    // Non-blocking
  }

  // Reconcile server-reported active vault count if device local mirror is cold
  const localActiveCount = mistakes.filter(
    (m) => m.recall_stage !== 'fixed' && !m.fixed_at
  ).length;
  if (totalVaultCount > localActiveCount) {
    const missingCount = totalVaultCount - localActiveCount;
    for (let i = 0; i < missingCount; i += 1) {
      mistakes.push({
        question_id: `__vault_active_${i}`,
        recall_stage: 'day_1',
        wrong_count: 1,
      });
    }
  }

  const questionMap = new Map<string, ReadinessQuestionLike>();
  for (let i = 0; i < SEED_QUESTIONS.length; i += 1) {
    questionMap.set(SEED_QUESTIONS[i].id, SEED_QUESTIONS[i]);
  }
  const cachedMistakeQs = loadCachedMistakeQuestions();
  for (let i = 0; i < cachedMistakeQs.length; i += 1) {
    questionMap.set(cachedMistakeQs[i].id, cachedMistakeQs[i]);
  }

  return {
    attempts,
    telemetryByAttemptId,
    mistakes,
    questions: Array.from(questionMap.values()),
  };
}

export default function PlannerClient() {
  const { lang } = useLanguage();
  const [cutoffCategory, setCutoffCategory] = useState<CutoffCategory>('GEN');
  const [readinessVersion, setReadinessVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [userId, setUserId] = useState<string>('guest');
  const [dashboard, setDashboard] = useState<PlannerDashboardState | null>(
    null
  );
  const [guestDraft, setGuestDraft] = useState<PlannerSurveyPayload | null>(
    null
  );
  const [guestProgress, setGuestProgress] = useState<
    UserMicroThemeProgressRow[]
  >([]);
  const [guestRuntime, setGuestRuntime] = useState<GuestRuntimeState>(
    INITIAL_GUEST_RUNTIME
  );

  const [editingSurvey, setEditingSurvey] = useState(false);
  const [submittingSurvey, setSubmittingSurvey] = useState(false);
  const [markingSlug, setMarkingSlug] = useState<string | null>(null);
  const [revisingSlug, setRevisingSlug] = useState<string | null>(null);
  const [flaggingSlug, setFlaggingSlug] = useState<string | null>(null);
  const [togglingSlotId, setTogglingSlotId] = useState<string | null>(null);
  const [rebalancing, setRebalancing] = useState(false);
  const [switchingEnergy, setSwitchingEnergy] = useState(false);
  const [gapPresetSubmitting, setGapPresetSubmitting] =
    useState<GapRecoveryPresetId | null>(null);
  const [closingDayOutcome, setClosingDayOutcome] =
    useState<DailyLogOutcome | null>(null);
  const [submittingCheckin, setSubmittingCheckin] = useState(false);
  const [latestMentorFeedback, setLatestMentorFeedback] =
    useState<LatestMentorFeedback | null>(null);

  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [readinessOpen, setReadinessOpen] = useState(false);
  const settingsMenuRef = useRef<HTMLDivElement | null>(null);
  const hasAutoSyncedRef = useRef(false);
  const hasCheckedRecalibrateRef = useRef(false);

  const applyAndCacheDashboard = useCallback(
    (
      nextDashboard: PlannerDashboardState | null,
      nextUserId: string,
      isAuthed: boolean
    ) => {
      setDashboard(nextDashboard);
      setUserId(nextUserId);
      setAuthenticated(isAuthed);
      if (nextDashboard) {
        writeCachedPlannerSnapshot(nextUserId, isAuthed, nextDashboard);
      }
    },
    []
  );

  const hydratePlanner = useCallback(async () => {
    // 1. Instant ~0ms Hydration from `sahitick_planner_v2:${userId}:${todayIst}` SWR Cache
    const cached = readCachedPlannerSnapshot();
    if (cached) {
      setAuthenticated(cached.authenticated);
      setUserId(cached.userId);
      setDashboard(cached.dashboard);
      if (!cached.authenticated) {
        const draft = loadGuestPlannerSurveyDraft();
        if (draft) {
          setGuestDraft(draft);
          setGuestProgress(loadGuestMicroThemeProgress());
        }
      }
      setLoading(false);
    } else {
      setLoading(true);
    }

    setErrorMsg(null);
    try {
      // 2. Silent Background Revalidation from `/api/planner`
      const res = await fetch('/api/planner', { cache: 'no-store' });
      const data = (await res.json()) as {
        authenticated?: boolean;
        userId?: string | null;
        hasPlan?: boolean;
        dashboard?: PlannerDashboardState | null;
        error?: string;
      };

      const isAuthed = Boolean(data.authenticated);
      const resolvedUid =
        isAuthed && typeof data.userId === 'string' && data.userId.length > 0
          ? data.userId
          : isAuthed && data.dashboard?.plan?.user_id
            ? data.dashboard.plan.user_id
            : 'guest';

      setAuthenticated(isAuthed);
      setUserId(resolvedUid);

      // Seamless Guest-to-Google Survey Handoff
      const pendingDraft = loadGuestPlannerSurveyDraft();
      if (isAuthed && pendingDraft && !hasAutoSyncedRef.current) {
        hasAutoSyncedRef.current = true;
        const syncRes = await fetch('/api/planner', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            target_exam_date: pendingDraft.target_exam_date,
            daily_hours: pendingDraft.daily_hours,
            attempt_stage: pendingDraft.attempt_stage,
            subject_baselines: pendingDraft.subject_baselines,
            focus_leaks: pendingDraft.focus_leaks,
            csat_shield_enabled: pendingDraft.csat_shield_enabled,
            mock_score_band: pendingDraft.mock_score_band ?? 'not_taken',
            consolidation_day: pendingDraft.consolidation_day ?? 0,
            checked_micro_theme_slugs:
              pendingDraft.checked_micro_theme_slugs ?? [],
          }),
        });
        if (syncRes.ok) {
          const synced = (await syncRes.json()) as {
            userId?: string;
            dashboard?: PlannerDashboardState;
          };
          clearGuestPlannerSurveyDraft();
          if (synced.dashboard) {
            applyAndCacheDashboard(
              synced.dashboard,
              synced.userId ?? resolvedUid,
              true
            );
            setBannerMessage(
              'Your baseline survey has been synced to your Google account and linked to live PYQ telemetry.'
            );
            setLoading(false);
            return;
          }
        }
      }

      if (isAuthed && data.hasPlan && data.dashboard) {
        applyAndCacheDashboard(data.dashboard, resolvedUid, true);
      } else if (!isAuthed && pendingDraft) {
        const localProg = loadGuestMicroThemeProgress();
        setGuestDraft(pendingDraft);
        setGuestProgress(localProg);
        const guestDash = buildLocalGuestDashboard(
          pendingDraft,
          localProg,
          INITIAL_GUEST_RUNTIME
        );
        applyAndCacheDashboard(guestDash, 'guest', false);
      } else {
        clearCachedPlannerSnapshots();
        setDashboard(null);
      }
    } catch {
      if (!cached) {
        const pendingDraft = loadGuestPlannerSurveyDraft();
        if (pendingDraft) {
          const localProg = loadGuestMicroThemeProgress();
          setGuestDraft(pendingDraft);
          setGuestProgress(localProg);
          const guestDash = buildLocalGuestDashboard(
            pendingDraft,
            localProg,
            INITIAL_GUEST_RUNTIME
          );
          applyAndCacheDashboard(guestDash, 'guest', false);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [applyAndCacheDashboard]);

  useEffect(() => {
    void hydratePlanner();
  }, [hydratePlanner]);

  useEffect(() => {
    setCutoffCategory(getSavedCutoffCategory());
    const onReadinessChange = () => {
      setCutoffCategory(getSavedCutoffCategory());
      setReadinessVersion((v) => v + 1);
    };
    const onStorage = (e: StorageEvent) => {
      if (
        !e.key ||
        e.key === READINESS_STORAGE_KEYS.CUTOFF_CATEGORY ||
        e.key === READINESS_STORAGE_KEYS.NCERT_READ_BOOKS ||
        e.key === READINESS_STORAGE_KEYS.ATLAS_RECALL_STATS ||
        e.key === STORAGE_KEYS.ATTEMPTS ||
        e.key === STORAGE_KEYS.TELEMETRY ||
        e.key === STORAGE_KEYS.USER_MISTAKES_V2
      ) {
        onReadinessChange();
      }
    };
    window.addEventListener(SAHITICK_READINESS_UPDATED_EVENT, onReadinessChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(
        SAHITICK_READINESS_UPDATED_EVENT,
        onReadinessChange
      );
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const handleCutoffCategoryChange = useCallback((next: CutoffCategory) => {
    setCutoffCategory(next);
    setSavedCutoffCategory(next);
  }, []);

  const readinessReport = useMemo(() => {
    if (!dashboard) return null;
    // Reference readinessVersion so external NCERT/Atlas/Vault updates recompute cleanly
    void readinessVersion;
    const localSignals = readLocalSignalsForPlanner(
      authenticated,
      userId,
      dashboard.totalVaultCount
    );
    return computePrelimsReadiness({
      microThemes: dashboard.roadmap,
      attempts: localSignals.attempts,
      telemetryByAttemptId: localSignals.telemetryByAttemptId,
      questions: localSignals.questions,
      mistakes: localSignals.mistakes,
      cutoffCategory,
    });
  }, [dashboard, authenticated, userId, cutoffCategory, readinessVersion]);

  useEffect(() => {
    if (!readinessReport) return;
    saveReadinessSnapshot(toReadinessCompactSnapshot(readinessReport));
  }, [readinessReport]);

  useEffect(() => {
    if (loading || !dashboard || hasCheckedRecalibrateRef.current) return;
    hasCheckedRecalibrateRef.current = true;
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('recalibrate') === '1') {
      setEditingSurvey(true);
      params.delete('recalibrate');
      const clean = params.toString();
      window.history.replaceState(
        {},
        '',
        `${window.location.pathname}${clean ? `?${clean}` : ''}`
      );
    }
  }, [loading, dashboard]);

  useEffect(() => {
    if (!settingsMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        settingsMenuRef.current &&
        !settingsMenuRef.current.contains(e.target as Node)
      ) {
        setSettingsMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [settingsMenuOpen]);

  const handleSaveSurvey = async (payload: PlannerSurveyPayload) => {
    setSubmittingSurvey(true);
    setErrorMsg(null);
    setBannerMessage(null);

    if (!authenticated) {
      saveGuestPlannerSurveyDraft(payload);
      const localProg = loadGuestMicroThemeProgress();
      setGuestDraft(payload);
      setGuestProgress(localProg);
      const guestDash = buildLocalGuestDashboard(
        payload,
        localProg,
        guestRuntime
      );
      applyAndCacheDashboard(guestDash, 'guest', false);
      setEditingSurvey(false);
      setSubmittingSurvey(false);
      if (isSupabaseConfigured) {
        setBannerMessage(
          'Your Prelims queue is live locally. Sign in with Google to auto-sync across devices and join real PYQ accuracy.'
        );
      }
      return;
    }

    try {
      const res = await fetch('/api/planner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        userId?: string;
        dashboard?: PlannerDashboardState;
        error?: string;
      };
      if (!res.ok || !json.dashboard) {
        setErrorMsg(json.error ?? 'Could not save your Prelims plan.');
        return;
      }
      clearGuestPlannerSurveyDraft();
      applyAndCacheDashboard(json.dashboard, json.userId ?? userId, true);
      setEditingSurvey(false);
      setBannerMessage(
        'Prelims Command Center calibrated across 242 micro-themes.'
      );
    } catch {
      setErrorMsg('Network error while saving your study plan.');
    } finally {
      setSubmittingSurvey(false);
    }
  };

  const handleToggleSlotDone = async (slot: DailySlotItem, done: boolean) => {
    setTogglingSlotId(slot.id);
    setErrorMsg(null);

    if (!authenticated && guestDraft) {
      const todayIST = getTodayISTDateString();
      const prevOverride =
        guestRuntime.todayOverride &&
        guestRuntime.todayOverride.date === todayIST
          ? guestRuntime.todayOverride
          : { date: todayIST };
      const existingIds = Array.isArray(prevOverride.completed_slot_ids)
        ? prevOverride.completed_slot_ids
        : [];
      const nextCompletedIds = done
        ? Array.from(new Set([...existingIds, slot.id]))
        : existingIds.filter((id) => id !== slot.id);

      let nextProgress = guestProgress;
      if (slot.microThemeSlug) {
        const existingRow =
          guestProgress.find((r) => r.micro_theme_id === slot.microThemeSlug) ??
          null;
        if (done) {
          const updatedRow = buildCompletedTopicRevisionUpdate({
            microThemeSlug: slot.microThemeSlug,
            existing: existingRow,
          });
          nextProgress = [
            ...guestProgress.filter(
              (r) => r.micro_theme_id !== slot.microThemeSlug
            ),
            updatedRow,
          ];
        } else {
          nextProgress = guestProgress.map((r) =>
            r.micro_theme_id === slot.microThemeSlug
              ? { ...r, last_studied_at: null }
              : r
          );
        }
        saveGuestMicroThemeProgress(nextProgress);
        setGuestProgress(nextProgress);
      }

      const nextLog: DailyPlannerLog | null =
        guestRuntime.todayLog &&
        !done &&
        guestRuntime.todayLog.outcome === 'done'
          ? {
              ...guestRuntime.todayLog,
              outcome: 'in_progress',
              slots_completed: nextCompletedIds.length,
            }
          : guestRuntime.todayLog;

      const nextRuntime: GuestRuntimeState = {
        ...guestRuntime,
        todayLog: nextLog,
        todayOverride: {
          ...prevOverride,
          date: todayIST,
          completed_slot_ids: nextCompletedIds,
        },
      };
      setGuestRuntime(nextRuntime);
      const guestDash = buildLocalGuestDashboard(
        guestDraft,
        nextProgress,
        nextRuntime
      );
      applyAndCacheDashboard(guestDash, 'guest', false);
      setTogglingSlotId(null);
      return;
    }

    try {
      const res = await fetch('/api/planner', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'toggle_slot_done',
          slot_id: slot.id,
          micro_theme_slug: slot.microThemeSlug ?? null,
          done,
          slots_planned: dashboard?.todayQueue.length ?? 4,
          energy_mode: dashboard?.activeEnergyMode ?? 'normal',
        }),
      });
      const json = (await res.json()) as {
        userId?: string;
        dashboard?: PlannerDashboardState;
        error?: string;
      };
      if (!res.ok || !json.dashboard) {
        setErrorMsg(json.error ?? 'Could not update slot progress.');
        return;
      }
      applyAndCacheDashboard(json.dashboard, json.userId ?? userId, true);
    } catch {
      setErrorMsg('Network error while updating slot status.');
    } finally {
      setTogglingSlotId(null);
    }
  };

  const handleMarkStudied = async (microThemeSlug: string) => {
    setMarkingSlug(microThemeSlug);
    setErrorMsg(null);

    if (!authenticated && guestDraft) {
      const existingRow =
        guestProgress.find((r) => r.micro_theme_id === microThemeSlug) ?? null;
      const updatedRow = buildCompletedTopicRevisionUpdate({
        microThemeSlug,
        existing: existingRow,
      });
      const nextRows: UserMicroThemeProgressRow[] = [
        ...guestProgress.filter((r) => r.micro_theme_id !== microThemeSlug),
        updatedRow,
      ];
      saveGuestMicroThemeProgress(nextRows);
      setGuestProgress(nextRows);
      const guestDash = buildLocalGuestDashboard(
        guestDraft,
        nextRows,
        guestRuntime
      );
      applyAndCacheDashboard(guestDash, 'guest', false);
      setMarkingSlug(null);
      return;
    }

    try {
      const slotsPlanned = dashboard?.todayQueue.length ?? 4;
      const alreadyDone =
        dashboard?.todayQueue.filter((s) => s.alreadyStudiedToday).length ?? 0;
      const res = await fetch('/api/planner', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'mark_studied',
          microThemeSlug,
          slotsPlanned,
          slotsCompleted: alreadyDone + 1,
          energyMode: dashboard?.activeEnergyMode ?? 'normal',
        }),
      });
      const json = (await res.json()) as {
        userId?: string;
        dashboard?: PlannerDashboardState;
        error?: string;
      };
      if (!res.ok || !json.dashboard) {
        setErrorMsg(json.error ?? 'Could not update topic progress.');
        return;
      }
      applyAndCacheDashboard(json.dashboard, json.userId ?? userId, true);
    } catch {
      setErrorMsg('Network error while marking topic studied.');
    } finally {
      setMarkingSlug(null);
    }
  };

  const handleMarkRevised = async (microThemeSlug: string) => {
    setRevisingSlug(microThemeSlug);
    setErrorMsg(null);

    if (!authenticated && guestDraft) {
      const existingRow =
        guestProgress.find((r) => r.micro_theme_id === microThemeSlug) ?? null;
      const updatedRow = buildCompletedTopicRevisionUpdate({
        microThemeSlug,
        existing: existingRow,
      });
      const nextRows: UserMicroThemeProgressRow[] = [
        ...guestProgress.filter((r) => r.micro_theme_id !== microThemeSlug),
        updatedRow,
      ];
      saveGuestMicroThemeProgress(nextRows);
      setGuestProgress(nextRows);

      const todayIST = getTodayISTDateString();
      const prevOverride =
        guestRuntime.todayOverride &&
        guestRuntime.todayOverride.date === todayIST
          ? guestRuntime.todayOverride
          : { date: todayIST };
      const prevCompleted = Array.isArray(prevOverride.completed_slot_ids)
        ? prevOverride.completed_slot_ids
        : [];
      const nextRuntime: GuestRuntimeState = {
        ...guestRuntime,
        todayOverride: {
          ...prevOverride,
          date: todayIST,
          completed_slot_ids: Array.from(
            new Set([
              ...prevCompleted,
              `revision-lock-${microThemeSlug}`,
              `monday-autopsy-${microThemeSlug}`,
            ])
          ),
        },
      };
      setGuestRuntime(nextRuntime);
      const guestDash = buildLocalGuestDashboard(
        guestDraft,
        nextRows,
        nextRuntime
      );
      applyAndCacheDashboard(guestDash, 'guest', false);
      setBannerMessage(
        `Recall logged — next revision scheduled in +${updatedRow.intervalDays} days.`
      );
      setRevisingSlug(null);
      return;
    }

    try {
      const res = await fetch('/api/planner', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'mark_revised',
          micro_theme_slug: microThemeSlug,
        }),
      });
      const json = (await res.json()) as {
        userId?: string;
        dashboard?: PlannerDashboardState;
        error?: string;
      };
      if (!res.ok || !json.dashboard) {
        setErrorMsg(json.error ?? 'Could not advance revision stage.');
        return;
      }
      applyAndCacheDashboard(json.dashboard, json.userId ?? userId, true);
    } catch {
      setErrorMsg('Network error while advancing revision stage.');
    } finally {
      setRevisingSlug(null);
    }
  };

  const handleFlagRecall = async (microThemeSlug: string) => {
    setFlaggingSlug(microThemeSlug);
    setErrorMsg(null);

    if (!authenticated && guestDraft) {
      const existingRow =
        guestProgress.find((r) => r.micro_theme_id === microThemeSlug) ?? null;
      const flaggedRow = buildManualFlagRevisionUpdate({
        microThemeSlug,
        existing: existingRow,
      });
      const nextRows: UserMicroThemeProgressRow[] = [
        ...guestProgress.filter((r) => r.micro_theme_id !== microThemeSlug),
        flaggedRow,
      ];
      saveGuestMicroThemeProgress(nextRows);
      setGuestProgress(nextRows);
      const guestDash = buildLocalGuestDashboard(
        guestDraft,
        nextRows,
        guestRuntime
      );
      applyAndCacheDashboard(guestDash, 'guest', false);
      setBannerMessage(
        'Topic flagged for urgent +1-day recall in your Revision Queue.'
      );
      setFlaggingSlug(null);
      return;
    }

    try {
      const res = await fetch('/api/planner', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'flag_recall',
          micro_theme_slug: microThemeSlug,
        }),
      });
      const json = (await res.json()) as {
        userId?: string;
        dashboard?: PlannerDashboardState;
        error?: string;
      };
      if (!res.ok || !json.dashboard) {
        setErrorMsg(json.error ?? 'Could not flag topic for recall.');
        return;
      }
      applyAndCacheDashboard(json.dashboard, json.userId ?? userId, true);
      setBannerMessage(
        'Topic flagged for urgent +1-day recall in your Revision Queue.'
      );
    } catch {
      setErrorMsg('Network error while flagging topic for recall.');
    } finally {
      setFlaggingSlug(null);
    }
  };

  const handleSmartRebalance = async () => {
    setRebalancing(true);
    setErrorMsg(null);
    setBannerMessage(null);

    if (!authenticated && guestDraft) {
      const nextRuntime: GuestRuntimeState = {
        ...guestRuntime,
        lastRebalancedAt: new Date().toISOString(),
      };
      setGuestRuntime(nextRuntime);
      const guestDash = buildLocalGuestDashboard(
        guestDraft,
        guestProgress,
        nextRuntime
      );
      applyAndCacheDashboard(guestDash, 'guest', false);
      setBannerMessage(
        'Zero-guilt rebalance complete: remaining days recomputed and Low-ROI Tier-3 topics deferred where needed.'
      );
      setRebalancing(false);
      return;
    }

    try {
      const res = await fetch('/api/planner', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'smart_rebalance' }),
      });
      const json = (await res.json()) as {
        userId?: string;
        dashboard?: PlannerDashboardState;
        error?: string;
      };
      if (!res.ok || !json.dashboard) {
        setErrorMsg(json.error ?? 'Could not rebalance plan.');
        return;
      }
      applyAndCacheDashboard(json.dashboard, json.userId ?? userId, true);
      setBannerMessage(
        'Zero-guilt rebalance complete: queue recalculated cleanly from today with zero overdue backlog.'
      );
    } catch {
      setErrorMsg('Network error during Smart Rebalance.');
    } finally {
      setRebalancing(false);
    }
  };

  const handleSelectEnergy = async (mode: EnergyMode) => {
    setSwitchingEnergy(true);
    setErrorMsg(null);

    if (!authenticated && guestDraft) {
      const todayIST = getTodayISTDateString();
      const preservedCompleted =
        guestRuntime.todayOverride &&
        guestRuntime.todayOverride.date === todayIST &&
        Array.isArray(guestRuntime.todayOverride.completed_slot_ids) &&
        guestRuntime.todayOverride.completed_slot_ids.length > 0
          ? guestRuntime.todayOverride.completed_slot_ids
          : undefined;
      const nextRuntime: GuestRuntimeState = {
        ...guestRuntime,
        todayOverride: {
          date: todayIST,
          energy_mode: mode,
          ...(preservedCompleted
            ? { completed_slot_ids: preservedCompleted }
            : {}),
        },
      };
      setGuestRuntime(nextRuntime);
      const guestDash = buildLocalGuestDashboard(
        guestDraft,
        guestProgress,
        nextRuntime
      );
      applyAndCacheDashboard(guestDash, 'guest', false);
      setSwitchingEnergy(false);
      return;
    }

    try {
      const res = await fetch('/api/planner', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'set_today_energy', energy_mode: mode }),
      });
      const json = (await res.json()) as {
        userId?: string;
        dashboard?: PlannerDashboardState;
        error?: string;
      };
      if (!res.ok || !json.dashboard) {
        setErrorMsg(json.error ?? 'Could not update today energy mode.');
        return;
      }
      applyAndCacheDashboard(json.dashboard, json.userId ?? userId, true);
    } catch {
      setErrorMsg('Network error while switching today energy mode.');
    } finally {
      setSwitchingEnergy(false);
    }
  };

  const handleResetOverride = async () => {
    setSwitchingEnergy(true);
    setErrorMsg(null);

    if (!authenticated && guestDraft) {
      const todayIST = getTodayISTDateString();
      const preservedCompleted =
        guestRuntime.todayOverride &&
        guestRuntime.todayOverride.date === todayIST &&
        Array.isArray(guestRuntime.todayOverride.completed_slot_ids) &&
        guestRuntime.todayOverride.completed_slot_ids.length > 0
          ? guestRuntime.todayOverride.completed_slot_ids
          : null;
      const nextRuntime: GuestRuntimeState = {
        ...guestRuntime,
        todayOverride: preservedCompleted
          ? { date: todayIST, completed_slot_ids: preservedCompleted }
          : null,
      };
      setGuestRuntime(nextRuntime);
      const guestDash = buildLocalGuestDashboard(
        guestDraft,
        guestProgress,
        nextRuntime
      );
      applyAndCacheDashboard(guestDash, 'guest', false);
      setSwitchingEnergy(false);
      return;
    }

    try {
      const res = await fetch('/api/planner', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clear_today_override' }),
      });
      const json = (await res.json()) as {
        userId?: string;
        dashboard?: PlannerDashboardState;
        error?: string;
      };
      if (!res.ok || !json.dashboard) {
        setErrorMsg(json.error ?? 'Could not reset today override.');
        return;
      }
      applyAndCacheDashboard(json.dashboard, json.userId ?? userId, true);
      setLatestMentorFeedback(null);
    } catch {
      setErrorMsg('Network error while resetting override.');
    } finally {
      setSwitchingEnergy(false);
    }
  };

  const handleAcknowledgeGap = async (preset: GapRecoveryPresetId) => {
    setGapPresetSubmitting(preset);
    setErrorMsg(null);
    setBannerMessage(null);

    try {
      const res = await fetch('/api/planner', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'acknowledge_gap', preset }),
      });
      const json = (await res.json()) as {
        userId?: string;
        dashboard?: PlannerDashboardState;
        error?: string;
      };
      if (!res.ok || !json.dashboard) {
        setErrorMsg(json.error ?? 'Could not apply re-entry gear.');
        return;
      }
      applyAndCacheDashboard(json.dashboard, json.userId ?? userId, true);
      setBannerMessage(
        preset === 'warmup'
          ? 'Warm-Up gear locked (60m) — focus on momentum today, normal pace tomorrow.'
          : preset === 'catchup'
            ? 'Tier-1 Catch-Up sprint active — zero Tier-3 clutter today.'
            : 'Normal rhythm restored — missed days silently absorbed into your remaining horizon.'
      );
    } catch {
      setErrorMsg('Network error while setting re-entry gear.');
    } finally {
      setGapPresetSubmitting(null);
    }
  };

  const handleCloseDay = async (outcome: 'done' | 'partial' | 'skipped') => {
    if (!dashboard) return;
    setClosingDayOutcome(outcome);
    setErrorMsg(null);

    const carriedSlugs =
      outcome === 'partial'
        ? dashboard.todayQueue
            .filter(
              (s) =>
                s.canMarkStudied &&
                Boolean(s.microThemeSlug) &&
                !(s.completed || s.alreadyStudiedToday)
            )
            .map((s) => s.microThemeSlug!)
        : [];
    const slotsPlanned = dashboard.todayQueue.length;
    const slotsCompleted =
      outcome === 'done'
        ? slotsPlanned
        : dashboard.todayQueue.filter((s) =>
            Boolean(s.completed || s.alreadyStudiedToday)
          ).length;

    if (!authenticated && guestDraft) {
      const nextLog: DailyPlannerLog = {
        log_date: dashboard.todayIST,
        energy_mode: dashboard.activeEnergyMode,
        slots_planned: slotsPlanned,
        slots_completed: slotsCompleted,
        outcome,
        carried_forward_slugs: carriedSlugs,
      };
      const nextRuntime: GuestRuntimeState = {
        ...guestRuntime,
        todayLog: nextLog,
        lastRebalancedAt:
          outcome === 'skipped'
            ? new Date().toISOString()
            : guestRuntime.lastRebalancedAt,
      };
      setGuestRuntime(nextRuntime);
      const guestDash = buildLocalGuestDashboard(
        guestDraft,
        guestProgress,
        nextRuntime
      );
      applyAndCacheDashboard(guestDash, 'guest', false);
      setClosingDayOutcome(null);
      return;
    }

    try {
      const res = await fetch('/api/planner', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'close_day',
          outcome,
          carried_forward_slugs: carriedSlugs,
          slots_planned: slotsPlanned,
          slots_completed: slotsCompleted,
          energy_mode: dashboard.activeEnergyMode,
        }),
      });
      const json = (await res.json()) as {
        userId?: string;
        dashboard?: PlannerDashboardState;
        error?: string;
      };
      if (!res.ok || !json.dashboard) {
        setErrorMsg(json.error ?? 'Could not save day closure.');
        return;
      }
      applyAndCacheDashboard(json.dashboard, json.userId ?? userId, true);
    } catch {
      setErrorMsg('Network error while closing today.');
    } finally {
      setClosingDayOutcome(null);
    }
  };

  const handleSubmitCheckin = async (userMessage: string) => {
    if (!dashboard) return;
    setSubmittingCheckin(true);
    setErrorMsg(null);

    // Local ₹0 deterministic check-in in Guest Preview Mode
    if (!authenticated && guestDraft) {
      const nowIso = new Date().toISOString();
      const det = runDeterministicPlannerMentor({
        userMessage,
        currentPlan: dashboard.plan,
        gapDays: dashboard.gapRecovery?.daysMissed ?? 0,
        activeSubjects: CANONICAL_SUBJECTS.map((s) => s.slug),
        todaySummary: {
          daysLeft: dashboard.daysLeft,
          tier1Locked: dashboard.paceGps.tier1Locked,
          tier1Total: dashboard.paceGps.tier1Total,
          dueVaultCount: dashboard.dueVaultCount,
          falseConfidenceCount: dashboard.paceGps.falseConfidenceCount,
          dailyHours: dashboard.plan.daily_hours,
          mockScoreBand: dashboard.plan.mock_score_band ?? 'not_taken',
          activeEnergyMode: dashboard.activeEnergyMode,
          isConsolidationDay: dashboard.isConsolidationDay,
          slotTitles: dashboard.todayQueue.map((s) => s.title),
        },
        todayIST: dashboard.todayIST,
      });

      const { nextPlan, appliedChanges } = applyMentorActionsToPlan({
        plan: dashboard.plan,
        actions: det.actions,
        todayIST: dashboard.todayIST,
        nowIso,
      });

      const updatedDraft: PlannerSurveyPayload = {
        ...guestDraft,
        subject_baselines: nextPlan.subject_baselines,
        csat_shield_enabled: nextPlan.csat_shield_enabled,
      };
      saveGuestPlannerSurveyDraft(updatedDraft);
      setGuestDraft(updatedDraft);

      const newCheckin: PlannerCheckinRecord = {
        id: `guest-${Date.now()}`,
        checkin_date: dashboard.todayIST,
        user_message: userMessage,
        parsed_intent: det.intent,
        applied_actions: det.actions,
        mentor_reply: det.mentor_reply,
        used_llm: false,
        created_at: nowIso,
      };

      const nextRuntime: GuestRuntimeState = {
        ...guestRuntime,
        lastRebalancedAt: nextPlan.last_rebalanced_at,
        todayOverride: nextPlan.today_override ?? null,
        pacePreferences: nextPlan.pace_preferences ?? {},
        recentCheckins: [newCheckin, ...guestRuntime.recentCheckins].slice(
          0,
          5
        ),
      };
      setGuestRuntime(nextRuntime);
      const guestDash = buildLocalGuestDashboard(
        updatedDraft,
        guestProgress,
        nextRuntime
      );
      applyAndCacheDashboard(guestDash, 'guest', false);
      setLatestMentorFeedback({
        mentor_reply: det.mentor_reply,
        applied_changes: appliedChanges,
        engine_mode: 'smart_rules',
      });
      setSubmittingCheckin(false);
      return;
    }

    try {
      const res = await fetch('/api/planner/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage }),
      });
      const json = (await res.json()) as {
        mentor_reply?: string;
        applied_changes?: string[];
        engine_mode?: 'ai' | 'smart_rules';
        dashboard?: PlannerDashboardState;
        error?: string;
      };

      if (!res.ok || !json.dashboard) {
        setErrorMsg(json.error ?? 'Could not process your planner check-in.');
        return;
      }

      applyAndCacheDashboard(
        json.dashboard,
        json.dashboard.plan.user_id || userId,
        true
      );
      setLatestMentorFeedback({
        mentor_reply: json.mentor_reply ?? 'Today’s queue has been updated.',
        applied_changes: json.applied_changes ?? [],
        engine_mode: json.engine_mode ?? 'smart_rules',
      });
    } catch {
      setErrorMsg('Network error while talking to your planner.');
    } finally {
      setSubmittingCheckin(false);
    }
  };

  const surveyInitialValues: Partial<PlannerSurveyPayload> | null = dashboard
    ? {
        target_exam_date: dashboard.plan.target_exam_date,
        daily_hours: dashboard.plan.daily_hours,
        attempt_stage: dashboard.plan.attempt_stage,
        subject_baselines: dashboard.plan.subject_baselines,
        focus_leaks: dashboard.plan.focus_leaks,
        csat_shield_enabled: dashboard.plan.csat_shield_enabled,
        mock_score_band: dashboard.plan.mock_score_band ?? 'not_taken',
        consolidation_day: dashboard.plan.consolidation_day ?? 0,
      }
    : guestDraft;

  return (
    <div className="bg-paper-grid flex min-h-screen flex-col overflow-x-hidden bg-[#F6F1E7] text-[#1A1815] dark:bg-[#141311] dark:text-[#F3EFE6]">
      <SiteNavbar />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        {loading ? (
          <PlannerParchmentSkeleton />
        ) : !dashboard || editingSurvey ? (
          <BaselineSurvey
            initialValues={surveyInitialValues}
            isRecalibrating={Boolean(dashboard)}
            submitting={submittingSurvey}
            errorMsg={errorMsg}
            onSubmit={handleSaveSurvey}
            onCancel={dashboard ? () => setEditingSurvey(false) : undefined}
          />
        ) : (
          <>
            {/* Slim Command Center Header Strip */}
            <header className="flex flex-col gap-3 border-b border-[#DED5C3]/80 pb-4 dark:border-[#2E2A24] sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-serif text-2xl font-medium tracking-[-0.02em] text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl">
                    Prelims Planner
                  </h1>
                  <span className="metric-num rounded-md border border-[#DED5C3] bg-[#FBF8F1] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6]">
                    {dashboard.daysLeft}d left
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums ${
                      dashboard.paceGps.status === 'SURPLUS'
                        ? 'border-[#14532D]/35 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                        : dashboard.paceGps.status === 'ON_TRACK'
                          ? 'border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]'
                          : 'border-[#B45309]/40 bg-[#B45309]/10 text-[#92400E] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#F3D19B]'
                    }`}
                  >
                    {dashboard.paceGps.label}
                  </span>
                </div>
                <p className="metric-num mt-1 font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                  {dashboard.modeMeta.label} · Tier-1{' '}
                  {dashboard.paceGps.tier1Locked}/{dashboard.paceGps.tier1Total}{' '}
                  · {dashboard.revisionSummary.dueTodayCount} due revision ·{' '}
                  {dashboard.dueVaultCount} due mistakes ·{' '}
                  {dashboard.plan.daily_hours}h/day
                </p>
              </div>

              {/* Compact Plan Settings Dropdown */}
              <div ref={settingsMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={settingsMenuOpen}
                  onClick={() => setSettingsMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-3 py-2 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                  <span>Plan Settings</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 opacity-70 transition-transform ${
                      settingsMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {settingsMenuOpen && (
                  <div
                    role="menu"
                    className="animate-popover-in absolute right-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-xl border border-stone-200/80 bg-[#FBF8F1] p-1.5 shadow-[0_10px_28px_rgba(26,24,21,0.09)] dark:border-zinc-800/80 dark:bg-[#1D1B18] dark:shadow-[0_14px_34px_rgba(0,0,0,0.42)]"
                  >
                    <button
                      role="menuitem"
                      type="button"
                      disabled={rebalancing}
                      onClick={() => {
                        setSettingsMenuOpen(false);
                        void handleSmartRebalance();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/75 disabled:opacity-50 dark:text-[#E5DFD3] dark:hover:bg-[#26231E]"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876] ${
                          rebalancing ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Smart Rebalance Queue</span>
                    </button>

                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        setSettingsMenuOpen(false);
                        setEditingSurvey(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/75 dark:text-[#E5DFD3] dark:hover:bg-[#26231E]"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5 text-[#5C564C] dark:text-[#A39B8E]" />
                      <span>Edit Baseline Survey &amp; Pace</span>
                    </button>

                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        setSettingsMenuOpen(false);
                        setReadinessOpen((prev) => !prev);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/75 dark:text-[#E5DFD3] dark:hover:bg-[#26231E]"
                    >
                      <BarChart2 className="h-3.5 w-3.5 text-[#5C564C] dark:text-[#A39B8E]" />
                      <span>
                        {readinessOpen
                          ? 'Hide Readiness Metrics'
                          : 'View Readiness Metrics'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </header>

            {/* Primary Prelims Ready % & Pass Probability Hero Card */}
            {readinessReport && (
              <PrelimsReadinessCard
                report={readinessReport}
                cutoffCategory={cutoffCategory}
                onCutoffCategoryChange={handleCutoffCategoryChange}
                lang={lang}
              />
            )}

            {/* Collapsible Readiness Telemetry (Hidden by Default) */}
            {readinessOpen && (
              <section className="animate-disclosure-in grid grid-cols-2 gap-2.5 rounded-2xl border border-stone-200/80 bg-[#FBF8F1] p-4 dark:border-zinc-800/80 dark:bg-[#1D1B18] sm:grid-cols-4">
                <div className="rounded-xl border border-[#DED5C3]/80 bg-[#F6F1E7] px-3 py-2.5 dark:border-[#2E2A24] dark:bg-[#141311]">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                    Tier-1 Pillars Locked
                  </div>
                  <div className="metric-num mt-1 font-mono text-lg font-bold text-[#14532D] dark:text-[#6EE7B7]">
                    {dashboard.paceGps.tier1Locked} /{' '}
                    {dashboard.paceGps.tier1Total}
                  </div>
                  <div className="font-mono text-[10px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                    {dashboard.paceGps.tier1Verified} PYQ Verified
                  </div>
                </div>

                <div className="rounded-xl border border-[#DED5C3]/80 bg-[#F6F1E7] px-3 py-2.5 dark:border-[#2E2A24] dark:bg-[#141311]">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                    False-Confidence Leaks
                  </div>
                  <div
                    className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                      dashboard.paceGps.falseConfidenceCount > 0
                        ? 'text-[#B91C1C] dark:text-[#F2ABA6]'
                        : 'text-[#1A1815] dark:text-[#F3EFE6]'
                    }`}
                  >
                    {dashboard.paceGps.falseConfidenceCount}
                  </div>
                  <div className="font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                    Self-rated strong, &lt;50% PYQ
                  </div>
                </div>

                <div className="rounded-xl border border-[#DED5C3]/80 bg-[#F6F1E7] px-3 py-2.5 dark:border-[#2E2A24] dark:bg-[#141311]">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                    Due Mistake Recall
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#B45309] tabular-nums dark:text-[#D99B43]">
                    {dashboard.dueVaultCount}
                  </div>
                  <div className="font-mono text-[10px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                    {dashboard.totalVaultCount} active in Vault
                  </div>
                </div>

                <div className="rounded-xl border border-[#DED5C3]/80 bg-[#F6F1E7] px-3 py-2.5 dark:border-[#2E2A24] dark:bg-[#141311]">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                    Syllabus Scope
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                    {CANONICAL_MICRO_THEMES.length -
                      dashboard.paceGps.tier3ParkedCount}{' '}
                    / {CANONICAL_MICRO_THEMES.length}
                  </div>
                  <div className="font-mono text-[10px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                    {dashboard.paceGps.tier3ParkedCount > 0
                      ? `${dashboard.paceGps.tier3ParkedCount} Tier-3 parked`
                      : `${dashboard.plan.daily_hours}h/day active`}
                  </div>
                </div>
              </section>
            )}

            {/* Slim Guest Cloud-Sync Notice */}
            {!authenticated && isSupabaseConfigured && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#14532D]/25 bg-[#14532D]/[0.05] px-3.5 py-2.5 text-xs dark:border-[#34A876]/30 dark:bg-[#34A876]/10">
                <span className="flex items-center gap-2 text-[#1A1815] dark:text-[#E5DFD3]">
                  <CloudUpload className="h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                  <span>
                    Saved locally. Sign in to sync across devices &amp; link live PYQ accuracy.
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSignInModalOpen(true)}
                  className="rounded-lg bg-[#1A1815] px-3 py-1 text-[11px] font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311]"
                >
                  Sync with Google
                </button>
              </div>
            )}

            {/* Final Cutoff Sprint (< 60 days) Honest Warning */}
            {dashboard.modeMeta.warningBanner && (
              <div className="flex items-start gap-2 rounded-xl border border-[#B45309]/35 bg-[#B45309]/10 px-3.5 py-2.5 text-xs text-[#92400E] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#F3D19B]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{dashboard.modeMeta.warningBanner}</span>
              </div>
            )}

            {/* Dismissible Sunday Mock Autopsy Banner */}
            <SundayMockAutopsyBanner autopsy={dashboard.sundayAutopsy} />

            {/* Compact Memory Freshness & 3->7->11->21 Revision Queue Strip */}
            <RevisionQueueStrip
              summary={dashboard.revisionSummary}
              revisingSlug={revisingSlug}
              onMarkRevised={(slug) => void handleMarkRevised(slug)}
            />

            {/* Calm Zero-Guilt Gap Recovery Banner (ONLY when gap >= 1 day & unacknowledged today) */}
            {dashboard.gapRecovery && dashboard.gapRecovery.daysMissed >= 1 && (
              <GapRecoveryBanner
                gapRecovery={dashboard.gapRecovery}
                submittingPreset={gapPresetSubmitting}
                onSelectPreset={(preset) => void handleAcknowledgeGap(preset)}
              />
            )}

            {/* Interactive "Tell Your Planner" Mentor Bar */}
            <PlannerMentorBar
              submitting={submittingCheckin}
              latestFeedback={latestMentorFeedback}
              recentCheckins={dashboard.recentCheckins}
              onSubmitCheckin={handleSubmitCheckin}
            />

            {/* Status / Rebalance Feedback Banner */}
            {bannerMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-[#14532D]/30 bg-[#14532D]/10 px-4 py-2.5 text-xs font-medium text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{bannerMessage}</span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 px-4 py-2.5 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                {errorMsg}
              </div>
            )}

            {/* Today's Action Queue + Energy Switcher + End-of-Day Closure */}
            <TodayQueueSection
              items={dashboard.todayQueue}
              activeEnergyMode={dashboard.activeEnergyMode}
              todayOverride={dashboard.todayOverride}
              todayBudgetMinutes={dashboard.todayBudgetMinutes}
              todayPlannedMinutes={dashboard.todayPlannedMinutes}
              isConsolidationDay={dashboard.isConsolidationDay}
              todayLog={dashboard.todayLog}
              togglingSlotId={togglingSlotId}
              flaggingSlug={flaggingSlug}
              switchingEnergy={switchingEnergy}
              closingDayOutcome={closingDayOutcome}
              onToggleSlotDone={(slot, done) =>
                void handleToggleSlotDone(slot, done)
              }
              onFlagRecall={(slug) => void handleFlagRecall(slug)}
              onSelectEnergy={(mode) => void handleSelectEnergy(mode)}
              onResetOverride={() => void handleResetOverride()}
              onCloseDay={(outcome) => void handleCloseDay(outcome)}
            />

            {/* Collapsible 3-Tier 242-Topic Priority Roadmap */}
            <PriorityRoadmap
              roadmap={dashboard.roadmap}
              subjects={dashboard.subjects}
              markingSlug={markingSlug}
              flaggingSlug={flaggingSlug}
              onMarkStudied={(slug) => void handleMarkStudied(slug)}
              onFlagRecall={(slug) => void handleFlagRecall(slug)}
            />
          </>
        )}
      </main>

      <Footer />

      <GuestSignInGateModal
        open={signInModalOpen}
        onClose={() => setSignInModalOpen(false)}
        returnPath="/planner?syncSurvey=1"
        customBadge="PRELIMS COMMAND CENTER · CLOUD SYNC"
        customTitle="Sync your 242-topic Prelims plan with Google"
        customSubtitle="Your 60-second baseline survey is saved locally. Sign in with Google and we will auto-sync it to Supabase and link real PYQ accuracy immediately."
      />
    </div>
  );
}
