import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  DEMO_LOCAL_PROFILE,
  SAMPLE_WEEKLY_REPORT,
  SEED_QUESTIONS,
  SEED_QUIZZES,
} from '@/data/seed_data';
import {
  applySuperAdminOverride,
  canAccessQuiz as checkQuizEntitlement,
  isSuperAdminEmail,
} from '@/lib/accessControl';
import type {
  Attempt,
  Profile,
  Question,
  QuestionTelemetry,
  Quiz,
  QuizCatalogStatsRow,
  QuizWithMeta,
  WeeklyReport,
} from '@/types/diagnostic';

// ============================================================================
// Environment Detection & Safe Singleton Browser Client
// ============================================================================

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured: boolean = Boolean(
  SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes('your-project-id') &&
    !SUPABASE_ANON_KEY.includes('your-anon-key')
);

let browserClient: SupabaseClient | null = null;

/**
 * Returns a memoized Supabase browser client if NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY are configured; otherwise returns null so the
 * application seamlessly falls back to `data/seed_data.ts` + `localStorage`.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) {
    return null;
  }
  if (!browserClient) {
    browserClient = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return browserClient;
}

export const supabase = getSupabaseBrowserClient();

// ============================================================================
// LocalStorage Fallback Utilities (SSR-safe)
// ============================================================================

const STORAGE_KEYS = {
  PROFILE: 'upsc_diag_profile_v1',
  ATTEMPTS: 'upsc_diag_attempts_v1',
  TELEMETRY: 'upsc_diag_telemetry_v1',
  CUSTOM_QUIZZES: 'upsc_diag_custom_quizzes_v1',
} as const;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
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
    // Ignore storage quota / private-mode write errors gracefully
  }
}

// ============================================================================
// Domain Helpers & Entitlement Checks
// ============================================================================

/**
 * Backward-compatible wrapper delegating to central `lib/accessControl.ts`.
 * Prefer importing `canAccessQuiz(profile, quiz)` directly from `@/lib/accessControl`.
 */
export function canAccessQuiz(quiz: Quiz, profile: Profile | null): boolean {
  return checkQuizEntitlement(profile, quiz);
}

export async function signOutActiveUser(): Promise<void> {
  const client = getSupabaseBrowserClient();
  if (client) {
    await client.auth.signOut();
  }
}

export async function incrementFreeTrialCounter(
  profile: Profile,
  quizTier: Quiz['quiz_tier']
): Promise<Profile> {
  if (profile.is_pro) return profile;
  if (quizTier !== 'FULL_MOCK' && quizTier !== 'MINI_DRILL') return profile;

  const nextProfile: Profile = {
    ...profile,
    free_full_mocks_used:
      quizTier === 'FULL_MOCK'
        ? profile.free_full_mocks_used + 1
        : profile.free_full_mocks_used,
    free_mini_drills_used:
      quizTier === 'MINI_DRILL'
        ? profile.free_mini_drills_used + 1
        : profile.free_mini_drills_used,
  };

  // Update Supabase safe trial counter columns if authenticated
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();
      if (user && user.id === profile.id) {
        await client
          .from('profiles')
          .update({
            free_full_mocks_used: nextProfile.free_full_mocks_used,
            free_mini_drills_used: nextProfile.free_mini_drills_used,
          })
          .eq('id', user.id);
        return nextProfile;
      }
    } catch {
      // Fall through to local mirror
    }
  }

  writeLocalJson(STORAGE_KEYS.PROFILE, nextProfile);
  return nextProfile;
}

export function enrichQuizWithMeta(
  quiz: Quiz,
  questionMap: Map<string, Question>,
  catalogStats?: QuizCatalogStatsRow
): QuizWithMeta {
  const subjects = new Set<string>();
  let matchedCount = 0;
  let mustDoCount = 0;
  let fiftyFiftyCount = 0;
  let bouncerCount = 0;

  for (const qId of quiz.question_ids) {
    const q = questionMap.get(qId);
    if (q) {
      matchedCount += 1;
      subjects.add(q.subject);
      if (q.selection_tier === 'MUST_DO') mustDoCount += 1;
      else if (q.selection_tier === 'FIFTY_FIFTY') fiftyFiftyCount += 1;
      else if (q.selection_tier === 'BOUNCER') bouncerCount += 1;
    }
  }

  const useRpcStats = Boolean(
    catalogStats &&
      (matchedCount === 0 || catalogStats.question_count >= matchedCount)
  );

  const questionCount =
    useRpcStats && catalogStats && catalogStats.question_count > 0
      ? catalogStats.question_count
      : quiz.question_ids.length;
  const marksPerQuestion = quiz.paper_type === 'CSAT' ? 2.5 : 2;

  const resolvedSubjects =
    useRpcStats && catalogStats && catalogStats.subjects.length > 0
      ? catalogStats.subjects
      : subjects.size > 0
        ? Array.from(subjects)
        : quiz.subject_filter
          ? [quiz.subject_filter]
          : [quiz.paper_type === 'CSAT' ? 'CSAT' : 'GS-1'];

  return {
    ...quiz,
    question_count: questionCount,
    subjects: resolvedSubjects,
    estimated_marks: questionCount * marksPerQuestion,
    must_do_count:
      useRpcStats && catalogStats ? catalogStats.must_do_count : mustDoCount,
    fifty_fifty_count:
      useRpcStats && catalogStats
        ? catalogStats.fifty_fifty_count
        : fiftyFiftyCount,
    bouncer_count:
      useRpcStats && catalogStats ? catalogStats.bouncer_count : bouncerCount,
  };
}

// ============================================================================
// Data Access Layer (Supabase-first with automatic Seed + LocalStorage fallback)
// ============================================================================

export async function getActiveProfile(): Promise<{
  profile: Profile;
  source: 'supabase' | 'local';
}> {
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        const { data, error } = await client
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (!error && data) {
          const hydrated = applySuperAdminOverride({
            ...(data as Profile),
            email: (data as Profile).email || user.email || '',
          });
          return { profile: hydrated, source: 'supabase' };
        }

        if (isSuperAdminEmail(user.email)) {
          return {
            profile: {
              id: user.id,
              email: user.email ?? '',
              full_name:
                (user.user_metadata?.full_name as string | undefined) ??
                'Founder',
              plan_tier: 'COMPLETE_PRO',
              is_pro: true,
              free_full_mocks_used: 0,
              free_mini_drills_used: 0,
              email_opt_in: true,
              created_at: user.created_at ?? new Date().toISOString(),
            },
            source: 'supabase',
          };
        }
      }
    } catch {
      // Fall through to local fallback
    }
  }

  const localProfile = readLocalJson<Profile>(
    STORAGE_KEYS.PROFILE,
    DEMO_LOCAL_PROFILE
  );
  return { profile: localProfile, source: 'local' };
}

export async function getQuizzesWithMeta(): Promise<{
  quizzes: QuizWithMeta[];
  questions: Question[];
  source: 'supabase' | 'local';
}> {
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const [quizRes, questionRes, statsRes] = await Promise.all([
        client
          .from('quizzes')
          .select('*')
          .order('created_at', { ascending: true }),
        client.from('questions').select('*'),
        Promise.resolve(client.rpc('get_quiz_catalog_stats')).catch(() => ({
          data: null,
          error: null,
        })),
      ]);

      if (!quizRes.error && quizRes.data && quizRes.data.length > 0) {
        const questions = (questionRes.data ?? []) as Question[];
        const questionMap = new Map(questions.map((q) => [q.id, q]));
        const statsMap = new Map<string, QuizCatalogStatsRow>();
        if (!statsRes.error && Array.isArray(statsRes.data)) {
          for (const row of statsRes.data as QuizCatalogStatsRow[]) {
            if (row && row.quiz_id) {
              statsMap.set(row.quiz_id, row);
            }
          }
        }

        const quizzes = (quizRes.data as Quiz[]).map((qz) =>
          enrichQuizWithMeta(qz, questionMap, statsMap.get(qz.id))
        );
        return { quizzes, questions, source: 'supabase' };
      }
    } catch {
      // Fall through to seed data
    }
  }

  const seedMap = new Map(SEED_QUESTIONS.map((q) => [q.id, q]));
  const quizzes = SEED_QUIZZES.map((qz) => enrichQuizWithMeta(qz, seedMap));
  return { quizzes, questions: SEED_QUESTIONS, source: 'local' };
}

export async function getQuizWithQuestions(quizId: string): Promise<{
  quiz: Quiz | null;
  questions: Question[];
  source: 'supabase' | 'local';
}> {
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const { data: quizData, error: quizError } = await client
        .from('quizzes')
        .select('*')
        .eq('id', quizId)
        .single();

      if (!quizError && quizData) {
        const quiz = quizData as Quiz;
        const { data: qData } = await client
          .from('questions')
          .select('*')
          .in('id', quiz.question_ids);

        const byId = new Map(((qData ?? []) as Question[]).map((q) => [q.id, q]));
        const ordered = quiz.question_ids
          .map((id) => byId.get(id))
          .filter((q): q is Question => Boolean(q));
        return { quiz, questions: ordered, source: 'supabase' };
      }
    } catch {
      // Fall through to seed data
    }
  }

  const customQuizzes = readLocalJson<Quiz[]>(STORAGE_KEYS.CUSTOM_QUIZZES, []);
  const quiz =
    SEED_QUIZZES.find((q) => q.id === quizId) ??
    customQuizzes.find((q) => q.id === quizId) ??
    null;
  if (!quiz) return { quiz: null, questions: [], source: 'local' };

  const seedMap = new Map(SEED_QUESTIONS.map((q) => [q.id, q]));
  const ordered = quiz.question_ids
    .map((id) => seedMap.get(id))
    .filter((q): q is Question => Boolean(q));

  return { quiz, questions: ordered, source: 'local' };
}

export async function getUserAttempts(): Promise<{
  attempts: Attempt[];
  source: 'supabase' | 'local';
}> {
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        const { data, error } = await client
          .from('attempts')
          .select('*')
          .eq('user_id', user.id)
          .order('started_at', { ascending: false });

        if (!error && data) {
          return { attempts: data as Attempt[], source: 'supabase' };
        }
      }
    } catch {
      // Fall through to localStorage
    }
  }

  const attempts = readLocalJson<Attempt[]>(STORAGE_KEYS.ATTEMPTS, []);
  return { attempts, source: 'local' };
}

export async function saveAttemptWithTelemetry(
  attempt: Attempt,
  telemetryRows: QuestionTelemetry[]
): Promise<{ savedTo: 'supabase' | 'local'; attemptId: string }> {
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        const payload: Attempt = { ...attempt, user_id: user.id };
        const { data: insertedAttempt, error: attemptErr } = await client
          .from('attempts')
          .upsert(payload)
          .select('id')
          .single();

        if (!attemptErr && insertedAttempt) {
          if (telemetryRows.length > 0) {
            await client.from('question_telemetry').upsert(
              telemetryRows.map((row) => ({
                ...row,
                attempt_id: insertedAttempt.id,
              }))
            );
          }
          return { savedTo: 'supabase', attemptId: insertedAttempt.id };
        }
      }
    } catch {
      // Fall through to localStorage persistence
    }
  }

  const existingAttempts = readLocalJson<Attempt[]>(STORAGE_KEYS.ATTEMPTS, []);
  const nextAttempts = [
    attempt,
    ...existingAttempts.filter((a) => a.id !== attempt.id),
  ];
  writeLocalJson(STORAGE_KEYS.ATTEMPTS, nextAttempts);

  const existingTelemetry = readLocalJson<Record<string, QuestionTelemetry[]>>(
    STORAGE_KEYS.TELEMETRY,
    {}
  );
  existingTelemetry[attempt.id] = telemetryRows;
  writeLocalJson(STORAGE_KEYS.TELEMETRY, existingTelemetry);

  return { savedTo: 'local', attemptId: attempt.id };
}

export async function getLatestWeeklyReport(): Promise<{
  report: WeeklyReport | null;
  source: 'supabase' | 'local';
}> {
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();
      if (user) {
        const { data, error } = await client
          .from('weekly_reports')
          .select('*')
          .eq('user_id', user.id)
          .order('week_start', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!error && data) {
          return { report: data as WeeklyReport, source: 'supabase' };
        }
      }
    } catch {
      // Fall through to local sample
    }
  }

  return { report: SAMPLE_WEEKLY_REPORT, source: 'local' };
}
