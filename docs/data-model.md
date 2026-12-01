# Data model (planned, not yet implemented)

Rough shape for the Postgres schema, assuming Supabase (Postgres + Auth +
Realtime). Not final — revisit once we're actually building.

## `profiles`
One row per user, linked to Supabase Auth.
- `id` — references `auth.users`
- `display_name`
- `avatar_url`

## `debts`
Single debt per user in v1 (see `product-plan.md`).
- `id`
- `user_id` — owner
- `name`
- `original_balance`
- `current_balance`
- `interest_rate`
- `minimum_payment`
- `strategy` — `standard` / `idr` / `pslf` / `other`
- `started_at`

## `payments`
- `id`
- `debt_id`
- `amount` — what was paid
- `balance_after` — new balance, as entered by the user
- `principal_portion`, `interest_portion` — derived: `principal_portion =
  previous_balance - balance_after`, `interest_portion = amount -
  principal_portion`. Stored (not recomputed each time) so historical charts
  don't need to replay the full payment history.
- `note`
- `paid_at`

## `cheer_squad_members`
- `id`
- `debt_id`
- `inviter_id`
- `member_id` — null until the invite is accepted
- `invite_token`
- `status` — `pending` / `accepted` / `revoked`

## `cheers`
- `id`
- `payment_id`
- `member_id` — who reacted
- `emoji` / `message`

## `comparisons`
User-defined reference points for the concrete "that's X" comparisons (see
`product-plan.md` — comparisons are user-customizable in v1). Framed to the
user as things they're tempted to spend on but are choosing debt freedom over
instead. Managed in Settings, with one-tap suggestions instead of seeded rows.
- `id`
- `user_id` — owner
- `label` — e.g. "a trip to Japan"
- `amount` — the reference dollar amount, e.g. `4000`
- `created_at`

A small default set may be seeded per user on debt setup so the feature isn't
empty on day one; those seeded rows are editable/deletable like any other.

## `skips`
The skip log: purchases the user was tempted by and didn't make. Skips since
the last payment form a "jar" the app nudges adding to the next payment
(skipping only helps the debt once the money goes to it). Not nudged for
IDR/PSLF borrowers. Private to the owner.
- `id`
- `user_id` — owner
- `label` — e.g. "a takeout night"
- `amount`
- `skipped_at`
- `created_at`

## `impulses`
Pause entries. `status` is `waiting | skipped | bought`; `decide_after`
defaults to 48 hours after creation. Deciding "skipped" also inserts a
`skips` row. Private to the owner.
- `id`, `user_id`, `label`, `amount`, `status`, `decide_after`, `decided_at`,
  `created_at`

## `user_settings`
Private per-user settings, 1:1 with profiles. Deliberately separate from
`profiles`, which cheer-squad connections can read.
- `user_id`
- `hourly_pay` — nullable; enables "hours of work" in Pause. Settings accepts
  an annual salary and divides by 2,080 hours.
- `updated_at`

## Access rules (sketch)

- A debt's owner has full read/write on their own `debts` and `payments`.
- An **accepted** cheer squad member gets read-only access to the one debt
  they were invited to (and its payments), plus the ability to post cheers.
  They never see other users' debts.
- No cross-user dollar comparisons are ever exposed by the data layer — this
  is a deliberate constraint from the research (leaderboards shame people),
  not just a UI choice.
- Invite acceptance should go through a token-based flow rather than opening
  up broad row visibility on `cheer_squad_members` — needs a small
  server-side function rather than a naive row-level-security policy, since
  the invitee can't be matched by `member_id` until they've accepted.
