// Sends monthly "log your payment" Web Push reminders.
//
// Called hourly by pg_cron (see migration 20261202120000_payment_reminders).
// Deployed with verify_jwt = false; it checks its own shared secret instead.
//
// Required function secrets:
//   REMINDER_CRON_SECRET  same value as the 'reminder_cron_secret' Vault secret
//   VAPID_PUBLIC_KEY      same value as VITE_VAPID_PUBLIC_KEY in Netlify
//   VAPID_PRIVATE_KEY     never leaves Supabase
//   VAPID_SUBJECT         site URL or mailto: (push services require one)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected automatically.

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { reminderDueOn } from './schedule.ts';

const NOTIFICATION = {
  title: 'Payment day 💸',
  body: 'Your debt payment is due today. Once it’s paid, log it in Penge.',
  url: '/log',
};

Deno.serve(async (req) => {
  const secret = Deno.env.get('REMINDER_CRON_SECRET');
  if (!secret || req.headers.get('x-cron-secret') !== secret) {
    return new Response('unauthorized', { status: 401 });
  }

  webpush.setVapidDetails(
    Deno.env.get('VAPID_SUBJECT')!,
    Deno.env.get('VAPID_PUBLIC_KEY')!,
    Deno.env.get('VAPID_PRIVATE_KEY')!,
  );

  const db = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  );

  // TODO: page through these once Penge has thousands of users.
  const { data: debts, error } = await db
    .from('debts')
    .select('id, user_id, payment_due_day')
    .not('payment_due_day', 'is', null);
  if (error) return json({ error: error.message }, 500);
  if (!debts.length) return json({ sent: 0 });

  const userIds = [...new Set(debts.map((d) => d.user_id))];
  const [{ data: settings }, { data: subs }] = await Promise.all([
    db.from('user_settings').select('user_id, timezone').in('user_id', userIds),
    db
      .from('push_subscriptions')
      .select('id, user_id, endpoint, p256dh, auth')
      .in('user_id', userIds),
  ]);
  const tzByUser = new Map(settings?.map((s) => [s.user_id, s.timezone]));

  const now = new Date();
  let sent = 0;
  let failed = 0;
  const expired: string[] = [];

  for (const debt of debts) {
    const userSubs = subs?.filter((s) => s.user_id === debt.user_id) ?? [];
    if (!userSubs.length) continue;

    const dueOn = reminderDueOn(
      now,
      debt.payment_due_day,
      tzByUser.get(debt.user_id) ?? null,
    );
    if (!dueOn) continue;

    // Claim this due date first; only the run that inserts the row sends.
    // Tradeoff: if every push then fails, we don't retry this month.
    const { data: claimed } = await db
      .from('payment_reminders_sent')
      .upsert(
        { debt_id: debt.id, due_on: dueOn },
        { onConflict: 'debt_id,due_on', ignoreDuplicates: true },
      )
      .select();
    if (!claimed?.length) continue;

    for (const sub of userSubs) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify(NOTIFICATION),
          { TTL: 60 * 60 * 12 },
        );
        sent++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        // 404/410 = the browser unsubscribed or the app was uninstalled.
        if (status === 404 || status === 410) expired.push(sub.id);
        else {
          failed++;
          console.error('push failed', status, (err as Error).message);
        }
      }
    }
  }

  if (expired.length) {
    await db.from('push_subscriptions').delete().in('id', expired);
  }

  return json({ sent, failed, expired: expired.length });
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
