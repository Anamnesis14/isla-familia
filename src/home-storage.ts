/** Home storage helpers. Keep stacks of items in the house chest. */

export type Stack = { itemId: string; count: number };

export const MAX_STACK = 99;

export function addItem(box: Stack[], itemId: string, count: number): Stack[] {
  if (count <= 0) return box;
  const row = box.find((s) => s.itemId === itemId);
  if (!row) return [...box, { itemId, count: Math.min(MAX_STACK, count) }];
  const next = Math.min(MAX_STACK, row.count + count);
  return box.map((s) => (s.itemId === itemId ? { ...s, count: next } : s));
}

export function takeItem(box: Stack[], itemId: string, count: number): Stack[] {
  if (count <= 0) return box;
  return box
    .map((s) => (s.itemId === itemId ? { ...s, count: Math.max(0, s.count - count) } : s))
    .filter((s) => s.count > 0);
}

export function countOf(box: Stack[], itemId: string): number {
  const row = box.find((s) => s.itemId === itemId);
  return row ? row.count : 0;
}
