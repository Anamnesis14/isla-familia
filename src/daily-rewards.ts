/** Daily rewards helpers. */

export const DAILY_REWARDS = [10, 20, 30, 50, 80, 120, 200];

export function rewardForDay(streak: number): number {
  if (streak <= 0) return 0;
  const idx = Math.min(DAILY_REWARDS.length - 1, streak - 1);
  return DAILY_REWARDS[idx];
}

export function nextStreak(prevStreak: number, lastClaimDay: number, today: number): number {
  if (today === lastClaimDay) return prevStreak;
  if (today === lastClaimDay + 1) return prevStreak + 1;
  return 1;
}
