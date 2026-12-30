/** Quest system helpers (story). */

export type QuestStatus = 'locked' | 'available' | 'active' | 'complete' | 'claimed';

export type Quest = { id: string; name: string; description: string; rewardCoins: number; rewardXp: number; prereq?: string[] };

export function canStart(quest: Quest, completed: string[]): boolean {
  if (!quest.prereq || quest.prereq.length === 0) return true;
  return quest.prereq.every((p) => completed.includes(p));
}

export function startQuest(status: QuestStatus): QuestStatus {
  return status === 'available' ? 'active' : status;
}

export function completeQuest(status: QuestStatus): QuestStatus {
  return status === 'active' ? 'complete' : status;
}

export function claimQuest(status: QuestStatus): QuestStatus {
  return status === 'complete' ? 'claimed' : status;
}

export function isDone(status: QuestStatus): boolean {
  return status === 'claimed';
}
