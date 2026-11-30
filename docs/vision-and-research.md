# Vision & research

## Origin

Penge started as a vague idea: "a personal finance social and gamification
app that helps people make smarter financial decisions and is encouraging to
people trying to spend less, save more, and pay off debt."

That's too broad to design anything from. Research and conversation narrowed
it down (full research conversation: https://claude.ai/share/2e82b045-30ef-475f-9d3e-81a96d2a6d95).

## Market research findings

- US credit card debt hit $1.263 trillion in Q2 2026; 93% of Americans plan
  money management changes in 2026 — demand for help exists.
- Money is already social: 42% of Gen Z practice "loud budgeting," 60%
  openly discuss money with friends. That activity happens on TikTok and
  Reddit, not inside a finance app — there's a gap.
- Budget tracking is a crowded, settled market. YNAB owns the methodology
  purist tier, Monarch owns the Mint-refugee tier. Don't compete on bank
  sync or budgeting methodology.
- The gamified/social finance graveyard is long: Payoff.com, WinWin
  (deadpooled), Long Game (acquired by Truist for retention/deposits, not a
  standalone success). FinKitty and Paidback are small indie players doing
  debt payoff + community. WeMoney (Australia) is the closest thing to a
  breakout, 1.6M+ downloads.
- Retention is the real risk: finance apps keep ~4.2% of users at day 30.
  Bank sync (Plaid) failures are a common reason people quit.

## Where we pushed back on the original idea

- "Social + gamified" is not a differentiator by itself — dozens of apps
  have tried it.
- Social features around money can backfire. **Leaderboards that compare
  dollar amounts shame the people you most want to encourage.** If you
  compare anything, compare effort and streaks, not amounts.
- People paying off debt have the least money to spend on a subscription.
- "Smarter financial decisions" is too broad — pick one specific moment.

## The specific moment Penge is for

Not a general budgeting app. Not a no-buy-challenge app. Specifically:
**someone with a large, slow-moving debt who is doing everything right but
the balance barely seems to move.**

Concrete anchor case discussed: a spouse with $150,000 in student loans, down
to $139,000. She's paid $11,000 and it still feels like nothing changed,
because a large share of each payment goes to interest, not principal.

The product's job: **show the progress the balance hides.**

## Mechanics that address this

- **Count up, not down.** Lead with "$11,000 paid," not "$139,000 left."
  Same facts, very different feeling.
- **Show the freedom date moving.** "This extra $200 moved your debt-free
  date 3 weeks closer." Days are easier to feel than dollars.
- **Show the principal share growing.** "In January, 40% of your payment hit
  principal. Now it's 46%." This number climbs even when the balance feels
  flat.
- **Track interest avoided.** Paying early/extra saves future interest — a
  running "interest you'll never pay" total is a real win most people never
  see reflected anywhere.
- **Smaller levels.** Every $5k paid is a level. $139k is overwhelming; $4k
  to the next level is doable.
- **Make it concrete.** "$11k is a year of car payments you've already
  wiped out." Translate abstract dollar amounts into relatable comparisons.
- **A small cheer squad.** A few real people (not a public leaderboard) get
  notified when a payment is logged and can react/encourage. Low effort,
  encouragement from people who actually know you.

## Important constraint: repayment strategy matters

If a loan is on an income-driven repayment plan or headed toward forgiveness
(e.g. PSLF), paying extra can actually cost the borrower money — it can
reduce or eliminate forgiveness benefit. **Penge must know which strategy a
user is on before it celebrates extra payments.** This is a real risk of the
product actively giving bad encouragement if ignored.

## Why manual entry, not bank/loan-servicer sync

- Plaid's Liabilities product can pull some student loan data, but servicer
  coverage is inconsistent and shifts over time (federal loans move between
  servicers).
- Bank/account sync is the single biggest reason people quit budgeting apps
  (per the retention research above).
- Student loan payments are typically monthly — manual entry of two numbers
  (amount paid, new balance) takes about 30 seconds.
- Manual entry may actually help: logging the payment yourself creates a
  small moment of noticing the win. Full automation risks the user never
  opening the app at all.

**Decision: build manual-entry-first. Only consider sync later if manual
entry turns out to be the actual point of friction for real users.**

## First mockup

A 3-screen static mockup was made early on (progress home, log-a-payment,
post-log celebration) — artifact link:
https://claude.ai/artifact/SswQcZn4tUVTrknK8Q9xT9. All numbers in it besides
the $150k / $139k anchor are placeholders. It's a visual direction reference,
not a spec.
