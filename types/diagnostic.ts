// ============================================================================
// UPSC Prelims Behavioral & Elimination Diagnostic Platform
// Domain Types & Database Row Interfaces
// ============================================================================

export type Language = 'en' | 'hi';

export type PlanTier = 'FREE' | 'GS_PRO' | 'COMPLETE_PRO';

export type PaperType = 'GS_1' | 'CSAT';

export type QuestionSourceType =
  | 'PYQ_15YR'
  | 'STATIC_AROUND_PYQ'
  | 'WEEKLY_CA'
  | 'REF_STYLE_ONLY';

export type ExamSource =
  | 'CSE'
  | 'CDS'
  | 'CAPF'
  | 'NDA'
  | 'EPFO'
  | 'GENERATED';

export type CsatCategory = 'READING_COMP' | 'QUANT' | 'REASONING';

export type SelectionTier = 'MUST_DO' | 'FIFTY_FIFTY' | 'BOUNCER';

export type QuizTier =
  | 'PYQ_ARCHIVE'
  | 'MINI_DRILL'
  | 'MODULE_TEST'
  | 'FULL_MOCK'
  | 'WEEKLY_CA'
  | 'FIX_MY_LEAKS';

export type ConfidenceTag = 'SURE' | 'FIFTY_FIFTY' | 'GUESS';

export type RoundTag = 1 | 2 | 3 | null;

export type PaymentStatus = 'CREATED' | 'PAID' | 'FAILED';

export type OptionKey = 'A' | 'B' | 'C' | 'D';

export type StatementMarkValue = 'TRUE' | 'FALSE' | 'UNSURE';

/**
 * 8-Factor UPSC Prelims Behavioral Mistake Taxonomy (Strict Priority Order 1 -> 8)
 */
export type MistakeCategory =
  | 'SECOND_GUESSING_TRAP'
  | 'KEYWORD_BLINDNESS'
  | 'PAIR_COUNTING_ERROR'
  | 'FIFTY_FIFTY_CONVERSION_FAIL'
  | 'TIME_SINKHOLE'
  | 'LATE_TEST_FATIGUE'
  | 'BLIND_GUESS_PENALTY'
  | 'CONCEPTUAL_GAP';

export type SelectionVerdict =
  | 'EGO_BOUNCER_TRAP'
  | 'SMART_BOUNCER_SKIP'
  | 'SLOW_BOUNCER_SKIP'
  | 'CUTOFF_LEAK_MISS'
  | 'FIFTY_FIFTY_WIN'
  | 'FIFTY_FIFTY_LOSS'
  | 'OPTIMAL_HIT'
  | 'SMART_SKIP'
  | 'BOUNCER_LOSS';

// ============================================================================
// Structured JSONB Payload Types
// ============================================================================

export interface QuestionStatement {
  id: string; // e.g., "1", "2", "3"
  text: string;
  is_correct?: boolean;
}

export interface QuestionOption {
  key: OptionKey;
  text: string;
}

export interface OptionSwitchEvent {
  from: OptionKey | null;
  to: OptionKey | null;
  at_ms: number;
}

export type FiftyFiftyVerdict =
  | 'KEEP_TAKING_RISKS'
  | 'TIGHTEN_ELIMINATION'
  | 'NO_DATA';

export interface FiftyFiftyRoiMetrics {
  attempted: number;
  correct: number;
  wrong: number;
  accuracy_pct: number;
  fifty_fifty_strike_rate: number;
  net_marks: number; // (+2.0 * wins) - (0.66 * losses)
  fifty_fifty_net_roi: number;
  verdict: FiftyFiftyVerdict;
}

export interface SelectionDisciplineMetrics {
  must_do_total: number;
  must_do_correct: number;
  must_do_missed: number; // CUTOFF_LEAK_MISS
  bouncer_total: number;
  bouncer_skipped: number;
  smart_bouncer_skips: number; // SMART_BOUNCER_SKIP (< 25,000ms)
  slow_bouncer_skips: number; // SLOW_BOUNCER_SKIP (>= 25,000ms)
  bouncer_attempted_wrong: number;
  ego_bouncer_traps: number; // EGO_BOUNCER_TRAP (0 eliminations & wrong)
  marks_leaked_on_bouncers: number;
}

export interface MarksLostAudit {
  knowledge_gaps_count: number;
  knowledge_gaps_marks: number;
  silly_rushed_count: number;
  silly_rushed_marks: number;
  ego_bouncer_count: number;
  ego_bouncer_marks: number;
  total_negative_marks_lost: number;
  recoverable_marks_gap: number;
  recoverable_breakdown: {
    ego_bouncer_traps: number;
    keyword_blindness: number;
    second_guessing_trap: number;
  };
}

export interface BucketPerformanceMetrics {
  source_type: Extract<
    QuestionSourceType,
    'PYQ_15YR' | 'STATIC_AROUND_PYQ' | 'WEEKLY_CA'
  >;
  label: string;
  total: number;
  attempted: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracy_pct: number;
  net_score: number;
  max_score: number;
}

export interface ThreeBucketPerformance {
  PYQ_15YR: BucketPerformanceMetrics;
  STATIC_AROUND_PYQ: BucketPerformanceMetrics;
  WEEKLY_CA: BucketPerformanceMetrics;
  pyq_memorization_warning: boolean;
  pyq_memorization_message: string | null;
}

export interface SubjectModuleMetrics {
  subject: string;
  module_name: string;
  total: number;
  attempted: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracy_pct: number;
  net_score: number;
  avg_time_ms: number;
  dominant_mistake: MistakeCategory | null;
}

export interface DiagnosticSummary {
  fifty_fifty_roi: FiftyFiftyRoiMetrics;
  selection_discipline: SelectionDisciplineMetrics;
  overthinking_switches: {
    right_to_wrong: number;
    wrong_to_right: number;
    net_switch_impact_marks: number;
  };
  mistake_breakdown: Partial<Record<MistakeCategory, number>>;
  marks_lost_audit: MarksLostAudit;
  bucket_performance: ThreeBucketPerformance;
  subject_module_breakdown: SubjectModuleMetrics[];
  dominant_mistake_category: MistakeCategory | null;
  avg_time_per_question_ms: number;
  first_half_avg_time_ms: number;
  top_leak_topics: string[];
  max_score: number;
}

export interface WeeklySummaryMetrics {
  attempts_completed: number;
  questions_analyzed: number;
  avg_net_score: number;
  avg_potential_score: number;
  fifty_fifty_net_roi_marks: number;
  bouncer_trap_rate_pct: number;
  right_to_wrong_switches: number;
  dominant_mistake_category: MistakeCategory;
  weakest_concept_clusters: string[];
  /** Full week-over-week analysis (present on reports generated by the weekly analyzer). */
  analysis?: WeeklyAnalysis;
}

export type WeeklyRootCauseCode =
  | 'PYQ_MEMORIZATION_TRAP'
  | 'SPEED_BLINDNESS'
  | 'BOUNCER_BLEED'
  | 'SECOND_GUESS_LEAK'
  | 'UNREVISED_CLUSTERS'
  | 'LOW_VOLUME'
  | 'CONCEPT_GAPS';

export interface WeeklyWindowMetrics {
  attempts: number;
  questions_practiced: number;
  attempted: number;
  correct: number;
  wrong: number;
  accuracy_pct: number;
  net_score: number;
  fifty_fifty_wins: number;
  fifty_fifty_losses: number;
  fifty_fifty_strike_rate: number;
  bouncer_trap_count: number;
  bouncer_trap_marks_lost: number;
  avg_reading_time_sec: number;
  keyword_blindness_errors: number;
  second_guessing_errors: number;
  pyq_accuracy_pct: number | null;
  pyq_attempted: number;
  static_around_accuracy_pct: number | null;
  static_around_attempted: number;
  potential_score?: number;
  bouncer_trap_rate_pct?: number;
  dominant_mistake_category?: MistakeCategory;
}

export interface WeeklyClusterLeak {
  concept_cluster: string;
  subject: string;
  wrong: number;
  attempted: number;
  accuracy_pct: number;
  revised: boolean;
}

export interface WeeklyRootCause {
  code: WeeklyRootCauseCode;
  title: string;
  message: string;
  evidence: string;
}

export interface WeeklyWin {
  habit: string;
  title: string;
  message: string;
}

export interface WeeklyAutopsyLeak {
  micro_theme_slug: string;
  micro_theme_name: string;
  subject_name: string;
  wrong_count: number;
  attempted_count: number;
  negative_marks_lost: number;
  recoverable_swing_marks: number;
  explore_url: string;
}

export interface WeeklySundayAutopsy {
  attempt_id: string;
  attempt_title: string;
  submitted_at: string;
  is_sunday_mock: boolean;
  total_questions: number;
  net_score: number | null;
  top3_negative_marks_lost: number;
  leaks: WeeklyAutopsyLeak[];
}

export interface WeeklyDecayRadarItem {
  micro_theme_slug: string;
  micro_theme_name: string;
  subject_name: string;
  freshness: 'AMBER' | 'RED';
  days_since_revised: number;
  overdue_days: number;
  status_label: string;
  explore_url: string;
}

export interface WeeklyRevisionDigest {
  due_now_count: number;
  upcoming_7d_count: number;
  fresh_green_count: number;
  fading_amber_count: number;
  decaying_red_count: number;
  upcoming_items: Array<{
    micro_theme_slug: string;
    micro_theme_name: string;
    subject_name: string;
    next_interval_label: string;
    trigger_label: string;
    is_due_now: boolean;
  }>;
}

export interface WeeklyAnalysis {
  week_start: string;
  week_end: string;
  current: WeeklyWindowMetrics;
  previous: WeeklyWindowMetrics;
  deltas: {
    net_score: number;
    accuracy_pct: number;
    fifty_fifty_strike_rate: number;
    bouncer_trap_count: number;
    avg_reading_time_sec: number;
  };
  has_previous_data: boolean;
  trend: 'IMPROVING' | 'STAGNANT' | 'DECLINING';
  /** Habit the Fix-My-Leaks quiz should correct (root cause, else best-matching rule, else CONCEPT_GAPS). */
  habit_focus: WeeklyRootCauseCode;
  top_leaking_clusters: WeeklyClusterLeak[];
  root_cause: WeeklyRootCause | null;
  win: WeeklyWin | null;
  sunday_autopsy?: WeeklySundayAutopsy | null;
  decay_radar?: WeeklyDecayRadarItem[];
  revision_digest?: WeeklyRevisionDigest;
}

// ============================================================================
// Database Table Interfaces (mirroring supabase/schema.sql)
// ============================================================================

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  plan_tier: PlanTier;
  is_pro: boolean;
  free_full_mocks_used: number;
  free_mini_drills_used: number;
  email_opt_in: boolean;
  preferred_language?: Language;
  created_at: string;
}

export interface Question {
  id: string;
  slug?: string | null;
  paper_type: PaperType;
  source_type: QuestionSourceType;
  practice_source?: 'PYQ' | 'MOCK';
  exam_source: ExamSource;
  parent_pyq_id: string | null;
  year: number | null;
  exam_year?: number | null;
  question_number?: number | null;
  official_key_status?: 'OFFICIAL' | 'DROPPED' | 'PROVISIONAL';
  signal_tags?: string[] | null;
  subject: string;
  subject_id?: string | null;
  theme_id?: string | null;
  micro_theme_id?: string | null;
  question_format?:
    | 'standard'
    | 'how_many_pairs'
    | 'statement_assertion'
    | 'chronology_order'
    | 'mapping';
  map_location_id?: string | null;
  module_name: string;
  topic: string;
  concept_cluster: string;
  peripheral_angles: string[];
  csat_category: CsatCategory | null;
  question_text: string;
  question_text_hi?: string | null;
  statements: QuestionStatement[];
  statements_hi?: QuestionStatement[] | null;
  options: QuestionOption[];
  options_hi?: QuestionOption[] | null;
  correct_option: OptionKey;
  explanation: string;
  explanation_hi?: string | null;
  step_by_step_logic?: string[] | null;
  step_by_step_logic_hi?: string[] | null;
  selection_tier: SelectionTier;
  trap_keywords: string[];
  trap_keywords_hi?: string[] | null;
  peer_accuracy: number;
  embedding?: number[] | null;
  created_at: string;
}

export interface Quiz {
  id: string;
  title: string;
  title_hi?: string | null;
  description: string;
  description_hi?: string | null;
  quiz_tier: QuizTier;
  paper_type: PaperType;
  subject_filter: string | null;
  module_filter: string | null;
  duration_seconds: number;
  is_free_trial: boolean;
  question_ids: string[];
  user_id?: string | null;
  release_date?: string | null;
  created_at: string;
}

export interface Attempt {
  id: string;
  user_id: string;
  quiz_id: string | null;
  micro_theme_id?: string | null;
  session_source?: 'QUIZ' | 'MICRO_THEME' | 'MAPPING';
  session_title?: string | null;
  started_at: string;
  submitted_at: string | null;
  net_score: number | null;
  potential_score: number | null;
  raw_correct: number;
  raw_wrong: number;
  skipped_count: number;
  diagnostic_summary: DiagnosticSummary | Record<string, never>;
}

export interface QuestionTelemetry {
  id: string;
  attempt_id: string;
  question_id: string;
  question_order: number;
  time_spent_ms: number;
  first_click_ms: number | null;
  statement_marks: Record<string, StatementMarkValue>;
  eliminated_options: OptionKey[];
  option_switch_history: OptionSwitchEvent[];
  confidence_tag: ConfidenceTag | null;
  selected_option: OptionKey | null;
  is_correct: boolean | null;
  mistake_category: MistakeCategory | null;
  selection_verdict: SelectionVerdict | null;
}

export interface Payment {
  id: string;
  user_id: string;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  plan_tier: Exclude<PlanTier, 'FREE'>;
  amount_paise: number;
  coupon_code: string | null;
  status: PaymentStatus;
  created_at: string;
}

export interface Coupon {
  code: string;
  discount_percent: number;
  max_uses: number;
  max_redemptions?: number | null;
  used_count: number;
  active: boolean;
  expires_at?: string | null;
  eligible_plans?: Array<Exclude<PlanTier, 'FREE'>> | null;
  description?: string | null;
}

export interface WeeklyReport {
  id: string;
  user_id: string;
  week_start: string;
  week_end: string;
  summary_metrics: WeeklySummaryMetrics;
  root_cause_diagnosis: string;
  recommended_quiz_id: string | null;
  email_sent_at: string | null;
}

// ============================================================================
// UI / App Helper Types
// ============================================================================

export type TestHubTabKey =
  | 'DIAGNOSTIC_MOCKS'
  | 'PYQ_ARCHIVE'
  | 'AROUND_PYQ_DRILLS'
  | 'MODULE_TESTS'
  | 'WEEKLY_CA';

export interface QuizCatalogStatsRow {
  quiz_id: string;
  question_count: number;
  must_do_count: number;
  fifty_fifty_count: number;
  bouncer_count: number;
  subjects: string[];
}

export interface MistakeRevision {
  user_id: string;
  question_id: string;
  revised_at: string;
}

export interface QuizWithMeta extends Quiz {
  question_count: number;
  subjects: string[];
  estimated_marks: number;
  must_do_count?: number;
  fifty_fifty_count?: number;
  bouncer_count?: number;
}
