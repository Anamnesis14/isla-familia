/** Pet care helpers. Mood rises with care and drops over time. */

export type PetMood = { petId: string; hunger: number; joy: number; lastCareDay: number };

export function feed(pet: PetMood, day: number): PetMood {
  return { ...pet, hunger: Math.min(100, pet.hunger + 25), joy: Math.min(100, pet.joy + 5), lastCareDay: day };
}

export function play(pet: PetMood, day: number): PetMood {
  return { ...pet, joy: Math.min(100, pet.joy + 20), hunger: Math.max(0, pet.hunger - 5), lastCareDay: day };
}

export function decay(pet: PetMood, days: number): PetMood {
  const gap = Math.max(0, days);
  return { ...pet, hunger: Math.max(0, pet.hunger - 10 * gap), joy: Math.max(0, pet.joy - 8 * gap) };
}

export function isHappy(pet: PetMood): boolean {
  return pet.hunger >= 40 && pet.joy >= 40;
}
