// Server-side save slots and safe profile recovery.
// A restore never rolls back coins, items, homes, trades, farming or reward
// ledgers, so it cannot duplicate value or pay a one-time reward twice.

export const MAX_MANUAL_SLOTS = 3;
export const MAX_AUTO_BACKUPS = 5;
export const AUTO_BACKUP_INTERVAL_MS = 5 * 60 * 1000;
export const SLOT_NAME_MAX = 24;

export function cleanSlotName(value) {
  const name = String(value ?? '').replace(/[^\w \-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, SLOT_NAME_MAX);
  return name || 'Save';
}

export function backupMeta(row) {
  return {
    id: String(row.id), name: String(row.name || 'Save'), kind: row.kind === 'auto' || row.kind === 'before-restore' ? row.kind : 'manual',
    createdAt: Math.floor(Number(row.created) || 0)
  };
}

/** Decide which old backup rows to delete, keeping newest manual and auto slots. */
export function backupsToDelete(rows) {
  const sorted = [...rows].sort((a, b) => (Number(b.created) || 0) - (Number(a.created) || 0));
  const manual = sorted.filter((row) => row.kind !== 'auto' && row.kind !== 'before-restore');
  const auto = sorted.filter((row) => row.kind === 'auto' || row.kind === 'before-restore');
  const remove = [];
  for (const row of manual.slice(MAX_MANUAL_SLOTS)) remove.push(row.id);
  for (const row of auto.slice(MAX_AUTO_BACKUPS)) remove.push(row.id);
  return remove;
}

export function shouldAutoBackup(rows, at) {
  const safeAt = Number.isFinite(at) ? at : Date.now();
  const latest = rows
    .filter((row) => row.kind === 'auto')
    .reduce((max, row) => Math.max(max, Number(row.created) || 0), 0);
  return !latest || safeAt - latest >= AUTO_BACKUP_INTERVAL_MS;
}

/** Parse a saved profile snapshot without trusting its shape. */
export function parseSnapshot(data) {
  try {
    const parsed = typeof data === 'string' ? JSON.parse(data) : data;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (typeof parsed.id !== 'string' || !parsed.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

function whole(value, min = 0, max = Number.MAX_SAFE_INTEGER) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function mergeMaxMap(current, saved, maxValue) {
  const out = { ...(current && typeof current === 'object' && !Array.isArray(current) ? current : {}) };
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return out;
  for (const [key, value] of Object.entries(saved)) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    out[key] = Math.max(whole(out[key], 0, maxValue), whole(value, 0, maxValue));
  }
  return out;
}

function union(current, saved, valid) {
  const a = Array.isArray(current) ? current : [];
  const b = Array.isArray(saved) ? saved : [];
  return [...new Set([...a, ...b].filter((value) => typeof value === 'string' && (!valid || valid(value))))];
}

/**
 * Merge a recovered snapshot into the current record. Identity, wallet,
 * inventory, equipment, property, trade state, garden and reward ledgers stay
 * on the current record. Appearance, preferences, position and game progress
 * can come back from the snapshot, and progress counters only move forward.
 */
export function mergeRestoredProfile(current, snapshot) {
  if (!current || typeof current !== 'object') return snapshot ? { ...snapshot } : current;
  if (!snapshot || typeof snapshot !== 'object') return { ...current };
  const next = { ...current };
  for (const key of ['character', 'look', 'health', 'energy', 'preferences', 'title']) {
    if (snapshot[key] !== undefined) next[key] = JSON.parse(JSON.stringify(snapshot[key]));
  }
  for (const key of ['x', 'y', 'z', 'rot', 'worldSafe']) {
    if (snapshot[key] !== undefined && (typeof snapshot[key] === 'number' ? Number.isFinite(snapshot[key]) : typeof snapshot[key] === 'object')) {
      next[key] = snapshot[key];
    }
  }
  const stopIds = ['bayanihan', 'farm', 'fishing', 'market', 'forest', 'festival', 'fighting'];
  next.discovered = union(current.discovered, snapshot.discovered, (id) => stopIds.includes(id));
  next.worldDiscovered = union(current.worldDiscovered, snapshot.worldDiscovered, (id) => stopIds.includes(id));
  next.companions = union(current.companions, snapshot.companions);
  next.rides = union(current.rides, snapshot.rides);

  const currentComp = current.companionState && typeof current.companionState === 'object' ? current.companionState : {};
  const savedComp = snapshot.companionState && typeof snapshot.companionState === 'object' ? snapshot.companionState : {};
  const active = typeof savedComp.active === 'string' ? savedComp.active : (typeof currentComp.active === 'string' ? currentComp.active : '');
  next.companionState = {
    version: 1,
    active,
    xp: mergeMaxMap(currentComp.xp, savedComp.xp, 1080),
    wins: mergeMaxMap(currentComp.wins, savedComp.wins, 1_000_000),
    cooldowns: { ...(currentComp.cooldowns && typeof currentComp.cooldowns === 'object' ? currentComp.cooldowns : {}) }
  };
  if (active && !next.companions.includes(active)) next.companions.push(active);

  const currentRide = current.rideState && typeof current.rideState === 'object' ? current.rideState : {};
  const savedRide = snapshot.rideState && typeof snapshot.rideState === 'object' ? snapshot.rideState : {};
  next.rideState = {
    version: 1,
    counts: mergeMaxMap(currentRide.counts, savedRide.counts, 1_000_000),
    firstAt: mergeMaxMap(currentRide.firstAt, savedRide.firstAt, Number.MAX_SAFE_INTEGER),
    lastAt: mergeMaxMap(currentRide.lastAt, savedRide.lastAt, Number.MAX_SAFE_INTEGER),
    cooldowns: { ...(currentRide.cooldowns && typeof currentRide.cooldowns === 'object' ? currentRide.cooldowns : {}) }
  };
  // Reward and anti-replay ledgers always come from current.
  for (const key of [
    'id', 'name', 'guest', 'created', 'coins', 'currencies', 'inventory', 'equipment',
    'lot', 'house', 'ownedHouses', 'furniture', 'friends', 'invites', 'visitor',
    'achievements', 'campaign', 'dailyQuests', 'lastXp', 'lastErrands', 'lastDailyDay',
    'dailyStreak', 'recentRequests', 'garden', 'farmingStarterGranted', 'quests'
  ]) {
    if (current[key] !== undefined) next[key] = JSON.parse(JSON.stringify(current[key]));
  }
  return next;
}
