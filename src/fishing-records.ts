/** Fishing record helpers. Tracks the biggest fish a player has caught. */

export type Catch = { fish: string; weight: number; day: number };

export function recordCatch(list: Catch[], entry: Catch): Catch[] {
  const old = list.find((c) => c.fish === entry.fish);
  if (!old) return [...list, { ...entry }];
  if (entry.weight <= old.weight) return list;
  return list.map((c) => (c.fish === entry.fish ? { ...entry } : c));
}

export function biggestCatch(list: Catch[]): Catch | null {
  if (list.length === 0) return null;
  return list.slice().sort((a, b) => b.weight - a.weight)[0];
}

export function totalWeight(list: Catch[]): number {
  return Math.round(list.reduce((sum, c) => sum + Math.max(0, c.weight), 0) * 10) / 10;
}
