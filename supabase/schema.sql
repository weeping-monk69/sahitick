-- ============================================================================
-- UPSC Prelims Behavioral & Elimination Diagnostic Platform
-- PostgreSQL / Supabase Schema with pgvector & Strict Row Level Security (RLS)
-- ============================================================================

-- 1. Extensions
create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- 2.1 User Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  plan_tier text not null default 'FREE'
    check (plan_tier in ('FREE', 'GS_PRO', 'COMPLETE_PRO')),
  is_pro boolean not null default false,
  free_full_mocks_used int not null default 0 check (free_full_mocks_used >= 0),
  free_mini_drills_used int not null default 0 check (free_mini_drills_used >= 0),
  email_opt_in boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2.2 Questions Bank (PYQs, Around-PYQ Static, Weekly CA, CSAT)
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  paper_type text not null default 'GS_1'
    check (paper_type in ('GS_1', 'CSAT')),
  source_type text not null
    check (source_type in ('PYQ_15YR', 'STATIC_AROUND_PYQ', 'WEEKLY_CA', 'REF_STYLE_ONLY')),
  exam_source text not null default 'GENERATED'
    check (exam_source in ('CSE', 'CDS', 'CAPF', 'NDA', 'EPFO', 'GENERATED')),
  parent_pyq_id uuid null references public.questions(id) on delete set null,
  year int null check (year is null or (year >= 1990 and year <= 2100)),
  subject text not null,
  module_name text not null,
  topic text not null,
  concept_cluster text not null,
  peripheral_angles text[] not null default '{}',
  csat_category text null
    check (csat_category is null or csat_category in ('READING_COMP', 'QUANT', 'REASONING')),
  question_text text not null,
  statements jsonb not null default '[]'::jsonb,
  options jsonb not null,
  correct_option text not null,
  explanation text not null,
  selection_tier text not null
    check (selection_tier in ('MUST_DO', 'FIFTY_FIFTY', 'BOUNCER')),
  trap_keywords text[] not null default '{}',
  peer_accuracy double precision not null default 0
    check (peer_accuracy >= 0 and peer_accuracy <= 100),
  embedding vector(1536),
  created_at timestamptz not null default now()
);

-- 2.3 Quizzes (Pre-assembled Mocks, PYQ Archives, Drills, Fix-My-Leaks)
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  quiz_tier text not null
    check (quiz_tier in ('PYQ_ARCHIVE', 'MINI_DRILL', 'MODULE_TEST', 'FULL_MOCK', 'WEEKLY_CA', 'FIX_MY_LEAKS')),
  paper_type text not null default 'GS_1'
    check (paper_type in ('GS_1', 'CSAT')),
  subject_filter text null,
  module_filter text null,
  duration_seconds int not null check (duration_seconds > 0),
  is_free_trial boolean not null default false,
  question_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 2.4 Attempts (Exam Sessions & Post-Mortem Diagnostic Summary)
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  quiz_id uuid not null references public.quizzes(id) on delete restrict,
  started_at timestamptz not null default now(),
  submitted_at timestamptz null,
  net_score double precision null,
  potential_score double precision null,
  raw_correct int not null default 0 check (raw_correct >= 0),
  raw_wrong int not null default 0 check (raw_wrong >= 0),
  skipped_count int not null default 0 check (skipped_count >= 0),
  diagnostic_summary jsonb not null default '{}'::jsonb
);

-- 2.5 Question Telemetry (Fine-grained Behavioral & Elimination Audit Trail)
create table if not exists public.question_telemetry (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  question_order int not null check (question_order >= 0),
  time_spent_ms int not null default 0 check (time_spent_ms >= 0),
  first_click_ms int null check (first_click_ms is null or first_click_ms >= 0),
  statement_marks jsonb not null default '{}'::jsonb,
  eliminated_options text[] not null default '{}',
  option_switch_history jsonb not null default '[]'::jsonb,
  confidence_tag text null
    check (confidence_tag is null or confidence_tag in ('SURE', 'FIFTY_FIFTY', 'GUESS')),
  selected_option text null,
  is_correct boolean null,
  mistake_category text null,
  selection_verdict text null,
  unique (attempt_id, question_id)
);

-- 2.6 Coupons (Discount Codes for Razorpay Checkout)
create table if not exists public.coupons (
  code text primary key,
  discount_percent int not null check (discount_percent between 1 and 100),
  max_uses int not null check (max_uses > 0),
  used_count int not null default 0 check (used_count >= 0),
  active boolean not null default true
);

-- 2.7 Payments (Razorpay Orders & Verification Ledger)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  razorpay_order_id text not null unique,
  razorpay_payment_id text null,
  plan_tier text not null check (plan_tier in ('GS_PRO', 'COMPLETE_PRO')),
  amount_paise int not null check (amount_paise >= 0),
  coupon_code text null references public.coupons(code) on delete set null,
  status text not null default 'CREATED'
    check (status in ('CREATED', 'PAID', 'FAILED')),
  created_at timestamptz not null default now()
);

-- 2.8 Weekly Reports (Sunday Root-Cause Coaching Digests)
create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  week_start date not null,
  week_end date not null,
  summary_metrics jsonb not null default '{}'::jsonb,
  root_cause_diagnosis text not null,
  recommended_quiz_id uuid null references public.quizzes(id) on delete set null,
  email_sent_at timestamptz null,
  constraint weekly_reports_date_range check (week_end >= week_start),
  unique (user_id, week_start, week_end)
);

-- ============================================================================
-- 3. INDEXES
-- ============================================================================

-- Profiles
create index if not exists idx_profiles_plan_tier on public.profiles (plan_tier);
create index if not exists idx_profiles_email_opt_in on public.profiles (email_opt_in) where email_opt_in = true;

-- Questions
create index if not exists idx_questions_paper_source on public.questions (paper_type, source_type);
create index if not exists idx_questions_subject_module on public.questions (subject, module_name);
create index if not exists idx_questions_concept_cluster on public.questions (concept_cluster);
create index if not exists idx_questions_parent_pyq on public.questions (parent_pyq_id) where parent_pyq_id is not null;
create index if not exists idx_questions_year on public.questions (year desc) where year is not null;
create index if not exists idx_questions_selection_tier on public.questions (selection_tier);
create index if not exists idx_questions_trap_keywords_gin on public.questions using gin (trap_keywords);
create index if not exists idx_questions_peripheral_angles_gin on public.questions using gin (peripheral_angles);

-- Vector similarity index (HNSW with cosine distance for semantic deduplication & PYQ clustering)
create index if not exists idx_questions_embedding_hnsw
  on public.questions
  using hnsw (embedding vector_cosine_ops);

-- Quizzes
create index if not exists idx_quizzes_tier_paper on public.quizzes (quiz_tier, paper_type);
create index if not exists idx_quizzes_is_free_trial on public.quizzes (is_free_trial);
create index if not exists idx_quizzes_question_ids_gin on public.quizzes using gin (question_ids);

-- Attempts
create index if not exists idx_attempts_user_started on public.attempts (user_id, started_at desc);
create index if not exists idx_attempts_quiz_id on public.attempts (quiz_id);
create index if not exists idx_attempts_submitted_at on public.attempts (submitted_at desc) where submitted_at is not null;

-- Question Telemetry
create index if not exists idx_telemetry_attempt_order on public.question_telemetry (attempt_id, question_order);
create index if not exists idx_telemetry_question_id on public.question_telemetry (question_id);
create index if not exists idx_telemetry_mistake_category on public.question_telemetry (mistake_category) where mistake_category is not null;
create index if not exists idx_telemetry_confidence_tag on public.question_telemetry (confidence_tag) where confidence_tag is not null;

-- Payments
create index if not exists idx_payments_user_created on public.payments (user_id, created_at desc);
create index if not exists idx_payments_status on public.payments (status);

-- Weekly Reports
create index if not exists idx_weekly_reports_user_week on public.weekly_reports (user_id, week_start desc);

-- ============================================================================
-- 4. AUTH TRIGGERS & ENTITLEMENT PROTECTION
-- ============================================================================

-- Automatically create a FREE profile when a new user registers via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, plan_tier, is_pro)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'FREE',
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Guard trigger preventing non-service-role clients from modifying plan_tier or is_pro
create or replace function public.guard_profile_entitlements()
returns trigger
language plpgsql
as $$
declare
  jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  if jwt_role <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    if new.is_pro is distinct from old.is_pro
       or new.plan_tier is distinct from old.plan_tier then
      raise exception 'Forbidden: plan_tier and is_pro can only be updated by service role.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_entitlements on public.profiles;
create trigger trg_guard_profile_entitlements
  before update on public.profiles
  for each row execute function public.guard_profile_entitlements();

-- Column-level safeguard: authenticated clients cannot update protected billing fields
revoke update (is_pro, plan_tier) on public.profiles from authenticated, anon;

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.questions enable row level security;
alter table public.quizzes enable row level security;
alter table public.attempts enable row level security;
alter table public.question_telemetry enable row level security;
alter table public.payments enable row level security;
alter table public.coupons enable row level security;
alter table public.weekly_reports enable row level security;

-- 5.1 profiles policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_update_own_safe_fields" on public.profiles;
create policy "profiles_update_own_safe_fields"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and is_pro = (select p.is_pro from public.profiles p where p.id = auth.uid())
    and plan_tier = (select p.plan_tier from public.profiles p where p.id = auth.uid())
  );

-- 5.2 quizzes policies (public catalog read; service_role writes only)
drop policy if exists "quizzes_select_all" on public.quizzes;
create policy "quizzes_select_all"
  on public.quizzes
  for select
  to anon, authenticated
  using (true);

-- 5.3 questions policies
-- Free-trial questions are readable by anyone; paid questions require matching Pro entitlement
drop policy if exists "questions_select_entitled" on public.questions;
create policy "questions_select_entitled"
  on public.questions
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.quizzes qz
      where qz.is_free_trial = true
        and public.questions.id = any(qz.question_ids)
    )
    or exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.is_pro = true
        and (
          p.plan_tier = 'COMPLETE_PRO'
          or (p.plan_tier = 'GS_PRO' and public.questions.paper_type = 'GS_1')
        )
    )
  );

-- 5.4 attempts policies (strictly user-owned)
drop policy if exists "attempts_select_own" on public.attempts;
create policy "attempts_select_own"
  on public.attempts
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "attempts_insert_own" on public.attempts;
create policy "attempts_insert_own"
  on public.attempts
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "attempts_update_own" on public.attempts;
create policy "attempts_update_own"
  on public.attempts
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5.5 question_telemetry policies (scoped via parent attempt ownership)
drop policy if exists "telemetry_select_own" on public.question_telemetry;
create policy "telemetry_select_own"
  on public.question_telemetry
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.attempts a
      where a.id = public.question_telemetry.attempt_id
        and a.user_id = auth.uid()
    )
  );

drop policy if exists "telemetry_insert_own" on public.question_telemetry;
create policy "telemetry_insert_own"
  on public.question_telemetry
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.attempts a
      where a.id = public.question_telemetry.attempt_id
        and a.user_id = auth.uid()
    )
  );

drop policy if exists "telemetry_update_own" on public.question_telemetry;
create policy "telemetry_update_own"
  on public.question_telemetry
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.attempts a
      where a.id = public.question_telemetry.attempt_id
        and a.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.attempts a
      where a.id = public.question_telemetry.attempt_id
        and a.user_id = auth.uid()
    )
  );

-- 5.6 payments policies (read own receipts; only service_role creates/updates)
drop policy if exists "payments_select_own" on public.payments;
create policy "payments_select_own"
  on public.payments
  for select
  to authenticated
  using (auth.uid() = user_id);

-- 5.7 coupons policies (no direct client access; validated server-side via service_role)
-- RLS is enabled with zero client policies so coupons cannot be enumerated from browser clients.

-- 5.8 weekly_reports policies (read own Sunday coaching reports; service_role generates)
drop policy if exists "weekly_reports_select_own" on public.weekly_reports;
create policy "weekly_reports_select_own"
  on public.weekly_reports
  for select
  to authenticated
  using (auth.uid() = user_id);
