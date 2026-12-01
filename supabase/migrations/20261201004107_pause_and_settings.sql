-- ---------------------------------------------------------------------------
-- user_settings — private per-user settings. Kept off `profiles` on purpose:
-- profiles are readable by cheer-squad connections, and pay must never be.
-- ---------------------------------------------------------------------------
create table public.user_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  -- Hourly pay for the "hours of work" comparison. Null = feature off.
  hourly_pay numeric(10, 2) check (hourly_pay is null or hourly_pay > 0),
  updated_at timestamptz not null default now()
);

alter table public.user_settings enable row level security;

create policy "user_settings_all_owner"
  on public.user_settings for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- impulses — the Pause section: things the user is tempted to buy, weighed
-- before deciding. "waiting" items sit for 48 hours, then come back up.
-- Deciding "skipped" also adds a row to `skips` (done by the client).
-- ---------------------------------------------------------------------------
create type public.impulse_status as enum ('waiting', 'skipped', 'bought');

create table public.impulses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  label text not null check (length(trim(label)) > 0),
  amount numeric(12, 2) not null check (amount > 0),
  status public.impulse_status not null default 'waiting',
  decide_after timestamptz not null default (now() + interval '48 hours'),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create index impulses_user_id_created_at_idx on public.impulses (user_id, created_at desc);

alter table public.impulses enable row level security;

create policy "impulses_all_owner"
  on public.impulses for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
