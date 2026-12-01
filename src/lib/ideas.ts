import { formatMoney } from '@/lib/format';
import { formatMonthsDuration } from '@/lib/phrasing';
import {
  extraMonthlyImpact,
  lumpSumImpact,
  type DebtSnapshot,
} from '@/lib/whatif';

/**
 * Concrete "things you could do" for the home screen, each priced out against
 * the user's own loan so the payoff is real, not generic advice. Only for
 * standard-repayment borrowers: paying extra can hurt IDR/PSLF borrowers.
 */
interface IdeaTemplate {
  title: string;
  detail: string;
  kind: 'monthly' | 'lump';
  amount: number;
}

const TEMPLATES: IdeaTemplate[] = [
  {
    title: 'Skip one takeout night a week',
    detail: 'About $160 a month redirected here.',
    kind: 'monthly',
    amount: 160,
  },
  {
    title: 'Cancel one subscription you forgot about',
    detail: '$15 a month you won’t miss.',
    kind: 'monthly',
    amount: 15,
  },
  {
    title: 'Round your payment up',
    detail: 'An extra $50 a month, set and forget.',
    kind: 'monthly',
    amount: 50,
  },
  {
    title: 'Send part of a tax refund or bonus',
    detail: 'A one-time $1,000.',
    kind: 'lump',
    amount: 1000,
  },
  {
    title: 'Sell something you don’t use',
    detail: 'A one-time $200 from the closet.',
    kind: 'lump',
    amount: 200,
  },
  {
    title: 'Do a no-spend weekend',
    detail: 'A one-time $100 you didn’t spend.',
    kind: 'lump',
    amount: 100,
  },
];

export interface Idea {
  title: string;
  detail: string;
  /** The payoff, e.g. "3 months sooner · $4,210 less interest". */
  payoff: string;
}

export function buildIdeas(
  base: DebtSnapshot,
  asOf: Date = new Date(),
): Idea[] {
  const ideas: Idea[] = [];
  for (const t of TEMPLATES) {
    const impact =
      t.kind === 'monthly'
        ? extraMonthlyImpact(base, t.amount, asOf)
        : lumpSumImpact(base, t.amount, asOf);
    if (!impact || impact.interestSaved < 1) continue;
    const parts: string[] = [];
    if (impact.monthsSaved > 0)
      parts.push(`${formatMonthsDuration(impact.monthsSaved)} sooner`);
    parts.push(`${formatMoney(impact.interestSaved)} less interest`);
    ideas.push({ title: t.title, detail: t.detail, payoff: parts.join(' · ') });
  }
  return ideas;
}

/** A stable pick per calendar day, so the card changes daily, not per render. */
export function ideaOfTheDay<T>(items: T[], asOf: Date = new Date()): number {
  if (items.length === 0) return 0;
  const day = Math.floor(asOf.getTime() / 86_400_000);
  return day % items.length;
}
