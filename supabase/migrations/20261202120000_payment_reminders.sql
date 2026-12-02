-- Monthly payment reminders via Web Push.
--
-- Flow: the user picks a due day (1–31) at onboarding or in Settings and
-- allows notifications on a device. An hourly pg_cron job calls the
-- send-payment-reminders Edge Function, which sends a push on the due day at
-- 9am in the user's timezone.

-- ---------------------------------------------------------------------------
-- Due day lives on the debt (it's a property of the loan, not the person).
-- 29–31 fall back to the last day of shorter months (handled in the function).
-- ---------------------------------------------------------------------------
alter table public.debts
  add column payment_due_day smallint
    check (payment_due_day between 1 and 31);

-- IANA timezone, e.g. 'America/New_York', captured from the browser so the
-- reminder lands at 9am local. Null = function falls back to a default.
alter table public.user_settings
  add column timezone text;

-- ---------------------------------------------------------------------------
-- push_subscriptions — one row per device/browser that allowed notifications
-- ---------------------------------------------------------------------------
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- The push service URL is unique per browser install, so it's the natural key.
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create index push_subscriptions_user_id_idx
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

create policy "push_subscriptions_select_owner"
  on public.push_subscriptions for select
  to authenticated
  using (user_id = auth.uid());

create policy "push_subscriptions_delete_owner"
  on public.push_subscriptions for delete
  to authenticated
  using (user_id = auth.uid());

-- Inserts go through save_push_subscription() below instead of a policy: if a
-- device was last used by a different account, the endpoint row belongs to
-- them and a plain RLS upsert would fail. The function reassigns it.
create or replace function public.save_push_subscription(
  _endpoint text,
  _p256dh text,
  _auth text,
  _user_agent text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (auth.uid(), _endpoint, _p256dh, _auth, _user_agent)
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        user_agent = excluded.user_agent;
end;
$$;

revoke all on function public.save_push_subscription(text, text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- payment_reminders_sent — dedupe log so each due date is reminded once,
-- even though the cron runs hourly. Service-role only (RLS on, no policies).
-- ---------------------------------------------------------------------------
create table public.payment_reminders_sent (
  debt_id uuid not null references public.debts (id) on delete cascade,
  -- The local calendar date the reminder was for.
  due_on date not null,
  sent_at timestamptz not null default now(),
  primary key (debt_id, due_on)
);

alter table public.payment_reminders_sent enable row level security;

-- ---------------------------------------------------------------------------
-- Hourly cron → Edge Function. The project URL and shared secret are read from
-- Vault at run time so nothing environment-specific is committed here. Until
-- both Vault secrets exist (see README → Payment reminders), the job no-ops.
-- ---------------------------------------------------------------------------
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'send-payment-reminders',
  '0 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
      || '/functions/v1/send-payment-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'reminder_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  )
  where exists (select 1 from vault.decrypted_secrets where name = 'project_url')
    and exists (select 1 from vault.decrypted_secrets where name = 'reminder_cron_secret');
  $$
);
