// Server-side combat checks: one-time rewards, damage caps, PvP consent and cooldowns.
import { levelForXp, syncAchievements, MAX_LEVEL } from './progression.js';

// Server copy of enemy rewards. Keep in sync with src/enemy-roster.ts.
export const COMBAT_ENEMIES = {
  'anino-kalsada': { hp: 60, xp: 18, coins: 12, respawn: 70 },
  'bituin-ligaw': { hp: 58, xp: 16, coins: 10, respawn: 80 },
  'uod-bundok': { hp: 85, xp: 24, coins: 15, respawn: 75 },
  'lapay-bukid': { hp: 68, xp: 22, coins: 14, respawn: 65 },
  'hari-ng-ani': { hp: 260, xp: 90, coins: 60, respawn: 240, boss: true },
  'bakaw-dagat': { hp: 90, xp: 26, coins: 16, respawn: 80 },
  'sirena-ligaw': { hp: 105, xp: 30, coins: 18, respawn: 95 },
  'lawa-lapay': { hp: 74, xp: 24, coins: 14, respawn: 70 },
  'bantay-dagat': { hp: 290, xp: 100, coins: 65, respawn: 240, boss: true },
  'daga-palengke': { hp: 78, xp: 22, coins: 15, respawn: 70 },
  'magnanakaw-anino': { hp: 88, xp: 28, coins: 18, respawn: 85 },
  'putok-bunga': { hp: 95, xp: 28, coins: 18, respawn: 85 },
  'papel-lapay': { hp: 80, xp: 26, coins: 16, respawn: 75 },
  'reyna-ng-perya': { hp: 300, xp: 105, coins: 70, respawn: 240, boss: true },
  'bato-golem': { hp: 110, xp: 30, coins: 19, respawn: 90 },
  'sipa-ligaw': { hp: 82, xp: 27, coins: 17, respawn: 80 },
  'kampeon-ng-bakuran': { hp: 280, xp: 100, coins: 65, respawn: 240, boss: true },
  'lunti': { hp: 76, xp: 22, coins: 14, respawn: 70 },
  'gabi-moth': { hp: 72, xp: 23, coins: 15, respawn: 70 },
  'bulaklak-espiritu': { hp: 86, xp: 28, coins: 18, respawn: 90 },
  'anino-gubat': { hp: 98, xp: 32, coins: 20, respawn: 90 },
  'balete-matanda': { hp: 310, xp: 110, coins: 75, respawn: 240, boss: true },
};

export const COMBAT_LIMITS = {
  minKillGapMs: 4000,
  windowMs: 60000,
  maxKillsPerWindow: 12,
  maxStoredKills: 120,
  pvpMaxDamage: 60,
  pvpMinHitGapMs: 350,
  pvpDuelTtlMs: 120000,
  pvpSafeZoneBlocked: true,
};

function cleanToken(value) {
  return String(value || '').trim().slice(0, 64);
}

/** The kill token must name the enemy. The server pays once per token. */
export function isKillTokenValid(enemyId, token) {
  const t = cleanToken(token);
  if (!t || !t.startsWith(enemyId + ':')) return false;
  const stamp = Number(t.slice(enemyId.length + 1));
  return Number.isFinite(stamp) && stamp >= 0;
}

/** Claim one enemy reward. No duplicates, no spam, no client-set amounts. */
export function combatReward(player, enemyId, token, at) {
  const id = String(enemyId || '').slice(0, 40);
  const def = COMBAT_ENEMIES[id];
  if (!def) return { ok: false, error: 'Unknown enemy.' };
  if (!isKillTokenValid(id, token)) return { ok: false, error: 'Invalid battle token.' };
  if (!player.combatKills || typeof player.combatKills !== 'object') player.combatKills = {};
  const key = id + ':' + cleanToken(token);
  if (player.combatKills[key]) return { ok: false, error: 'Reward already claimed.' };
  const last = Number(player.combatLastKill?.[id] || 0);
  if (last && at - last < Math.max(COMBAT_LIMITS.minKillGapMs, def.respawn * 1000)) return { ok: false, error: 'Enemy is not ready.' };
  if (!player.combatWindow || at - player.combatWindow.start > COMBAT_LIMITS.windowMs) {
    player.combatWindow = { start: at, count: 0 };
  }
  if (player.combatWindow.count >= COMBAT_LIMITS.maxKillsPerWindow) {
    return { ok: false, error: 'Too many battles. Take a short rest.' };
  }
  player.combatWindow.count++;
  player.combatKills[key] = at;
  if (!player.combatLastKill || typeof player.combatLastKill !== 'object') player.combatLastKill = {};
  player.combatLastKill[id] = at;
  // Keep the kill ledger small.
  const keys = Object.keys(player.combatKills);
  if (keys.length > COMBAT_LIMITS.maxStoredKills) {
    keys.sort((a, b) => (player.combatKills[a] || 0) - (player.combatKills[b] || 0));
    for (const old of keys.slice(0, keys.length - COMBAT_LIMITS.maxStoredKills)) delete player.combatKills[old];
  }
  const xp = def.xp;
  const coins = def.coins;
  const before = Math.max(1, Math.floor(Number(player.level) || 1));
  player.xp = Math.max(0, Math.floor(Number(player.xp) || 0)) + xp;
  player.level = Math.min(MAX_LEVEL, Math.max(before, levelForXp(player.xp)));
  player.coins = Math.max(0, Math.floor(Number(player.coins) || 0)) + coins;
  if (player.currencies) player.currencies.coins = player.coins;
  const unlocked = syncAchievements(player);
  return {
    ok: true, xp, coins, boss: !!def.boss,
    level: player.level, leveledUp: player.level > before, unlocked,
    kills: player.combatWindow.count,
  };
}

// ---- Optional PvP duels. Both players must accept. Safe areas block PvP. ----
export function createPvpDuelState(id, a, b, at, safeZone) {
  return {
    id, a, b, accepted: false, safeZone: !!safeZone, createdAt: at,
    lastHitAt: {}, hp: { [a]: 100, [b]: 100 }, over: false, endedAt: 0,
  };
}

export function acceptPvpDuelState(duel, by, at) {
  if (!duel) return { ok: false, error: 'Unknown duel.' };
  if (at - duel.createdAt > COMBAT_LIMITS.pvpDuelTtlMs) return { ok: false, error: 'Duel request expired.' };
  if (by !== duel.b) return { ok: false, error: 'Only the invited player can accept.' };
  if(duel.over||duel.safeZone) return {ok:false,error:'This duel cannot be accepted.'};
  duel.accepted = true;
  return { ok: true, duel };
}

/** Validate a PvP hit: consent, pair, range limit, cooldown and health clamp. */
export function applyPvpHit(duel, attackerId, targetId, damage, at) {
  if (!duel) return { ok: false, error: 'Unknown duel.' };
  if (duel.safeZone) return { ok: false, error: 'PvP is off in safe areas.' };
  if (!duel.accepted) return { ok: false, error: 'The other player has not accepted yet.' };
  if (duel.over) return { ok: false, error: 'This duel is over.' };
  if (at - duel.createdAt > COMBAT_LIMITS.pvpDuelTtlMs) return { ok: false, error: 'Duel expired.' };
  const pairOk = (duel.a === attackerId && duel.b === targetId) || (duel.b === attackerId && duel.a === targetId);
  if (!pairOk || attackerId === targetId) return { ok: false, error: 'Not your duel.' };
  if (!Number.isFinite(damage) || damage <= 0 || damage > COMBAT_LIMITS.pvpMaxDamage) {
    return { ok: false, error: 'Invalid damage.' };
  }
  if (at - (duel.lastHitAt[attackerId] || 0) < COMBAT_LIMITS.pvpMinHitGapMs) {
    return { ok: false, error: 'Hit is too fast.' };
  }
  const hp = Math.max(0, Math.floor(Number(duel.hp[targetId]) || 0));
  if (hp <= 0) return { ok: false, error: 'Target has no health left.' };
  const applied = Math.min(hp, Math.round(damage));
  duel.hp[targetId] = hp - applied;
  duel.lastHitAt[attackerId] = at;
  if (duel.hp[targetId] <= 0) { duel.over = true; duel.endedAt = at; }
  return { ok: true, damage: applied, targetHp: duel.hp[targetId], over: duel.over };
}
