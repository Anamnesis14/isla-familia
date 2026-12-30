/** Loot and rarity helpers (§15). Server validates drops; this is the client view. */

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythical' | 'celestial';

export const RARITY_COLORS: Record<Rarity, string> = {
  common: '#ffffff',
  uncommon: '#5fd38d',
  rare: '#5b9cff',
  epic: '#b06cff',
  legendary: '#ff9f43',
  mythical: '#ff4d6d',
  celestial: '#ffd700',
};

export const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythical', 'celestial'];

export type LootItem = {
  id: string;
  name: string;
  rarity: Rarity;
  kind: 'coin' | 'xp' | 'material' | 'crystal' | 'part' | 'ingredient' | 'egg' | 'scroll' | 'map' | 'key' | 'collectible' | 'cosmetic';
  quantity: number;
};

export const LOOT_POOL: LootItem[] = [
  { id: 'coins', name: 'Coins', rarity: 'common', kind: 'coin', quantity: 5 },
  { id: 'xp-shard', name: 'XP shard', rarity: 'common', kind: 'xp', quantity: 10 },
  { id: 'wood', name: 'Wood', rarity: 'common', kind: 'material', quantity: 1 },
  { id: 'stone', name: 'Stone', rarity: 'common', kind: 'material', quantity: 1 },
  { id: 'crystal-green', name: 'Green crystal', rarity: 'uncommon', kind: 'crystal', quantity: 1 },
  { id: 'food-herb', name: 'Herb', rarity: 'uncommon', kind: 'ingredient', quantity: 1 },
  { id: 'iron-part', name: 'Iron part', rarity: 'rare', kind: 'part', quantity: 1 },
  { id: 'scroll-basic', name: 'Basic scroll', rarity: 'rare', kind: 'scroll', quantity: 1 },
  { id: 'dungeon-key', name: 'Dungeon key', rarity: 'epic', kind: 'key', quantity: 1 },
  { id: 'treasure-map', name: 'Treasure map', rarity: 'epic', kind: 'map', quantity: 1 },
  { id: 'pet-egg', name: 'Pet egg', rarity: 'legendary', kind: 'egg', quantity: 1 },
  { id: 'cosmetic-aura', name: 'Aura shard', rarity: 'celestial', kind: 'cosmetic', quantity: 1 },
];

/** Roll a rarity by weight. Higher rarities are rarer. */
export function rollRarity(rng: () => number = Math.random): Rarity {
  const weights: Record<Rarity, number> = {
    common: 50, uncommon: 25, rare: 12, epic: 7, legendary: 4, mythical: 1.5, celestial: 0.5,
  };
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (const rarity of RARITY_ORDER) {
    r -= weights[rarity];
    if (r <= 0) return rarity;
  }
  return 'common';
}

export function itemsOfRarity(rarity: Rarity): LootItem[] {
  return LOOT_POOL.filter((i) => i.rarity === rarity);
}

export function pickLoot(rarity: Rarity, rng: () => number = Math.random): LootItem | null {
  const candidates = itemsOfRarity(rarity);
  if (candidates.length === 0) return null;
  return candidates[Math.floor(rng() * candidates.length)];
}

/** Story must never depend on rare loot. */
export function isStoryRequired(rarity: Rarity): boolean {
  return rarity === 'common' || rarity === 'uncommon';
}
