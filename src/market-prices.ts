/** Market price helpers. Prices shift a little each game day. */

export const BASE_PRICE = 10;

export function priceForDay(day: number, base = BASE_PRICE): number {
  if (!Number.isFinite(day) || day < 0) return base;
  const steps = [0, 1, -1, 2, -2];
  return Math.max(1, base + steps[day % steps.length]);
}

export function sellTotal(items: { price: number; qty: number }[]): number {
  return items.reduce((sum, i) => sum + Math.max(0, i.price) * Math.max(0, i.qty), 0);
}

export function bulkDiscount(qty: number): number {
  if (qty >= 10) return 0.9;
  return 1;
}
