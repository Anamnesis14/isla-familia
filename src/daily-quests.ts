/** Daily quests helpers. */

export type DailyQuest = { id: string; name: string; target: number; progress: number; rewardCoins: number };

export function isComplete(q: DailyQuest): boolean {
  return q.progress >= q.target;
}

export function addProgress(q: DailyQuest, amount: number): DailyQuest {
  return { ...q, progress: Math.min(q.target, q.progress + amount) };
}

export function resetDaily(q: DailyQuest): DailyQuest {
  return { ...q, progress: 0 };
}
