/** Client helpers for optional PvP and server-checked combat rewards.
 * The server is the authority for damage caps, cooldowns and one-time rewards. */
export type CombatPvpDuel = { id: string; a: string; b: string; accepted: boolean; safeZone: boolean; createdAt: number };

export type PvpHit = { t: 'combat-pvp'; duelId: string; targetId: string; damage: number; at: number };
export type KillClaim = { enemyId: string; token: string; at: number };

/** Unique key per enemy life, so one kill cannot pay twice. */
export function killToken(enemyId: string, spawnAt: number): string {
  return `${String(enemyId).slice(0, 32)}:${Math.floor(spawnAt)}`;
}

export function createPvpRequest(duelId: string, a: string, b: string, now: number, safeZone: boolean): CombatPvpDuel {
  return { id: duelId, a, b, accepted: false, safeZone, createdAt: now };
}

export function acceptPvp(duel: CombatPvpDuel, by: string): CombatPvpDuel {
  if (by !== duel.b && by !== duel.a) return duel;
  return { ...duel, accepted: true };
}

export function canDuelPvp(duel: CombatPvpDuel, attackerId: string, targetId: string, now: number): { ok: boolean; error?: string } {
  if (duel.safeZone) return { ok: false, error: 'PvP is off in safe areas.' };
  if (!duel.accepted) return { ok: false, error: 'The other player has not accepted yet.' };
  if (now - duel.createdAt > 120000) return { ok: false, error: 'Duel request expired.' };
  const pairOk = (duel.a === attackerId && duel.b === targetId) || (duel.b === attackerId && duel.a === targetId);
  if (!pairOk) return { ok: false, error: 'Not your duel.' };
  if (attackerId === targetId) return { ok: false, error: 'You cannot hit yourself.' };
  return { ok: true };
}

/** Build a hit message only for a valid, consented duel. */
export function buildPvpHit(duel: CombatPvpDuel, attackerId: string, targetId: string, damage: number, now: number): PvpHit | { error: string } {
  const check = canDuelPvp(duel, attackerId, targetId, now);
  if (!check.ok) return { error: check.error || 'Duel is not allowed.' };
  if (!Number.isFinite(damage) || damage <= 0) return { error: 'Invalid damage.' };
  return { t: 'combat-pvp', duelId: duel.id, targetId, damage: Math.min(80, Math.round(damage)), at: now };
}

export type HitCheckContext = {
  now: number;
  attackerId: string;
  targetId: string;
  duel: CombatPvpDuel;
  lastHitAt: number;
  maxDamage: number;
  targetHp: number;
};

/** Mirror of the server check: reject early, repeated, huge or unauthorized hits. */
export function validatePvpHit(
  msg: { duelId: string; targetId: string; damage: number; at: number },
  ctx: HitCheckContext,
): { ok: true; damage: number; targetHp: number } | { ok: false; error: string } {
  const check = canDuelPvp(ctx.duel, ctx.attackerId, ctx.targetId, ctx.now);
  if (!check.ok) return { ok: false, error: check.error || 'Duel is not allowed.' };
  if (msg.duelId !== ctx.duel.id) return { ok: false, error: 'Wrong duel.' };
  if (msg.targetId !== ctx.targetId) return { ok: false, error: 'Wrong target.' };
  if (!Number.isFinite(msg.damage) || msg.damage <= 0) return { ok: false, error: 'Invalid damage.' };
  if (msg.damage > ctx.maxDamage) return { ok: false, error: 'Damage is too high.' };
  if (ctx.now - ctx.lastHitAt < 350) return { ok: false, error: 'Hit is too fast.' };
  const damage = Math.min(ctx.targetHp, Math.round(msg.damage));
  if (damage <= 0) return { ok: false, error: 'Target has no health left.' };
  return { ok: true, damage, targetHp: ctx.targetHp - damage };
}

export type RewardCheck = {
  knownEnemy: boolean;
  maxHp: number;
  distance: number;
  maxDistance: number;
  alreadyClaimed: boolean;
  tokenValid: boolean;
};

/** Client mirror of the reward validation: known enemy, in range, unique token. */
export function validateRewardClaim(claim: KillClaim, ctx: RewardCheck): { ok: boolean; error?: string } {
  if (!claim.enemyId || !claim.token) return { ok: false, error: 'Missing enemy.' };
  if (!ctx.knownEnemy) return { ok: false, error: 'Unknown enemy.' };
  if (!ctx.tokenValid) return { ok: false, error: 'Enemy is already gone.' };
  if (ctx.alreadyClaimed) return { ok: false, error: 'Reward already claimed.' };
  if (ctx.distance > ctx.maxDistance) return { ok: false, error: 'Too far from the enemy.' };
  return { ok: true };
}

export function addUniqueReward(claimed: Set<string>, key: string): boolean {
  if (!key || claimed.has(key)) return false;
  claimed.add(key);
  if (claimed.size > 300) {
    const first = claimed.values().next().value;
    if (typeof first === 'string') claimed.delete(first);
  }
  return true;
}
