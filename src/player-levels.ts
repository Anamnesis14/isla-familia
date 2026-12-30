/** Player (explorer) level progression. Mirrors the §10 design. */

export type PlayerLevel = {
  level: number;
  title: string;
  unlocks: string;
};

export const PLAYER_LEVELS: PlayerLevel[] = [
  { level: 1, title: 'Newcomer', unlocks: 'movement, interaction and gathering' },
  { level: 3, title: 'Villager', unlocks: 'inventory' },
  { level: 5, title: 'Adventurer', unlocks: 'first spell' },
  { level: 8, title: 'Wanderer', unlocks: 'dash and traversal' },
  { level: 10, title: 'Apprentice', unlocks: 'specialization' },
  { level: 15, title: 'Explorer', unlocks: 'gliding and wings' },
  { level: 20, title: 'Enchanter', unlocks: 'companion evolution' },
  { level: 25, title: 'Hero', unlocks: 'second specialization' },
  { level: 30, title: 'Guardian', unlocks: 'ultimate' },
  { level: 35, title: 'Elite Guardian', unlocks: 'advanced combat and magical mounts' },
  { level: 40, title: 'Master', unlocks: 'temporary flight' },
  { level: 45, title: 'Legendary', unlocks: 'transformation' },
  { level: 50, title: 'Celestial Guardian', unlocks: 'aura, costume and advanced powers' },
];

export const MAX_PLAYER_LEVEL = 50;

/** Cumulative XP required to reach each level. Tuned so story finishes at 30-35. */
export const PLAYER_XP_THRESHOLDS: Record<number, number> = {
  1: 0,
  3: 100,
  5: 300,
  8: 700,
  10: 1100,
  15: 2200,
  20: 3800,
  25: 6000,
  30: 8800,
  35: 12200,
  40: 16200,
  45: 20800,
  50: 26000,
};

export function playerLevelForXp(xp: number): number {
  const safe = Math.max(0, Math.floor(xp || 0));
  let level = 1;
  for (const entry of PLAYER_LEVELS) {
    if (safe >= (PLAYER_XP_THRESHOLDS[entry.level] ?? Infinity)) level = entry.level;
    else break;
  }
  return Math.min(level, MAX_PLAYER_LEVEL);
}

export function titleForLevel(level: number): string {
  const found = [...PLAYER_LEVELS].reverse().find((e) => level >= e.level);
  return found ? found.title : PLAYER_LEVELS[0].title;
}

export function unlocksForLevel(level: number): string {
  const found = [...PLAYER_LEVELS].reverse().find((e) => level >= e.level);
  return found ? found.unlocks : PLAYER_LEVELS[0].unlocks;
}

export function xpForNextPlayerLevel(xp: number): { level: number; into: number; next: number } {
  const level = playerLevelForXp(xp);
  if (level >= MAX_PLAYER_LEVEL) return { level, into: 0, next: 0 };
  const nextLevel = PLAYER_LEVELS.find((e) => e.level > level)?.level ?? MAX_PLAYER_LEVEL;
  const threshold = PLAYER_XP_THRESHOLDS[nextLevel] ?? 0;
  const current = PLAYER_XP_THRESHOLDS[level] ?? 0;
  return { level, into: Math.max(0, Math.floor(xp) - current), next: threshold - current };
}

export function addPlayerXp(xp: number, gained: number) {
  const before = playerLevelForXp(xp);
  const total = Math.max(0, Math.floor(xp || 0)) + Math.max(0, Math.floor(gained || 0));
  const after = playerLevelForXp(total);
  return { xp: total, gained: Math.max(0, Math.floor(gained || 0)), levelBefore: before, levelAfter: after, leveledUp: after > before };
}
