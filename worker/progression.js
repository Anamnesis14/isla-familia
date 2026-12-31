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
  { id: "seven-villages", name: "Seven Villages", description: "Discover 7 places.", rewardCoins: 50, rewardXp: 25, check: (p) => Array.isArray(p.discovered) && p.discovered.length >= 7 },
  { id: "home-owner", name: "Home Owner", description: "Claim a home plot.", rewardCoins: 50, rewardXp: 25, check: (p) => p.lot !== null && p.lot !== undefined },
  { id: "first-friend", name: "First Friend", description: "Add a friend.", rewardCoins: 30, rewardXp: 15, check: (p) => Array.isArray(p.friends) && p.friends.length >= 1 }
];

// Unlock any new achievements and pay their rewards. Mutates the player.
export function syncAchievements(player) {
  if (!Array.isArray(player.achievements)) player.achievements = [];
  const unlocked = [];
  for (const a of ACHIEVEMENTS) {
    if (player.achievements.includes(a.id)) continue;
    if (!a.check(player)) continue;
    player.achievements.push(a.id);
    player.coins = Math.max(0, Math.floor(Number(player.coins) || 0)) + a.rewardCoins;
    if (player.currencies) player.currencies.coins = player.coins;
    player.xp = Math.max(0, Math.floor(Number(player.xp) || 0)) + a.rewardXp;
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
export function claimQuest(player, id, at) {
  const quest = dailyQuestsView(player, at).find((q) => q.id === id);
  if (!quest) return { ok: false, error: "Unknown quest." };
  if (!quest.complete) return { ok: false, error: "Quest is not complete yet." };
  if (quest.claimed) return { ok: false, error: "Quest reward already claimed." };
  questDay(player, at).claimed.push(id);
  player.coins = Math.max(0, Math.floor(Number(player.coins) || 0)) + quest.rewardCoins;
  if (player.currencies) player.currencies.coins = player.coins;
  return { ok: true, coins: quest.rewardCoins };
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
  recordDailyQuest(player, source, at);
  const unlocked = syncAchievements(player);
  return { ok: true, xp: rule.xp, level: player.level, leveledUp: player.level > before, unlocked };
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
