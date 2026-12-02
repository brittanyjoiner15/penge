# Penge

Penge is a progressive web app that helps people paying off large, slow-moving
debts (student loans, etc.) see progress the raw balance hides — and gives
them a small cheer squad to help carry the long slog.

## Stack

Vite + React + TypeScript (installable PWA), Tailwind CSS, Supabase
(Postgres + Auth + Realtime), Vitest. See
[`docs/tech-stack.md`](./docs/tech-stack.md) for the why.

## Getting started

Requirements: Node 20+, and the [Supabase CLI](https://supabase.com/docs/guides/local-development)
plus Docker for the local database.

```bash
npm install

# Start the local Supabase stack (Postgres, Auth, Studio). This applies the
# migrations in supabase/migrations and prints your local API URL + anon key.
supabase start

# Point the app at local Supabase:
cp .env.example .env.local
# then paste the API URL -> VITE_SUPABASE_URL and anon key -> VITE_SUPABASE_ANON_KEY
# (re-print them any time with `supabase status`)

npm run dev
```

Useful scripts: `npm run build`, `npm run test`, `npm run lint`,
`npm run typecheck`.

### Database types

`src/lib/supabase/database.types.ts` is generated from the schema. After
changing a migration, regenerate it:

```bash
supabase gen types typescript --local > src/lib/supabase/database.types.ts
```

## Payment reminders (Web Push)

At onboarding (or in Settings) users pick the day their payment is due. An
hourly `pg_cron` job calls the `send-payment-reminders` Edge Function, which
sends a push at 9am in the user's timezone on that day (29–31 fall back to the
last day of shorter months).

One-time setup for the hosted project:

1. Generate VAPID keys: `npx web-push generate-vapid-keys`
2. Netlify env: set `VITE_VAPID_PUBLIC_KEY` to the public key, then redeploy.
3. Apply the migration: `supabase db push`
4. Function secrets (Dashboard → Edge Functions → Secrets, or `supabase secrets set`):
   `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (e.g. the site URL `https://penge.netlify.app`),
   and `REMINDER_CRON_SECRET` (any long random string, e.g. `openssl rand -hex 32`).
5. Deploy the function: `supabase functions deploy send-payment-reminders`
6. Give the cron job its URL and secret (SQL editor):
   ```sql
   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
   select vault.create_secret('<same REMINDER_CRON_SECRET>', 'reminder_cron_secret');
   ```

iPhone users only get push after adding Penge to their Home Screen (iOS 16.4+).

## Project docs

- [`docs/vision-and-research.md`](./docs/vision-and-research.md) — why this
  app exists, who it's for, and what the market research said
- [`docs/product-plan.md`](./docs/product-plan.md) — scope decisions, screens,
  resolved product decisions, and build phases
- [`docs/data-model.md`](./docs/data-model.md) — the schema (implemented in
  `supabase/migrations`)
- [`docs/tech-stack.md`](./docs/tech-stack.md) — stack choices and why
