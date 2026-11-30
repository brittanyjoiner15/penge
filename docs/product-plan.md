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
5. **Cheer squad** — invite link/flow, member list, activity feed of
   reactions on past payments.

## Open product questions to resolve before/while building

- What's the actual UX for inviting a cheer squad member without email
  sending infra in place yet? (shareable link + in-app join flow is the
  likely v1 answer — needs a decision before building that screen)
- How is the debt-free date projected — off the minimum payment, the user's
  recent payment pace, or both shown side by side?
- What happens on a strategy of IDR/PSLF — does the app simply suppress the
  "extra payment" celebration language, or actively explain why paying more
  isn't necessarily better for that user?
- Milestone comparisons ("a year of car payments") — are these
  user-customizable or system-generated from fixed reference amounts?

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
