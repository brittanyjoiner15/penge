-- Penge functions & triggers (Phase 2)
--
-- The access-check helpers below are SECURITY DEFINER and deliberately
-- bypass RLS when they run. That is what lets an RLS policy on one table
-- (e.g. payments) consult another table (debts, cheer_squad_members)
-- WITHOUT triggering recursive policy evaluation. Each is marked STABLE and
-- pins search_path to public for safety.

-- ---------------------------------------------------------------------------
-- Access-check helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_debt_owner(_debt_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from debts d
    where d.id = _debt_id
      and d.user_id = auth.uid()
  );
$$;

create or replace function public.is_accepted_cheer_member(_debt_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from cheer_squad_members m
    where m.debt_id = _debt_id
      and m.member_id = auth.uid()
      and m.status = 'accepted'
  );
$$;

-- True if the current user may read the given payment: either they own the
-- parent debt or they are an accepted cheer-squad member of it.
create or replace function public.can_access_payment(_payment_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from payments p
    join debts d on d.id = p.debt_id
    where p.id = _payment_id
      and (
        d.user_id = auth.uid()
        or public.is_accepted_cheer_member(d.id)
      )
  );
$$;

-- True if the current user and _profile_id share an accepted cheer-squad
-- connection (owner<->member either direction, or co-members of one debt).
-- Gates which profiles a user may read, so names/avatars only leak to people
-- actually in the same cheer squad.
create or replace function public.shares_cheer_connection(_profile_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    -- I own a debt that _profile_id is an accepted member of.
    select 1
    from debts d
    join cheer_squad_members m on m.debt_id = d.id
    where d.user_id = auth.uid()
      and m.member_id = _profile_id
      and m.status = 'accepted'
    union all
    -- _profile_id owns a debt that I'm an accepted member of.
    select 1
    from debts d
    join cheer_squad_members m on m.debt_id = d.id
    where d.user_id = _profile_id
      and m.member_id = auth.uid()
      and m.status = 'accepted'
    union all
    -- We are both accepted members of the same debt.
    select 1
    from cheer_squad_members m1
    join cheer_squad_members m2 on m1.debt_id = m2.debt_id
    where m1.member_id = auth.uid()
      and m1.status = 'accepted'
      and m2.member_id = _profile_id
      and m2.status = 'accepted'
  );
$$;

-- ---------------------------------------------------------------------------
-- Seed a profile row whenever a new auth user is created
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    -- Prefer a display_name passed in signup metadata, else the email local-part.
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- accept_cheer_invite — token-based join flow
--
-- A pending invite can't be matched to the invitee by member_id (it's null
-- until they accept), so acceptance can't be a plain RLS-guarded UPDATE.
-- This SECURITY DEFINER RPC validates the token server-side and attaches the
-- caller as the member. The anon/public SELECT on cheer_squad_members stays
-- closed; the token is the only thing an invitee needs.
-- ---------------------------------------------------------------------------

create or replace function public.accept_cheer_invite(_token uuid)
returns public.cheer_squad_members
language plpgsql
security definer
set search_path = public
as $$
declare
  _invite public.cheer_squad_members;
  _owner_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Must be signed in to accept an invite'
      using errcode = '28000';
  end if;

  select cm.*
    into _invite
  from cheer_squad_members cm
  where cm.invite_token = _token
    and cm.status = 'pending'
  for update;

  if _invite.id is null then
    raise exception 'Invalid or already-used invite'
      using errcode = 'P0002';
  end if;

  select d.user_id
    into _owner_id
  from debts d
  where d.id = _invite.debt_id;

  -- The debt owner can't be their own cheer-squad member.
  if _owner_id = auth.uid() then
    raise exception 'You cannot join the cheer squad for your own debt'
      using errcode = '22023';
  end if;

  -- Idempotency / no-duplicates: if already an accepted member of this debt,
  -- just revoke this redundant pending invite and surface the existing row.
  if exists (
    select 1 from cheer_squad_members
    where debt_id = _invite.debt_id
      and member_id = auth.uid()
      and status = 'accepted'
  ) then
    update cheer_squad_members
      set status = 'revoked'
      where id = _invite.id;
    select * into _invite
      from cheer_squad_members
      where debt_id = _invite.debt_id
        and member_id = auth.uid()
        and status = 'accepted'
      limit 1;
    return _invite;
  end if;

  update cheer_squad_members
    set member_id = auth.uid(),
        status = 'accepted',
        accepted_at = now()
    where id = _invite.id
    returning * into _invite;

  return _invite;
end;
$$;

-- The RPC is the only sanctioned write path for acceptance; expose it to
-- signed-in users.
revoke all on function public.accept_cheer_invite(uuid) from public;
grant execute on function public.accept_cheer_invite(uuid) to authenticated;
