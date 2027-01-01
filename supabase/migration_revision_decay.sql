-- ============================================================================
-- SahiTick — Spaced-Repetition Revision Queue (+1/+3/+7/+11/+21d) & Memory Decay
-- File: supabase/migration_revision_decay.sql
--
-- 100% IDEMPOTENT & ADDITIVE-ONLY MIGRATION:
-- Safe to run multiple times in Supabase SQL Editor on production (`sahitick.in`).
-- Contains ZERO destructive DROP TABLE or DROP COLUMN operations.
-- All TypeScript endpoints also degrade gracefully if run before this migration.
-- ============================================================================

-- ============================================================================
-- 1. EXTEND `public.user_micro_theme_progress` WITH REVISION & DECAY COLUMNS
-- ============================================================================

do $$
begin
  if to_regclass('public.user_micro_theme_progress') is not null then
    alter table public.user_micro_theme_progress
      add column if not exists revision_stage integer not null default 0,
      add column if not exists last_revised_at timestamptz null,
      add column if not exists decay_flagged_at timestamptz null,
      add column if not exists revision_trigger text null,
      add column if not exists revision_count integer not null default 0;

    -- Backfill `last_revised_at` from `last_studied_at` for already-studied rows
    update public.user_micro_theme_progress
    set last_revised_at = last_studied_at
    where last_revised_at is null
      and last_studied_at is not null;

    -- Backfill `revision_stage` to 2 (+7d) where `next_review_at` was already set
    update public.user_micro_theme_progress
    set revision_stage = 2
    where revision_stage = 0
      and next_review_at is not null
      and status in ('self_reported_done', 'pyq_verified');
  end if;
end;
$$;

-- Safe check constraint for `revision_stage` (0 = +1d fast-track, 1 = +3d, 2 = +7d, 3 = +11d, 4 = +21d)
do $$
begin
  if to_regclass('public.user_micro_theme_progress') is not null then
    alter table public.user_micro_theme_progress
      drop constraint if exists user_micro_theme_progress_revision_stage_check;

    alter table public.user_micro_theme_progress
      add constraint user_micro_theme_progress_revision_stage_check
      check (revision_stage between 0 and 4);
  end if;
end;
$$;

-- High-speed composite indexes for `/api/planner` (<800ms target) & Weekly Pulse Cron
do $$
begin
  if to_regclass('public.user_micro_theme_progress') is not null then
    create index if not exists idx_umtp_user_next_review
      on public.user_micro_theme_progress (user_id, next_review_at)
      where next_review_at is not null;

    create index if not exists idx_umtp_user_last_revised
      on public.user_micro_theme_progress (user_id, last_revised_at desc)
      where last_revised_at is not null;

    create index if not exists idx_umtp_user_decay_flagged
      on public.user_micro_theme_progress (user_id, decay_flagged_at desc)
      where decay_flagged_at is not null;
  end if;
end;
$$;

-- ============================================================================
-- 2. WIDEN `public.user_mistakes.recall_stage` TO INCLUDE `day_11` (+11d STEP)
--    Ladder: new -> day_1 (+1d) -> day_3 (+3d) -> day_7 (+7d) -> day_11 (+11d) -> day_21 (+21d) -> fixed
-- ============================================================================

do $$
declare
  con_rec record;
begin
  if to_regclass('public.user_mistakes') is not null then
    for con_rec in
      select c.conname
      from pg_constraint c
      where c.conrelid = 'public.user_mistakes'::regclass
        and c.contype = 'c'
        and pg_get_constraintdef(c.oid) ilike '%recall_stage%'
    loop
      execute format(
        'alter table public.user_mistakes drop constraint if exists %I',
        con_rec.conname
      );
    end loop;

    alter table public.user_mistakes
      add constraint user_mistakes_recall_stage_check
      check (recall_stage in ('new', 'day_1', 'day_3', 'day_7', 'day_11', 'day_21', 'fixed'));

    create index if not exists idx_user_mistakes_user_next_review
      on public.user_mistakes (user_id, next_review_at)
      where fixed_at is null;
  end if;
end;
$$;

-- ============================================================================
-- 3. PLANNER & SUNDAY AUTOPSY TELEMETRY COMPOSITE INDEXES
-- ============================================================================

create index if not exists idx_attempts_user_submitted_desc
  on public.attempts (user_id, submitted_at desc)
  where submitted_at is not null;

create index if not exists idx_questions_micro_theme_id
  on public.questions (micro_theme_id)
  where micro_theme_id is not null;
