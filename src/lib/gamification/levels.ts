/**
 * Levels turn an overwhelming balance into doable steps: every $5,000 paid
 * off is a level. $139k is daunting; "$4k to the next level" is not.
 * (docs/vision-and-research.md)
 */
export const LEVEL_SIZE = 5000;

export interface LevelInfo {
  /** Human-facing level, starting at 1 before the first $5k is paid. */
  level: number;
  /** Total paid off this is based on (never negative). */
  paidTotal: number;
  /** Dollars paid at the start of the current level. */
  currentLevelFloor: number;
  /** Dollars paid that unlocks the next level. */
  nextLevelAt: number;
  /** How far into the current level, in dollars. */
  amountIntoLevel: number;
  /** Dollars still needed to reach the next level. */
  amountToNextLevel: number;
  /** Progress through the current level, 0..1. */
  progressToNext: number;
}

/**
 * Derive level state from the total amount paid off so far.
 * At $0 you're Level 1 with $5,000 to go; at exactly $5,000 you've just
 * reached Level 2.
 */
export function computeLevel(paidTotal: number): LevelInfo {
  const paid = Math.max(0, paidTotal);
  const completed = Math.floor(paid / LEVEL_SIZE);

  const currentLevelFloor = completed * LEVEL_SIZE;
  const nextLevelAt = currentLevelFloor + LEVEL_SIZE;
  const amountIntoLevel = paid - currentLevelFloor;

  return {
    level: completed + 1,
    paidTotal: paid,
    currentLevelFloor,
    nextLevelAt,
    amountIntoLevel,
    amountToNextLevel: nextLevelAt - paid,
    progressToNext: amountIntoLevel / LEVEL_SIZE,
  };
}

/**
 * Whether a payment that moved paid-off from `before` to `after` crossed at
 * least one level boundary — i.e. whether to show a level-up celebration.
 */
export function leveledUp(before: number, after: number): boolean {
  return computeLevel(after).level > computeLevel(before).level;
}
