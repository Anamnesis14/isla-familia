/** Bait shop helpers. Bait helps players catch fish faster. */

export type Bait = { id: string; name: string; price: number; power: number };

export const BAITS: Bait[] = [
  { id: 'worm', name: 'Worm', price: 2, power: 1 },
  { id: 'shrimp', name: 'Shrimp', price: 5, power: 2 },
  { id: 'glow', name: 'Glow bait', price: 12, power: 4 },
];

export function buyBait(coins: number, bait: Bait, qty: number): { coins: number; bought: number } | null {
  if (qty <= 0 || bait.price <= 0) return null;
  const cost = bait.price * qty;
  if (cost > coins) return null;
  return { coins: coins - cost, bought: qty };
}

export function totalPower(baits: Bait[]): number {
  return baits.reduce((sum, b) => sum + Math.max(0, b.power), 0);
}
