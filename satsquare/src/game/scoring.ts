const MAX_POINTS = 1000;
const STREAK_BONUS = 100;
const MAX_STREAK_BONUS = 500;

/** How a prize pot is shared between the first three players, in percent. */
export const PRIZE_SPLIT = [50, 30, 20] as const;

/** A right answer earns 1000 points at once and 500 at the last second, plus a bonus for a streak. */
export function answerPoints(elapsedMs: number, limitSeconds: number, streak: number): number {
  const used = Math.min(1, Math.max(0, elapsedMs / (limitSeconds * 1000)));
  const bonus = Math.min(MAX_STREAK_BONUS, Math.max(0, streak - 1) * STREAK_BONUS);
  return Math.round(MAX_POINTS * (1 - used / 2)) + bonus;
}

export function prizeFor(rank: number, pot: number): number {
  return Math.floor((pot * (PRIZE_SPLIT[rank - 1] ?? 0)) / 100);
}
