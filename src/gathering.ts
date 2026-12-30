/** Gathering helpers (§21). Gather ingredients and materials. */

export type Gatherable = { id: string; name: string; tool: string; minYield: number; maxYield: number; minLevel: number };

export const GATHERABLES: Gatherable[] = [
  { id: 'herb', name: 'Herb', tool: 'hands', minYield: 1, maxYield: 2, minLevel: 1 },
  { id: 'wood', name: 'Wood', tool: 'axe', minYield: 1, maxYield: 3, minLevel: 1 },
  { id: 'stone', name: 'Stone', tool: 'pickaxe', minYield: 1, maxYield: 2, minLevel: 1 },
  { id: 'crystal', name: 'Crystal', tool: 'pickaxe', minYield: 1, maxYield: 1, minLevel: 5 },
];

export function canGather(playerLevel: number, gatherable: Gatherable): boolean {
  return playerLevel >= (gatherable?.minLevel || 1);
}

export function gatherYield(gatherable: Gatherable, rng: () => number = Math.random): number {
  const min = gatherable.minYield;
  const max = gatherable.maxYield;
  return min + Math.floor(rng() * (max - min + 1));
}

export function gatherToolFor(id: string): string {
  return GATHERABLES.find((g) => g.id === id)?.tool || 'hands';
}

export function gatherablesForLevel(level: number): Gatherable[] {
  return GATHERABLES.filter((g) => level >= g.minLevel);
}
