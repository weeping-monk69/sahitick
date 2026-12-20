-- ============================================================================
-- SahiTick Launch v1 — Idempotent Additive-Only Migration
-- Safe to run on production (`sahitick-prod`) whether or not
-- `migration_bilingual.sql` was previously applied.
-- Contains ZERO destructive DROP TABLE / DROP COLUMN / ALTER ENUM statements.
-- ============================================================================

-- ============================================================================
-- 1. BILINGUAL SUPPORT COLUMNS (Idempotent superset of migration_bilingual.sql)
-- ============================================================================

alter table public.questions
  add column if not exists question_text_hi text null,
  add column if not exists statements_hi jsonb null,
  add column if not exists options_hi jsonb null,
  add column if not exists explanation_hi text null,
  add column if not exists trap_keywords_hi text[] null;

comment on column public.questions.question_text_hi is
  'UPSC-standard Hindi translation of question_text (nullable; falls back to English)';
comment on column public.questions.statements_hi is
  'Hindi translation of statements JSONB array [{id, text, is_correct}]';
comment on column public.questions.options_hi is
  'Hindi translation of options JSONB array [{key, text}]';
comment on column public.questions.explanation_hi is
  'Hindi translation of the detailed explanation';
comment on column public.questions.trap_keywords_hi is
  'Hindi trap phrases highlighted during post-test review';

alter table public.profiles
  add column if not exists preferred_language text not null default 'en'
    check (preferred_language in ('en', 'hi'));

comment on column public.profiles.preferred_language is
  'User UI and default question language preference: en (English) or hi (Hindi)';

-- ============================================================================
-- 2. QUESTIONS TABLE — PYQ METADATA, OFFICIAL KEY STATUS & 8-SIGNAL TAGS
-- ============================================================================

alter table public.questions
  add column if not exists question_number integer null,
  add column if not exists official_key_status text default 'OFFICIAL'
    check (official_key_status in ('OFFICIAL', 'DROPPED', 'PROVISIONAL')),
  add column if not exists signal_tags text[] not null default '{}';

comment on column public.questions.question_number is
  'Official UPSC paper question number (1..100 for GS-1, 1..80 for CSAT)';
comment on column public.questions.official_key_status is
  'Official UPSC answer key status: OFFICIAL | DROPPED | PROVISIONAL';
comment on column public.questions.signal_tags is
  'SahiTick 8-Signal behavioral & elimination tags associated with this question';

-- Partial unique index for idempotent 15-Year PYQ upserts
create unique index if not exists idx_questions_pyq_unique
  on public.questions (exam_source, paper_type, year, question_number)
  where year is not null and question_number is not null;

create index if not exists idx_questions_signal_tags_gin
  on public.questions using gin (signal_tags);

-- ============================================================================
-- 3. QUIZZES TABLE — BILINGUAL METADATA, PRIVATE USER QUIZZES & SCHEDULED MOCKS
-- ============================================================================

alter table public.quizzes
  add column if not exists title_hi text null,
  add column if not exists description_hi text null,
  add column if not exists user_id uuid null references public.profiles(id) on delete cascade,
  add column if not exists release_date timestamptz null;

comment on column public.quizzes.title_hi is
  'Hindi translation of quiz title (nullable; falls back to English title)';
comment on column public.quizzes.description_hi is
  'Hindi translation of quiz description (nullable; falls back to English description)';
comment on column public.quizzes.user_id is
  'Owner profile ID for private FIX_MY_LEAKS drills; NULL for public catalog quizzes';
comment on column public.quizzes.release_date is
  'Optional scheduled release timestamp for upcoming Signature Mocks';

create index if not exists idx_quizzes_user_id
  on public.quizzes (user_id)
  where user_id is not null;

create index if not exists idx_quizzes_release_date
  on public.quizzes (release_date)
  where release_date is not null;

-- Update quizzes SELECT RLS policy:
-- Public quizzes (user_id IS NULL) are readable by everyone;
-- Personal quizzes (user_id IS NOT NULL) are readable ONLY by their owner.
drop policy if exists "quizzes_select_all" on public.quizzes;
drop policy if exists "quizzes_select_public_or_own" on public.quizzes;

create policy "quizzes_select_public_or_own"
  on public.quizzes
  for select
  to anon, authenticated
  using (
    user_id is null
    or auth.uid() = user_id
  );

-- ============================================================================
-- 4. MISTAKE REVISIONS TABLE (Authenticated Mistake Vault Persistence)
-- ============================================================================

create table if not exists public.mistake_revisions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  revised_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

create index if not exists idx_mistake_revisions_user_revised_at
  on public.mistake_revisions (user_id, revised_at desc);

alter table public.mistake_revisions enable row level security;

drop policy if exists "mistake_revisions_select_own" on public.mistake_revisions;
create policy "mistake_revisions_select_own"
  on public.mistake_revisions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "mistake_revisions_insert_own" on public.mistake_revisions;
create policy "mistake_revisions_insert_own"
  on public.mistake_revisions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "mistake_revisions_update_own" on public.mistake_revisions;
create policy "mistake_revisions_update_own"
  on public.mistake_revisions
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "mistake_revisions_delete_own" on public.mistake_revisions;
create policy "mistake_revisions_delete_own"
  on public.mistake_revisions
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 5. PROFILE ENTITLEMENT & TRIAL COUNTER GUARD TRIGGER
-- ============================================================================

create or replace function public.guard_profile_entitlements()
returns trigger
language plpgsql
as $$
declare
  jwt_role text := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'),
    ''
  );
begin
  if jwt_role <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    -- Prevent authenticated clients from mutating Pro billing columns directly
    if new.is_pro is distinct from old.is_pro
       or new.plan_tier is distinct from old.plan_tier then
      raise exception 'Forbidden: plan_tier and is_pro can only be updated by service role.'
        using errcode = '42501';
    end if;

    -- Prevent authenticated clients from resetting or decreasing free trial counters
    if coalesce(new.free_full_mocks_used, 0) < coalesce(old.free_full_mocks_used, 0)
       or coalesce(new.free_mini_drills_used, 0) < coalesce(old.free_mini_drills_used, 0) then
      raise exception 'Forbidden: free trial usage counters cannot be decreased or reset.'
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

-- Ensure safe profile columns are updatable by authenticated users while billing columns stay revoked
revoke update (is_pro, plan_tier) on public.profiles from authenticated, anon;
grant update (
  full_name,
  email_opt_in,
  preferred_language,
  free_full_mocks_used,
  free_mini_drills_used
) on public.profiles to authenticated;

-- ============================================================================
-- 6. SECURITY DEFINER RPC: get_quiz_catalog_stats()
-- Exposes aggregate counts & subjects for locked Pro quizzes without leaking
-- paid question stems, statements, options, or explanations via RLS.
-- ============================================================================

create or replace function public.get_quiz_catalog_stats()
returns table (
  quiz_id uuid,
  question_count int,
  must_do_count int,
  fifty_fifty_count int,
  bouncer_count int,
  subjects text[]
)
language sql
stable
security definer
set search_path = public
as $$
  select
    qz.id as quiz_id,
    coalesce(nullif(count(q.id)::int, 0), cardinality(qz.question_ids), 0)::int as question_count,
    count(q.id) filter (where q.selection_tier = 'MUST_DO')::int as must_do_count,
    count(q.id) filter (where q.selection_tier = 'FIFTY_FIFTY')::int as fifty_fifty_count,
    count(q.id) filter (where q.selection_tier = 'BOUNCER')::int as bouncer_count,
    coalesce(
      array_agg(distinct q.subject order by q.subject) filter (where q.subject is not null),
      '{}'::text[]
    ) as subjects
  from public.quizzes qz
  left join public.questions q
    on q.id = any(qz.question_ids)
  where qz.user_id is null
     or qz.user_id = auth.uid()
  group by qz.id, qz.question_ids;
$$;

grant execute on function public.get_quiz_catalog_stats() to anon, authenticated;
