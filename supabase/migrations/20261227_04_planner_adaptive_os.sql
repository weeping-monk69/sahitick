-- ============================================================================
-- Wave 2: Adaptive UPSC Prelims Planner OS (/planner)
-- Idempotent, additive migration for user_study_plans extensions,
-- user_planner_checkins (with AI quota tracking), and user_daily_planner_logs.
-- Strict RLS: auth.uid() = user_id on all user-owned rows.
-- ============================================================================

-- 1. Extend public.user_study_plans with adaptive calibration & override columns
alter table public.user_study_plans
  add column if not exists mock_score_band text not null default 'not_taken';

alter table public.user_study_plans
  add column if not exists consolidation_day int not null default 0;

alter table public.user_study_plans
  add column if not exists last_active_at timestamptz not null default now();

alter table public.user_study_plans
  add column if not exists today_override jsonb null;

alter table public.user_study_plans
  add column if not exists pace_preferences jsonb not null default '{}'::jsonb;

-- Idempotent check constraints on new user_study_plans columns
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_user_study_plans_mock_score_band'
      and conrelid = 'public.user_study_plans'::regclass
  ) then
    alter table public.user_study_plans
      add constraint chk_user_study_plans_mock_score_band
      check (mock_score_band in ('not_taken', 'below_70', '70_to_85', '85_to_100', 'above_100'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_user_study_plans_consolidation_day'
      and conrelid = 'public.user_study_plans'::regclass
  ) then
    alter table public.user_study_plans
      add constraint chk_user_study_plans_consolidation_day
      check (consolidation_day in (-1, 0, 6));
  end if;
end
$$;

-- 2. User Planner Check-Ins ("Talk to Your Planner" Log + Daily AI Quota Ledger)
create table if not exists public.user_planner_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  checkin_date date not null default current_date,
  user_message text not null,
  parsed_intent text not null
    check (
      parsed_intent in (
        'low_time_or_tired',
        'missed_days_gap',
        'mock_prep_focus',
        'subject_struggle',
        'subject_completed',
        'general_guidance'
      )
    ),
  applied_actions jsonb not null default '[]'::jsonb,
  mentor_reply text not null,
  used_llm boolean not null default false,
  created_at timestamptz not null default now()
);

comment on table public.user_planner_checkins is
  'Mid-journey natural-language planner check-ins, applied adaptations, and per-day LLM quota ledger';

create index if not exists idx_user_planner_checkins_quota
  on public.user_planner_checkins (user_id, checkin_date, used_llm);

create index if not exists idx_user_planner_checkins_user_created
  on public.user_planner_checkins (user_id, created_at desc);

-- 3. User Daily Planner Logs (10-Second End-of-Day Closure + Carry-Forward Ledger)
create table if not exists public.user_daily_planner_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  energy_mode text not null default 'normal',
  slots_planned int not null default 0,
  slots_completed int not null default 0,
  outcome text not null default 'in_progress'
    check (outcome in ('in_progress', 'done', 'partial', 'skipped')),
  carried_forward_slugs text[] not null default '{}',
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

comment on table public.user_daily_planner_logs is
  'Per-day IST planner execution logs, closure outcomes, and partial carry-forward micro-theme slugs';

create index if not exists idx_user_daily_planner_logs_user_date
  on public.user_daily_planner_logs (user_id, log_date desc);

-- 4. updated_at trigger on user_daily_planner_logs (reusing public.set_planner_updated_at)
create or replace function public.set_planner_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_daily_planner_logs_updated_at on public.user_daily_planner_logs;
create trigger trg_user_daily_planner_logs_updated_at
  before update on public.user_daily_planner_logs
  for each row execute function public.set_planner_updated_at();

-- 5. Strict Row Level Security (auth.uid() = user_id)
alter table public.user_planner_checkins enable row level security;
alter table public.user_daily_planner_logs enable row level security;

drop policy if exists "user_planner_checkins_select_own" on public.user_planner_checkins;
create policy "user_planner_checkins_select_own"
  on public.user_planner_checkins
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_planner_checkins_insert_own" on public.user_planner_checkins;
create policy "user_planner_checkins_insert_own"
  on public.user_planner_checkins
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_planner_checkins_update_own" on public.user_planner_checkins;
create policy "user_planner_checkins_update_own"
  on public.user_planner_checkins
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_planner_checkins_delete_own" on public.user_planner_checkins;
create policy "user_planner_checkins_delete_own"
  on public.user_planner_checkins
  for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_daily_planner_logs_select_own" on public.user_daily_planner_logs;
create policy "user_daily_planner_logs_select_own"
  on public.user_daily_planner_logs
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_daily_planner_logs_insert_own" on public.user_daily_planner_logs;
create policy "user_daily_planner_logs_insert_own"
  on public.user_daily_planner_logs
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_daily_planner_logs_update_own" on public.user_daily_planner_logs;
create policy "user_daily_planner_logs_update_own"
  on public.user_daily_planner_logs
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_daily_planner_logs_delete_own" on public.user_daily_planner_logs;
create policy "user_daily_planner_logs_delete_own"
  on public.user_daily_planner_logs
  for delete
  to authenticated
  using (auth.uid() = user_id);
