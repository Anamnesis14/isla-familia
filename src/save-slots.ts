/** Save slot helpers. Keep a small number of named profiles. */

export type Slot = { id: string; name: string; updatedDay: number };

export const MAX_SLOTS = 3;

export function addSlot(slots: Slot[], slot: Slot): Slot[] {
  if (slots.some((s) => s.id === slot.id)) return slots;
  if (slots.length >= MAX_SLOTS) return slots;
  return [...slots, slot];
}

export function touchSlot(slots: Slot[], id: string, day: number): Slot[] {
  return slots.map((s) => (s.id === id ? { ...s, updatedDay: day } : s));
}

export function latestSlot(slots: Slot[]): Slot | undefined {
  return [...slots].sort((a, b) => b.updatedDay - a.updatedDay)[0];
}
