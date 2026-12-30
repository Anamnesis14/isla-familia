/** Season helpers. */

export type Season = { id: string; name: string; start: number; end: number };

export function isActive(season: Season, nowMs: number): boolean {
  return nowMs >= season.start && nowMs <= season.end;
}

export function daysLeft(season: Season, nowMs: number): number {
  if (nowMs > season.end) return 0;
  return Math.ceil((season.end - nowMs) / (24 * 60 * 60 * 1000));
}
