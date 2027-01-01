import { MYSTIC_PETS } from './mystic-pets.ts';

/** Original Amikin companions plus twelve freely selectable mystical animals. */
export type PetElement = 'Light' | 'Shadow' | 'Fire' | 'Water' | 'Earth' | 'Wind';
export type PetShape = 'firefly' | 'bird' | 'rooster' | 'carabao' | 'cat' | 'crow' | 'dog' | 'ray' | 'butterfly' | 'frog';
export type AbilityEffect = 'dazzle' | 'dive' | 'charge' | 'pounce' | 'flare' | 'storm' | 'guard' | 'thunder' | 'heal' | 'venom';
export type PetAbility = { name: string; detail: string; effect: AbilityEffect; power: number };
export type PetDef = {
  id: string;
  name: string;
  kind: string;
  element: PetElement;
  shape: PetShape;
  species?: 'ram'|'bull'|'fox'|'crab'|'lion'|'deer'|'owl'|'scorpion'|'horse'|'kirin'|'dragon'|'koi';
  movement: 'walk'|'fly';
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
  shape: 'rat' | 'crow' | 'snake' | 'boar' | 'wraith';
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
export const LEGACY_ALITAPTAP_KEY = 'isla-familia:alitaptap-v1';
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

export const PETS: readonly PetDef[] = [
  {
    id: 'alitaptap',
    name: 'Alitaptap',
    kind: 'Golden firefly',
    element: 'Light',
    shape: 'firefly',
    movement: 'fly',
    color: '#ffd45e',
    accent: '#fff3b0',
    trait: 'Gentle night light. Very fast, but fragile.',
    ability: { name: 'Blink Flash', detail: 'Dazzles the foe so it misses its next turn.', effect: 'dazzle', power: 1.1 },
    strength: { text: 'Strong against Shadow (+50% damage).', vs: 'Shadow' },
    weakness: { text: 'Weak against Shadow (takes +50% damage).', vs: 'Shadow' },
    stats: { hp: 70, attack: 24, defense: 8, speed: 26 },
  },
  {
    id: 'agila',
    name: 'Agila',
    kind: 'Philippine eagle',
    element: 'Wind',
    shape: 'bird',
    movement: 'fly',
    color: '#8b6a4f',
    accent: '#f6e7c8',
    trait: 'Proud sky hunter. Hits hard from above.',
    ability: { name: 'Sky Dive', detail: 'Drops fast and ignores the foe defense.', effect: 'dive', power: 1.5 },
    strength: { text: 'Strong against Earth (+50% damage).', vs: 'Earth' },
    weakness: { text: 'Weak against Fire (takes +50% damage).', vs: 'Fire' },
    stats: { hp: 90, attack: 30, defense: 14, speed: 22 },
  },
  {
    id: 'bangkal',
    name: 'Bangkal',
    kind: 'Carabao',
    element: 'Earth',
    shape: 'carabao',
    movement: 'walk',
    color: '#4c5666',
    accent: '#d8d2c4',
    trait: 'Patient and sturdy. Protects you like family.',
    ability: { name: 'Stampede Charge', detail: 'Stuns the foe for one turn.', effect: 'charge', power: 1.2 },
    strength: { text: 'Strong against Water (+50% damage).', vs: 'Water' },
    weakness: { text: 'Weak against Wind (takes +50% damage). Slow.', vs: 'Wind' },
    stats: { hp: 130, attack: 26, defense: 24, speed: 8 },
  },
  {
    id: 'pusa',
    name: 'Pusa',
    kind: 'Alley cat',
    element: 'Shadow',
    shape: 'cat',
    movement: 'walk',
    color: '#3a3446',
    accent: '#f3b46b',
    trait: 'Silent hunter. Fast and sharp, but light.',
    ability: { name: 'Shadow Pounce', detail: 'Strikes two times in one turn.', effect: 'pounce', power: 0.85 },
    strength: { text: 'Strong against Light (+50% damage).', vs: 'Light' },
    weakness: { text: 'Weak against Light (takes +50% damage).', vs: 'Light' },
    stats: { hp: 75, attack: 28, defense: 10, speed: 30 },
  },
  {
    id: 'tandang',
    name: 'Tandang',
    kind: 'Farm rooster',
    element: 'Fire',
    shape: 'rooster',
    movement: 'walk',
    color: '#d96a3a',
    accent: '#ffcf5e',
    trait: 'Loud and brave. Wakes the farm at dawn.',
    ability: { name: 'Dawn Flare', detail: 'Burns the foe for 3 turns.', effect: 'flare', power: 1.25 },
    strength: { text: 'Strong against Wind (+50% damage).', vs: 'Wind' },
    weakness: { text: 'Weak against Water (takes +50% damage).', vs: 'Water' },
    stats: { hp: 80, attack: 29, defense: 11, speed: 23 },
  },
  {
    id: 'uwak',
    name: 'Uwak',
    kind: 'Night crow',
    element: 'Wind',
    shape: 'crow',
    movement: 'fly',
    color: '#2f3145',
    accent: '#8fb7ff',
    trait: 'Clever scavenger. Attacks in quick bursts.',
    ability: { name: 'Peck Storm', detail: 'Two quick pecks that lower foe defense.', effect: 'storm', power: 0.8 },
    strength: { text: 'Strong against Earth (+50% damage).', vs: 'Earth' },
    weakness: { text: 'Weak against Fire (takes +50% damage).', vs: 'Fire' },
    stats: { hp: 78, attack: 26, defense: 12, speed: 24 },
  },
  {
    id: 'aso',
    name: 'Aso',
    kind: 'Loyal dog',
    element: 'Earth',
    shape: 'dog',
    movement: 'walk',
    color: '#b97a45',
    accent: '#fff0cd',
    trait: 'Loyal guard. Stands between you and danger.',
    ability: { name: 'Loyal Guard', detail: 'Blocks the next enemy hit completely.', effect: 'guard', power: 0 },
    strength: { text: 'Strong against Water (+50% damage).', vs: 'Water' },
    weakness: { text: 'Weak against Wind (takes +50% damage).', vs: 'Wind' },
    stats: { hp: 110, attack: 22, defense: 18, speed: 16 },
  },
  {
    id: 'pagi',
    name: 'Pagi',
    kind: 'Reef stingray',
    element: 'Water',
    shape: 'ray',
    movement: 'fly',
    color: '#3d9fbb',
    accent: '#c8f4ff',
    trait: 'Calm reef drifter. Turns enemy strength into healing.',
    ability: { name: 'Thunder Sting', detail: 'Heals half the damage and weakens foe attack.', effect: 'thunder', power: 1.35 },
    strength: { text: 'Strong against Fire (+50% damage).', vs: 'Fire' },
    weakness: { text: 'Weak against Earth (takes +50% damage).', vs: 'Earth' },
    stats: { hp: 95, attack: 25, defense: 20, speed: 18 },
  },
  {
    id: 'paruparo',
    name: 'Paruparo',
    kind: 'Garden butterfly',
    element: 'Light',
    shape: 'butterfly',
    movement: 'fly',
    color: '#ff9bcb',
    accent: '#ffe9a8',
    trait: 'Kind healer. Calms foes with shining dust.',
    ability: { name: 'Healing Dust', detail: 'Heals 35% HP and weakens the foe attack.', effect: 'heal', power: 0 },
    strength: { text: 'Strong against Shadow (+50% damage).', vs: 'Shadow' },
    weakness: { text: 'Weak against Shadow (takes +50% damage). Low attack.', vs: 'Shadow' },
    stats: { hp: 85, attack: 16, defense: 14, speed: 20 },
  },
  {
    id: 'palaka',
    name: 'Palaka',
    kind: 'Swamp frog',
    element: 'Water',
    shape: 'frog',
    movement: 'walk',
    color: '#5da65a',
    accent: '#d7ef8e',
    trait: 'Patient swamp singer. Never rushes a fight.',
    ability: { name: 'Bubble Venom', detail: 'Poisons the foe for 3 turns.', effect: 'venom', power: 1.05 },
    strength: { text: 'Strong against Fire (+50% damage).', vs: 'Fire' },
    weakness: { text: 'Weak against Earth (takes +50% damage).', vs: 'Earth' },
    stats: { hp: 105, attack: 21, defense: 17, speed: 14 },
  },
];

export const ALL_PETS: readonly PetDef[] = [...PETS, ...MYSTIC_PETS];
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

