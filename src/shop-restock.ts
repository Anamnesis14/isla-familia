/** Shop restock helpers. Shops refill stock every new game day. */

export type Stock = { itemId: string; left: number };

export function sell(stock: Stock[], itemId: string, qty: number): Stock[] {
  if (qty <= 0) return stock;
  return stock.map((s) => (s.itemId === itemId ? { ...s, left: Math.max(0, s.left - qty) } : s));
}

export function canBuy(stock: Stock[], itemId: string, qty: number): boolean {
  if (qty <= 0) return false;
  const row = stock.find((s) => s.itemId === itemId);
  return !!row && row.left >= qty;
}

export function restock(stock: Stock[], max: number): Stock[] {
  return stock.map((s) => (s.left < max ? { ...s, left: max } : s));
}
