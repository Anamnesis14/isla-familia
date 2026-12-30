/** Economy and LP separation helpers (§18). */

export type Wallet = { coins: number; lp: Record<string, number> };

export function newWallet(): Wallet {
  return { coins: 0, lp: {} };
}

export function addCoins(w: Wallet, amount: number): Wallet {
  return { ...w, coins: Math.max(0, w.coins + amount) };
}

export function spendCoins(w: Wallet, amount: number): Wallet | null {
  if (w.coins < amount) return null;
  return { ...w, coins: w.coins - amount };
}

export function addLp(w: Wallet, category: string, amount: number): Wallet {
  const lp = { ...w.lp };
  lp[category] = (lp[category] || 0) + amount;
  return { ...w, lp };
}

export function totalLp(w: Wallet): number {
  return Object.values(w.lp).reduce((a, b) => a + (b || 0), 0);
}
