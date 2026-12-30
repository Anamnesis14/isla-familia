/** LP (League Points) ledger helpers (§§23-30). */

export type LpEntry = { playerId: string; delta: number; reason: string; at: number };

export function applyLp(balance: number, delta: number): number {
  return Math.max(0, balance + delta);
}

export function ledgerTotal(entries: LpEntry[]): number {
  return entries.reduce((sum, e) => sum + e.delta, 0);
}

export function addLpEntry(entries: LpEntry[], playerId: string, delta: number, reason: string, nowMs = Date.now()): LpEntry[] {
  return [...entries, { playerId, delta, reason, at: nowMs }];
}
