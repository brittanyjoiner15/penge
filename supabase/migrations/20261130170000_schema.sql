-- Penge schema (Phase 2)
-- Translates docs/data-model.md into Postgres. Supabase provides auth.users;
-- everything here lives in the public schema. RLS policies and the
-- security-definer functions they depend on are added in later migrations.

-- Money is stored as numeric(12,2): cents-accurate up to ~10 billion, which
-- comfortably covers six-figure student-loan balances without float error.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

-- Repayment strategy. The app must know this before celebrating extra
-- payments: for idr/pslf borrowers, paying extra can reduce forgiveness
-- benefit (see docs/vision-and-research.md).
create type public.debt_strategy as enum ('standard', 'idr', 'pslf', 'other');

-- Lifecycle of a cheer-squad invite. An invite is 'pending' until the
-- invitee accepts it via the accept_cheer_invite() RPC, which flips it to
-- 'accepted' and attaches their member_id.
create type public.cheer_member_status as enum ('pending', 'accepted', 'revoked');

-- ---------------------------------------------------------------------------
-- profiles — one row per user, linked to Supabase Auth
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

comment on table public.profiles is
  'Public-facing user profile, 1:1 with auth.users. Seeded by the handle_new_user trigger on signup.';

-- ---------------------------------------------------------------------------
-- debts — single debt per user in v1
-- ---------------------------------------------------------------------------
create table public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  original_balance numeric(12, 2) not null check (original_balance >= 0),
  current_balance numeric(12, 2) not null check (current_balance >= 0),
  -- Annual interest rate as a percentage, e.g. 6.500 for 6.5% APR.
  interest_rate numeric(6, 3) not null check (interest_rate >= 0),
  minimum_payment numeric(12, 2) not null check (minimum_payment >= 0),
  strategy public.debt_strategy not null default 'standard',
  started_at date not null default current_date,
  created_at timestamptz not null default now(),
  -- v1 constraint: one debt per user (product-plan.md). Drop this when
  -- multi-debt support lands.
  unique (user_id)
);

-- ---------------------------------------------------------------------------
-- payments — a logged payment against a debt
-- ---------------------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  debt_id uuid not null references public.debts (id) on delete cascade,
  -- What the user paid this period.
  amount numeric(12, 2) not null check (amount >= 0),
  -- The new balance as entered by the user (from their statement).
  balance_after numeric(12, 2) not null check (balance_after >= 0),
  -- Derived at write time from the balance delta, then stored so historical
  -- charts don't have to replay the full payment history:
  --   principal_portion = previous_balance - balance_after
  --   interest_portion  = amount - principal_portion
  principal_portion numeric(12, 2) not null,
  interest_portion numeric(12, 2) not null,
  note text,
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index payments_debt_id_paid_at_idx
  on public.payments (debt_id, paid_at desc);

-- ---------------------------------------------------------------------------
-- cheer_squad_members — invites + accepted membership for one debt
-- ---------------------------------------------------------------------------
create table public.cheer_squad_members (
  id uuid primary key default gen_random_uuid(),
  debt_id uuid not null references public.debts (id) on delete cascade,
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  -- null until the invite is accepted via accept_cheer_invite().
  member_id uuid references public.profiles (id) on delete cascade,
  invite_token uuid not null default gen_random_uuid(),
  status public.cheer_member_status not null default 'pending',
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  unique (invite_token),
  -- A person can only be an accepted member of a given debt once. Pending
  -- rows (member_id null) are unaffected by this partial index.
  unique (debt_id, member_id)
);

create index cheer_squad_members_debt_id_idx
  on public.cheer_squad_members (debt_id);

-- ---------------------------------------------------------------------------
-- cheers — a reaction posted on a specific payment
-- ---------------------------------------------------------------------------
create table public.cheers (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade,
  emoji text,
  message text,
  created_at timestamptz not null default now(),
  -- A cheer carries an emoji, a message, or both — never nothing.
  check (emoji is not null or message is not null)
);

create index cheers_payment_id_idx on public.cheers (payment_id);

-- ---------------------------------------------------------------------------
-- comparisons — user-defined reference points for concrete comparisons
-- ("a trip to Japan = $4,000"). Private to the owner. (product-plan.md)
-- ---------------------------------------------------------------------------
create table public.comparisons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  label text not null,
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create index comparisons_user_id_idx on public.comparisons (user_id);
