/** Mystical companion combat AI: independent target choice, abilities and spacing.
 * Visual follow still uses the existing guardian model; this module drives the
 * combat position, attack timing, healing, guarding and support effects. */
import type { PetDef } from './pet-catalog';

export type CompanionRole = 'striker' | 'guardian' | 'healer' | 'support';
export type CompanionMode = 'fly' | 'walk' | 'swim';

export function companionRole(pet: PetDef): CompanionRole {
  const effect = pet.ability.effect;
  if (effect === 'heal' || effect === 'thunder') return 'healer';
  if (effect === 'guard') return 'guardian';
  if (effect === 'storm' || effect === 'dazzle' || effect === 'venom') return 'support';
  return 'striker';
}

export function companionMode(pet: PetDef): CompanionMode {
  if (pet.species === 'koi' || pet.species === 'dragon' || pet.shape === 'ray') return 'swim';
  return pet.movement === 'fly' ? 'fly' : 'walk';
}

export type CompanionCombat = {
  petId: string;
  role: CompanionRole;
  mode: CompanionMode;
  x: number;
  z: number;
  y: number;
  yaw: number;
  hp: number;
  maxHp: number;
  cooldown: number;
  abilityCooldown: number;
  targetId: string | null;
  stride: number;
  guarding: number;
  spawnedAt: number;
};

export type CompanionTarget = { id: string; x: number; z: number };

export type CompanionContext = {
  now: number;
  playerX: number;
  playerZ: number;
  playerHp: number;
  playerMaxHp: number;
  target: CompanionTarget | null;
  allies: Array<{ x: number; z: number; radius?: number }>;
  canWalk: (x: number, z: number) => boolean;
  playerGuarded?: boolean;
};

export type CompanionEvent =
  | { type: 'move'; x: number; z: number; y: number; yaw: number; speed: number }
  | { type: 'strike'; targetId: string; damage: number; skill: boolean }
  | { type: 'heal'; amount: number }
  | { type: 'guard'; duration: number }
  | { type: 'support'; targetId: string; slow: number; duration: number };

export function createCompanionCombat(pet: PetDef, x: number, z: number, now = 0): CompanionCombat {
  return {
    petId: pet.id, role: companionRole(pet), mode: companionMode(pet), x, z, y: hoverFor(pet, companionMode(pet)),
    yaw: Math.PI, hp: pet.stats.hp, maxHp: pet.stats.hp, cooldown: 0.4, abilityCooldown: 2.5,
    targetId: null, stride: 0, guarding: 0, spawnedAt: now,
  };
}

export function hoverFor(pet: PetDef, mode: CompanionMode): number {
  if (mode === 'swim') return pet.species === 'koi' ? 0.8 : 0.55;
  return mode === 'fly' ? 0.95 : 0.12;
}

const MIN_PLAYER_GAP = 0.95;
const MIN_ALLY_GAP = 0.8;

function keepApart(x: number, z: number, ctx: CompanionContext): { x: number; z: number } {
  let nx = x, nz = z;
  const push = (ax: number, az: number, minGap: number) => {
    const dx = nx - ax, dz = nz - az;
    const d = Math.hypot(dx, dz);
    if (d > 1e-4 && d < minGap) {
      const k = (minGap - d) / d;
      nx += dx * k;
      nz += dz * k;
    }
  };
  push(ctx.playerX, ctx.playerZ, MIN_PLAYER_GAP);
  for (const ally of ctx.allies) push(ally.x, ally.z, Math.max(MIN_ALLY_GAP, ally.radius ?? 0.6));
  return { x: nx, z: nz };
}

function moveTo(c: CompanionCombat, tx: number, tz: number, speed: number, dt: number, ctx: CompanionContext, hover: number): CompanionEvent | null {
  const dx = tx - c.x, dz = tz - c.z;
  const gap = Math.hypot(dx, dz);
  if (gap < 0.08) return null;
  const step = Math.min(gap, speed * dt);
  let nx = c.x + (dx / gap) * step;
  let nz = c.z + (dz / gap) * step;
  const spaced = keepApart(nx, nz, ctx);
  nx = spaced.x; nz = spaced.z;
  if (!ctx.canWalk(nx, nz)) {
    // Slide sideways to pass a tree or wall.
    for (const turn of [0.6, -0.6, 1.2, -1.2]) {
      const ax = c.x + (dx * Math.cos(turn) - dz * Math.sin(turn)) / gap * step;
      const az = c.z + (dx * Math.sin(turn) + dz * Math.cos(turn)) / gap * step;
      if (ctx.canWalk(ax, az)) { nx = ax; nz = az; break; }
    }
    if (!ctx.canWalk(nx, nz)) return null;
  }
  const moved = Math.hypot(nx - c.x, nz - c.z);
  if (moved < 1e-4) return null;
  c.stride += moved;
  c.x = nx; c.z = nz;
  const heading = Math.atan2(dx, dz);
  const diff = Math.atan2(Math.sin(heading - c.yaw), Math.cos(heading - c.yaw));
  c.yaw += diff * Math.min(1, dt * 10);
  const bob = c.mode === 'walk' ? Math.abs(Math.sin(c.stride * 6)) * 0.05 : Math.sin((ctx.now + c.spawnedAt) * 2.6) * 0.08;
  c.y = hover + bob;
  return { type: 'move', x: c.x, z: c.z, y: c.y, yaw: c.yaw, speed: moved / Math.max(0.001, dt) };
}

export function stepCompanion(c: CompanionCombat, pet: PetDef, ctx: CompanionContext, dt: number): CompanionEvent[] {
  const events: CompanionEvent[] = [];
  const step = Math.max(0, Math.min(0.1, dt));
  c.cooldown = Math.max(0, c.cooldown - step);
  c.abilityCooldown = Math.max(0, c.abilityCooldown - step);
  c.guarding = Math.max(0, c.guarding - step);

  const target = ctx.target;
  const speed = c.mode === 'walk' ? 4.6 : 5.4;
  const hover = hoverFor(pet, c.mode);
  const attackPower = pet.stats.attack;
  const skillReady = c.abilityCooldown <= 0;

  if (!target) {
    c.targetId = null;
    // Follow behind and to the side of the player, on a clear spot.
    const behindX = ctx.playerX - Math.sin(c.yaw) * 1.4;
    const behindZ = ctx.playerZ - Math.cos(c.yaw) * 1.4;
    const followX = ctx.canWalk(behindX, behindZ) ? behindX : ctx.playerX + 1.2;
    const followZ = ctx.canWalk(behindX, behindZ) ? behindZ : ctx.playerZ + 0.6;
    const ev = moveTo(c, followX, followZ, speed * 0.9, step, ctx, hover);
    if (ev) events.push(ev);
    return events;
  }

  c.targetId = target.id;
  const gap = Math.hypot(target.x - c.x, target.z - c.z);
  const preferred = c.role === 'striker' ? 1.7 : c.role === 'guardian' ? 2.1 : c.role === 'healer' ? 3.4 : 3;
  const strikeRange = 2.4;

  // Ability use, independent from basic strikes.
  if (skillReady) {
    if (c.role === 'healer') {
      if (ctx.playerHp < ctx.playerMaxHp * 0.7) {
        const amount = Math.max(8, Math.round(ctx.playerMaxHp * (0.22 + 0.02 * pet.stats.hp / 100)));
        events.push({ type: 'heal', amount });
        c.abilityCooldown = 7;
      } else if (gap <= strikeRange) {
        events.push({ type: 'strike', targetId: target.id, damage: Math.round(attackPower * 1.25), skill: true });
        c.abilityCooldown = 6;
      }
    } else if (c.role === 'guardian') {
      if (gap <= 6) {
        events.push({ type: 'guard', duration: 3 });
        c.guarding = 3;
        c.abilityCooldown = 8;
      }
    } else if (c.role === 'support') {
      if (gap <= 8) {
        events.push({ type: 'support', targetId: target.id, slow: 0.35, duration: 3 });
        c.abilityCooldown = 7;
      }
    } else if (gap <= strikeRange) {
      events.push({ type: 'strike', targetId: target.id, damage: Math.round(attackPower * 1.5), skill: true });
      c.abilityCooldown = 5;
    }
  }

  // Basic attack when in range, otherwise close the gap to the preferred distance.
  if (gap <= strikeRange && c.cooldown <= 0) {
    events.push({ type: 'strike', targetId: target.id, damage: Math.max(1, Math.round(attackPower * 0.85)), skill: false });
    c.cooldown = Math.max(0.9, 2.6 - pet.stats.speed / 22);
  } else if (gap > preferred) {
    const ev = moveTo(c, target.x, target.z, speed, step, ctx, hover);
    if (ev) events.push(ev);
  } else if (gap < preferred - 0.7) {
    const away = gap > 1e-4 ? 1 : 0;
    const ev = moveTo(c, c.x + ((c.x - target.x) / (gap || 1)) * away, c.z + ((c.z - target.z) / (gap || 1)) * away, speed * 0.6, step, ctx, hover);
    if (ev) events.push(ev);
  }
  return events;
}
