// Server-owned progression: XP, levels and the daily reward.
// The client asks for XP by source. The server decides the amount and the level.

export const MAX_LEVEL = 50;
export const DAY_MS = 24 * 60 * 60 * 1000;
export const DAILY_REWARDS = [10, 20, 30, 50, 80, 120, 200];

export const XP_THRESHOLDS = {
  1: 0, 3: 100, 5: 300, 8: 700, 10: 1100, 15: 2200, 20: 3800,
  25: 6000, 30: 8800, 35: 12200, 40: 16200, 45: 20800, 50: 26000
};

const TITLES = [
  [1, "Newcomer"], [3, "Villager"], [5, "Adventurer"], [8, "Wanderer"],
  [10, "Apprentice"], [15, "Explorer"], [20, "Enchanter"], [25, "Hero"],
  [30, "Guardian"], [35, "Elite Guardian"], [40, "Master"], [45, "Legendary"],
  [50, "Celestial Guardian"]
];

export const XP_RULES = {
  "garden-harvest": { xp: 6, cooldownMs: 30000 },
  "fishing-catch": { xp: 8, cooldownMs: 45000 },
  "errand-vendor": { xp: 10, cooldownMs: 60000 },
  "jeepney-discovery": { xp: 25, cooldownMs: 0, once: true, perKey: true },
  "arnis-practice": { xp: 5, cooldownMs: 45000 },
  "delivery-complete": { xp: 15, cooldownMs: 120000 },
  "reef-dive": { xp: 12, cooldownMs: 60000 }
};

export function levelForXp(xp) {
  const safe = Math.max(0, Math.floor(Number(xp) || 0));
  let level = 1;
  for (const [need, name] of TITLES) {
    if (safe >= (XP_THRESHOLDS[need] ?? Infinity)) level = need;
    else break;
  }
  return Math.min(level, MAX_LEVEL);
}

export function titleForLevel(level) {
  let title = TITLES[0][1];
  for (const [need, name] of TITLES) if (level >= need) title = name;
  return title;
}

export function nextLevelXp(xp) {
  const level = levelForXp(xp);
  const next = TITLES.find(([need]) => need > level);
  return next ? XP_THRESHOLDS[next[0]] : 0;
}

export function progressionView(player) {
  const xp = Math.max(0, Math.floor(Number(player.xp) || 0));
  const level = Math.max(levelForXp(xp), Math.floor(Number(player.level) || 1));
  return {
    level,
    xp,
    title: titleForLevel(level),
    nextXp: nextLevelXp(xp),
    streak: Math.max(0, Math.floor(Number(player.dailyStreak) || 0)),
    lastDailyDay: Number.isFinite(player.lastDailyDay) ? player.lastDailyDay : -1
  };
}

// Add XP for one known source. Mutates the player. Returns a result object.
export function awardXp(player, source, key, at) {
  const rule = XP_RULES[source];
  if (!rule) return { ok: false, error: "Unknown XP source." };
  const cleanKey = String(key || "").slice(0, 64);
  if (rule.perKey && !cleanKey) return { ok: false, error: "Missing key." };
  if (!player.lastXp || typeof player.lastXp !== "object") player.lastXp = {};
  const storeKey = rule.perKey ? source + ":" + cleanKey : source;
  const last = player.lastXp[storeKey] || 0;
  if (rule.once && last > 0) return { ok: false, error: "Already claimed." };
  const wait = last ? (rule.cooldownMs || 0) - (at - last) : 0;
  if (wait > 0) {
    const secs = Math.max(1, Math.ceil(wait / 1000));
    return { ok: false, error: "Come back in " + secs + " second" + (secs === 1 ? "" : "s") + ".", retry: true };
  }
  player.lastXp[storeKey] = at;
  const before = Math.max(1, Math.floor(Number(player.level) || 1));
  player.xp = Math.max(0, Math.floor(Number(player.xp) || 0)) + rule.xp;
  player.level = Math.min(MAX_LEVEL, Math.max(before, levelForXp(player.xp)));
  return { ok: true, xp: rule.xp, level: player.level, leveledUp: player.level > before };
}

// Claim the daily reward. One claim per UTC day. Mutates the player.
export function claimDaily(player, at) {
  const day = Math.floor(at / DAY_MS);
  if (player.lastDailyDay === day) return { ok: false, error: "Already claimed today." };
  const streak = player.lastDailyDay === day - 1 ? Math.max(0, Math.floor(Number(player.dailyStreak) || 0)) + 1 : 1;
  const coins = DAILY_REWARDS[Math.min(DAILY_REWARDS.length - 1, streak - 1)];
  player.dailyStreak = streak;
  player.lastDailyDay = day;
  player.coins = Math.max(0, Math.floor(Number(player.coins) || 0)) + coins;
  if (player.currencies) player.currencies.coins = player.coins;
  return { ok: true, coins, streak, day };
}
