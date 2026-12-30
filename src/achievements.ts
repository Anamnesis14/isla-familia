/** Achievements helpers. */

export type Achievement = { id: string; name: string; description: string; rewardCoins: number; rewardXp: number };

export function isUnlocked(id: string, unlocked: string[]): boolean {
  return unlocked.includes(id);
}

export function unlock(id: string, unlocked: string[]): string[] {
  if (unlocked.includes(id)) return unlocked;
  return [...unlocked, id];
}

export function progressPercent(unlockedCount: number, totalCount: number): number {
  if (totalCount <= 0) return 100;
  return Math.round((unlockedCount / totalCount) * 100);
}
