-- ============================================================================
-- SahiTick v2 — Subject -> Theme -> Micro-Theme Engine & Interactive Mapping Hub
-- Idempotent, Additive-Only PostgreSQL / Supabase Migration
-- Safe to run on production (`sahitick-prod`) multiple times with ZERO regressions.
-- ============================================================================

-- ============================================================================
-- 1. TAXONOMY TABLES (subjects -> themes -> micro_themes)
-- ============================================================================

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_hi text null,
  slug text not null unique,
  icon text not null default 'BookOpen',
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.themes (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  name text not null,
  name_hi text null,
  slug text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (subject_id, slug)
);

create table if not exists public.micro_themes (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.themes(id) on delete cascade,
  name text not null,
  name_hi text null,
  slug text not null,
  priority_tier text not null default 'medium'
    check (priority_tier in ('high', 'medium', 'low')),
  sort_order int not null default 0,
  short_note text null,
  short_note_hi text null,
  is_free_sample boolean not null default false,
  created_at timestamptz not null default now(),
  unique (theme_id, slug)
);

-- ============================================================================
-- 2. INTERACTIVE MAPPING TABLES (map_locations & map_location_questions)
-- ============================================================================

create table if not exists public.map_locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_hi text null,
  slug text not null unique,
  region text not null
    check (region in ('india', 'world')),
  category text not null
    check (
      category in (
        'rivers',
        'mountains_passes',
        'national_parks',
        'ramsar_minerals',
        'straits_chokepoints',
        'seas_borders',
        'world_physical',
        'places_in_news'
      )
    ),
  lat double precision not null,
  lng double precision not null,
  zoom_level int not null default 6 check (zoom_level between 2 and 16),
  geojson_path jsonb null,
  quick_facts jsonb not null default '[]'::jsonb,
  quick_facts_hi jsonb null,
  pyq_years int[] not null default '{}',
  is_free_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.map_location_questions (
  map_location_id uuid not null references public.map_locations(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (map_location_id, question_id)
);

-- ============================================================================
-- 3. NON-BREAKING EXTENSIONS TO `public.questions` & `public.attempts`
-- ============================================================================

alter table public.questions
  add column if not exists slug text null,
  add column if not exists subject_id uuid null references public.subjects(id) on delete set null,
  add column if not exists theme_id uuid null references public.themes(id) on delete set null,
  add column if not exists micro_theme_id uuid null references public.micro_themes(id) on delete set null,
  add column if not exists exam_year int null
    check (exam_year is null or (exam_year >= 1990 and exam_year <= 2100)),
  add column if not exists question_format text not null default 'standard'
    check (
      question_format in (
        'standard',
        'how_many_pairs',
        'statement_assertion',
        'chronology_order',
        'mapping'
      )
    ),
  add column if not exists map_location_id uuid null references public.map_locations(id) on delete set null,
  add column if not exists step_by_step_logic jsonb not null default '[]'::jsonb,
  add column if not exists step_by_step_logic_hi jsonb null;

-- Add stored generated column mapping existing source_type -> 'PYQ' | 'MOCK'
-- without altering the existing `source_type` check constraint.
do $$
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'questions'
      and column_name = 'practice_source'
  ) then
    alter table public.questions
      add column practice_source text generated always as (
        case
          when source_type = 'PYQ_15YR' then 'PYQ'
          else 'MOCK'
        end
      ) stored;
  end if;
end $$;

-- Backfill exam_year from existing `year` column where missing
update public.questions
set exam_year = year
where exam_year is null
  and year is not null;

-- Allow inline Micro-Theme and Mapping practice sessions to persist natively
-- into `attempts` + `question_telemetry` for automatic Mistake Vault sync.
alter table public.attempts
  alter column quiz_id drop not null;

alter table public.attempts
  add column if not exists micro_theme_id uuid null references public.micro_themes(id) on delete set null,
  add column if not exists session_source text not null default 'QUIZ'
    check (session_source in ('QUIZ', 'MICRO_THEME', 'MAPPING')),
  add column if not exists session_title text null;

-- ============================================================================
-- 4. INDEXES
-- ============================================================================

create index if not exists idx_subjects_active_sort
  on public.subjects (is_active, sort_order);

create index if not exists idx_themes_subject_sort
  on public.themes (subject_id, sort_order);

create index if not exists idx_micro_themes_theme_sort
  on public.micro_themes (theme_id, sort_order);

create index if not exists idx_micro_themes_free_sample
  on public.micro_themes (is_free_sample)
  where is_free_sample = true;

create unique index if not exists idx_questions_slug_unique
  on public.questions (slug)
  where slug is not null;

create index if not exists idx_questions_taxonomy
  on public.questions (subject_id, theme_id, micro_theme_id)
  where micro_theme_id is not null;

create index if not exists idx_questions_micro_theme_source_year
  on public.questions (micro_theme_id, practice_source, exam_year desc)
  where micro_theme_id is not null;

create index if not exists idx_questions_map_location_id
  on public.questions (map_location_id)
  where map_location_id is not null;

create index if not exists idx_questions_format
  on public.questions (question_format);

create index if not exists idx_map_locations_region_category
  on public.map_locations (region, category);

create index if not exists idx_map_locations_free_sample
  on public.map_locations (is_free_sample)
  where is_free_sample = true;

create index if not exists idx_map_locations_pyq_years_gin
  on public.map_locations using gin (pyq_years);

create index if not exists idx_map_location_questions_question_id
  on public.map_location_questions (question_id);

create index if not exists idx_attempts_user_micro_theme
  on public.attempts (user_id, micro_theme_id)
  where micro_theme_id is not null;

create index if not exists idx_attempts_session_source
  on public.attempts (session_source);

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.subjects enable row level security;
alter table public.themes enable row level security;
alter table public.micro_themes enable row level security;
alter table public.map_locations enable row level security;
alter table public.map_location_questions enable row level security;

-- Public catalog & heatmap metadata (SEO & viral sharing hooks)
drop policy if exists "subjects_select_public" on public.subjects;
create policy "subjects_select_public"
  on public.subjects
  for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "themes_select_public" on public.themes;
create policy "themes_select_public"
  on public.themes
  for select
  to anon, authenticated
  using (true);

drop policy if exists "micro_themes_select_public" on public.micro_themes;
create policy "micro_themes_select_public"
  on public.micro_themes
  for select
  to anon, authenticated
  using (true);

drop policy if exists "map_locations_select_public" on public.map_locations;
create policy "map_locations_select_public"
  on public.map_locations
  for select
  to anon, authenticated
  using (true);

drop policy if exists "map_location_questions_select_public" on public.map_location_questions;
create policy "map_location_questions_select_public"
  on public.map_location_questions
  for select
  to anon, authenticated
  using (true);

-- Additive update to `questions_select_entitled`:
-- Preserves all existing quiz free-trial & Pro checks, and additionally allows
-- free/anonymous access to sample micro-theme questions and free-sample map layer questions.
drop policy if exists "questions_select_entitled" on public.questions;
create policy "questions_select_entitled"
  on public.questions
  for select
  to anon, authenticated
  using (
    -- 1. Existing free-trial quizzes
    exists (
      select 1
      from public.quizzes qz
      where qz.is_free_trial = true
        and public.questions.id = any(qz.question_ids)
    )
    -- 2. Free sample micro-theme (1 free sample micro-theme per subject)
    or (
      public.questions.micro_theme_id is not null
      and exists (
        select 1
        from public.micro_themes mt
        where mt.id = public.questions.micro_theme_id
          and mt.is_free_sample = true
      )
    )
    -- 3. Free sample interactive map layer (direct FK or junction table)
    or (
      public.questions.map_location_id is not null
      and exists (
        select 1
        from public.map_locations ml
        where ml.id = public.questions.map_location_id
          and ml.is_free_sample = true
      )
    )
    or exists (
      select 1
      from public.map_location_questions mlq
      join public.map_locations ml on ml.id = mlq.map_location_id
      where mlq.question_id = public.questions.id
        and ml.is_free_sample = true
    )
    -- 4. Active Pro entitlement (COMPLETE_PRO or GS_PRO for GS-1)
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

-- ============================================================================
-- 6. TREND ANALYTICS RPC: public.get_syllabus_trends()
-- SECURITY DEFINER so free/anon visitors see accurate aggregate PYQ/Mock counts
-- & Year-Wise PYQ Heatmaps across ALL micro-themes without exposing locked
-- question text/options via RLS, while logged-in users also get personal mastery
-- and negative-bleed analytics per micro-theme.
-- ============================================================================

create or replace function public.get_syllabus_trends()
returns table (
  subject_id uuid,
  subject_name text,
  subject_name_hi text,
  subject_slug text,
  subject_icon text,
  subject_sort_order int,
  theme_id uuid,
  theme_name text,
  theme_name_hi text,
  theme_slug text,
  theme_sort_order int,
  micro_theme_id uuid,
  micro_theme_name text,
  micro_theme_name_hi text,
  micro_theme_slug text,
  priority_tier text,
  micro_theme_sort_order int,
  short_note text,
  short_note_hi text,
  is_free_sample boolean,
  total_pyqs int,
  total_mocks int,
  year_counts jsonb,
  recent_5yr_active_years int,
  hot_score int,
  trend_badge text,
  attempted_count int,
  correct_count int,
  wrong_count int,
  accuracy_pct double precision,
  negative_bleed_marks double precision,
  weak_flag boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with pyq_year_agg as (
    select
      q.micro_theme_id,
      coalesce(q.exam_year, q.year) as yr,
      count(*)::int as yr_cnt
    from public.questions q
    where q.micro_theme_id is not null
      and q.source_type = 'PYQ_15YR'
      and coalesce(q.exam_year, q.year) is not null
    group by q.micro_theme_id, coalesce(q.exam_year, q.year)
  ),
  pyq_year_json as (
    select
      p.micro_theme_id,
      coalesce(jsonb_object_agg(p.yr::text, p.yr_cnt order by p.yr), '{}'::jsonb) as year_counts,
      count(*) filter (where p.yr >= 2021 and p.yr <= 2025)::int as recent_5yr_active_years,
      coalesce(sum(p.yr_cnt) filter (where p.yr >= 2021 and p.yr <= 2025), 0)::int as recent_5yr_pyqs
    from pyq_year_agg p
    group by p.micro_theme_id
  ),
  q_counts as (
    select
      q.micro_theme_id,
      count(*) filter (where q.source_type = 'PYQ_15YR')::int as total_pyqs,
      count(*) filter (where q.source_type <> 'PYQ_15YR')::int as total_mocks
    from public.questions q
    where q.micro_theme_id is not null
    group by q.micro_theme_id
  ),
  -- Latest telemetry per (user, question) across all attempts for personal mastery
  user_latest_q as (
    select distinct on (qt.question_id)
      qt.question_id,
      q.micro_theme_id,
      qt.is_correct,
      qt.selected_option,
      q.paper_type
    from public.question_telemetry qt
    join public.attempts a on a.id = qt.attempt_id
    join public.questions q on q.id = qt.question_id
    where auth.uid() is not null
      and a.user_id = auth.uid()
      and q.micro_theme_id is not null
      and qt.selected_option is not null
    order by qt.question_id, coalesce(a.submitted_at, a.started_at) desc
  ),
  user_stats as (
    select
      u.micro_theme_id,
      count(*)::int as attempted_count,
      count(*) filter (where u.is_correct = true)::int as correct_count,
      count(*) filter (where u.is_correct = false)::int as wrong_count,
      round(
        coalesce(
          sum(
            case
              when u.is_correct = false and u.paper_type = 'CSAT' then 0.83
              when u.is_correct = false then 0.66
              else 0
            end
          ),
          0
        )::numeric,
        2
      )::double precision as negative_bleed_marks
    from user_latest_q u
    group by u.micro_theme_id
  )
  select
    s.id as subject_id,
    s.name as subject_name,
    s.name_hi as subject_name_hi,
    s.slug as subject_slug,
    s.icon as subject_icon,
    s.sort_order as subject_sort_order,
    t.id as theme_id,
    t.name as theme_name,
    t.name_hi as theme_name_hi,
    t.slug as theme_slug,
    t.sort_order as theme_sort_order,
    mt.id as micro_theme_id,
    mt.name as micro_theme_name,
    mt.name_hi as micro_theme_name_hi,
    mt.slug as micro_theme_slug,
    mt.priority_tier,
    mt.sort_order as micro_theme_sort_order,
    mt.short_note,
    mt.short_note_hi,
    mt.is_free_sample,
    coalesce(qc.total_pyqs, 0) as total_pyqs,
    coalesce(qc.total_mocks, 0) as total_mocks,
    coalesce(py.year_counts, '{}'::jsonb) as year_counts,
    coalesce(py.recent_5yr_active_years, 0) as recent_5yr_active_years,
    (
      coalesce(py.recent_5yr_active_years, 0) * 20
      + coalesce(py.recent_5yr_pyqs, 0) * 10
      + coalesce(qc.total_pyqs, 0) * 5
    )::int as hot_score,
    case
      when coalesce(py.recent_5yr_active_years, 0) >= 3
        then 'Asked in ' || coalesce(py.recent_5yr_active_years, 0)::text || ' of last 5 years'
      when coalesce(qc.total_pyqs, 0) >= 3
        then 'High-Yield (' || coalesce(qc.total_pyqs, 0)::text || ' PYQs)'
      when coalesce(py.recent_5yr_active_years, 0) = 2
        then 'Recurring Recently'
      else null
    end as trend_badge,
    coalesce(us.attempted_count, 0) as attempted_count,
    coalesce(us.correct_count, 0) as correct_count,
    coalesce(us.wrong_count, 0) as wrong_count,
    case
      when coalesce(us.attempted_count, 0) > 0
        then round(((us.correct_count::double precision / us.attempted_count::double precision) * 100)::numeric, 1)::double precision
      else null
    end as accuracy_pct,
    coalesce(us.negative_bleed_marks, 0)::double precision as negative_bleed_marks,
    (
      coalesce(us.attempted_count, 0) >= 2
      and (
        ((us.correct_count::double precision / nullif(us.attempted_count, 0)::double precision) * 100) < 60
        or coalesce(us.negative_bleed_marks, 0) >= 1.32
      )
    ) as weak_flag
  from public.subjects s
  join public.themes t on t.subject_id = s.id
  join public.micro_themes mt on mt.theme_id = t.id
  left join q_counts qc on qc.micro_theme_id = mt.id
  left join pyq_year_json py on py.micro_theme_id = mt.id
  left join user_stats us on us.micro_theme_id = mt.id
  where s.is_active = true
  order by s.sort_order asc, t.sort_order asc, mt.sort_order asc;
$$;

grant execute on function public.get_syllabus_trends() to anon, authenticated;
