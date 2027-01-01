/** Enemy state machine: idle, patrol, chase, telegraphed attack, recovery and retreat.
 * Movement needs a canWalk callback, so enemies never cross buildings, trees or water. */
import type { EnemyDef } from './enemy-roster';

export type EnemyAIState = 'idle' | 'patrol' | 'chase' | 'windup' | 'recover' | 'retreat' | 'dead';

export type EnemyAI = {
  def: EnemyDef;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  yaw: number;
  hp: number;
  maxHp: number;
  damage: number;
  defense: number;
  baseSpeed: number;
  state: EnemyAIState;
  stateTime: number;
  cooldown: number;
  stagger: number;
  patrolAngle: number;
  targetX: number;
  targetZ: number;
  recentHits: number[];
  retreatHome: boolean;
  healed: boolean;
  speedNow: number;
  spawnAt: number;
};

export type EnemyContext = {
  now: number;
  playerX: number;
  playerZ: number;
  playerSafe: boolean;
  canWalk: (x: number, z: number) => boolean;
  safeZone: (x: number, z: number) => boolean;
  night: boolean;
  guarding?: boolean;
  bossPatternAttack?: boolean;
};

export type EnemyEvent =
  | { type: 'move'; x: number; z: number; yaw: number; speed: number; state: EnemyAIState }
  | { type: 'warn'; label: string; x: number; z: number; remaining: number; radius: number }
  | { type: 'attack'; damage: number; x: number; z: number }
  | { type: 'retreat'; x: number; z: number; home: boolean }
  | { type: 'dead'; x: number; z: number }
  | { type: 'idle'; x: number; z: number };

export function createEnemyAI(
  def: EnemyDef,
  x: number,
  z: number,
  now: number,
  stats?: { hp: number; damage: number; defense: number },
): EnemyAI {
  const hp = stats?.hp ?? def.hp;
  return {
    def,
    x,
    z,
    homeX: def.x,
    homeZ: def.z,
    yaw: Math.PI,
    hp,
    maxHp: hp,
    damage: stats?.damage ?? def.damage,
    defense: stats?.defense ?? def.defense,
    baseSpeed: def.speed,
    state: 'idle',
    stateTime: 0,
    cooldown: 0.5,
    stagger: 0,
    patrolAngle: Math.random() * Math.PI * 2,
    targetX: x,
    targetZ: z,
    recentHits: [],
    retreatHome: false,
    healed: false,
    speedNow: 0,
    spawnAt: now,
  };
}

const TURN = [0, 0.55, -0.55, 1.05, -1.05, 1.6, -1.6];

/** Try several headings so a blocked step slides around an obstacle instead of sticking. */
export function stepAround(
  x: number,
  z: number,
  dx: number,
  dz: number,
  distance: number,
  canWalk: (x: number, z: number) => boolean,
): { x: number; z: number; moved: boolean } {
  const span = Math.hypot(dx, dz);
  if (span < 1e-6 || distance <= 0) return { x, z, moved: false };
  const ux = dx / span;
  const uz = dz / span;
  for (const turn of TURN) {
    const c = Math.cos(turn), s = Math.sin(turn);
    const nx = x + (ux * c - uz * s) * distance;
    const nz = z + (ux * s + uz * c) * distance;
    if (canWalk(nx, nz)) return { x: nx, z: nz, moved: true };
  }
  return { x, z, moved: false };
}

function detectRange(ai: EnemyAI, night: boolean): number {
  return ai.def.detect * (night && ai.def.kind === 'night' ? 1.25 : 1);
}

function pickPatrol(ai: EnemyAI): void {
  // Deterministic sweep around home, so patrols look natural and stay off safe areas.
  ai.patrolAngle = (ai.patrolAngle + 1.9) % (Math.PI * 2);
  ai.targetX = ai.homeX + Math.cos(ai.patrolAngle) * ai.def.homeRadius;
  ai.targetZ = ai.homeZ + Math.sin(ai.patrolAngle) * ai.def.homeRadius;
}

export function stepEnemy(ai: EnemyAI, ctx: EnemyContext, dt: number): EnemyEvent[] {
  const events: EnemyEvent[] = [];
  if (ai.state === 'dead') return events;
  const step = Math.max(0, Math.min(0.1, dt));
  ai.stateTime += step;
  ai.cooldown = Math.max(0, ai.cooldown - step);
  ai.stagger = Math.max(0, ai.stagger - step);
  ai.speedNow = 0;
  ai.recentHits = ai.recentHits.filter((t) => ctx.now - t <= 3);

  const { playerX, playerZ } = ctx;
  const gap = Math.hypot(playerX - ai.x, playerZ - ai.z);
  const range = detectRange(ai, ctx.night);
  const playerAllowed = !ctx.playerSafe;

  const move = (tx: number, tz: number, speed: number): boolean => {
    if (ai.stagger > 0) return false;
    const res = stepAround(ai.x, ai.z, tx - ai.x, tz - ai.z, speed * step, ctx.canWalk);
    if (!res.moved) return false;
    ai.x = res.x;
    ai.z = res.z;
    const heading = Math.atan2(tx - ai.x, tz - ai.z);
    const diff = Math.atan2(Math.sin(heading - ai.yaw), Math.cos(heading - ai.yaw));
    ai.yaw += diff * Math.min(1, step * 9);
    ai.speedNow = speed;
    events.push({ type: 'move', x: ai.x, z: ai.z, yaw: ai.yaw, speed, state: ai.state });
    return true;
  };

  const homeGap = Math.hypot(ai.x - ai.homeX, ai.z - ai.homeZ);
  const inSafe = ctx.safeZone(ai.x, ai.z);

  if (ai.state === 'retreat') {
    const backstep = !ai.retreatHome;
    if (backstep) {
      const away = Math.hypot(ai.x - playerX, ai.z - playerZ) || 1;
      move(ai.x + ((ai.x - playerX) / away) * 4, ai.z + ((ai.z - playerZ) / away) * 4, ai.baseSpeed * 0.9);
      if (!ai.healed) {
        ai.healed = true;
        events.push({ type: 'retreat', x: ai.x, z: ai.z, home: false });
      }
      if (ai.stateTime >= 1.1) {
        ai.retreatHome = false;
        ai.healed = false;
        ai.state = 'chase';
        ai.stateTime = 0;
      }
      return events;
    }
    // Low health: run home, heal once and stay away until the player leaves.
    const toHome = Math.hypot(ai.homeX - ai.x, ai.homeZ - ai.z);
    if (toHome > 1.4) move(ai.homeX, ai.homeZ, ai.baseSpeed * 0.85);
    if (!ai.healed) {
      ai.healed = true;
      events.push({ type: 'retreat', x: ai.x, z: ai.z, home: true });
    }
    if (toHome <= 1.4 || ai.stateTime > 7) {
      if (ai.hp < ai.maxHp * 0.45) ai.hp = Math.min(ai.maxHp, ai.hp + Math.round(ai.maxHp * 0.3));
      ai.state = 'idle';
      ai.stateTime = 0;
      ai.retreatHome = false;
      ai.healed = false;
      events.push({ type: 'idle', x: ai.x, z: ai.z });
    }
    return events;
  }

  if (ai.state === 'windup') {
    // Face the player during the visible warning. Leave the attack if the player steps away.
    const face = Math.atan2(playerX - ai.x, playerZ - ai.z);
    const diff = Math.atan2(Math.sin(face - ai.yaw), Math.cos(face - ai.yaw));
    ai.yaw += diff * Math.min(1, step * 10);
    const remaining = Math.max(0, ai.def.windUp - ai.stateTime);
    if (!ai.def.boss || !ctx.bossPatternAttack) {
      events.push({
        type: 'warn', label: ai.def.name + ' winds up', x: ai.x, z: ai.z,
        remaining, radius: ai.def.attackRange + 0.8,
      });
    }
    if (!playerAllowed || inSafe || gap > ai.def.attackRange * 1.8 || ai.stateTime > ai.def.windUp + 0.8) {
      ai.state = 'recover';
      ai.stateTime = 0;
      ai.cooldown = 0.7;
      return events;
    }
    if (ai.stateTime >= ai.def.windUp) {
      if (gap > ai.def.attackRange + .45) { ai.state = 'recover'; ai.stateTime = 0; ai.cooldown = .7; return events; }
      if (!ai.def.boss || !ctx.bossPatternAttack) {
        const damage = Math.max(1, Math.round(ai.damage * (ctx.guarding ? 0.3 : 1)));
        ai.recentHits.push(ctx.now);
        events.push({ type: 'attack', damage, x: ai.x, z: ai.z });
      }
      ai.cooldown = ai.def.attackCooldown;
      ai.state = 'recover';
      ai.stateTime = 0;
    }
    return events;
  }

  if (ai.state === 'recover') {
    // Short recovery plus a backstep after two quick hits: no continuous attack chain.
    if (ai.stateTime >= 0.9) {
      ai.state = 'chase';
      ai.stateTime = 0;
      if (ai.recentHits.length >= 2) {
        ai.retreatHome = false;
        ai.healed = false;
        ai.state = 'retreat';
      } else if (!playerAllowed || gap > range * 1.7) {
        ai.state = 'patrol';
        pickPatrol(ai);
      }
    }
    return events;
  }

  if (ai.state === 'chase') {
    if (!playerAllowed || inSafe || gap > range * 1.7) {
      ai.state = 'patrol';
      ai.stateTime = 0;
      pickPatrol(ai);
      return events;
    }
    if (gap <= ai.def.attackRange && ai.cooldown <= 0 && ai.stagger <= 0) {
      ai.state = 'windup';
      ai.stateTime = 0;
      return events;
    }
    if (gap > ai.def.attackRange * 0.75) move(playerX, playerZ, ai.baseSpeed);
    return events;
  }

  if (ai.state === 'idle') {
    if (playerAllowed && !inSafe && gap <= range) {
      ai.state = 'chase';
      ai.stateTime = 0;
      return events;
    }
    if (ai.stateTime >= 1.4 + (ai.def.homeRadius % 3) * 0.2) {
      ai.state = 'patrol';
      ai.stateTime = 0;
      pickPatrol(ai);
    }
    return events;
  }

  // Patrol.
  if (playerAllowed && !inSafe && gap <= range) {
    ai.state = 'chase';
    ai.stateTime = 0;
    return events;
  }
  if (inSafe || homeGap > ai.def.homeRadius + 14) {
    move(ai.homeX, ai.homeZ, ai.baseSpeed * 0.55);
  } else {
    const toTarget = Math.hypot(ai.targetX - ai.x, ai.targetZ - ai.z);
    if (toTarget < 0.8 || ai.stateTime > 9) {
      ai.state = 'idle';
      ai.stateTime = 0;
      events.push({ type: 'idle', x: ai.x, z: ai.z });
    } else {
      move(ai.targetX, ai.targetZ, ai.baseSpeed * 0.45);
    }
  }
  return events;
}

export type DamageResult = { dead: boolean; amount: number; retreat: boolean };

/** Apply player or companion damage with defense. Low health starts a fair retreat. */
export function damageEnemy(ai: EnemyAI, power: number, now: number): DamageResult {
  if (ai.state === 'dead') return { dead: true, amount: 0, retreat: false };
  const raw = Math.max(1, Math.round(Number(power) || 0));
  const amount = Math.max(1, Math.round(raw * 100 / (100 + Math.max(0, ai.defense) * 2)));
  ai.hp = Math.max(0, ai.hp - amount);
  ai.stagger = ai.def.boss ? 0.12 : 0.28;
  if (ai.hp <= 0) {
    ai.state = 'dead';
    ai.stateTime = 0;
    return { dead: true, amount, retreat: false };
  }
  let retreat = false;
  if (ai.hp <= ai.maxHp * 0.25 && ai.state !== 'retreat') {
    ai.state = 'retreat';
    ai.stateTime = 0;
    ai.retreatHome = true;
    ai.healed = false;
    retreat = true;
  }
  return { dead: false, amount, retreat };
}
