/** Original enemy roster for all seven villages. No external art or data.
 * Enemies stay outside protected areas: homes, the church, shops and stations. */
import type { PetElement } from './pet-catalog';
import type { StopId } from './travel-routes';
import { STOPS } from './travel-routes.ts';

export type EnemyKind = 'ground' | 'flying' | 'aquatic' | 'night' | 'mystic' | 'boss';
export type EnemyShape =
  | 'sprout' | 'bat' | 'wisp' | 'crab' | 'serpent'
  | 'golem' | 'moth' | 'shade' | 'tide' | 'warden';

export type EnemyDef = {
  id: string;
  name: string;
  kind: EnemyKind;
  element: PetElement;
  island: StopId;
  shape: EnemyShape;
  x: number;
  z: number;
  homeRadius: number;
  hp: number;
  damage: number;
  defense: number;
  speed: number;
  difficulty: number;
  level: number;
  xp: number;
  coins: number;
  respawn: number;
  detect: number;
  attackRange: number;
  attackCooldown: number;
  windUp: number;
  body: string;
  accent: string;
  intro: string;
  boss?: boolean;
};

export type ProtectedZone = { name: string; x: number; z: number; r: number };

/** Homes, church, shops, stations and public squares are always safe. */
export const PROTECTED_ZONES: readonly ProtectedZone[] = [
  { name: 'Bayanihan homes', x: 0, z: 5, r: 56 },
  { name: 'Bayanihan church', x: 0, z: -64, r: 20 },
  { name: 'Sari-sari store', x: 0, z: 69, r: 13 },
  { name: 'Fountain plaza', x: 0, z: 0, r: 12 },
  { name: 'Market shops', x: 176, z: -115, r: 40 },
  { name: 'Festival stalls', x: -176, z: -115, r: 26 },
  { name: 'Fighting dojo', x: -176, z: 115, r: 24 },
  { name: 'Farm homestead', x: 0, z: 205, r: 20 },
  { name: 'Fishing docks', x: 176, z: 115, r: 24 },
  { name: 'Forest station', x: 100, z: -205, r: 16 },
  ...STOPS.map((s) => ({ name: s.name + ' station', x: s.x, z: s.z, r: 14 })),
];

export function isProtectedPlace(x: number, z: number): boolean {
  return Number.isFinite(x) && Number.isFinite(z) && PROTECTED_ZONES.some(zone => Math.hypot(x-zone.x,z-zone.z) <= zone.r);
}

export function canSpawnAt(x: number, z: number): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (Math.max(Math.abs(x), Math.abs(z)) > 260) return false;
  return !isProtectedPlace(x,z);
}

export function nearestIsland(x: number, z: number): StopId {
  const centers: Array<[StopId, number, number]> = [
    ['bayanihan', 0, 0], ['farm', 0, 205], ['fishing', 176, 115], ['market', 176, -115],
    ['forest', 100, -205], ['festival', -176, -115], ['fighting', -176, 115],
  ];
  let best: StopId = 'bayanihan';
  let gap = Infinity;
  for (const [id, cx, cz] of centers) {
    const d = Math.hypot(x - cx, z - cz);
    if (d < gap) { gap = d; best = id; }
  }
  return best;
}

export const ENEMIES: readonly EnemyDef[] = [
  // Bayanihan outskirts: only at night.
  {
    id: 'anino-kalsada', name: 'Anino sa Daan', kind: 'night', element: 'Shadow', island: 'bayanihan',
    shape: 'shade', x: -92, z: 70, homeRadius: 9, hp: 60, damage: 7, defense: 5, speed: 3.1,
    difficulty: 1, level: 2, xp: 18, coins: 12, respawn: 70, detect: 11, attackRange: 1.9,
    attackCooldown: 2.4, windUp: 0.6, body: '#2c2748', accent: '#b28cff',
    intro: 'A harmless night shadow that wanders the quiet outskirts.',
  },
  {
    id: 'bituin-ligaw', name: 'Bituin-ligaw', kind: 'mystic', element: 'Light', island: 'bayanihan',
    shape: 'wisp', x: 92, z: -70, homeRadius: 8, hp: 58, damage: 6, defense: 4, speed: 2.8,
    difficulty: 1, level: 2, xp: 16, coins: 10, respawn: 80, detect: 10, attackRange: 1.8,
    attackCooldown: 2.6, windUp: 0.7, body: '#ffe9a8', accent: '#ffb84d',
    intro: 'A lost star sprite twinkles near the east road.',
  },
  // Farm fields.
  {
    id: 'uod-bundok', name: 'Uod-bundok', kind: 'ground', element: 'Earth', island: 'farm',
    shape: 'sprout', x: 58, z: 244, homeRadius: 8, hp: 85, damage: 9, defense: 8, speed: 2.2,
    difficulty: 2, level: 3, xp: 24, coins: 15, respawn: 75, detect: 10, attackRange: 2,
    attackCooldown: 2.6, windUp: 0.7, body: '#7a9650', accent: '#e6d27a',
    intro: 'A giant field grub guards the edges of the crop rows.',
  },
  {
    id: 'lapay-bukid', name: 'Lapay-bukid', kind: 'flying', element: 'Wind', island: 'farm',
    shape: 'bat', x: -62, z: 240, homeRadius: 11, hp: 68, damage: 8, defense: 5, speed: 4.2,
    difficulty: 2, level: 3, xp: 22, coins: 14, respawn: 65, detect: 12, attackRange: 2.1,
    attackCooldown: 2.1, windUp: 0.45, body: '#5b4a7a', accent: '#ffd27a',
    intro: 'A dusk bat circles the orchard for ripe fruit.',
  },
  {
    id: 'hari-ng-ani', name: 'Hari ng Ani', kind: 'boss', element: 'Earth', island: 'farm',
    shape: 'warden', x: 0, z: 258, homeRadius: 6, hp: 260, damage: 13, defense: 12, speed: 2.4,
    difficulty: 4, level: 6, xp: 90, coins: 60, respawn: 240, detect: 13, attackRange: 2.6,
    attackCooldown: 3.2, windUp: 1.1, body: '#8a6a3c', accent: '#ffcf5e',
    intro: 'The Harvest King stomps through the far field. He fights alone and scales to your level.',
    boss: true,
  },
  // Fishing shore and shallows.
  {
    id: 'bakaw-dagat', name: 'Bakaw-dagat', kind: 'aquatic', element: 'Water', island: 'fishing',
    shape: 'crab', x: 222, z: 130, homeRadius: 7, hp: 90, damage: 9, defense: 11, speed: 2.6,
    difficulty: 2, level: 3, xp: 26, coins: 16, respawn: 80, detect: 10, attackRange: 2,
    attackCooldown: 2.5, windUp: 0.65, body: '#d1613f', accent: '#ffd9a0',
    intro: 'A reef crab clicks its claws near the rocky shallows.',
  },
  {
    id: 'sirena-ligaw', name: 'Sirena-ligaw', kind: 'aquatic', element: 'Water', island: 'fishing',
    shape: 'serpent', x: 196, z: 160, homeRadius: 9, hp: 105, damage: 10, defense: 8, speed: 3.2,
    difficulty: 3, level: 4, xp: 30, coins: 18, respawn: 95, detect: 12, attackRange: 2.2,
    attackCooldown: 2.4, windUp: 0.6, body: '#2f9fb0', accent: '#c7f7ff',
    intro: 'A young sea serpent swims in slow circles beyond the pier.',
  },
  {
    id: 'lawa-lapay', name: 'Lawa-lapay', kind: 'flying', element: 'Wind', island: 'fishing',
    shape: 'moth', x: 232, z: 92, homeRadius: 10, hp: 74, damage: 9, defense: 6, speed: 4.5,
    difficulty: 2, level: 3, xp: 24, coins: 14, respawn: 70, detect: 12, attackRange: 2.1,
    attackCooldown: 2, windUp: 0.5, body: '#4f8fb8', accent: '#ffe8a8',
    intro: 'A sea moth glides over the fishing huts.',
  },
  {
    id: 'bantay-dagat', name: 'Bantay-dagat', kind: 'boss', element: 'Water', island: 'fishing',
    shape: 'tide', x: 240, z: 145, homeRadius: 7, hp: 290, damage: 14, defense: 13, speed: 2.6,
    difficulty: 5, level: 7, xp: 100, coins: 65, respawn: 240, detect: 13, attackRange: 2.7,
    attackCooldown: 3.2, windUp: 1.15, body: '#1b6e8a', accent: '#9af2ff',
    intro: 'The Tide Warden rises from the reef. Huge waves warn before every strike.',
    boss: true,
  },
  // Market outskirts.
  {
    id: 'daga-palengke', name: 'Daga-palengke', kind: 'ground', element: 'Shadow', island: 'market',
    shape: 'sprout', x: 232, z: -70, homeRadius: 8, hp: 78, damage: 8, defense: 6, speed: 3.4,
    difficulty: 2, level: 3, xp: 22, coins: 15, respawn: 70, detect: 10, attackRange: 1.9,
    attackCooldown: 2.3, windUp: 0.55, body: '#6e5a55', accent: '#f0b6c2',
    intro: 'A market rat scurries along the outer lane, away from the shops.',
  },
  {
    id: 'magnanakaw-anino', name: 'Magnanakaw na Anino', kind: 'night', element: 'Shadow', island: 'market',
    shape: 'shade', x: 120, z: -140, homeRadius: 9, hp: 88, damage: 10, defense: 7, speed: 3.5,
    difficulty: 3, level: 4, xp: 28, coins: 18, respawn: 85, detect: 12, attackRange: 2,
    attackCooldown: 2.4, windUp: 0.65, body: '#2a2440', accent: '#ff8bd0',
    intro: 'A shadow thief waits in the dark lane after dusk.',
  },
  // Festival village.
  {
    id: 'putok-bunga', name: 'Putok-bunga', kind: 'ground', element: 'Fire', island: 'festival',
    shape: 'golem', x: -228, z: -150, homeRadius: 8, hp: 95, damage: 10, defense: 10, speed: 2.1,
    difficulty: 3, level: 4, xp: 28, coins: 18, respawn: 85, detect: 10, attackRange: 2.1,
    attackCooldown: 2.6, windUp: 0.75, body: '#b5523c', accent: '#ffd45e',
    intro: 'A sparking clay sprite hops along the fiesta outskirts.',
  },
  {
    id: 'papel-lapay', name: 'Papel-lapay', kind: 'flying', element: 'Wind', island: 'festival',
    shape: 'bat', x: -130, z: -160, homeRadius: 11, hp: 80, damage: 9, defense: 6, speed: 4.4,
    difficulty: 3, level: 4, xp: 26, coins: 16, respawn: 75, detect: 12, attackRange: 2.1,
    attackCooldown: 2.1, windUp: 0.5, body: '#7d4fb0', accent: '#ffe07a',
    intro: 'A paper kite spirit swirls above the lantern road.',
  },
  {
    id: 'reyna-ng-perya', name: 'Reyna ng Perya', kind: 'boss', element: 'Fire', island: 'festival',
    shape: 'warden', x: -232, z: -72, homeRadius: 7, hp: 300, damage: 15, defense: 12, speed: 2.8,
    difficulty: 5, level: 7, xp: 105, coins: 70, respawn: 240, detect: 13, attackRange: 2.6,
    attackCooldown: 3.1, windUp: 1.1, body: '#a02f5b', accent: '#ffd27a',
    intro: 'The Carnival Queen spins fire ribbons in clear, telegraphed arcs.',
    boss: true,
  },
  // Fighting village arena grounds.
  {
    id: 'bato-golem', name: 'Bato-golem', kind: 'ground', element: 'Earth', island: 'fighting',
    shape: 'golem', x: -228, z: 150, homeRadius: 8, hp: 110, damage: 11, defense: 13, speed: 1.9,
    difficulty: 3, level: 4, xp: 30, coins: 19, respawn: 90, detect: 10, attackRange: 2.2,
    attackCooldown: 2.8, windUp: 0.85, body: '#6f6a62', accent: '#ffcf5e',
    intro: 'A practice stone golem walks the arena boundary.',
  },
  {
    id: 'sipa-ligaw', name: 'Sipa-ligaw', kind: 'flying', element: 'Wind', island: 'fighting',
    shape: 'moth', x: -124, z: 152, homeRadius: 10, hp: 82, damage: 10, defense: 6, speed: 4.6,
    difficulty: 3, level: 4, xp: 27, coins: 17, respawn: 80, detect: 12, attackRange: 2.1,
    attackCooldown: 2, windUp: 0.5, body: '#3f7f6a', accent: '#fff0a8',
    intro: 'A fast leaf spirit darts around the training yard.',
  },
  {
    id: 'kampeon-ng-bakuran', name: 'Kampeon ng Bakuran', kind: 'boss', element: 'Fire', island: 'fighting',
    shape: 'warden', x: -236, z: 166, homeRadius: 6, hp: 280, damage: 14, defense: 14, speed: 2.7,
    difficulty: 5, level: 7, xp: 100, coins: 65, respawn: 240, detect: 12, attackRange: 2.5,
    attackCooldown: 3, windUp: 1.0, body: '#8f3b2f', accent: '#ffd45e',
    intro: 'The Yard Champion trains here. A solo duel is always allowed.',
    boss: true,
  },
  // Enchanted Forest.
  {
    id: 'lunti', name: 'Lunti', kind: 'ground', element: 'Earth', island: 'forest',
    shape: 'sprout', x: 50, z: -160, homeRadius: 8, hp: 76, damage: 8, defense: 7, speed: 2.4,
    difficulty: 2, level: 3, xp: 22, coins: 14, respawn: 70, detect: 10, attackRange: 1.9,
    attackCooldown: 2.4, windUp: 0.6, body: '#4f8f57', accent: '#f2e39b',
    intro: 'A walking seedling guards the forest path.',
  },
  {
    id: 'gabi-moth', name: 'Gabi-moth', kind: 'flying', element: 'Wind', island: 'forest',
    shape: 'moth', x: 62, z: -244, homeRadius: 11, hp: 72, damage: 8, defense: 5, speed: 4.3,
    difficulty: 2, level: 3, xp: 23, coins: 15, respawn: 70, detect: 12, attackRange: 2,
    attackCooldown: 2.1, windUp: 0.5, body: '#7a6bb8', accent: '#c9f7ff',
    intro: 'A giant taro moth drifts between the moonflowers.',
  },
  {
    id: 'bulaklak-espiritu', name: 'Bulaklak-espiritu', kind: 'mystic', element: 'Light', island: 'forest',
    shape: 'wisp', x: 142, z: -242, homeRadius: 9, hp: 86, damage: 9, defense: 8, speed: 3,
    difficulty: 3, level: 4, xp: 28, coins: 18, respawn: 90, detect: 11, attackRange: 2,
    attackCooldown: 2.5, windUp: 0.6, body: '#ffd6ec', accent: '#fff2a8',
    intro: 'A flower spirit glows softly under the balete roots.',
  },
  {
    id: 'anino-gubat', name: 'Anino ng Gubat', kind: 'night', element: 'Shadow', island: 'forest',
    shape: 'shade', x: 150, z: -160, homeRadius: 9, hp: 98, damage: 11, defense: 8, speed: 3.6,
    difficulty: 3, level: 5, xp: 32, coins: 20, respawn: 90, detect: 12, attackRange: 2,
    attackCooldown: 2.3, windUp: 0.6, body: '#241f3a', accent: '#b28cff',
    intro: 'A night shade prowls the forest edge after dark.',
  },
  {
    id: 'balete-matanda', name: 'Balete Matanda', kind: 'boss', element: 'Shadow', island: 'forest',
    shape: 'warden', x: 138, z: -252, homeRadius: 7, hp: 310, damage: 15, defense: 13, speed: 2.2,
    difficulty: 5, level: 8, xp: 110, coins: 75, respawn: 240, detect: 13, attackRange: 2.7,
    attackCooldown: 3.2, windUp: 1.2, body: '#3f3550', accent: '#9affd0',
    intro: 'The Old Balete awakens. Root slams show a wide warning ring before they hit.',
    boss: true,
  },
];

export const ENEMY_BY_ID: Record<string, EnemyDef> = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

export function enemiesForIsland(island: StopId): EnemyDef[] {
  return ENEMIES.filter((e) => e.island === island);
}

/** Night enemies come out in the dark part of the 40-minute island day. */
export function isNightPhase(phase: number): boolean {
  const f = ((phase % 1) + 1) % 1;
  return f >= 0.72 && f < 0.98;
}

export function isEnemyActive(def: EnemyDef, night: boolean): boolean {
  return def.kind === 'night' ? night : true;
}

export type EnemyStats = { hp: number; maxHp: number; damage: number; defense: number; speed: number; xp: number; coins: number; level: number };

/** Enemies scale gently with the explorer level. Bosses scale down for solo players. */
export function enemyStats(def: EnemyDef, playerLevel: number): EnemyStats {
  const lv = Math.max(1, Math.min(50, Math.floor(Number(playerLevel) || 1)));
  let tier = 1 + Math.max(0, lv - def.level) * 0.055;
  tier = Math.max(0.75, Math.min(1.9, tier));
  const hp = Math.round(def.hp * tier);
  return {
    hp,
    maxHp: hp,
    damage: Math.max(1, Math.round(def.damage * (0.85 + 0.15 * tier))),
    defense: Math.round(def.defense * (0.9 + 0.1 * tier)),
    speed: def.speed,
    xp: Math.round(def.xp * (0.9 + 0.1 * tier)),
    coins: Math.round(def.coins * (0.9 + 0.1 * tier)),
    level: Math.max(1, Math.round(def.level + Math.max(-1, Math.min(4, lv - def.level)))),
  };
}

export function respawnLeft(def: EnemyDef, deadAt: number, now: number): number {
  return Math.max(0, def.respawn - (now - deadAt));
}

export function enemyLevelLabel(def: EnemyDef, playerLevel: number): string {
  return 'Lv ' + enemyStats(def, playerLevel).level;
}
