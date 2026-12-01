# Product plan

## V1 scope decisions

- **Persona**: one person with a large, slow-moving debt (anchor case:
  student loans). Not a general budgeting app, not a no-buy-challenge app.
- **Debts**: single debt per user in v1 (not multiple loans/accounts). Keeps
  the data model and UI simple and matches the real anchor use case.
- **Entry**: manual only. No bank or loan-servicer sync in v1 (see
  `vision-and-research.md` for why).
- **Strategy-aware**: the app must capture whether the user is on a standard,
  income-driven (IDR), or PSLF-track repayment plan, since celebrating extra
  payments can be actively bad advice for IDR/PSLF borrowers.
- **Social**: a small "cheer squad" is in scope for v1 (not deferred to
  later) — invite a few people, they see progress on that one debt and can
  react to logged payments. Explicitly **not** a leaderboard, and never
  compares dollar amounts between people.

## Screens (v1)

1. **Onboarding** — enter debt basics (name, balance, interest rate, minimum
   payment) and pick repayment strategy.
2. **Home / progress** — the core screen:
   - amount paid so far (counts up)
   - debt-free date estimate, and how it's moved
   - principal-vs-interest share trend
   - running interest avoided
   - current level (every $5k paid) and progress to next level
   - cheer squad activity (recent reactions)
3. **Log a payment** — amount paid + new balance (two numbers), optional
   note. Principal/interest split is derived from the balance delta, not
   assumed from a formula — this matches what a real statement would show
   better than an estimate.
4. **Celebration** (post-log) — level-up state if applicable, debt-free date
   movement, a concrete comparison ("that's a year of car payments"),
   prompts the cheer squad gets notified.
5. **Pause** (added 2026-12-01) — for the moment of temptation. Enter an item
   and price; see the trade-off in the user's terms (days sooner debt-free,
   interest, share of a level, hours of work if pay is set). Decide: Skip it
   (→ skip jar), Wait 48h (comes back as "ready to decide"), or Buy it (no
   guilt). Loan framing is replaced with "money kept" for IDR/PSLF.
6. **Navigation** — bottom tab bar with square icon tiles: Home · Pause ·
   Log (primary, center) · Settings. Squad joins when the cheer squad ships.
7. **Cheer squad** — invite link/flow, member list, activity feed of
   reactions on past payments.

## Resolved product decisions

These were the open questions. Resolved 2026-11-30 before scaffolding:

- **Cheer squad invite UX** — shareable, token-based link + in-app join flow.
  No email infra needed in v1. The owner generates an invite link (backed by
  `cheer_squad_members.invite_token`) and shares it however they like. The
  invitee opens the link, signs in via Supabase Auth, the token is validated
  server-side, and their `member_id` is attached with status → `accepted`.
- **Debt-free date projection** — show **both**, leading with the user's
  recent pace. The pace-based date is the hero number; the minimums-only date
  is shown as a faded baseline. The *gap between them* ("your extra effort
  bought you ~6 years") carries the motivation, matching the vision's "show
  the freedom date moving." Pace is a rolling 3-month average so a single
  unusual payment doesn't swing the projection wildly.
- **IDR/PSLF handling (v1)** — suppress the "extra payment" celebration
  language and show a short explainer about why paying more isn't necessarily
  better for forgiveness-track borrowers. Keep the otherwise-standard screens.
  A fuller reframe (qualifying-payments counter like 48/120, forgiveness date
  as the hero metric instead of a payoff date) is deferred past v1.
- **Milestone comparisons** — **user-customizable**. The user defines their
  own reference points (e.g. "a trip to Japan = $4,000") and comparisons are
  computed against those. More meaningful than a fixed system list, at the
  cost of a little onboarding/settings surface and a place to store them (see
  `data-model.md`). A small default set can be seeded so the feature isn't
  empty on day one.

## Build phases (sequencing, once we start writing code again)

1. Repo + tooling scaffold
2. Data model + backend auth
3. Auth + onboarding (get a real user + real debt stored)
4. Gamification math as its own tested logic (levels, debt-free date
   projection, interest-avoided calc) — get this right before building UI
   around it
5. Home + log-payment + celebration screens wired to real data
6. Cheer squad (invite flow, reactions)
7. Analytics on the key funnel moments (signup, debt setup, payment logged,
   cheer sent, invite accepted) — retention is the known risk for this
   category, so this should exist early, not bolted on later
8. Deploy
