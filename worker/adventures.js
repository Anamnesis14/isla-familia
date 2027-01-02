// Server-owned companion and ride progression. The server validates IDs,
// computes companion XP from the wild catalog, limits repeat wins and stores
// the result on the player record. Replays return the first result only.
import { ALL_PETS, WILDS } from '../src/pet-catalog.ts';
import { growthFor, xpForLevel, xpForWild } from '../src/pet-progress.ts';
import { findRecentRequest, rememberRequest, validRequestId } from './progression.js';

export const COMPANION_IDS = ALL_PETS.map((pet) => pet.id);
export const COMPANION_BY_ID = Object.fromEntries(ALL_PETS.map((pet) => [pet.id, pet]));
export const WILD_BY_ID = Object.fromEntries(WILDS.map((wild) => [wild.id, wild]));
export const COMPANION_WIN_COOLDOWN_MS = 8000;
export const RIDE_COOLDOWN_MS = 1500;
export const MAX_COMPANION_XP = Array.from({ length: 9 }, (_, i) => xpForLevel(i + 1)).reduce((a, b) => a + b, 0);

export const RIDES = [
  { id: 'grand-ferris-wheel', name: 'Grand Ferris Wheel' },
  { id: 'carousel', name: 'Carousel' },
  { id: 'pirate-ship', name: 'Pirate Ship' },
  { id: 'teacups', name: 'Teacups' },
  { id: 'bumper-cars', name: 'Bumper Cars' },
  { id: 'mini-coaster', name: 'Mini Coaster' },
  { id: 'swing-chairs', name: 'Swing Chairs' },
  { id: 'white-horse', name: 'White Horse' },
  { id: 'banca', name: 'Personal Banca' },
  { id: 'village-jeepney', name: 'Village Jeepney' }
];
export const RIDE_BY_ID = Object.fromEntries(RIDES.map((ride) => [ride.id, ride]));
export const RIDE_IDS = new Set(RIDES.map((ride) => ride.id));

const PET_IDS = new Set(COMPANION_IDS);
const WILD_IDS = new Set(Object.keys(WILD_BY_ID));
const MAX_WINS = 1_000_000;

function whole(value, min = 0, max = Number.MAX_SAFE_INTEGER) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function fail(error, status = 409, extra = {}) {
  return { ok: false, error, status, ...extra };
}

/** Repair server-owned companion and ride state on the player record. */
export function ensureAdventures(player, at = 0) {
  if (!player || typeof player !== 'object') return { changed: false, state: null };
  const safeAt = Number.isFinite(at) ? at : 0;
  const before = JSON.stringify({
    companions: player.companions, companionState: player.companionState,
    rides: player.rides, rideState: player.rideState
  });

  if (!Array.isArray(player.companions)) player.companions = [];
  player.companions = [...new Set(player.companions.filter((id) => typeof id === 'string' && PET_IDS.has(id)))].slice(0, COMPANION_IDS.length);

  const rawCompanion = player.companionState && typeof player.companionState === 'object' ? player.companionState : {};
  const active = typeof rawCompanion.active === 'string' && PET_IDS.has(rawCompanion.active) ? rawCompanion.active : '';
  const xp = {};
  if (rawCompanion.xp && typeof rawCompanion.xp === 'object' && !Array.isArray(rawCompanion.xp)) {
    for (const [id, value] of Object.entries(rawCompanion.xp)) {
      if (!PET_IDS.has(id) || typeof value !== 'number' || !Number.isFinite(value)) continue;
      xp[id] = whole(value, 0, MAX_COMPANION_XP);
    }
  }
  const wins = {};
  if (rawCompanion.wins && typeof rawCompanion.wins === 'object' && !Array.isArray(rawCompanion.wins)) {
    for (const [id, value] of Object.entries(rawCompanion.wins)) {
      if (!PET_IDS.has(id)) continue;
      wins[id] = whole(value, 0, MAX_WINS);
    }
  }
  const cooldowns = {};
  if (rawCompanion.cooldowns && typeof rawCompanion.cooldowns === 'object' && !Array.isArray(rawCompanion.cooldowns)) {
    for (const [id, value] of Object.entries(rawCompanion.cooldowns)) {
      if (!WILD_IDS.has(id) || typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > safeAt) continue;
      cooldowns[id] = Math.floor(value);
    }
  }
  if (active && !player.companions.includes(active)) player.companions.push(active);
  player.companionState = { version: 1, active, xp, wins, cooldowns };

  if (!Array.isArray(player.rides)) player.rides = [];
  player.rides = [...new Set(player.rides.filter((id) => typeof id === 'string' && RIDE_IDS.has(id)))];
  const rawRide = player.rideState && typeof player.rideState === 'object' ? player.rideState : {};
  const counts = {};
  const firstAt = {};
  const lastAt = {};
  const rideCooldowns = {};
  const cleanRideMap = (value, max) => {
    const out = {};
    if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
    for (const [id, raw] of Object.entries(value)) {
      if (!RIDE_IDS.has(id) || typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0 || raw > max) continue;
      out[id] = Math.floor(raw);
    }
    return out;
  };
  Object.assign(counts, cleanRideMap(rawRide.counts, MAX_WINS));
  Object.assign(firstAt, cleanRideMap(rawRide.firstAt, safeAt || Number.MAX_SAFE_INTEGER));
  Object.assign(lastAt, cleanRideMap(rawRide.lastAt, safeAt || Number.MAX_SAFE_INTEGER));
  Object.assign(rideCooldowns, cleanRideMap(rawRide.cooldowns, safeAt || Number.MAX_SAFE_INTEGER));
  for (const id of player.rides) if (!counts[id]) counts[id] = 1;
  player.rideState = { version: 1, counts, firstAt, lastAt, cooldowns: rideCooldowns };

  return { changed: before !== JSON.stringify({
    companions: player.companions, companionState: player.companionState,
    rides: player.rides, rideState: player.rideState
  }), state: player.companionState };
}

function companionEntry(petId, xpValue, winsValue = 0) {
  const pet = COMPANION_BY_ID[petId];
  const growth = growthFor(pet, xpValue);
  return {
    id: pet.id, name: pet.name, element: pet.element,
    level: growth.level, xp: growth.xp, xpIntoLevel: growth.xpIntoLevel, xpForNext: growth.xpForNext,
    stats: growth.stats, abilityTier: growth.abilityTier, wins: winsValue
  };
}

/** Public companion view. All catalog companions stay freely selectable. */
export function companionView(player, at = 0) {
  ensureAdventures(player, at);
  const state = player.companionState;
  let totalWins = 0;
  for (const value of Object.values(state.wins)) totalWins += value;
  return {
    active: state.active,
    companions: COMPANION_IDS.map((id) => companionEntry(id, state.xp[id] || 0, state.wins[id] || 0)),
    roster: [...player.companions],
    totalWins
  };
}

/** Public ride view with server-owned counts and first/last ride times. */
export function rideView(player, at = 0) {
  ensureAdventures(player, at);
  const state = player.rideState;
  return {
    completed: [...player.rides],
    total: player.rides.length,
    rides: RIDES.map((ride) => ({
      id: ride.id, name: ride.name,
      count: state.counts[ride.id] || 0,
      firstAt: state.firstAt[ride.id] ?? null,
      lastAt: state.lastAt[ride.id] ?? null,
      completed: player.rides.includes(ride.id)
    }))
  };
}

export function adventureView(player, at = 0) {
  return { companions: companionView(player, at), rides: rideView(player, at), serverNow: at };
}

/** Choose one active companion. Replays return the first saved result. */
export function selectCompanion(player, petId, requestId, at = 0) {
  const scope = 'companion-select';
  if (!validRequestId(requestId)) return fail('Missing or invalid request ID.', 400);
  ensureAdventures(player, at);
  const previous = findRecentRequest(player, scope, requestId);
  if (previous) return { ...previous, duplicate: true };
  const id = String(petId || '');
  if (!PET_IDS.has(id)) return fail('Unknown companion.', 400);
  player.companionState.active = id;
  if (!player.companions.includes(id)) player.companions.push(id);
  const result = { ok: true, event: 'select', petId: id, active: id, companion: companionEntry(id, player.companionState.xp[id] || 0, player.companionState.wins[id] || 0) };
  rememberRequest(player, scope, requestId, result, at);
  return result;
}

/**
 * Record one companion battle win. The server computes the XP from the wild
 * catalog and the chosen companion. A wild has a short server cooldown so a
 * forged win spam loop cannot farm XP.
 */
export function recordCompanionWin(player, petId, wildId, requestId, at = 0) {
  const scope = 'companion-win';
  if (!validRequestId(requestId)) return fail('Missing or invalid request ID.', 400);
  ensureAdventures(player, at);
  const previous = findRecentRequest(player, scope, requestId);
  if (previous) return { ...previous, duplicate: true };
  const id = String(petId || '');
  const wild = WILD_BY_ID[String(wildId || '')];
  if (!PET_IDS.has(id)) return fail('Unknown companion.', 400);
  if (!wild) return fail('Unknown wild animal.', 400);
  const state = player.companionState;
  if (state.active !== id) return fail('Choose that companion first.', 409);
  const last = state.cooldowns[wild.id] || 0;
  const wait = last ? COMPANION_WIN_COOLDOWN_MS - (at - last) : 0;
  if (wait > 0) {
    const retryIn = Math.max(1, Math.ceil(wait / 1000));
    return fail('That animal is resting. Come back in ' + retryIn + ' second' + (retryIn === 1 ? '' : 's') + '.', 429, { retry: true, retryIn });
  }
  const beforeXp = state.xp[id] || 0;
  const beforeLevel = growthFor(COMPANION_BY_ID[id], beforeXp).level;
  const gained = xpForWild(wild);
  const afterXp = Math.min(MAX_COMPANION_XP, beforeXp + gained);
  state.xp[id] = afterXp;
  state.wins[id] = Math.min(MAX_WINS, (state.wins[id] || 0) + 1);
  state.cooldowns[wild.id] = whole(at, 0);
  const entry = companionEntry(id, afterXp, state.wins[id]);
  const result = {
    ok: true, event: 'companion-win', petId: id, wildId: wild.id,
    gained: afterXp - beforeXp, levelBefore: beforeLevel, levelAfter: entry.level,
    leveledUp: entry.level > beforeLevel, companion: entry
  };
  rememberRequest(player, scope, requestId, result, at);
  return result;
}

/** Record one ride boarding. Replays and rapid duplicate calls do not count twice. */
export function recordRide(player, rideId, requestId, at = 0) {
  const scope = 'ride';
  if (!validRequestId(requestId)) return fail('Missing or invalid request ID.', 400);
  ensureAdventures(player, at);
  const previous = findRecentRequest(player, scope, requestId);
  if (previous) return { ...previous, duplicate: true };
  const id = String(rideId || '');
  if (!RIDE_IDS.has(id)) return fail('Unknown ride.', 400);
  const state = player.rideState;
  const last = state.cooldowns[id] || 0;
  const wait = last ? RIDE_COOLDOWN_MS - (at - last) : 0;
  if (wait > 0) return fail('Wait a moment before boarding again.', 429, { retry: true, retryIn: 1 });
  const firstTime = !player.rides.includes(id);
  if (firstTime) {
    player.rides.push(id);
    state.firstAt[id] = whole(at, 0);
  }
  state.counts[id] = Math.min(MAX_WINS, (state.counts[id] || 0) + 1);
  state.lastAt[id] = whole(at, 0);
  state.cooldowns[id] = whole(at, 0);
  const result = { ok: true, event: 'ride', rideId: id, firstTime, rides: rideView(player, at) };
  rememberRequest(player, scope, requestId, result, at);
  return result;
}
