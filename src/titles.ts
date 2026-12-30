/** Title and badge helpers. Players pick one title they have earned. */

export type Title = { id: string; label: string; needLevel: number };

export const TITLES: Title[] = [
  { id: 'newcomer', label: 'Newcomer', needLevel: 1 },
  { id: 'helper', label: 'Helper', needLevel: 5 },
  { id: 'gardener', label: 'Gardener', needLevel: 10 },
  { id: 'light-bearer', label: 'Light Bearer', needLevel: 20 },
];

export function earnedTitles(level: number): Title[] {
  return TITLES.filter((t) => t.needLevel <= level);
}

export function pickTitle(level: number, current: string): string {
  const ok = earnedTitles(level);
  if (ok.some((t) => t.id === current)) return current;
  return ok.length ? ok[0].id : '';
}
