/** Original bosses with telegraphed attack patterns. Solo friendly: no team is required. */
import type { PetElement } from './pet-catalog';

export type BossPatternKind = 'slam' | 'ring' | 'charge' | 'beam' | 'summon';
export type BossPattern = {
  id: string;
  name: string;
  warning: string;
  kind: BossPatternKind;
  windUp: number;
  damage: number;
  radius: number;
  recover: number;
  range: number;
};

export type BossDef = {
  id: string;
  enemyId: string;
  name: string;
  element: PetElement;
  hp: number;
  damage: number;
  defense: number;
  xp: number;
  coins: number;
  patterns: readonly BossPattern[];
};

export type BossFight = {
  bossId: string;
  hp: number;
  maxHp: number;
  damage: number;
  state: 'idle' | 'warn' | 'strike' | 'recover' | 'done';
  timer: number;
  patternIndex: number;
  cycles: number;
  enraged: boolean;
  xp: number;
  coins: number;
};

export type BossEvent =
  | { type: 'warn'; name: string; warning: string; kind: BossPatternKind; x: number; z: number; radius: number; remaining: number; total: number }
  | { type: 'strike'; name: string; kind: BossPatternKind; x: number; z: number; radius: number; damage: number; hit: boolean }
  | { type: 'enrage'; name: string }
  | { type: 'done' };

export const BOSSES: readonly BossDef[] = [
  {
    id: 'hari-ng-ani', enemyId: 'hari-ng-ani', name: 'Hari ng Ani', element: 'Earth', hp: 260, damage: 13, defense: 12, xp: 90, coins: 60,
    patterns: [
      { id: 'stomp', name: 'Field Stomp', warning: 'Stomp ring! Step out of the circle.', kind: 'slam', windUp: 1.1, damage: 15, radius: 3.2, recover: 1.4, range: 4 },
      { id: 'tremor', name: 'Tremor Line', warning: 'Tremor line! Move to the side.', kind: 'ring', windUp: 1.3, damage: 17, radius: 4.2, recover: 1.5, range: 5 },
      { id: 'scarecrow', name: 'Scarecrow Call', warning: 'Scarecrows gather. Keep moving.', kind: 'summon', windUp: 1.0, damage: 8, radius: 5, recover: 1.6, range: 8 },
    ],
  },
  {
    id: 'bantay-dagat', enemyId: 'bantay-dagat', name: 'Bantay-dagat', element: 'Water', hp: 290, damage: 14, defense: 13, xp: 100, coins: 65,
    patterns: [
      { id: 'wave', name: 'Tidal Slam', warning: 'Wave slam! Back away from the ring.', kind: 'slam', windUp: 1.15, damage: 16, radius: 3.4, recover: 1.4, range: 4 },
      { id: 'geyser', name: 'Reef Geyser', warning: 'Geyser beam! Sidestep now.', kind: 'beam', windUp: 1.4, damage: 18, radius: 4.6, recover: 1.5, range: 10 },
      { id: 'charge', name: 'Tide Charge', warning: 'Tide charge! Do not stand in front.', kind: 'charge', windUp: 1.0, damage: 15, radius: 3, recover: 1.6, range: 7 },
    ],
  },
  {
    id: 'reyna-ng-perya', enemyId: 'reyna-ng-perya', name: 'Reyna ng Perya', element: 'Fire', hp: 300, damage: 15, defense: 12, xp: 105, coins: 70,
    patterns: [
      { id: 'ribbon', name: 'Fire Ribbon', warning: 'Fire ribbon! Move out of the arc.', kind: 'beam', windUp: 1.1, damage: 16, radius: 4.2, recover: 1.3, range: 10 },
      { id: 'ferris', name: 'Ferris Ring', warning: 'Spinning ring! Step to the gap.', kind: 'ring', windUp: 1.3, damage: 18, radius: 4.8, recover: 1.5, range: 4 },
      { id: 'fireworks', name: 'Fireworks', warning: 'Fireworks burst! Run clear.', kind: 'slam', windUp: 1.0, damage: 15, radius: 3.6, recover: 1.4, range: 5 },
    ],
  },
  {
    id: 'kampeon-ng-bakuran', enemyId: 'kampeon-ng-bakuran', name: 'Kampeon ng Bakuran', element: 'Fire', hp: 280, damage: 14, defense: 14, xp: 100, coins: 65,
    patterns: [
      { id: 'dash', name: 'Champion Dash', warning: 'Dash! Slide out of the lane.', kind: 'charge', windUp: 0.95, damage: 15, radius: 3, recover: 1.3, range: 7 },
      { id: 'slam', name: 'Ground Slam', warning: 'Ground slam! Leave the ring.', kind: 'slam', windUp: 1.15, damage: 17, radius: 3.3, recover: 1.4, range: 4 },
      { id: 'banner', name: 'Banner Rally', warning: 'Rally pulse! Brace or step back.', kind: 'ring', windUp: 1.25, damage: 14, radius: 4.4, recover: 1.5, range: 5 },
    ],
  },
  {
    id: 'balete-matanda', enemyId: 'balete-matanda', name: 'Balete Matanda', element: 'Shadow', hp: 310, damage: 15, defense: 13, xp: 110, coins: 75,
    patterns: [
      { id: 'root', name: 'Root Slam', warning: 'Root slam! Leave the wide ring.', kind: 'slam', windUp: 1.2, damage: 17, radius: 3.8, recover: 1.4, range: 4 },
      { id: 'moon', name: 'Moonbeam', warning: 'Moonbeam! Move sideways.', kind: 'beam', windUp: 1.35, damage: 19, radius: 4.4, recover: 1.5, range: 10 },
      { id: 'spores', name: 'Spore Ring', warning: 'Spore ring! Find the gap.', kind: 'ring', windUp: 1.3, damage: 16, radius: 4.6, recover: 1.5, range: 5 },
    ],
  },
];

export const BOSS_BY_ID: Record<string, BossDef> = Object.fromEntries(BOSSES.map((b) => [b.id, b]));
export const BOSS_BY_ENEMY: Record<string, BossDef> = Object.fromEntries(BOSSES.map((b) => [b.enemyId, b]));

/** Bosses scale to the solo player. No mandatory party or heavy grind. */
export function bossScale(boss: BossDef, playerLevel: number): { hp: number; damage: number; xp: number; coins: number } {
  const lv = Math.max(1, Math.min(50, Math.floor(Number(playerLevel) || 1)));
  const tier = Math.max(0.8, Math.min(1.8, 1 + (lv - 6) * 0.05));
  return {
    hp: Math.round(boss.hp * tier),
    damage: Math.max(4, Math.round(boss.damage * (0.85 + 0.15 * tier))),
    xp: Math.round(boss.xp * (0.9 + 0.1 * tier)),
    coins: Math.round(boss.coins * (0.9 + 0.1 * tier)),
  };
}

export function createBossFight(boss: BossDef, playerLevel: number): BossFight {
  const scale = bossScale(boss, playerLevel);
  return {
    bossId: boss.id, hp: scale.hp, maxHp: scale.hp, damage: scale.damage,
    state: 'idle', timer: 0, patternIndex: 0, cycles: 0, enraged: false, xp: scale.xp, coins: scale.coins,
  };
}

/** Advance the pattern cycle: idle -> warned attack -> strike -> recovery. */
export function stepBossFight(fight: BossFight, boss: BossDef, dt: number, player: { x: number; z: number; guarding?: boolean }, bossPos: { x: number; z: number }): BossEvent[] {
  const events: BossEvent[] = [];
  if (fight.state === 'done') return events;
  const step = Math.max(0, Math.min(0.1, dt));
  fight.timer += step;
  const patterns = boss.patterns;
  const pattern = patterns[fight.patternIndex % patterns.length];

  if (fight.state === 'idle') {
    if (fight.timer >= 1.4) {
      fight.state = 'warn';
      fight.timer = 0;
    }
    return events;
  }
  if (fight.state === 'warn') {
    const total = pattern.windUp * (fight.enraged ? 0.76 : 1);
    const remaining = Math.max(0, total - fight.timer);
    if (remaining > 0) {
      events.push({
        type: 'warn', name: pattern.name, warning: pattern.warning, kind: pattern.kind,
        x: bossPos.x, z: bossPos.z, radius: pattern.radius,
        remaining, total,
      });
    }
    if (fight.timer >= total) {
      const gap = Math.hypot(player.x - bossPos.x, player.z - bossPos.z);
      const reach = pattern.kind === 'beam' || pattern.kind === 'charge' ? pattern.range : pattern.radius;
      const hit = gap <= reach && pattern.kind !== 'summon';
      const damage = hit ? Math.max(1, Math.round(pattern.damage * (player.guarding ? 0.3 : 1))) : 0;
      events.push({
        type: 'strike', name: pattern.name, kind: pattern.kind, x: bossPos.x, z: bossPos.z,
        radius: pattern.radius, damage, hit,
      });
      fight.state = 'recover';
      fight.timer = 0;
    }
    return events;
  }
  if (fight.state === 'recover') {
    if (fight.timer >= pattern.recover * (fight.enraged ? 0.8 : 1)) {
      fight.patternIndex = (fight.patternIndex + 1) % patterns.length;
      fight.cycles++;
      fight.state = 'idle';
      fight.timer = 0;
    }
    return events;
  }
  return events;
}

export function damageBoss(fight: BossFight, amount: number): boolean {
  if (fight.state === 'done') return false;
  fight.hp = Math.max(0, fight.hp - Math.max(1, Math.round(amount)));
  if (fight.hp <= 0) {
    fight.state = 'done';
    return true;
  }
  return false;
}

/** Enrage below 28% health, with a clear message. */
export function checkBossEnrage(fight: BossFight, boss: BossDef): boolean {
  if (fight.enraged || fight.state === 'done') return false;
  if (fight.hp > fight.maxHp * 0.28) return false;
  fight.enraged = true;
  return !!boss;
}

export function bossWarning(fight: BossFight, boss: BossDef): { label: string; progress: number } | null {
  if (fight.state !== 'warn') return null;
  const pattern = boss.patterns[fight.patternIndex % boss.patterns.length];
  const total = pattern.windUp * (fight.enraged ? 0.76 : 1);
  return { label: pattern.warning, progress: Math.min(1, fight.timer / Math.max(0.05, total)) };
}

export function bossReward(fight: BossFight): { xp: number; coins: number } {
  return { xp: fight.xp, coins: fight.coins };
}
