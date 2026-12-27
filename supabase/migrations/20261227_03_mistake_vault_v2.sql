-- ============================================================================
-- Wave 1 / Order 3: Auto Mistake Vault v2 (Spaced Recall 1 -> 3 -> 7 -> 21)
-- Idempotent migration for user_mistakes with strict per-user RLS.
-- ============================================================================

create table if not exists public.user_mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  micro_theme_id uuid null,
  source_context text not null default 'QUIZ'
    check (source_context in ('QUIZ', 'MICRO_THEME', 'MAPPING')),
  capture_reason text not null default 'wrong'
    check (capture_reason in ('wrong', 'low_confidence', 'fifty_fifty_guess')),
  error_tag text null
    check (
      error_tag is null
      or error_tag in (
        'concept_gap',
        'extreme_word_trap',
        'fifty_fifty_guess',
        'option_switch_regret',
        'blind_guess'
      )
    ),
  recall_stage text not null default 'new'
    check (recall_stage in ('new', 'day_1', 'day_3', 'day_7', 'day_21', 'fixed')),
  trap_keywords text[] not null default '{}',
  signal_tags text[] not null default '{}',
  wrong_count int not null default 1 check (wrong_count >= 1),
  correct_streak int not null default 0 check (correct_streak >= 0),
  last_attempt_id uuid null,
  last_selected_option text null,
  last_confidence_tag text null,
  last_mistake_category text null,
  last_seen_at timestamptz not null default now(),
  next_review_at timestamptz not null default now(),
  fixed_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, question_id)
);

comment on table public.user_mistakes is
  'Auto-captured wrong & low-confidence/50-50 attempts with 1->3->7->21 spaced recall state machine';

create index if not exists idx_user_mistakes_due
  on public.user_mistakes (user_id, recall_stage, next_review_at);

create index if not exists idx_user_mistakes_micro_theme
  on public.user_mistakes (user_id, micro_theme_id)
  where micro_theme_id is not null;

create index if not exists idx_user_mistakes_error_tag
  on public.user_mistakes (user_id, error_tag)
  where error_tag is not null;

create or replace function public.set_user_mistakes_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_mistakes_updated_at on public.user_mistakes;
create trigger trg_user_mistakes_updated_at
  before update on public.user_mistakes
  for each row execute function public.set_user_mistakes_updated_at();

-- Strict Row Level Security (auth.uid() = user_id)
alter table public.user_mistakes enable row level security;

drop policy if exists "user_mistakes_select_own" on public.user_mistakes;
create policy "user_mistakes_select_own"
  on public.user_mistakes
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_mistakes_insert_own" on public.user_mistakes;
create policy "user_mistakes_insert_own"
  on public.user_mistakes
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_mistakes_update_own" on public.user_mistakes;
create policy "user_mistakes_update_own"
  on public.user_mistakes
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_mistakes_delete_own" on public.user_mistakes;
create policy "user_mistakes_delete_own"
  on public.user_mistakes
  for delete
  to authenticated
  using (auth.uid() = user_id);
