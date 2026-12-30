/** Pet training helpers. Practice raises bond and unlocks tricks. */

export type PetSkill = { petId: string; bond: number; tricks: string[] };

export const MAX_BOND = 100;

export function practice(pet: PetSkill, points: number): PetSkill {
  const gain = Math.max(0, points);
  return { ...pet, bond: Math.min(MAX_BOND, pet.bond + gain) };
}

export function learnTrick(pet: PetSkill, trick: string, needBond: number): PetSkill {
  if (pet.bond < needBond || pet.tricks.includes(trick)) return pet;
  return { ...pet, tricks: [...pet.tricks, trick] };
}

export function knowsTrick(pet: PetSkill, trick: string): boolean {
  return pet.tricks.includes(trick);
}
