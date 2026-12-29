import { ZODIAC_PETS } from './zodiac-pets';

/** Twelve freely selectable Zodiac Guardians. */
export type PetElement = 'Light' | 'Shadow' | 'Fire' | 'Water' | 'Earth' | 'Wind';
export type PetShape = 'carabao' | 'cat' | 'frog' | 'bird' | 'ray';
export type AbilityEffect = 'dazzle' | 'dive' | 'charge' | 'pounce' | 'flare' | 'storm' | 'guard' | 'thunder' | 'heal' | 'venom';
export type PetAbility = { name: string; detail: string; effect: AbilityEffect; power: number };
export type PetDef = {
  id: string;
  name: string;
  kind: string;
  element: PetElement;
  shape: PetShape;
  color: string;
  accent: string;
  trait: string;
  ability: PetAbility;
  strength: { text: string; vs: PetElement };
  weakness: { text: string; vs: PetElement };
  stats: { hp: number; attack: number; defense: number; speed: number };
};
export type WildDef = {
  id: string;
  name: string;
  element: PetElement;
  shape: 'rat' | 'crow' | 'snake' | 'boar';
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  color: string;
  accent: string;
  x: number;
  z: number;
  r: number;
  intro: string;
};

export const PET_STORAGE_KEY = 'isla-familia:pet-v1';
export const PET_WINS_KEY = 'isla-familia:pet-wins-v1';

/** Element cycle for bonus damage. Light and Shadow hurt each other. */
export const STRONG_VS: Record<PetElement, PetElement> = {
  Light: 'Shadow',
  Shadow: 'Light',
  Fire: 'Wind',
  Wind: 'Earth',
  Earth: 'Water',
  Water: 'Fire',
};

export function elementMultiplier(attacker: PetElement, defender: PetElement): number {
  if (STRONG_VS[attacker] === defender) return 1.5;
  if (STRONG_VS[defender] === attacker) return 0.75;
  return 1;
}

export function elementHint(attacker: PetElement, defender: PetElement): 'Strong' | 'Weak' | 'Even' {
  const m = elementMultiplier(attacker, defender);
  return m > 1 ? 'Strong' : m < 1 ? 'Weak' : 'Even';
}

export const ALL_PETS: readonly PetDef[] = [...ZODIAC_PETS];
export const PET_BY_ID: Record<string, PetDef> = Object.fromEntries(ALL_PETS.map((pet) => [pet.id, pet]));

/** Wild animals at the Farm. Your Amikin drives them away from the farm animals. */
export const WILDS: readonly WildDef[] = [
  {
    id: 'daga',
    name: 'Daga',
    element: 'Shadow',
    shape: 'rat',
    hp: 55,
    attack: 15,
    defense: 6,
    speed: 16,
    color: '#7c7069',
    accent: '#f0b6c2',
    x: 3,
    z: 205,
    r: 1.3,
    intro: 'A farm rat steals the chicken feed.',
  },
  {
    id: 'uwak-ligaw',
    name: 'Uwak-ligaw',
    element: 'Wind',
    shape: 'crow',
    hp: 65,
    attack: 16,
    defense: 7,
    speed: 15,
    color: '#343647',
    accent: '#ffe08a',
    x: -3,
    z: 180,
    r: 1.5,
    intro: 'A wild crow scares the ducks.',
  },
  {
    id: 'sawa',
    name: 'Sawa',
    element: 'Water',
    shape: 'snake',
    hp: 85,
    attack: 18,
    defense: 12,
    speed: 10,
    color: '#4c8f5b',
    accent: '#ffe27a',
    x: 5,
    z: 222,
    r: 1.2,
    intro: 'A wild snake hides near the rabbit pen.',
  },
  {
    id: 'baboy-damo',
    name: 'Baboy-damo',
    element: 'Earth',
    shape: 'boar',
    hp: 105,
    attack: 20,
    defense: 14,
    speed: 8,
    color: '#6b4a3a',
    accent: '#f5e2c0',
    x: -4,
    z: 236,
    r: 1.7,
    intro: 'A wild boar digs up the goat meadow.',
  },
];
