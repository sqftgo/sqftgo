-- Buyer contact credits: 3 free unlocks + paid bonus packs (+5).
-- Mutations go through service_role / SECURITY DEFINER RPCs; buyers may read their own wallet.

create table if not exists public.buyer_contact_wallets (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  free_limit integer not null default 3
    constraint buyer_contact_wallets_free_limit_nonneg check (free_limit >= 0),
  bonus_credits integer not null default 0
    constraint buyer_contact_wallets_bonus_nonneg check (bonus_credits >= 0),
  used_credits integer not null default 0
    constraint buyer_contact_wallets_used_nonneg check (used_credits >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.buyer_contact_wallets is
  'Lifetime buyer contact/inquiry credits. Remaining = free_limit + bonus_credits - used_credits.';

create or replace function public.set_buyer_contact_wallets_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists buyer_contact_wallets_set_updated_at on public.buyer_contact_wallets;
create trigger buyer_contact_wallets_set_updated_at
  before update on public.buyer_contact_wallets
  for each row execute function public.set_buyer_contact_wallets_updated_at();

create table if not exists public.buyer_contact_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  credits_granted integer not null
    constraint buyer_contact_orders_credits_pos check (credits_granted >= 1),
  amount_paise integer not null
    constraint buyer_contact_orders_amount_nonneg check (amount_paise >= 0),
  currency text not null default 'INR'
    constraint buyer_contact_orders_currency_len check (char_length(trim(currency)) = 3),
  status text not null default 'created'
    constraint buyer_contact_orders_status_check
      check (status in ('created', 'paid', 'failed')),
  provider text not null default 'razorpay',
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  razorpay_signature text,
  receipt text,
  notes jsonb not null default '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists buyer_contact_orders_user_id_idx
  on public.buyer_contact_orders (user_id, created_at desc);

create index if not exists buyer_contact_orders_status_idx
  on public.buyer_contact_orders (status);

comment on table public.buyer_contact_orders is
  'Razorpay (or admin) orders that grant bonus buyer contact credits.';

create or replace function public.set_buyer_contact_orders_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists buyer_contact_orders_set_updated_at on public.buyer_contact_orders;
create trigger buyer_contact_orders_set_updated_at
  before update on public.buyer_contact_orders
  for each row execute function public.set_buyer_contact_orders_updated_at();

-- Ensure a wallet row exists for a buyer.
create or replace function public.ensure_buyer_contact_wallet(p_user_id uuid)
returns public.buyer_contact_wallets
language plpgsql
security definer
set search_path = public
as $$
declare
  wallet public.buyer_contact_wallets;
begin
  insert into public.buyer_contact_wallets (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  select * into wallet
  from public.buyer_contact_wallets
  where user_id = p_user_id;

  return wallet;
end;
$$;

revoke execute on function public.ensure_buyer_contact_wallet(uuid) from public, anon, authenticated;
grant execute on function public.ensure_buyer_contact_wallet(uuid) to service_role;

-- Atomically consume one credit when remaining > 0.
create or replace function public.consume_buyer_contact_credit(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  wallet public.buyer_contact_wallets;
  remaining integer;
begin
  wallet := public.ensure_buyer_contact_wallet(p_user_id);
  remaining := wallet.free_limit + wallet.bonus_credits - wallet.used_credits;

  if remaining <= 0 then
    return jsonb_build_object(
      'ok', false,
      'code', 'CONTACT_CREDITS_EXHAUSTED',
      'freeLimit', wallet.free_limit,
      'bonusCredits', wallet.bonus_credits,
      'usedCredits', wallet.used_credits,
      'remaining', 0
    );
  end if;

  update public.buyer_contact_wallets
  set used_credits = used_credits + 1
  where user_id = p_user_id
    and (free_limit + bonus_credits - used_credits) > 0
  returning * into wallet;

  if wallet is null then
    return jsonb_build_object(
      'ok', false,
      'code', 'CONTACT_CREDITS_EXHAUSTED',
      'remaining', 0
    );
  end if;

  remaining := wallet.free_limit + wallet.bonus_credits - wallet.used_credits;

  return jsonb_build_object(
    'ok', true,
    'freeLimit', wallet.free_limit,
    'bonusCredits', wallet.bonus_credits,
    'usedCredits', wallet.used_credits,
    'remaining', remaining
  );
end;
$$;

revoke execute on function public.consume_buyer_contact_credit(uuid) from public, anon, authenticated;
grant execute on function public.consume_buyer_contact_credit(uuid) to service_role;

-- Grant bonus credits (purchase or admin).
create or replace function public.grant_buyer_contact_credits(p_user_id uuid, p_credits integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  wallet public.buyer_contact_wallets;
  remaining integer;
begin
  if p_credits is null or p_credits < 1 then
    raise exception 'p_credits must be >= 1';
  end if;

  perform public.ensure_buyer_contact_wallet(p_user_id);

  update public.buyer_contact_wallets
  set bonus_credits = bonus_credits + p_credits
  where user_id = p_user_id
  returning * into wallet;

  remaining := wallet.free_limit + wallet.bonus_credits - wallet.used_credits;

  return jsonb_build_object(
    'ok', true,
    'freeLimit', wallet.free_limit,
    'bonusCredits', wallet.bonus_credits,
    'usedCredits', wallet.used_credits,
    'remaining', remaining,
    'granted', p_credits
  );
end;
$$;

revoke execute on function public.grant_buyer_contact_credits(uuid, integer) from public, anon, authenticated;
grant execute on function public.grant_buyer_contact_credits(uuid, integer) to service_role;

-- Best-effort rollback after a failed inquiry insert.
create or replace function public.refund_buyer_contact_credit(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  wallet public.buyer_contact_wallets;
  remaining integer;
begin
  update public.buyer_contact_wallets
  set used_credits = greatest(0, used_credits - 1)
  where user_id = p_user_id
  returning * into wallet;

  if wallet is null then
    return jsonb_build_object('ok', false);
  end if;

  remaining := wallet.free_limit + wallet.bonus_credits - wallet.used_credits;

  return jsonb_build_object(
    'ok', true,
    'freeLimit', wallet.free_limit,
    'bonusCredits', wallet.bonus_credits,
    'usedCredits', wallet.used_credits,
    'remaining', remaining
  );
end;
$$;

revoke execute on function public.refund_buyer_contact_credit(uuid) from public, anon, authenticated;
grant execute on function public.refund_buyer_contact_credit(uuid) to service_role;

alter table public.buyer_contact_wallets enable row level security;
alter table public.buyer_contact_orders enable row level security;

revoke all on table public.buyer_contact_wallets from anon, authenticated, public;
revoke all on table public.buyer_contact_orders from anon, authenticated, public;
grant select on table public.buyer_contact_wallets to authenticated;
grant all on table public.buyer_contact_wallets to service_role;
grant all on table public.buyer_contact_orders to service_role;

create policy "buyer_contact_wallets_select_own_or_admin"
  on public.buyer_contact_wallets
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'admin'
        and p.status = 'active'
    )
  );
