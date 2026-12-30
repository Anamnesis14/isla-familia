/** Village reputation helpers. Helpers raise trust in each village. */

export type Rep = { village: string; points: number };

export function addRep(list: Rep[], village: string, points: number): Rep[] {
  if (points === 0) return list;
  const row = list.find((r) => r.village === village);
  if (!row) return [...list, { village, points }];
  return list.map((r) => (r.village === village ? { ...r, points: r.points + points } : r));
}

export function repFor(list: Rep[], village: string): number {
  const row = list.find((r) => r.village === village);
  return row ? row.points : 0;
}

export function isTrusted(list: Rep[], village: string, need = 50): boolean {
  return repFor(list, village) >= need;
}
