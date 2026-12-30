/** Treasure hunt helpers. Each map gives clues that lead to one spot. */

export type Clue = { text: string; landmark: string; found: boolean };

export function markFound(clues: Clue[], index: number): Clue[] {
  if (index < 0 || index >= clues.length) return clues;
  return clues.map((c, i) => (i === index ? { ...c, found: true } : c));
}

export function cluesLeft(clues: Clue[]): number {
  return clues.filter((c) => !c.found).length;
}

export function huntDone(clues: Clue[]): boolean {
  return clues.length > 0 && clues.every((c) => c.found);
}
