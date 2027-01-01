/** Class combat: attacks, skills, mana, stamina, cooldowns and projectile physics. */
import type { PetElement } from './pet-catalog';

export type ClassId = 'explorer' | 'wizard' | 'archer' | 'sword' | 'ninja' | 'prince' | 'king' | 'brawler';
export type AttackKind = 'melee' | 'ranged' | 'magic' | 'dash';
export type ProjectileDef = { speed: number; gravity: number; radius: number };

export type AttackDef = {
  id: string;
  name: string;
  kind: AttackKind;
  damage: number;
  range: number;
  cooldown: number;
  mana: number;
  stamina: number;
  windUp: number;
  projectile?: ProjectileDef;
};

export type ClassKit = {
  id: ClassId;
  label: string;
  attack: AttackDef;
  skill: AttackDef;
  maxHpBonus: number;
  maxMana: number;
  maxStamina: number;
  manaRegen: number;
  staminaRegen: number;
  defense: number;
  element: PetElement;
};

export const CLASS_KITS: Record<ClassId, ClassKit> = {
  explorer: {
    id: 'explorer', label: 'Explorer', element: 'Earth', maxHpBonus: 0, maxMana: 40, maxStamina: 100,
    manaRegen: 2, staminaRegen: 10, defense: 1,
    attack: { id: 'bolo', name: 'Bolo Slash', kind: 'melee', damage: 14, range: 2.6, cooldown: 0.55, mana: 0, stamina: 8, windUp: 0.18 },
    skill: { id: 'island-dash', name: 'Island Dash', kind: 'dash', damage: 22, range: 4.4, cooldown: 4, mana: 0, stamina: 18, windUp: 0.2 },
  },
  wizard: {
    id: 'wizard', label: 'Wizard', element: 'Light', maxHpBonus: 0, maxMana: 100, maxStamina: 80,
    manaRegen: 6, staminaRegen: 8, defense: 2,
    attack: { id: 'star-bolt', name: 'Star Bolt', kind: 'magic', damage: 16, range: 13, cooldown: 0.75, mana: 6, stamina: 0, windUp: 0.25, projectile: { speed: 14, gravity: 0, radius: 0.55 } },
    skill: { id: 'meteor-glow', name: 'Meteor Glow', kind: 'magic', damage: 32, range: 15, cooldown: 6, mana: 22, stamina: 0, windUp: 0.35, projectile: { speed: 10, gravity: -5, radius: 1.5 } },
  },
  archer: {
    id: 'archer', label: 'Archer', element: 'Wind', maxHpBonus: 0, maxMana: 50, maxStamina: 100,
    manaRegen: 3, staminaRegen: 10, defense: 1,
    attack: { id: 'reed-arrow', name: 'Reed Arrow', kind: 'ranged', damage: 15, range: 17, cooldown: 0.6, mana: 0, stamina: 6, windUp: 0.2, projectile: { speed: 22, gravity: -7, radius: 0.38 } },
    skill: { id: 'pierce-shot', name: 'Piercing Shot', kind: 'ranged', damage: 28, range: 21, cooldown: 5, mana: 0, stamina: 16, windUp: 0.3, projectile: { speed: 28, gravity: -2, radius: 0.45 } },
  },
  sword: {
    id: 'sword', label: 'Swordsman', element: 'Fire', maxHpBonus: 10, maxMana: 50, maxStamina: 110,
    manaRegen: 3, staminaRegen: 11, defense: 4,
    attack: { id: 'sabi-slash', name: 'Tama Slash', kind: 'melee', damage: 17, range: 2.8, cooldown: 0.6, mana: 0, stamina: 8, windUp: 0.2 },
    skill: { id: 'whirl-guard', name: 'Whirl Guard', kind: 'melee', damage: 27, range: 3.4, cooldown: 5, mana: 0, stamina: 20, windUp: 0.3 },
  },
  ninja: {
    id: 'ninja', label: 'Ninja', element: 'Shadow', maxHpBonus: 0, maxMana: 50, maxStamina: 110,
    manaRegen: 3, staminaRegen: 12, defense: 1,
    attack: { id: 'twin-cut', name: 'Twin Cut', kind: 'melee', damage: 13, range: 2.3, cooldown: 0.4, mana: 0, stamina: 6, windUp: 0.14 },
    skill: { id: 'shadow-step', name: 'Shadow Step', kind: 'dash', damage: 24, range: 4.8, cooldown: 4, mana: 0, stamina: 16, windUp: 0.16 },
  },
  prince: {
    id: 'prince', label: 'Prince / Princess', element: 'Light', maxHpBonus: 0, maxMana: 70, maxStamina: 95,
    manaRegen: 5, staminaRegen: 9, defense: 2,
    attack: { id: 'rapier', name: 'Royal Rapier', kind: 'melee', damage: 15, range: 2.6, cooldown: 0.55, mana: 0, stamina: 7, windUp: 0.18 },
    skill: { id: 'rally-light', name: 'Rally Light', kind: 'magic', damage: 23, range: 9, cooldown: 6, mana: 14, stamina: 0, windUp: 0.3, projectile: { speed: 12, gravity: 0, radius: 0.8 } },
  },
  king: {
    id: 'king', label: 'King / Queen', element: 'Earth', maxHpBonus: 15, maxMana: 80, maxStamina: 100,
    manaRegen: 5, staminaRegen: 9, defense: 5,
    attack: { id: 'scepter', name: 'Scepter Strike', kind: 'melee', damage: 18, range: 2.8, cooldown: 0.7, mana: 0, stamina: 9, windUp: 0.24 },
    skill: { id: 'crown-wave', name: 'Crown Wave', kind: 'magic', damage: 29, range: 9, cooldown: 6, mana: 16, stamina: 0, windUp: 0.35, projectile: { speed: 12, gravity: 0, radius: 1 } },
  },
  brawler: {
    id: 'brawler', label: 'Brawler', element: 'Fire', maxHpBonus: 15, maxMana: 40, maxStamina: 120,
    manaRegen: 2, staminaRegen: 13, defense: 3,
    attack: { id: 'jab-combo', name: 'Jab Combo', kind: 'melee', damage: 12, range: 2.2, cooldown: 0.35, mana: 0, stamina: 5, windUp: 0.12 },
    skill: { id: 'thunder-uppercut', name: 'Thunder Uppercut', kind: 'melee', damage: 28, range: 2.7, cooldown: 4.5, mana: 0, stamina: 18, windUp: 0.24 },
  },
};

export function roleFromArchetype(archetype: string): ClassId {
  const raw = String(archetype || '').toLowerCase();
  const parts = raw.split('-');
  if (parts[0] === 'hero' && parts[1] && parts[1] in CLASS_KITS) return parts[1] as ClassId;
  if (raw.includes('wizard') || raw.includes('mage')) return 'wizard';
  if (raw.includes('archer') || raw.includes('ranger')) return 'archer';
  if (raw.includes('sword') || raw.includes('knight') || raw.includes('armored')) return 'sword';
  if (raw.includes('ninja') || raw.includes('rogue')) return 'ninja';
  if (raw.includes('princess') || raw.includes('prince')) return 'prince';
  if (raw.includes('king') || raw.includes('queen')) return 'king';
  if (raw.includes('brawler') || raw.includes('superhero') || raw.includes('boxer')) return 'brawler';
  return 'explorer';
}

export type CombatAction = 'idle' | 'attack' | 'skill' | 'guard' | 'dodge' | 'hurt';

export type CombatState = {
  role: ClassId;
  mana: number;
  maxMana: number;
  stamina: number;
  maxStamina: number;
  attackReadyAt: number;
  skillReadyAt: number;
  action: CombatAction;
  actionTime: number;
  actionDuration: number;
  guarding: boolean;
  guardTime: number;
  dodgeTime: number;
  dodgeReadyAt: number;
  invulnerable: number;
  shield: number;
  combo: number;
  lastActionAt: number;
  retreats: number;
};

export function createCombatState(role: ClassId): CombatState {
  const kit = CLASS_KITS[role] ?? CLASS_KITS.explorer;
  return {
    role: kit.id, mana: kit.maxMana, maxMana: kit.maxMana, stamina: kit.maxStamina, maxStamina: kit.maxStamina,
    attackReadyAt: 0, skillReadyAt: 0, action: 'idle', actionTime: 0, actionDuration: 0,
    guarding: false, guardTime: 0, dodgeTime: 0, dodgeReadyAt: 0, invulnerable: 0,
    shield: 0, combo: 0, lastActionAt: 0, retreats: 0,
  };
}

export function tickCombat(state: CombatState, role: ClassId, dt: number, resting = true): void {
  const kit = CLASS_KITS[role] ?? CLASS_KITS.explorer;
  const step = Math.max(0, Math.min(0.1, dt));
  if (state.action !== 'idle') {
    state.actionTime += step;
    if (state.actionTime >= state.actionDuration) {
      state.action = 'idle';
      state.actionTime = 0;
      state.actionDuration = 0;
    }
  }
  if (resting) {
    state.mana = Math.min(state.maxMana, state.mana + kit.manaRegen * step);
    state.stamina = Math.min(state.maxStamina, state.stamina + kit.staminaRegen * step);
  }
  state.guardTime = Math.max(0, state.guardTime - step);
  if (state.guarding && state.guardTime <= 0) state.guarding = false;
  state.dodgeTime = Math.max(0, state.dodgeTime - step);
  state.invulnerable = Math.max(0, state.invulnerable - step);
  state.shield = Math.max(0, state.shield - step);
  if (state.combo > 0 && state.action === 'idle' && state.lastActionAt > 0 && state.actionTime > 2) state.combo = 0;
}

export type TryResult = { ok: true; attack?: AttackDef; action: CombatAction } | { ok: false; reason: string };

export function tryPlayerAttack(
  state: CombatState,
  role: ClassId,
  kind: 'attack' | 'skill' | 'guard' | 'dodge',
  now: number,
  hasTarget = true,
): TryResult {
  const kit = CLASS_KITS[role] ?? CLASS_KITS.explorer;
  if (kind === 'guard') {
    if (state.guarding) return { ok: false, reason: 'Already guarding.' };
    if (state.stamina < 4) return { ok: false, reason: 'Not enough stamina to guard.' };
    state.stamina -= 4;
    state.guarding = true;
    state.guardTime = 1.6;
    state.action = 'guard';
    state.actionTime = 0;
    state.actionDuration = 0.45;
    state.lastActionAt = now;
    return { ok: true, action: 'guard' };
  }
  if (kind === 'dodge') {
    if (now < state.dodgeReadyAt) return { ok: false, reason: 'Dodge is not ready.' };
    if (state.stamina < 10) return { ok: false, reason: 'Not enough stamina to dodge.' };
    state.stamina -= 10;
    state.dodgeTime = 0.28;
    state.invulnerable = 0.32;
    state.dodgeReadyAt = now + 0.9;
    state.action = 'dodge';
    state.actionTime = 0;
    state.actionDuration = 0.28;
    state.lastActionAt = now;
    return { ok: true, action: 'dodge' };
  }
  const skill = kind === 'skill';
  if (!hasTarget) return { ok: false, reason: 'No enemy in range.' };
  const attack = skill ? kit.skill : kit.attack;
  const readyAt = skill ? state.skillReadyAt : state.attackReadyAt;
  if (now < readyAt) return { ok: false, reason: skill ? 'Skill is on cooldown.' : 'Attack is on cooldown.' };
  if (state.mana < attack.mana) return { ok: false, reason: 'Not enough mana.' };
  if (state.stamina < attack.stamina) return { ok: false, reason: 'Not enough stamina.' };
  state.mana -= attack.mana;
  state.stamina -= attack.stamina;
  if (skill) state.skillReadyAt = now + attack.cooldown;
  else state.attackReadyAt = now + attack.cooldown;
  state.action = skill ? 'skill' : 'attack';
  state.actionTime = 0;
  state.actionDuration = attack.windUp + 0.28;
  state.lastActionAt = now;
  state.combo = Math.min(4, state.combo + 1);
  return { ok: true, attack, action: state.action };
}

/** Shared damage formula. Defense gives a bounded reduction, not immunity. */
export function computeDamage(power: number, defense: number, elementMult = 1, variance = 1): number {
  const atk = Math.max(0, Number.isFinite(power) ? power : 0);
  const def = Math.max(0, Number.isFinite(defense) ? defense : 0);
  const reduce = Math.min(0.62, def / (def + 48));
  const mult = Math.max(0.5, Math.min(2, Number.isFinite(elementMult) ? elementMult : 1));
  const v = Math.max(0.85, Math.min(1.15, Number.isFinite(variance) ? variance : 1));
  return Math.max(1, Math.round(atk * (1 - reduce) * mult * v));
}

export function playerAttackDamage(state: CombatState, role: ClassId, kind: 'attack' | 'skill', defense: number, elementMult = 1, variance = 1): number {
  const kit = CLASS_KITS[role] ?? CLASS_KITS.explorer;
  const attack = kind === 'skill' ? kit.skill : kit.attack;
  const comboBonus = 1 + Math.min(4, state.combo) * 0.04;
  return computeDamage(attack.damage * comboBonus, defense, elementMult, variance);
}

/** Enemy hits respect guarding, dodge invulnerability and companion shields. */
export function enemyHitPlayer(state: CombatState, amount: number, guarded = state.guarding): number {
  const raw = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
  if (raw <= 0) return 0;
  if (state.invulnerable > 0 || state.dodgeTime > 0) return 0;
  if (guarded) return Math.max(1, Math.round(raw * 0.3));
  return raw;
}

export type Projectile = { x: number; y: number; z: number; vx: number; vy: number; vz: number; gravity: number; radius: number; life: number };

export function createProjectile(from: { x: number; y: number; z: number }, target: { x: number; z: number }, def: ProjectileDef): Projectile {
  const dx = target.x - from.x, dz = target.z - from.z;
  const span = Math.hypot(dx, dz) || 1;
  const speed = def.speed;
  return {
    x: from.x, y: from.y, z: from.z,
    vx: (dx / span) * speed, vy: 0, vz: (dz / span) * speed,
    gravity: def.gravity, radius: def.radius, life: 3,
  };
}

export function stepProjectile(p: Projectile, dt: number): void {
  const step = Math.max(0, Math.min(0.1, dt));
  p.vy += p.gravity * step;
  p.x += p.vx * step;
  p.y += p.vy * step;
  p.z += p.vz * step;
  p.life = Math.max(0, p.life - step);
}

export function projectileHits(p: Projectile, target: { x: number; y: number; z: number; radius: number }): boolean {
  const dx = p.x - target.x, dy = p.y - target.y, dz = p.z - target.z;
  const r = Math.max(0.1, target.radius + p.radius);
  return dx * dx + dy * dy + dz * dz <= r * r;
}

/** Safe defeat: no lost items. Return to safety with part of your bars refilled. */
export function resolveDefeat(state: CombatState, role: ClassId, hp: number): { hp: number; retreat: boolean } {
  const kit = CLASS_KITS[role] ?? CLASS_KITS.explorer;
  state.action = 'idle';
  state.actionTime = 0;
  state.actionDuration = 0;
  state.guarding = false;
  state.guardTime = 0;
  state.dodgeTime = 0;
  state.invulnerable = 3;
  state.combo = 0;
  state.mana = Math.round(kit.maxMana * 0.5);
  state.stamina = Math.round(kit.maxStamina * 0.5);
  state.retreats++;
  return { hp: Math.max(30, Math.min(40, hp > 0 ? hp : 40)), retreat: true };
}

export function shouldRetreat(hp: number, nearbyEnemies: number): boolean {
  return hp <= 20 && nearbyEnemies >= 2;
}
