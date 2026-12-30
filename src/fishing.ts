/** Fishing helpers (§21). */

export type Fish = { id: string; name: string; rarity: string; weight: number; minLevel: number };

export const FISH: Fish[] = [
  { id: 'tilapia', name: 'Tilapia', rarity: 'common', weight: 1, minLevel: 1 },
  { id: 'bangus', name: 'Bangus', rarity: 'common', weight: 2, minLevel: 1 },
  { id: 'lapu-lapu', name: 'Lapu-Lapu', rarity: 'rare', weight: 5, minLevel: 5 },
  { id: 'tuna', name: 'Tuna', rarity: 'rare', weight: 8, minLevel: 8 },
  { id: 'golden-koi', name: 'Golden Koi', rarity: 'legendary', weight: 12, minLevel: 12 },
];

export function canFish(level: number, fish: Fish): boolean {
  return level >= fish.minLevel;
}

export function availableFish(level: number): Fish[] {
  return FISH.filter((f) => canFish(level, f));
}

export function rollFish(level: number, rng: () => number = Math.random): Fish | null {
  const pool = availableFish(level);
  if (pool.length === 0) return null;
  const total = pool.reduce((a, f) => a + f.weight, 0);
  let r = rng() * total;
  for (const f of pool) {
    r -= f.weight;
    if (r <= 0) return f;
  }
  return pool[pool.length - 1];
}
