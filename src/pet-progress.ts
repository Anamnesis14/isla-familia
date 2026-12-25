import type { PetDef, WildDef } from './pet-catalog';

/** Amikin level and XP progress. Only the chosen partner earns XP. */
export const PET_XP_KEY = 'isla-familia:pet-xp-v1';
export const MAX_PET_LEVEL = 10;
export const LEVEL_GAIN = { hp: 6, attack: 2, defense: 1, speed: 1 };

export type PetGrowth = {
  level: number;
  xp: number;
  xpIntoLevel: number;
  xpForNext: number;
  stats: { hp: number; attack: number; defense: number; speed: number };
  abilityTier: number;
  abilityPower: number;
  abilityCooldown: number;
};

/** XP needed to move from `level` to the next level. */
export function xpForLevel(level: number): number {
  if (level >= MAX_PET_LEVEL) return 0;
  return 40 + 20 * (level - 1);
}

/** Ability upgrade tier: +10% power at level 4 and 7, cooldown 3 to 2 at level 7, +10% more at level 10. */
export function abilityTier(level: number): number {
  return level >= 10 ? 3 : level >= 7 ? 2 : level >= 4 ? 1 : 0;
}

export function splitXp(xp: number) {
  let level = 1;
  let into = Math.max(0, Math.floor(xp));
  while (level < MAX_PET_LEVEL) {
    const need = xpForLevel(level);
    if (into < need) break;
    into -= need;
    level++;
  }
  return { level, into, next: xpForLevel(level) };
}

export function growthFor(pet: PetDef, xp: number): PetGrowth {
  const { level, into, next } = splitXp(xp);
  const step = level - 1;
  const tier = abilityTier(level);
  return {
    level,
    xp: Math.max(0, Math.floor(xp)),
    xpIntoLevel: into,
    xpForNext: next,
    stats: {
      hp: pet.stats.hp + LEVEL_GAIN.hp * step,
      attack: pet.stats.attack + LEVEL_GAIN.attack * step,
      defense: pet.stats.defense + LEVEL_GAIN.defense * step,
      speed: pet.stats.speed + LEVEL_GAIN.speed * step,
    },
    abilityTier: tier,
    abilityPower: Math.round(pet.ability.power * (1 + 0.1 * tier) * 100) / 100,
    abilityCooldown: tier >= 2 ? 2 : 3,
  };
}

/** XP a battle win gives, based on how tough the wild animal is. */
export function xpForWild(wild: WildDef): number {
  return Math.max(10, Math.round((wild.hp + wild.attack * 2 + wild.defense) / 6));
}

export function addPetXp(pet: PetDef, xp: number, gained: number) {
  const before = growthFor(pet, xp);
  const gain = Math.max(0, Math.floor(gained));
  const total = Math.max(0, Math.floor(xp)) + gain;
  const after = growthFor(pet, total);
  return {
    xp: total,
    gained: gain,
    levelBefore: before.level,
    levelAfter: after.level,
    growth: after,
  };
}
