/** Mentor helpers. New players can ask helpers for tips. */

export type Mentor = { name: string; level: number; helpCount: number };

export const MENTOR_MIN_LEVEL = 10;

export function canMentor(m: Mentor): boolean {
  return m.level >= MENTOR_MIN_LEVEL;
}

export function addHelp(list: Mentor[], name: string): Mentor[] {
  return list.map((m) => (m.name === name ? { ...m, helpCount: m.helpCount + 1 } : m));
}

export function topMentor(list: Mentor[]): string | null {
  const ready = list.filter(canMentor);
  if (ready.length === 0) return null;
  return ready.slice().sort((a, b) => b.helpCount - a.helpCount)[0].name;
}
