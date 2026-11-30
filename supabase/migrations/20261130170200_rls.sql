-- Penge Row-Level Security (Phase 2)
--
-- Access model (docs/data-model.md):
--   * A debt's owner has full read/write on their debt and its payments.
--   * An ACCEPTED cheer-squad member has read-only access to the one debt
--     they were invited to and its payments, and can post cheers.
--   * No cross-user dollar comparisons are ever exposed by the data layer.
--   * comparisons are private to their owner.
--
-- All table access goes through the SECURITY DEFINER helpers from the
-- functions migration to avoid recursive policy evaluation.

alter table public.profiles enable row level security;
alter table public.debts enable row level security;
alter table public.payments enable row level security;
alter table public.cheer_squad_members enable row level security;
alter table public.cheers enable row level security;
alter table public.comparisons enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

-- Read your own profile, plus the profiles of people you share a cheer-squad
-- connection with (so names/avatars show up in a squad's activity feed).
create policy "profiles_select_self_or_connected"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.shares_cheer_connection(id));

-- The handle_new_user trigger normally creates this row; allow a user to
-- (re)create or edit only their own.
create policy "profiles_insert_self"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "profiles_update_self"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- debts
-- ---------------------------------------------------------------------------

create policy "debts_select_owner_or_member"
  on public.debts for select
  to authenticated
  using (user_id = auth.uid() or public.is_accepted_cheer_member(id));

create policy "debts_insert_owner"
  on public.debts for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "debts_update_owner"
  on public.debts for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "debts_delete_owner"
  on public.debts for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- payments — owner writes, owner + accepted members read
-- ---------------------------------------------------------------------------

create policy "payments_select_owner_or_member"
  on public.payments for select
  to authenticated
  using (
    public.is_debt_owner(debt_id)
    or public.is_accepted_cheer_member(debt_id)
  );

create policy "payments_insert_owner"
  on public.payments for insert
  to authenticated
  with check (public.is_debt_owner(debt_id));

create policy "payments_update_owner"
  on public.payments for update
  to authenticated
  using (public.is_debt_owner(debt_id))
  with check (public.is_debt_owner(debt_id));

create policy "payments_delete_owner"
  on public.payments for delete
  to authenticated
  using (public.is_debt_owner(debt_id));

-- ---------------------------------------------------------------------------
-- cheer_squad_members
--
-- Acceptance happens through accept_cheer_invite() (SECURITY DEFINER), so no
-- SELECT/UPDATE policy needs to expose pending rows by token. Owners manage
-- invites; accepted members can see the roster of the debt they belong to.
-- ---------------------------------------------------------------------------

create policy "cheer_members_select_owner_or_member"
  on public.cheer_squad_members for select
  to authenticated
  using (
    public.is_debt_owner(debt_id)
    or public.is_accepted_cheer_member(debt_id)
  );

-- Owner creates invites for their own debt.
create policy "cheer_members_insert_owner"
  on public.cheer_squad_members for insert
  to authenticated
  with check (inviter_id = auth.uid() and public.is_debt_owner(debt_id));

-- Owner can revoke / manage invites. (Acceptance is done via the RPC, which
-- runs as definer and is not subject to this policy.)
create policy "cheer_members_update_owner"
  on public.cheer_squad_members for update
  to authenticated
  using (public.is_debt_owner(debt_id))
  with check (public.is_debt_owner(debt_id));

create policy "cheer_members_delete_owner"
  on public.cheer_squad_members for delete
  to authenticated
  using (public.is_debt_owner(debt_id));

-- ---------------------------------------------------------------------------
-- cheers — anyone who can see the payment can see its cheers; you post as
-- yourself, and can edit/remove only your own.
-- ---------------------------------------------------------------------------

create policy "cheers_select_payment_visible"
  on public.cheers for select
  to authenticated
  using (public.can_access_payment(payment_id));

create policy "cheers_insert_self"
  on public.cheers for insert
  to authenticated
  with check (
    member_id = auth.uid()
    and public.can_access_payment(payment_id)
  );

create policy "cheers_update_self"
  on public.cheers for update
  to authenticated
  using (member_id = auth.uid())
  with check (member_id = auth.uid());

create policy "cheers_delete_self"
  on public.cheers for delete
  to authenticated
  using (member_id = auth.uid());

-- ---------------------------------------------------------------------------
-- comparisons — fully private to their owner
-- ---------------------------------------------------------------------------

create policy "comparisons_all_owner"
  on public.comparisons for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
