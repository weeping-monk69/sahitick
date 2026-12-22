import {
  DEMO_LOCAL_PROFILE,
  QUIZ_IDS,
  SEED_QUESTIONS,
  SEED_QUIZZES,
} from '@/data/seed_data';
import type { LiveQuestionTelemetry } from '@/hooks/useQuestionTelemetry';
import {
  analyzeAttemptDiagnostics,
  type DiagnosticTelemetryInput,
} from '@/lib/diagnosticEngine';
import {
  getActiveProfile,
  getSupabaseBrowserClient,
  incrementFreeTrialCounter,
} from '@/lib/supabaseClient';
import type {
  Attempt,
  PlanTier,
  Profile,
  Question,
  QuestionTelemetry,
  Quiz,
} from '@/types/diagnostic';

export const STORAGE_KEYS = {
  ATTEMPTS: 'upsc_diag_attempts_v1',
  TELEMETRY: 'upsc_diag_telemetry_v1',
  MISTAKE_REVISED: 'upsc_diag_mistake_revised_v1',
  CUSTOM_QUIZZES: 'upsc_diag_custom_quizzes_v1',
  PROFILE: 'upsc_diag_profile_v1',
} as const;

export const DEMO_ATTEMPT_ID = 'demo';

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

function generateUuid(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// ============================================================================
// Diagnostic Engine Wiring (`lib/diagnosticEngine.ts`)
// ============================================================================

export interface ComputedAttemptPayload {
  attempt: Attempt;
  telemetryRows: QuestionTelemetry[];
}

/**
 * Runs the pure deterministic `analyzeAttemptDiagnostics` engine over live quiz
 * telemetry and constructs canonical `Attempt` + `QuestionTelemetry[]` rows.
 */
export function computeAttemptDiagnostics(params: {
  attemptId?: string;
  userId: string;
  quiz: Quiz;
  questions: Question[];
  liveTelemetryList: DiagnosticTelemetryInput[];
  startedAt: string;
  submittedAt?: string;
}): ComputedAttemptPayload {
  const {
    userId,
    quiz,
    questions,
    liveTelemetryList,
    startedAt,
    submittedAt = new Date().toISOString(),
  } = params;
  const attemptId = params.attemptId ?? generateUuid();

  const engineOutput = analyzeAttemptDiagnostics({
    questions,
    telemetryList: liveTelemetryList,
    paperType: quiz.paper_type,
  });

  const telemetryRows: QuestionTelemetry[] = engineOutput.question_results.map(
    (res) => ({
      id: generateUuid(),
      attempt_id: attemptId,
      question_id: res.question.id,
      question_order: res.telemetry.question_order,
      time_spent_ms: res.telemetry.time_spent_ms,
      first_click_ms: res.telemetry.first_click_ms,
      statement_marks: res.telemetry.statement_marks,
      eliminated_options: res.telemetry.eliminated_options,
      option_switch_history: res.telemetry.option_switch_history,
      confidence_tag: res.telemetry.confidence_tag,
      selected_option: res.telemetry.selected_option,
      is_correct: res.is_correct,
      mistake_category: res.mistake_category,
      selection_verdict: res.selection_verdict,
    })
  );

  const attempt: Attempt = {
    id: attemptId,
    user_id: userId,
    quiz_id: quiz.id,
    started_at: startedAt,
    submitted_at: submittedAt,
    net_score: engineOutput.net_score,
    potential_score: engineOutput.potential_score,
    raw_correct: engineOutput.raw_correct,
    raw_wrong: engineOutput.raw_wrong,
    skipped_count: engineOutput.skipped_count,
    diagnostic_summary: engineOutput.summary,
  };

  return { attempt, telemetryRows };
}

// ============================================================================
// Repository Layer: Dual-Write (Supabase if configured + Always Mirror Local)
// ============================================================================

function mirrorToLocalStorage(
  attempt: Attempt,
  telemetryRows: QuestionTelemetry[]
): void {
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
}

export async function submitQuizAttempt(params: {
  quiz: Quiz;
  questions: Question[];
  liveTelemetryList: LiveQuestionTelemetry[];
  startedAt: string;
}): Promise<{
  attempt: Attempt;
  telemetryRows: QuestionTelemetry[];
  savedTo: 'supabase+local' | 'local';
}> {
  const { profile } = await getActiveProfile();
  const { attempt, telemetryRows } = computeAttemptDiagnostics({
    userId: profile.id,
    quiz: params.quiz,
    questions: params.questions,
    liveTelemetryList: params.liveTelemetryList,
    startedAt: params.startedAt,
  });

  // 1. Always mirror locally first for instant report rendering & offline resilience
  mirrorToLocalStorage(attempt, telemetryRows);

  // 1b. Increment free trial usage counter for FREE users completing a free mock/mini drill
  if (!profile.is_pro && params.quiz.is_free_trial) {
    await incrementFreeTrialCounter(profile, params.quiz.quiz_tier);
  }

  // 2. Write to Supabase if configured and an authenticated session is active
  const client = getSupabaseBrowserClient();
  if (client) {
    const {
      data: { user },
    } = await client.auth.getUser();

    if (user) {
      const isUuidQuiz =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          params.quiz.id
        );

      if (isUuidQuiz) {
        const supabaseAttempt: Attempt = { ...attempt, user_id: user.id };
        const { data: savedAttempt, error: attemptErr } = await client
          .from('attempts')
          .upsert(supabaseAttempt)
          .select('id')
          .single();

        if (attemptErr || !savedAttempt) {
          throw new Error(
            attemptErr?.message
              ? `Failed to save your attempt to SahiTick cloud: ${attemptErr.message}`
              : 'Failed to save your attempt to SahiTick cloud. Please retry.'
          );
        }

        if (telemetryRows.length > 0) {
          const rowsForDb = telemetryRows.map((row) => ({
            ...row,
            attempt_id: savedAttempt.id,
          }));
          const { error: telemetryErr } = await client
            .from('question_telemetry')
            .upsert(rowsForDb, { onConflict: 'attempt_id,question_id' });

          if (telemetryErr) {
            throw new Error(
              `Failed to save question telemetry: ${telemetryErr.message}`
            );
          }
        }

        const canonicalAttempt: Attempt = {
          ...supabaseAttempt,
          id: savedAttempt.id,
        };
        const canonicalTelemetry = telemetryRows.map((r) => ({
          ...r,
          attempt_id: savedAttempt.id,
        }));
        mirrorToLocalStorage(canonicalAttempt, canonicalTelemetry);

        return {
          attempt: canonicalAttempt,
          telemetryRows: canonicalTelemetry,
          savedTo: 'supabase+local',
        };
      }
    }
  }

  return {
    attempt,
    telemetryRows,
    savedTo: 'local',
  };
}

/**
 * Persists an inline Micro-Theme or Mapping practice session using the exact
 * 8-Factor Negative-Marking Diagnostic Engine and syncs wrong/guessed questions
 * automatically into Mistake Vault (Supabase + localStorage mirror).
 */
export async function submitInlinePracticeAttempt(params: {
  sessionTitle: string;
  sessionSource: 'MICRO_THEME' | 'MAPPING';
  microThemeId?: string | null;
  questions: Question[];
  liveTelemetryList: LiveQuestionTelemetry[];
  startedAt: string;
}): Promise<{
  attempt: Attempt;
  telemetryRows: QuestionTelemetry[];
  diagnostic: ReturnType<typeof analyzeAttemptDiagnostics>;
  savedTo: 'supabase+local' | 'local';
}> {
  const { profile } = await getActiveProfile();
  const attemptId = generateUuid();
  const submittedAt = new Date().toISOString();

  const diagnostic = analyzeAttemptDiagnostics({
    questions: params.questions,
    telemetryList: params.liveTelemetryList,
    paperType: 'GS_1',
  });

  const telemetryRows: QuestionTelemetry[] = diagnostic.question_results.map(
    (res) => ({
      id: generateUuid(),
      attempt_id: attemptId,
      question_id: res.question.id,
      question_order: res.telemetry.question_order,
      time_spent_ms: res.telemetry.time_spent_ms,
      first_click_ms: res.telemetry.first_click_ms,
      statement_marks: res.telemetry.statement_marks,
      eliminated_options: res.telemetry.eliminated_options,
      option_switch_history: res.telemetry.option_switch_history,
      confidence_tag: res.telemetry.confidence_tag,
      selected_option: res.telemetry.selected_option,
      is_correct: res.is_correct,
      mistake_category: res.mistake_category,
      selection_verdict: res.selection_verdict,
    })
  );

  const isUuid = (val: string | null | undefined): val is string =>
    Boolean(
      val &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          val
        )
    );

  const attempt: Attempt = {
    id: attemptId,
    user_id: profile.id,
    quiz_id: null,
    micro_theme_id: params.microThemeId ?? null,
    session_source: params.sessionSource,
    session_title: params.sessionTitle,
    started_at: params.startedAt,
    submitted_at: submittedAt,
    net_score: diagnostic.net_score,
    potential_score: diagnostic.potential_score,
    raw_correct: diagnostic.raw_correct,
    raw_wrong: diagnostic.raw_wrong,
    skipped_count: diagnostic.skipped_count,
    diagnostic_summary: diagnostic.summary,
  };

  // 1. Always mirror locally for instant Mistake Vault & personal mastery sync
  mirrorToLocalStorage(attempt, telemetryRows);

  // 2. Persist to Supabase when signed in and questions are DB-backed UUIDs
  const client = getSupabaseBrowserClient();
  const allUuidQuestions =
    params.questions.length > 0 &&
    params.questions.every((q) => isUuid(q.id));

  if (client && allUuidQuestions) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        const dbAttempt = {
          id: attempt.id,
          user_id: user.id,
          quiz_id: null,
          micro_theme_id: isUuid(params.microThemeId)
            ? params.microThemeId
            : null,
          session_source: params.sessionSource,
          session_title: params.sessionTitle,
          started_at: attempt.started_at,
          submitted_at: attempt.submitted_at,
          net_score: attempt.net_score,
          potential_score: attempt.potential_score,
          raw_correct: attempt.raw_correct,
          raw_wrong: attempt.raw_wrong,
          skipped_count: attempt.skipped_count,
          diagnostic_summary: attempt.diagnostic_summary,
        };

        const { data: savedAttempt, error: attemptErr } = await client
          .from('attempts')
          .upsert(dbAttempt)
          .select('id')
          .single();

        if (!attemptErr && savedAttempt) {
          if (telemetryRows.length > 0) {
            await client.from('question_telemetry').upsert(
              telemetryRows.map((row) => ({
                ...row,
                attempt_id: savedAttempt.id,
              })),
              { onConflict: 'attempt_id,question_id' }
            );
          }

          const canonicalAttempt: Attempt = {
            ...attempt,
            id: savedAttempt.id,
            user_id: user.id,
          };
          const canonicalTelemetry = telemetryRows.map((r) => ({
            ...r,
            attempt_id: savedAttempt.id,
          }));
          mirrorToLocalStorage(canonicalAttempt, canonicalTelemetry);

          return {
            attempt: canonicalAttempt,
            telemetryRows: canonicalTelemetry,
            diagnostic,
            savedTo: 'supabase+local',
          };
        }
      }
    } catch {
      // Keep local mirror gracefully without blocking the instant inline report
    }
  }

  return {
    attempt,
    telemetryRows,
    diagnostic,
    savedTo: 'local',
  };
}

// ============================================================================
// Deterministic Sample Demo Attempt (Powers `/report/demo` & Vault Preview)
// ============================================================================

export function buildDemoDiagnosticAttempt(): ComputedAttemptPayload {
  const quiz =
    SEED_QUIZZES.find((q) => q.id === QUIZ_IDS.FREE_DIAGNOSTIC_MOCK) ??
    SEED_QUIZZES[0];
  const qMap = new Map(SEED_QUESTIONS.map((q) => [q.id, q]));
  const questions = quiz.question_ids
    .map((id) => qMap.get(id))
    .filter((q): q is Question => Boolean(q));

  // Hand-crafted realistic aspirant clickstream demonstrating all engine triggers:
  // - High PYQ_15YR accuracy (4/5 = 80%) vs Low STATIC_AROUND_PYQ (0/2 = 0%) -> Rote PYQ alert
  // - SECOND_GUESSING_TRAP (Q3), KEYWORD_BLINDNESS (Q7), PAIR_COUNTING_ERROR (Q8),
  //   EGO_BOUNCER_TRAP (Q6), FIFTY_FIFTY_WIN (Q5) + FIFTY_FIFTY_CONVERSION_FAIL (Q10)
  const demoLiveTelemetry: DiagnosticTelemetryInput[] = [
    {
      // Q1: PYQ_POLITY_MINISTERS (MUST_DO, key B) -> Correct
      question_id: questions[0]?.id ?? '',
      question_order: 0,
      time_spent_ms: 42_000,
      first_click_ms: 14_000,
      statement_marks: { '1': 'FALSE', '2': 'TRUE' },
      eliminated_options: ['A', 'C'],
      option_switch_history: [{ from: null, to: 'B', at_ms: 36_000 }],
      confidence_tag: 'SURE',
      selected_option: 'B',
    },
    {
      // Q2: PYQ_POLITY_ANTIDEFECTION (MUST_DO, key B) -> Correct
      question_id: questions[1]?.id ?? '',
      question_order: 1,
      time_spent_ms: 48_000,
      first_click_ms: 19_000,
      statement_marks: { '1': 'FALSE', '2': 'TRUE' },
      eliminated_options: ['A', 'C'],
      option_switch_history: [{ from: null, to: 'B', at_ms: 43_000 }],
      confidence_tag: 'SURE',
      selected_option: 'B',
    },
    {
      // Q3: PYQ_ECONOMY_NEER_REER (FIFTY_FIFTY, key C) -> Switched C -> A at 68s (SECOND_GUESSING_TRAP)
      question_id: questions[2]?.id ?? '',
      question_order: 2,
      time_spent_ms: 74_000,
      first_click_ms: 21_000,
      statement_marks: { '1': 'TRUE', '2': 'FALSE', '3': 'TRUE' },
      eliminated_options: ['B', 'D'],
      option_switch_history: [
        { from: null, to: 'C', at_ms: 32_000 },
        { from: 'C', to: 'A', at_ms: 68_000 },
      ],
      confidence_tag: 'FIFTY_FIFTY',
      selected_option: 'A',
    },
    {
      // Q4: PYQ_ECONOMY_TBILLS_GSEC (MUST_DO, key C) -> Correct
      question_id: questions[3]?.id ?? '',
      question_order: 3,
      time_spent_ms: 51_000,
      first_click_ms: 16_000,
      statement_marks: { '1': 'TRUE', '2': 'FALSE', '3': 'TRUE' },
      eliminated_options: ['A', 'B'],
      option_switch_history: [{ from: null, to: 'C', at_ms: 47_000 }],
      confidence_tag: 'SURE',
      selected_option: 'C',
    },
    {
      // Q5: PYQ_ENV_ELEPHANTS (FIFTY_FIFTY, key A) -> 50-50 WIN!
      question_id: questions[4]?.id ?? '',
      question_order: 4,
      time_spent_ms: 64_000,
      first_click_ms: 22_000,
      statement_marks: { '1': 'TRUE', '2': 'TRUE', '3': 'FALSE', '4': 'FALSE' },
      eliminated_options: ['C', 'D'],
      option_switch_history: [{ from: null, to: 'A', at_ms: 59_000 }],
      confidence_tag: 'FIFTY_FIFTY',
      selected_option: 'A',
    },
    {
      // Q6: PYQ_HISTORY_MITAKSHARA (BOUNCER, key B) -> 0 eliminations & wrong = EGO_BOUNCER_TRAP + BLIND_GUESS_PENALTY
      question_id: questions[5]?.id ?? '',
      question_order: 5,
      time_spent_ms: 34_000,
      first_click_ms: 28_000,
      statement_marks: {},
      eliminated_options: [],
      option_switch_history: [{ from: null, to: 'C', at_ms: 31_000 }],
      confidence_tag: 'GUESS',
      selected_option: 'C',
    },
    {
      // Q7: AROUND_POLITY_MINISTERS (STATIC_AROUND_PYQ, FIFTY_FIFTY, key B) -> Rushed <18s with trap_keywords = KEYWORD_BLINDNESS
      question_id: questions[6]?.id ?? '',
      question_order: 6,
      time_spent_ms: 14_200,
      first_click_ms: 9_000,
      statement_marks: { '1': 'TRUE' },
      eliminated_options: ['D'],
      option_switch_history: [{ from: null, to: 'C', at_ms: 13_000 }],
      confidence_tag: 'SURE',
      selected_option: 'C',
    },
    {
      // Q8: AROUND_ECONOMY_NEER_REER (STATIC_AROUND_PYQ, MUST_DO, key B) -> Marks contradict selected option = PAIR_COUNTING_ERROR + CUTOFF_LEAK_MISS
      question_id: questions[7]?.id ?? '',
      question_order: 7,
      time_spent_ms: 46_000,
      first_click_ms: 18_000,
      statement_marks: { '1': 'FALSE', '2': 'TRUE', '3': 'TRUE' },
      eliminated_options: ['D'],
      option_switch_history: [{ from: null, to: 'A', at_ms: 42_000 }],
      confidence_tag: 'SURE',
      selected_option: 'A',
    },
    {
      // Q9: CA_POLITY_FINANCE_COMM (WEEKLY_CA, MUST_DO, key B) -> Correct
      question_id: questions[8]?.id ?? '',
      question_order: 8,
      time_spent_ms: 39_000,
      first_click_ms: 15_000,
      statement_marks: { '1': 'TRUE', '2': 'FALSE', '3': 'TRUE' },
      eliminated_options: ['A', 'D'],
      option_switch_history: [{ from: null, to: 'B', at_ms: 35_000 }],
      confidence_tag: 'SURE',
      selected_option: 'B',
    },
    {
      // Q10: CA_ECONOMY_SDF_MPC (WEEKLY_CA, FIFTY_FIFTY, key B) -> Eliminated 2 & wrong = FIFTY_FIFTY_CONVERSION_FAIL
      question_id: questions[9]?.id ?? '',
      question_order: 9,
      time_spent_ms: 52_000,
      first_click_ms: 21_000,
      statement_marks: { '1': 'TRUE', '2': 'UNSURE' },
      eliminated_options: ['C', 'D'],
      option_switch_history: [{ from: null, to: 'A', at_ms: 49_000 }],
      confidence_tag: 'FIFTY_FIFTY',
      selected_option: 'A',
    },
  ];

  return computeAttemptDiagnostics({
    attemptId: DEMO_ATTEMPT_ID,
    userId: DEMO_LOCAL_PROFILE.id,
    quiz,
    questions,
    liveTelemetryList: demoLiveTelemetry,
    startedAt: '2026-12-14T08:15:00.000Z',
    submittedAt: '2026-12-14T08:22:30.000Z',
  });
}

export async function getAttemptWithTelemetry(attemptId: string): Promise<{
  attempt: Attempt | null;
  telemetry: QuestionTelemetry[];
  source: 'supabase' | 'local' | 'demo' | null;
}> {
  if (attemptId === DEMO_ATTEMPT_ID) {
    const demo = buildDemoDiagnosticAttempt();
    return {
      attempt: demo.attempt,
      telemetry: demo.telemetryRows,
      source: 'demo',
    };
  }

  // When authenticated with Supabase, check Supabase first (prevents cross-account localStorage bleed)
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        const [attemptRes, telemetryRes] = await Promise.all([
          client
            .from('attempts')
            .select('*')
            .eq('id', attemptId)
            .eq('user_id', user.id)
            .maybeSingle(),
          client
            .from('question_telemetry')
            .select('*')
            .eq('attempt_id', attemptId)
            .order('question_order', { ascending: true }),
        ]);

        if (!attemptRes.error && attemptRes.data) {
          return {
            attempt: attemptRes.data as Attempt,
            telemetry: (telemetryRes.data ?? []) as QuestionTelemetry[],
            source: 'supabase',
          };
        }

        // Only allow local mirror fallback if it explicitly belongs to this authenticated user
        const localAttemptsForUser = readLocalJson<Attempt[]>(
          STORAGE_KEYS.ATTEMPTS,
          []
        );
        const ownLocalAttempt =
          localAttemptsForUser.find(
            (a) => a.id === attemptId && a.user_id === user.id
          ) ?? null;
        if (ownLocalAttempt) {
          const localTelemetryMap = readLocalJson<
            Record<string, QuestionTelemetry[]>
          >(STORAGE_KEYS.TELEMETRY, {});
          return {
            attempt: ownLocalAttempt,
            telemetry: localTelemetryMap[attemptId] ?? [],
            source: 'local',
          };
        }

        return { attempt: null, telemetry: [], source: null };
      }
    } catch {
      // Fall through to local mirror when offline
    }
  }

  // Signed-out / local demo mode: read from localStorage
  const localAttempts = readLocalJson<Attempt[]>(STORAGE_KEYS.ATTEMPTS, []);
  const localAttempt = localAttempts.find((a) => a.id === attemptId) ?? null;
  if (localAttempt) {
    const localTelemetryMap = readLocalJson<
      Record<string, QuestionTelemetry[]>
    >(STORAGE_KEYS.TELEMETRY, {});
    return {
      attempt: localAttempt,
      telemetry: localTelemetryMap[attemptId] ?? [],
      source: 'local',
    };
  }

  return { attempt: null, telemetry: [], source: null };
}

/**
 * Loads all persisted attempts and their telemetry rows (for Mistake Vault).
 * Strict isolation: when authenticated with Supabase, NEVER merges anonymous or
 * cross-account `localStorage` attempts into Mistake Vault.
 */
export async function getAllAttemptsWithTelemetry(): Promise<{
  attempts: Attempt[];
  telemetryByAttemptId: Record<string, QuestionTelemetry[]>;
  source: 'supabase' | 'local';
}> {
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        const { data: dbAttempts, error } = await client
          .from('attempts')
          .select('*')
          .eq('user_id', user.id)
          .order('started_at', { ascending: false });

        if (!error && dbAttempts) {
          if (dbAttempts.length === 0) {
            return {
              attempts: [],
              telemetryByAttemptId: {},
              source: 'supabase',
            };
          }

          const attemptIds = dbAttempts.map((a) => a.id as string);
          const { data: dbTelemetry } = await client
            .from('question_telemetry')
            .select('*')
            .in('attempt_id', attemptIds)
            .order('question_order', { ascending: true });

          const dbTelemetryByAttemptId: Record<string, QuestionTelemetry[]> =
            {};
          for (const row of (dbTelemetry ?? []) as QuestionTelemetry[]) {
            if (!dbTelemetryByAttemptId[row.attempt_id]) {
              dbTelemetryByAttemptId[row.attempt_id] = [];
            }
            dbTelemetryByAttemptId[row.attempt_id].push(row);
          }

          return {
            attempts: (dbAttempts as Attempt[]).sort((a, b) =>
              (b.submitted_at ?? b.started_at).localeCompare(
                a.submitted_at ?? a.started_at
              )
            ),
            telemetryByAttemptId: dbTelemetryByAttemptId,
            source: 'supabase',
          };
        }
      }
    } catch {
      // Fall through only on network failure
    }
  }

  const localAttempts = readLocalJson<Attempt[]>(STORAGE_KEYS.ATTEMPTS, []);
  const localTelemetry = readLocalJson<Record<string, QuestionTelemetry[]>>(
    STORAGE_KEYS.TELEMETRY,
    {}
  );

  return {
    attempts: localAttempts,
    telemetryByAttemptId: localTelemetry,
    source: 'local',
  };
}

// ============================================================================
// Mistake Vault Revision State Persistence (Supabase `mistake_revisions` + Local Demo Fallback)
// ============================================================================

export function getMistakeRevisionMap(): Record<string, string> {
  return readLocalJson<Record<string, string>>(STORAGE_KEYS.MISTAKE_REVISED, {});
}

export async function loadMistakeRevisionMap(): Promise<{
  revisionMap: Record<string, string>;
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
          .from('mistake_revisions')
          .select('question_id, revised_at')
          .eq('user_id', user.id);

        if (!error && Array.isArray(data)) {
          const map: Record<string, string> = {};
          for (const row of data as Array<{
            question_id: string;
            revised_at: string;
          }>) {
            if (row.question_id) {
              map[row.question_id] = row.revised_at;
            }
          }
          return { revisionMap: map, source: 'supabase' };
        }

        // Authenticated user, even if table migration hasn't run yet: do not bleed cross-account localStorage
        return { revisionMap: {}, source: 'supabase' };
      }
    } catch {
      // Offline fallback
    }
  }

  return { revisionMap: getMistakeRevisionMap(), source: 'local' };
}

export function toggleMistakeRevised(questionId: string): Record<string, string> {
  const current = getMistakeRevisionMap();
  const next = { ...current };
  if (next[questionId]) {
    delete next[questionId];
  } else {
    next[questionId] = new Date().toISOString();
  }
  writeLocalJson(STORAGE_KEYS.MISTAKE_REVISED, next);
  return next;
}

export async function toggleMistakeRevisedPersisted(
  questionId: string,
  currentMap: Record<string, string>
): Promise<Record<string, string>> {
  const wasRevised = Boolean(currentMap[questionId]);
  const nowIso = new Date().toISOString();
  const next = { ...currentMap };
  if (wasRevised) {
    delete next[questionId];
  } else {
    next[questionId] = nowIso;
  }

  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        if (wasRevised) {
          await client
            .from('mistake_revisions')
            .delete()
            .eq('user_id', user.id)
            .eq('question_id', questionId);
        } else {
          await client.from('mistake_revisions').upsert(
            {
              user_id: user.id,
              question_id: questionId,
              revised_at: nowIso,
            },
            { onConflict: 'user_id,question_id' }
          );
        }
        return next;
      }
    } catch {
      // Return optimistic state safely
      return next;
    }
  }

  writeLocalJson(STORAGE_KEYS.MISTAKE_REVISED, next);
  return next;
}

// ============================================================================
// Custom "Fix My Leaks" Adaptive Quiz Persistence
// ============================================================================

export function getLocalCustomQuizzes(): Quiz[] {
  return readLocalJson<Quiz[]>(STORAGE_KEYS.CUSTOM_QUIZZES, []);
}

export function createFixMyLeaksQuiz(params: {
  sourceAttemptId: string;
  wrongQuestionIds: string[];
  allQuestions: Question[];
  targetCount?: number;
}): Quiz {
  const { sourceAttemptId, wrongQuestionIds, allQuestions, targetCount = 15 } =
    params;
  const qById = new Map(allQuestions.map((q) => [q.id, q]));

  const pickedIds: string[] = [];
  const pickedSet = new Set<string>();

  const pushUnique = (id: string) => {
    if (pickedSet.has(id) || !qById.has(id) || pickedIds.length >= targetCount) {
      return;
    }
    pickedSet.add(id);
    pickedIds.push(id);
  };

  // 1. Directly leaked wrong questions first
  for (const id of wrongQuestionIds) {
    pushUnique(id);
  }

  // 2. Surrounding satellite / parent PYQ questions sharing concept_cluster or parent_pyq_id
  const leakedQuestions = wrongQuestionIds
    .map((id) => qById.get(id))
    .filter((q): q is Question => Boolean(q));
  const leakedSubjects = new Set(leakedQuestions.map((q) => q.subject));
  const leakedClusters = new Set(leakedQuestions.map((q) => q.concept_cluster));

  for (const q of allQuestions) {
    if (
      (q.parent_pyq_id && pickedSet.has(q.parent_pyq_id)) ||
      leakedClusters.has(q.concept_cluster)
    ) {
      pushUnique(q.id);
    }
  }

  // 3. Same-subject questions to reach up to 15 questions
  for (const q of allQuestions) {
    if (leakedSubjects.has(q.subject)) {
      pushUnique(q.id);
    }
  }

  // 4. Fill remaining slots up to targetCount from available pool
  for (const q of allQuestions) {
    pushUnique(q.id);
  }

  const quizId = `fix-leaks-${sourceAttemptId.slice(0, 8)}-${Date.now().toString(36)}`;
  const quiz: Quiz = {
    id: quizId,
    title: `Fix My Leaks Corrective Drill (${pickedIds.length} Qs)`,
    description:
      'Auto-assembled corrective drill prioritizing your wrong answers, missed Must-Dos, and surrounding Around-PYQ satellite concepts.',
    quiz_tier: 'FIX_MY_LEAKS',
    paper_type: 'GS_1',
    subject_filter:
      leakedSubjects.size > 0 ? Array.from(leakedSubjects).join(', ') : 'GS-1',
    module_filter: 'Targeted Behavioral Remediation',
    duration_seconds: pickedIds.length * 75,
    is_free_trial: false,
    question_ids: pickedIds,
    created_at: new Date().toISOString(),
  };

  const existing = getLocalCustomQuizzes();
  writeLocalJson(STORAGE_KEYS.CUSTOM_QUIZZES, [
    quiz,
    ...existing.filter((q) => q.id !== quiz.id).slice(0, 14),
  ]);

  return quiz;
}

/**
 * Local-preview helper to toggle DEMO_LOCAL_PROFILE between FREE and PRO
 * when running without Supabase credentials. Never bypasses server RLS when
 * Supabase is connected.
 */
export function updateLocalDemoProfileTier(planTier: PlanTier): Profile {
  const current = readLocalJson<Profile>(
    STORAGE_KEYS.PROFILE,
    DEMO_LOCAL_PROFILE
  );
  const updated: Profile = {
    ...current,
    plan_tier: planTier,
    is_pro: planTier !== 'FREE',
  };
  writeLocalJson(STORAGE_KEYS.PROFILE, updated);
  return updated;
}

/**
 * Inspects local attempt history to craft a high-converting personalized
 * paywall hook whenever the user has completed a diagnostic test.
 */
export function getPersonalizedLeakHook(): {
  hook: string | null;
  recoverableMarks: number | null;
} {
  const attempts = readLocalJson<Attempt[]>(STORAGE_KEYS.ATTEMPTS, []);
  if (attempts.length === 0) {
    return { hook: null, recoverableMarks: null };
  }

  for (const att of attempts) {
    const net = att.net_score;
    const pot = att.potential_score;
    if (typeof net === 'number' && typeof pot === 'number') {
      const gap = Number(Math.max(0, pot - net).toFixed(1));
      if (gap > 0) {
        return {
          recoverableMarks: gap,
          hook: `You left +${gap.toFixed(1)} marks on the table in your free diagnostic test. Fix those exact leaks before Prelims.`,
        };
      }
    }
  }

  return { hook: null, recoverableMarks: null };
}
