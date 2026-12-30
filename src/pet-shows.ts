/** Pet show helpers. Score pets on care, tricks and bond. */

export type PetEntry = { petId: string; care: number; tricks: number; bond: number };

export function scorePet(entry: PetEntry): number {
  const care = Math.min(40, Math.max(0, entry.care)) * 1;
  const tricks = Math.min(30, Math.max(0, entry.tricks)) * 1.5;
  const bond = Math.min(30, Math.max(0, entry.bond)) * 1;
  return Math.round(care + tricks + bond);
}

export function rankPets(entries: PetEntry[]): { petId: string; score: number }[] {
  return entries
    .map((e) => ({ petId: e.petId, score: scorePet(e) }))
    .sort((a, b) => b.score - a.score);
}
