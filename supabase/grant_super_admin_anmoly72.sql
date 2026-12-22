-- ============================================================================
-- SahiTick — Permanent Founder / Super Admin Lifetime Pro Entitlement
-- Target Email: anmoly72@gmail.com
-- Safe, idempotent SQL script for Supabase SQL Editor.
-- ============================================================================

-- 1. Upsert/upgrade `public.profiles` for anmoly72@gmail.com from `auth.users`
insert into public.profiles (id, email, full_name, plan_tier, is_pro)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data ->> 'full_name', 'Anmol (Founder)'),
  'COMPLETE_PRO',
  true
from auth.users u
where lower(u.email) = 'anmoly72@gmail.com'
on conflict (id) do update
set
  email = excluded.email,
  plan_tier = 'COMPLETE_PRO',
  is_pro = true;

-- Also update any existing profile row matching the email directly
update public.profiles
set
  plan_tier = 'COMPLETE_PRO',
  is_pro = true
where lower(email) = 'anmoly72@gmail.com';

-- 2. Auto-grant COMPLETE_PRO on any future sign-up / profile insert for anmoly72@gmail.com
create or replace function public.auto_grant_super_admin_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if lower(coalesce(new.email, '')) = 'anmoly72@gmail.com' then
    new.plan_tier := 'COMPLETE_PRO';
    new.is_pro := true;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_auto_grant_super_admin_profile on public.profiles;
create trigger trg_auto_grant_super_admin_profile
  before insert or update on public.profiles
  for each row
  execute function public.auto_grant_super_admin_profile();

-- 3. Guarantee RLS on `public.questions` NEVER blocks anmoly72@gmail.com
-- (preserves all free-trial, free-sample, and Pro entitlement rules cleanly)
drop policy if exists "questions_select_entitled" on public.questions;
create policy "questions_select_entitled"
  on public.questions
  for select
  to anon, authenticated
  using (
    -- 0. Permanent Founder / Super Admin full access via verified JWT email
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'anmoly72@gmail.com'
    -- 1. Existing free-trial quizzes
    or exists (
      select 1
      from public.quizzes qz
      where qz.is_free_trial = true
        and public.questions.id = any(qz.question_ids)
    )
    -- 2. Free sample micro-theme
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
