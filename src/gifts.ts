/** Gift helpers. Players send coins to each other with a daily limit. */

export type Gift = { from: string; to: string; coins: number; day: number };

export const DAILY_GIFT_LIMIT = 3;
export const MIN_GIFT = 1;

export function canGift(sent: Gift[], from: string, day: number, coins: number): boolean {
  if (!Number.isFinite(coins) || coins < MIN_GIFT) return false;
  const count = sent.filter((g) => g.from === from && g.day === day).length;
  return count < DAILY_GIFT_LIMIT;
}

export function sendGift(sent: Gift[], gift: Gift): Gift[] {
  if (!canGift(sent, gift.from, gift.day, gift.coins)) return sent;
  return [...sent, gift];
}

export function giftsToday(sent: Gift[], to: string, day: number): number {
  return sent.filter((g) => g.to === to && g.day === day).reduce((sum, g) => sum + g.coins, 0);
}
