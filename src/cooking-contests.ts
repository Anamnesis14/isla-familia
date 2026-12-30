/** Cooking contest helpers. Judges rate one dish per player. */

export type Dish = { cook: string; dish: string; freshness: number; taste: number };

export function dishScore(d: Dish): number {
  const fresh = Math.min(50, Math.max(0, d.freshness));
  const taste = Math.min(50, Math.max(0, d.taste));
  return fresh + taste;
}

export function pickWinner(dishes: Dish[]): Dish | null {
  if (dishes.length === 0) return null;
  return dishes.slice().sort((a, b) => dishScore(b) - dishScore(a))[0];
}

export function prizeCoins(place: number): number {
  if (place === 1) return 100;
  if (place === 2) return 50;
  if (place === 3) return 25;
  return 0;
}
