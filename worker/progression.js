// Server-owned progression: XP, levels, titles, achievements, daily quests and
// the daily reward. The client asks for XP by source. The server decides the
// amount, the level, the reward and the replay result.

export const MAX_LEVEL = 50;
export const MAX_XP = 10_000_000;
export const DAY_MS = 24 * 60 * 60 * 1000;
export const DAILY_REWARDS = [10, 20, 30, 50, 80, 120, 200];
export const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{8,80}$/;
export const MAX_RECENT_REQUESTS = 40;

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

const XP_STORE_SOURCES = new Set(Object.keys(XP_RULES));
const TITLE_IDS = new Set(TITLES.map(([needLevel, label]) => label.toLowerCase().replace(/[^a-z0-9]+/g, "-")));

function whole(value, min = 0, max = Number.MAX_SAFE_INTEGER) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export function validRequestId(value) {
  return typeof value === "string" && REQUEST_ID_PATTERN.test(value);
}

/** Find a saved replay result by scope and request ID. */
export function findRecentRequest(player, scope, requestId) {
  if (!player || !Array.isArray(player.recentRequests) || !validRequestId(requestId)) return null;
  const entry = player.recentRequests.find((item) => item && item.scope === scope && item.id === requestId);
  return entry && entry.result && typeof entry.result === "object" ? { ...entry.result } : null;
}

/** Save the first result for a request ID so a retry cannot apply it twice. */
export function rememberRequest(player, scope, requestId, result, at = Date.now()) {
  if (!validRequestId(requestId)) return false;
  if (!Array.isArray(player.recentRequests)) player.recentRequests = [];
  player.recentRequests = player.recentRequests.filter((item) => !(item && item.scope === scope && item.id === requestId));
  player.recentRequests.push({
    scope: String(scope).slice(0, 40),
    id: requestId,
    at: whole(at, 0),
    result: JSON.parse(JSON.stringify(result))
  });
  if (player.recentRequests.length > MAX_RECENT_REQUESTS) {
    player.recentRequests = player.recentRequests.slice(-MAX_RECENT_REQUESTS);
  }
  return true;
}

/**
 * Repair server-owned progression fields before use. Returns true when the
 * record changed. Client-supplied achievements, titles and timestamps cannot
 * inflate level or pay a reward twice.
 */
export function normalizeProgression(player, at = Date.now()) {
  if (!player || typeof player !== "object") return false;
  const before = JSON.stringify({
    xp: player.xp, level: player.level, title: player.title, achievements: player.achievements,
    lastXp: player.lastXp, lastErrands: player.lastErrands, dailyStreak: player.dailyStreak,
    lastDailyDay: player.lastDailyDay, dailyQuests: player.dailyQuests,
    recentRequests: player.recentRequests, quests: player.quests
  });
  const safeAt = Number.isFinite(at) ? at : Date.now();
  const xp = whole(player.xp, 0, MAX_XP);
  player.xp = xp;
  player.level = levelForXp(xp);

  if (!Array.isArray(player.achievements)) player.achievements = [];
  else {
    const valid = new Set(ACHIEVEMENTS.map((a) => a.id));
    player.achievements = [...new Set(player.achievements.filter((id) => typeof id === "string" && valid.has(id)))];
  }

  if (!earnedTitles(player.level).some((t) => t.id === player.title)) player.title = "";

  const cleanTimes = (value, sourceSet) => {
    const out = {};
    if (!value || typeof value !== "object" || Array.isArray(value)) return out;
    for (const [key, raw] of Object.entries(value)) {
      if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0 || raw > safeAt) continue;
      const source = key.split(":")[0];
      if (sourceSet && !sourceSet.has(source)) continue;
      out[String(key).slice(0, 96)] = Math.floor(raw);
    }
    return out;
  };
  player.lastXp = cleanTimes(player.lastXp, XP_STORE_SOURCES);
  player.lastErrands = cleanTimes(player.lastErrands, null);

  player.dailyStreak = whole(player.dailyStreak, 0, 3650);
  player.lastDailyDay = Number.isFinite(player.lastDailyDay) ? Math.floor(player.lastDailyDay) : -1;

  const quests = player.dailyQuests && typeof player.dailyQuests === "object" ? player.dailyQuests : {};
  const validQuestIds = new Set(DAILY_QUESTS.map((q) => q.id));
  const counts = {};
  if (quests.counts && typeof quests.counts === "object" && !Array.isArray(quests.counts)) {
    for (const [source, raw] of Object.entries(quests.counts)) {
      if (!XP_STORE_SOURCES.has(source) || typeof raw !== "number" || !Number.isFinite(raw)) continue;
      counts[source] = whole(raw, 0, 1_000_000);
    }
  }
  player.dailyQuests = {
    day: Number.isFinite(quests.day) ? Math.floor(quests.day) : -1,
    counts,
    claimed: Array.isArray(quests.claimed)
      ? [...new Set(quests.claimed.filter((id) => typeof id === "string" && validQuestIds.has(id)))]
      : []
  };

  const requests = [];
  if (Array.isArray(player.recentRequests)) {
    for (const item of player.recentRequests) {
      if (!item || typeof item !== "object") continue;
      if (typeof item.scope !== "string" || !validRequestId(item.id)) continue;
      if (typeof item.at !== "number" || !Number.isFinite(item.at) || item.at < 0 || item.at > safeAt) continue;
      if (!item.result || typeof item.result !== "object") continue;
      requests.push({ scope: item.scope.slice(0, 40), id: item.id, at: Math.floor(item.at), result: item.result });
    }
  }
  player.recentRequests = requests.slice(-MAX_RECENT_REQUESTS);

  // Client legacy quest objects are no longer trusted. Story progress lives in
  // player.campaign and daily progress lives in player.dailyQuests.
  player.quests = {};

  const after = JSON.stringify({
    xp: player.xp, level: player.level, title: player.title, achievements: player.achievements,
    lastXp: player.lastXp, lastErrands: player.lastErrands, dailyStreak: player.dailyStreak,
    lastDailyDay: player.lastDailyDay, dailyQuests: player.dailyQuests,
    recentRequests: player.recentRequests, quests: player.quests
  });
  return before !== after;
}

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

export const TITLE_CHOICES = TITLES.map(([needLevel, label]) => ({
  id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  label,
  needLevel
}));

export function earnedTitles(level) {
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  return TITLE_CHOICES.filter((t) => t.needLevel <= lv);
}

// Pick one title the player has earned. Mutates the player.
export function chooseTitle(player, id) {
  const level = Math.max(1, Math.floor(Number(player.level) || 1));
  const match = earnedTitles(level).find((t) => t.id === id);
  if (!match) return { ok: false, error: "That title is not earned yet." };
  player.title = match.id;
  return { ok: true, title: match.label };
}

export function progressionView(player) {
  const xp = Math.max(0, Math.floor(Number(player.xp) || 0));
  const level = Math.max(levelForXp(xp), Math.floor(Number(player.level) || 1));
  const chosen = earnedTitles(level).find((t) => t.id === player.title);
  return {
    level,
    xp,
    title: chosen ? chosen.label : titleForLevel(level),
    titleId: chosen ? chosen.id : "",
    nextXp: nextLevelXp(xp),
    streak: Math.max(0, Math.floor(Number(player.dailyStreak) || 0)),
    lastDailyDay: Number.isFinite(player.lastDailyDay) ? player.lastDailyDay : -1
  };
}

// Server-owned achievements. The server checks the player and pays rewards.
export const ACHIEVEMENTS = [
  { id: "first-steps", name: "First Steps", description: "Reach level 2.", rewardCoins: 20, rewardXp: 10, check: (p) => Math.max(1, Math.floor(Number(p.level) || 1)) >= 2 },
  { id: "village-walker", name: "Village Walker", description: "Reach level 5.", rewardCoins: 40, rewardXp: 20, check: (p) => Math.max(1, Math.floor(Number(p.level) || 1)) >= 5 },
  { id: "island-explorer", name: "Island Explorer", description: "Reach level 10.", rewardCoins: 80, rewardXp: 40, check: (p) => Math.max(1, Math.floor(Number(p.level) || 1)) >= 10 },
  { id: "seven-villages", name: "Seven Villages", description: "Discover 7 places.", rewardCoins: 50, rewardXp: 25, check: (p) => Array.isArray(p.discovered) && new Set(p.discovered).size >= 7 },
  { id: "home-owner", name: "Home Owner", description: "Claim a home plot.", rewardCoins: 50, rewardXp: 25, check: (p) => p.lot !== null && p.lot !== undefined },
  { id: "first-friend", name: "First Friend", description: "Add a friend.", rewardCoins: 30, rewardXp: 15, check: (p) => Array.isArray(p.friends) && p.friends.length >= 1 }
];

// Unlock any new achievements and pay their rewards. Mutates the player.
export function syncAchievements(player) {
  if (!Array.isArray(player.achievements)) player.achievements = [];
  const valid = new Set(ACHIEVEMENTS.map((a) => a.id));
  player.achievements = [...new Set(player.achievements.filter((id) => typeof id === "string" && valid.has(id)))];
  const unlocked = [];
  for (const a of ACHIEVEMENTS) {
    if (player.achievements.includes(a.id)) continue;
    if (!a.check(player)) continue;
    player.achievements.push(a.id);
    player.coins = Math.max(0, Math.floor(Number(player.coins) || 0)) + a.rewardCoins;
    if (player.currencies) player.currencies.coins = player.coins;
    player.xp = Math.min(MAX_XP, Math.max(0, Math.floor(Number(player.xp) || 0)) + a.rewardXp);
    player.level = Math.min(MAX_LEVEL, Math.max(1, Math.floor(Number(player.level) || 1), levelForXp(player.xp)));
    unlocked.push(a.id);
  }
  return unlocked;
}

export function achievementsView(player) {
  const got = Array.isArray(player.achievements) ? player.achievements : [];
  return ACHIEVEMENTS.map((a) => ({
    id: a.id, name: a.name, description: a.description,
    rewardCoins: a.rewardCoins, rewardXp: a.rewardXp, unlocked: got.includes(a.id)
  }));
}

// Daily quests. Progress counts XP sources for the UTC day. Rewards are coins.
export const DAILY_QUESTS = [
  { id: "harvest-3", name: "Harvest 3 crops", source: "garden-harvest", target: 3, rewardCoins: 20 },
  { id: "fish-2", name: "Catch 2 fish", source: "fishing-catch", target: 2, rewardCoins: 25 },
  { id: "errands-2", name: "Finish 2 errands", source: "errand-vendor", target: 2, rewardCoins: 30 }
];

function questDay(player, at) {
  const day = Math.floor(at / DAY_MS);
  if (!player.dailyQuests || player.dailyQuests.day !== day) player.dailyQuests = { day, counts: {}, claimed: [] };
  if (!player.dailyQuests.counts) player.dailyQuests.counts = {};
  if (!Array.isArray(player.dailyQuests.claimed)) player.dailyQuests.claimed = [];
  return player.dailyQuests;
}

export function recordDailyQuest(player, source, at) {
  if (!XP_STORE_SOURCES.has(source)) return;
  const q = questDay(player, at);
  q.counts[source] = Math.max(0, Math.floor(Number(q.counts[source]) || 0)) + 1;
}

export function dailyQuestsView(player, at) {
  const q = questDay(player, at);
  return DAILY_QUESTS.map((dq) => {
    const progress = Math.min(dq.target, Math.max(0, Math.floor(Number(q.counts[dq.source]) || 0)));
    return {
      id: dq.id, name: dq.name, progress, target: dq.target, rewardCoins: dq.rewardCoins,
      complete: progress >= dq.target, claimed: q.claimed.includes(dq.id)
    };
  });
}

// Claim a finished daily quest once. Mutates the player.
export function claimQuest(player, id, at, requestId) {
  const scope = "quest-claim";
  if (requestId !== undefined && !validRequestId(requestId)) return { ok: false, error: "Missing or invalid request ID." };
  if (requestId) {
    const previous = findRecentRequest(player, scope, requestId);
    if (previous) return { ...previous, duplicate: true };
  }
  const safeAt = Number.isFinite(at) ? at : Date.now();
  const quest = dailyQuestsView(player, safeAt).find((q) => q.id === id);
  if (!quest) return { ok: false, error: "Unknown quest." };
  if (!quest.complete) return { ok: false, error: "Quest is not complete yet." };
  if (quest.claimed) return { ok: false, error: "Quest reward already claimed." };
  questDay(player, safeAt).claimed.push(id);
  player.coins = Math.max(0, Math.floor(Number(player.coins) || 0)) + quest.rewardCoins;
  if (player.currencies) player.currencies.coins = player.coins;
  const result = { ok: true, id, coins: quest.rewardCoins };
  if (requestId) rememberRequest(player, scope, requestId, result, safeAt);
  return result;
}

// Add XP for one known source. Mutates the player. Returns a result object.
export function awardXp(player, source, key, at, requestId) {
  const rule = XP_RULES[source];
  if (!rule) return { ok: false, error: "Unknown XP source." };
  const scope = "xp:" + source;
  if (requestId !== undefined && !validRequestId(requestId)) return { ok: false, error: "Missing or invalid request ID." };
  if (requestId) {
    const previous = findRecentRequest(player, scope, requestId);
    if (previous) return { ...previous, duplicate: true };
  }
  const safeAt = Number.isFinite(at) ? at : Date.now();
  const cleanKey = String(key || "").slice(0, 64);
  if (rule.perKey && !cleanKey) return { ok: false, error: "Missing key." };
  if (rule.perKey && !/^[A-Za-z0-9_-]{1,64}$/.test(cleanKey)) return { ok: false, error: "Invalid key." };
  if (!player.lastXp || typeof player.lastXp !== "object") player.lastXp = {};
  const storeKey = rule.perKey ? source + ":" + cleanKey : source;
  const last = player.lastXp[storeKey] || 0;
  if (rule.once && last > 0) return { ok: false, error: "Already claimed." };
  const wait = last ? (rule.cooldownMs || 0) - (safeAt - last) : 0;
  if (wait > 0) {
    const secs = Math.max(1, Math.ceil(wait / 1000));
    return { ok: false, error: "Come back in " + secs + " second" + (secs === 1 ? "" : "s") + ".", retry: true };
  }
  player.lastXp[storeKey] = safeAt;
  const before = Math.max(1, Math.floor(Number(player.level) || 1));
  player.xp = Math.min(MAX_XP, Math.max(0, Math.floor(Number(player.xp) || 0)) + rule.xp);
  player.level = Math.min(MAX_LEVEL, Math.max(before, levelForXp(player.xp)));
  recordDailyQuest(player, source, safeAt);
  const unlocked = syncAchievements(player);
  const result = { ok: true, xp: rule.xp, level: player.level, leveledUp: player.level > before, unlocked };
  if (requestId) rememberRequest(player, scope, requestId, result, safeAt);
  return result;
}

// Claim the daily reward. One claim per UTC day. Mutates the player.
export function claimDaily(player, at, requestId) {
  const scope = "daily-reward";
  if (requestId !== undefined && !validRequestId(requestId)) return { ok: false, error: "Missing or invalid request ID." };
  if (requestId) {
    const previous = findRecentRequest(player, scope, requestId);
    if (previous) return { ...previous, duplicate: true };
  }
  const safeAt = Number.isFinite(at) ? at : Date.now();
  const day = Math.floor(safeAt / DAY_MS);
  if (player.lastDailyDay === day) return { ok: false, error: "Already claimed today." };
  const streak = player.lastDailyDay === day - 1 ? Math.max(0, Math.floor(Number(player.dailyStreak) || 0)) + 1 : 1;
  const coins = DAILY_REWARDS[Math.min(DAILY_REWARDS.length - 1, streak - 1)];
  player.dailyStreak = streak;
  player.lastDailyDay = day;
  player.coins = Math.max(0, Math.floor(Number(player.coins) || 0)) + coins;
  if (player.currencies) player.currencies.coins = player.coins;
  const result = { ok: true, coins, streak, day };
  if (requestId) rememberRequest(player, scope, requestId, result, safeAt);
  return result;
}
