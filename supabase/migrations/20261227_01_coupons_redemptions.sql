-- ============================================================================
-- Wave 1 / Order 1: Server-Verified Coupons, Redemptions & 100% Free Bypass
-- Idempotent, additive-only migration with strict RLS.
-- ============================================================================

-- 1. Extend public.coupons with expiry, max_redemptions & plan eligibility
--    while keeping full backwards compatibility with existing max_uses / used_count.
alter table public.coupons
  add column if not exists expires_at timestamptz null,
  add column if not exists max_redemptions int null check (max_redemptions is null or max_redemptions > 0),
  add column if not exists eligible_plans text[] not null default array['GS_PRO', 'COMPLETE_PRO']::text[],
  add column if not exists description text null,
  add column if not exists created_at timestamptz not null default now();

-- Backfill max_redemptions from existing max_uses where null
update public.coupons
set max_redemptions = max_uses
where max_redemptions is null;

comment on column public.coupons.expires_at is
  'Optional UTC expiry timestamp after which coupon cannot be validated or redeemed';
comment on column public.coupons.max_redemptions is
  'Canonical cap on total coupon redemptions (kept aligned with max_uses)';
comment on column public.coupons.eligible_plans is
  'Array of paid plan tiers eligible for this coupon: GS_PRO (₹399) and/or COMPLETE_PRO (₹699)';

-- Ensure RLS stays enabled on coupons (validated strictly server-side via service_role)
alter table public.coupons enable row level security;

-- 2. Coupon Redemptions ledger (enforces single-use per user at database level)
create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_code text not null references public.coupons(code) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_tier text not null check (plan_tier in ('GS_PRO', 'COMPLETE_PRO')),
  discount_percent int not null check (discount_percent between 1 and 100),
  original_amount_paise int not null check (original_amount_paise >= 0),
  final_amount_paise int not null check (final_amount_paise >= 0),
  payment_id uuid null references public.payments(id) on delete set null,
  is_free_bypass boolean not null default false,
  redeemed_at timestamptz not null default now(),
  unique (coupon_code, user_id)
);

create index if not exists idx_coupon_redemptions_user
  on public.coupon_redemptions (user_id, redeemed_at desc);

create index if not exists idx_coupon_redemptions_code
  on public.coupon_redemptions (coupon_code, redeemed_at desc);

alter table public.coupon_redemptions enable row level security;

drop policy if exists "coupon_redemptions_select_own" on public.coupon_redemptions;
create policy "coupon_redemptions_select_own"
  on public.coupon_redemptions
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Writes to coupon_redemptions are strictly server-only via service_role.

-- 3. Atomic RPC for Server-Verified 100% Free Coupon Bypass
--    Locks the coupon row (FOR UPDATE), verifies active/expiry/cap/plan/single-use,
--    inserts coupon_redemptions + zero-paise PAID payment receipt, increments used_count,
--    and upgrades public.profiles without downgrading COMPLETE_PRO.
create or replace function public.redeem_free_coupon_atomic(
  p_user_id uuid,
  p_coupon_code text,
  p_plan_tier text,
  p_original_amount_paise int,
  p_user_email text default '',
  p_user_full_name text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_coupon record;
  v_cap int;
  v_existing_redemption uuid;
  v_current_tier text;
  v_resolved_tier text;
  v_payment_id uuid;
  v_synthetic_order_id text;
begin
  if p_plan_tier not in ('GS_PRO', 'COMPLETE_PRO') then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Invalid paid plan tier.');
  end if;

  -- Lock coupon row to prevent concurrent over-redemption races
  select code, discount_percent, max_uses, max_redemptions, used_count, active, expires_at, eligible_plans
    into v_coupon
  from public.coupons
  where code = upper(trim(p_coupon_code))
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Coupon code not found.');
  end if;

  if not v_coupon.active then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'This coupon is no longer active.');
  end if;

  if v_coupon.expires_at is not null and v_coupon.expires_at <= now() then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'This coupon has expired.');
  end if;

  if v_coupon.discount_percent < 100 then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'This coupon is not eligible for 100% free activation.');
  end if;

  if v_coupon.eligible_plans is not null
     and cardinality(v_coupon.eligible_plans) > 0
     and not (p_plan_tier = any(v_coupon.eligible_plans)) then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'This coupon is not valid for the selected plan.');
  end if;

  v_cap := least(
    coalesce(v_coupon.max_uses, 2147483647),
    coalesce(v_coupon.max_redemptions, v_coupon.max_uses, 2147483647)
  );
  if v_coupon.used_count >= v_cap then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'This coupon has reached its redemption limit.');
  end if;

  select id into v_existing_redemption
  from public.coupon_redemptions
  where coupon_code = v_coupon.code
    and user_id = p_user_id;

  if v_existing_redemption is not null then
    return jsonb_build_object('ok', false, 'status', 409, 'error', 'You have already redeemed this coupon on your account.');
  end if;

  -- Ensure profile exists before FK payment insert
  insert into public.profiles (id, email, full_name, plan_tier, is_pro)
  values (p_user_id, coalesce(p_user_email, ''), p_user_full_name, 'FREE', false)
  on conflict (id) do nothing;

  select plan_tier into v_current_tier
  from public.profiles
  where id = p_user_id
  for update;

  if v_current_tier = 'COMPLETE_PRO' then
    return jsonb_build_object('ok', false, 'status', 409, 'error', 'You already have the Complete Prelims Pass active.');
  end if;

  if v_current_tier = 'GS_PRO' and p_plan_tier = 'GS_PRO' then
    return jsonb_build_object('ok', false, 'status', 409, 'error', 'You already have the GS-1 Foundation Pass active.');
  end if;

  v_resolved_tier := case
    when v_current_tier = 'COMPLETE_PRO' then 'COMPLETE_PRO'
    else p_plan_tier
  end;

  v_synthetic_order_id := 'free_coupon_' || replace(gen_random_uuid()::text, '-', '');

  insert into public.payments (
    user_id,
    razorpay_order_id,
    razorpay_payment_id,
    plan_tier,
    amount_paise,
    coupon_code,
    status
  )
  values (
    p_user_id,
    v_synthetic_order_id,
    'free_bypass_' || v_coupon.code,
    v_resolved_tier,
    0,
    v_coupon.code,
    'PAID'
  )
  returning id into v_payment_id;

  insert into public.coupon_redemptions (
    coupon_code,
    user_id,
    plan_tier,
    discount_percent,
    original_amount_paise,
    final_amount_paise,
    payment_id,
    is_free_bypass
  )
  values (
    v_coupon.code,
    p_user_id,
    v_resolved_tier,
    100,
    greatest(0, p_original_amount_paise),
    0,
    v_payment_id,
    true
  );

  update public.coupons
  set used_count = used_count + 1
  where code = v_coupon.code;

  update public.profiles
  set is_pro = true,
      plan_tier = v_resolved_tier
  where id = p_user_id;

  return jsonb_build_object(
    'ok', true,
    'status', 200,
    'planTier', v_resolved_tier,
    'orderId', v_synthetic_order_id,
    'paymentId', v_payment_id,
    'couponCode', v_coupon.code
  );
end;
$$;

revoke all on function public.redeem_free_coupon_atomic(uuid, text, text, int, text, text) from public, anon, authenticated;
grant execute on function public.redeem_free_coupon_atomic(uuid, text, text, int, text, text) to service_role;
