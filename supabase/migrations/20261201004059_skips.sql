-- ---------------------------------------------------------------------------
-- skips — the "skip log": purchases the user was tempted by and didn't make.
-- Gives a reason to open Penge between payments, and a jar of money the user
-- can choose to add to their next payment. Private to the owner.
-- ---------------------------------------------------------------------------
create table public.skips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  label text not null check (length(trim(label)) > 0),
  amount numeric(12, 2) not null check (amount > 0),
  skipped_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index skips_user_id_skipped_at_idx on public.skips (user_id, skipped_at desc);

alter table public.skips enable row level security;

create policy "skips_all_owner"
  on public.skips for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
