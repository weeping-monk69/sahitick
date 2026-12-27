-- ============================================================================
-- Wave 1 / Order 2: Dynamic UPSC Prelims Command Center (/planner)
-- Idempotent migration for user_study_plans & user_micro_theme_progress + RLS.
-- ============================================================================

-- 1. User Study Plans (60-Second Baseline Survey + Smart Rebalance State)
create table if not exists public.user_study_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  target_exam_date date not null default date '2027-05-23',
  daily_hours int not null default 4 check (daily_hours in (2, 4, 6)),
  attempt_stage text not null default 'first_attempt'
    check (attempt_stage in ('first_attempt', 'repeater', 'restarting_after_gap')),
  subject_baselines jsonb not null default '{}'::jsonb,
  focus_leaks text[] not null default '{}',
  csat_shield_enabled boolean not null default false,
  last_rebalanced_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.user_study_plans is
  'Per-aspirant UPSC Prelims command center configuration across 7 GS-1 subjects & CSAT shield';

-- 2. User Micro-Theme Progress (242 Atomic Micro-Themes Truth Ledger)
create table if not exists public.user_micro_theme_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  micro_theme_id text not null,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'self_reported_done', 'pyq_verified')),
  effort_remaining_pct int not null default 100
    check (effort_remaining_pct between 0 and 100),
  last_studied_at timestamptz null,
  next_review_at timestamptz null,
  updated_at timestamptz not null default now(),
  unique (user_id, micro_theme_id)
);

comment on table public.user_micro_theme_progress is
  'Per-user atomic micro-theme study & PYQ-verified progression across 242 UPSC GS-1 micro-themes';

create index if not exists idx_user_mt_progress_user_status
  on public.user_micro_theme_progress (user_id, status);

create index if not exists idx_user_mt_progress_user_review
  on public.user_micro_theme_progress (user_id, next_review_at)
  where next_review_at is not null;

-- 3. Automatic updated_at trigger helper
create or replace function public.set_planner_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_study_plans_updated_at on public.user_study_plans;
create trigger trg_user_study_plans_updated_at
  before update on public.user_study_plans
  for each row execute function public.set_planner_updated_at();

drop trigger if exists trg_user_mt_progress_updated_at on public.user_micro_theme_progress;
create trigger trg_user_mt_progress_updated_at
  before update on public.user_micro_theme_progress
  for each row execute function public.set_planner_updated_at();

-- 4. Strict Row Level Security (auth.uid() = user_id)
alter table public.user_study_plans enable row level security;
alter table public.user_micro_theme_progress enable row level security;

drop policy if exists "user_study_plans_select_own" on public.user_study_plans;
create policy "user_study_plans_select_own"
  on public.user_study_plans
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_study_plans_insert_own" on public.user_study_plans;
create policy "user_study_plans_insert_own"
  on public.user_study_plans
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_study_plans_update_own" on public.user_study_plans;
create policy "user_study_plans_update_own"
  on public.user_study_plans
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_study_plans_delete_own" on public.user_study_plans;
create policy "user_study_plans_delete_own"
  on public.user_study_plans
  for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_mt_progress_select_own" on public.user_micro_theme_progress;
create policy "user_mt_progress_select_own"
  on public.user_micro_theme_progress
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_mt_progress_insert_own" on public.user_micro_theme_progress;
create policy "user_mt_progress_insert_own"
  on public.user_micro_theme_progress
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_mt_progress_update_own" on public.user_micro_theme_progress;
create policy "user_mt_progress_update_own"
  on public.user_micro_theme_progress
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_mt_progress_delete_own" on public.user_micro_theme_progress;
create policy "user_mt_progress_delete_own"
  on public.user_micro_theme_progress
  for delete
  to authenticated
  using (auth.uid() = user_id);
