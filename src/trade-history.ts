/** Trade history helpers. Keeps a short log of finished trades. */

export type TradeLog = { with: string; gave: string; got: string; day: number };

export const TRADE_LOG_LIMIT = 30;

export function addTrade(list: TradeLog[], entry: TradeLog): TradeLog[] {
  const next = [...list, { ...entry }];
  if (next.length > TRADE_LOG_LIMIT) return next.slice(next.length - TRADE_LOG_LIMIT);
  return next;
}

export function tradesWith(list: TradeLog[], name: string): TradeLog[] {
  return list.filter((t) => t.with === name);
}

export function totalTrades(list: TradeLog[]): number {
  return list.length;
}
