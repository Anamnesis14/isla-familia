/** Pet (Amikin) evolution helpers (§§06-17). Evolution unlocks at player level 20. */

export type EvolutionStage = 'base' | 'awakened' | 'ascended' | 'celestial';

export const EVOLUTION_THRESHOLDS: Record<EvolutionStage, number> = {
  base: 0,
  awakened: 5,
  ascended: 8,
  celestial: 10,
};

export function evolutionStageForPetLevel(petLevel: number): EvolutionStage {
  const safe = Math.max(1, Math.floor(petLevel || 1));
  if (safe >= 10) return 'celestial';
  if (safe >= 8) return 'ascended';
  if (safe >= 5) return 'awakened';
  return 'base';
}

export function canEvolve(petLevel: number, playerLevel: number): boolean {
  return petLevel >= 5 && playerLevel >= 20;
}

export function evolutionBonus(stage: EvolutionStage): { hp: number; attack: number; defense: number; speed: number } {
  switch (stage) {
    case 'awakened': return { hp: 10, attack: 3, defense: 2, speed: 2 };
    case 'ascended': return { hp: 25, attack: 7, defense: 5, speed: 4 };
    case 'celestial': return { hp: 50, attack: 12, defense: 8, speed: 7 };
    default: return { hp: 0, attack: 0, defense: 0, speed: 0 };
  }
}

export function evolutionName(petName: string, stage: EvolutionStage): string {
  if (stage === 'base') return petName;
  return petName + ' ' + stage.charAt(0).toUpperCase() + stage.slice(1);
}
