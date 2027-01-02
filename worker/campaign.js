// Server-owned main story campaign. Ten chapters, forty ordered objectives.
// Progress is derived from server-verified player state and event counters.
// There are no daily locks and no time gates.
import {
  CAMPAIGN_CHAPTERS,
  CAMPAIGN_OBJECTIVES,
  campaignChapterMessage,
  campaignObjectiveById,
  nextCampaignObjective
} from '../src/umbra-campaign.ts';
import { MAX_LEVEL, levelForXp, findRecentRequest, rememberRequest, validRequestId } from './progression.js';

export const CAMPAIGN_EVENT_TYPES = new Set([
  'garden-harvest', 'fishing-catch', 'errand-vendor', 'jeepney-discovery',
  'arnis-practice', 'delivery-complete', 'reef-dive',
  'field-kill', 'boss-kill', 'trade', 'duel-win'
]);

const STATE_METRICS = new Set(['discovered', 'level', 'achievements', 'friends', 'lot', 'house', 'title']);
const MAX_COUNTER = 1_000_000;

function campaignState(player, at = 0) {
  if (!player.campaign || typeof player.campaign !== 'object') player.campaign = {};
  const state = player.campaign;
  if (!Array.isArray(state.completed)) state.completed = [];
  if (!Array.isArray(state.claimed)) state.claimed = [];
  if (!state.counters || typeof state.counters !== 'object') state.counters = {};
  const valid = new Set(CAMPAIGN_OBJECTIVES.map((objective) => objective.id));
  state.completed = [...new Set(state.completed.filter((id) => typeof id === 'string' && valid.has(id)))];
  state.claimed = [...new Set(state.claimed.filter((id) => typeof id === 'string' && valid.has(id)))];
  for (const key of Object.keys(state.counters)) {
    if (!CAMPAIGN_EVENT_TYPES.has(key)) { delete state.counters[key]; continue; }
    const value = Math.floor(Number(state.counters[key]) || 0);
    state.counters[key] = Math.max(0, Math.min(MAX_COUNTER, value));
  }
  if (!Number.isFinite(state.startedAt) || state.startedAt <= 0) state.startedAt = at;
  return state;
}

function metricValue(player, metric, state) {
  switch (metric) {
    case 'discovered': return Array.isArray(player.discovered) ? player.discovered.length : 0;
    case 'level': return Math.max(1, Math.floor(Number(player.level) || 1), levelForXp(player.xp));
    case 'achievements': return Array.isArray(player.achievements) ? player.achievements.length : 0;
    case 'friends': return Array.isArray(player.friends) ? player.friends.length : 0;
    case 'lot': return player.lot !== null && player.lot !== undefined ? 1 : 0;
    case 'house': return player.house ? 1 : 0;
    case 'title': return player.title ? 1 : 0;
    default:
      if (!STATE_METRICS.has(metric)) return Math.max(0, Math.floor(Number(state.counters[metric]) || 0));
      return 0;
  }
}

/** Mark every sequential objective whose server-checked target is met. No waiting. */
export function syncCampaign(player, at = 0) {
  const state = campaignState(player, at);
  const completed = new Set(state.completed);
  const newly = [];
  for (let guard = 0; guard < CAMPAIGN_OBJECTIVES.length; guard++) {
    const next = nextCampaignObjective([...completed]);
    if (!next) break;
    if (metricValue(player, next.metric, state) < next.target) break;
    completed.add(next.id);
    state.completed.push(next.id);
    newly.push(next.id);
  }
  if (newly.length) state.updatedAt = at;
  return { ok: true, completed: newly, view: campaignView(player, at) };
}

/** Record one server-verified gameplay event, then advance the story. */
export function recordCampaignEvent(player, type, amount = 1, at = 0) {
  if (!CAMPAIGN_EVENT_TYPES.has(type)) return { ok: false, error: 'Unknown campaign event.' };
  const state = campaignState(player, at);
  const add = Math.max(1, Math.min(100, Math.floor(Number(amount) || 1)));
  state.counters[type] = Math.min(MAX_COUNTER, (Math.floor(Number(state.counters[type]) || 0)) + add);
  const result = syncCampaign(player, at);
  return { ok: true, type, count: state.counters[type], completed: result.completed };
}

/** Claim one completed objective reward exactly once. Mutates the player. */
export function claimCampaignReward(player, objectiveId, at = 0, requestId) {
  const scope = 'campaign-claim';
  if (requestId !== undefined && !validRequestId(requestId)) return { ok: false, error: 'Missing or invalid request ID.' };
  if (requestId) {
    const previous = findRecentRequest(player, scope, requestId);
    if (previous) return { ...previous, duplicate: true };
  }
  const safeAt = Number.isFinite(at) ? at : Date.now();
  const objective = campaignObjectiveById(String(objectiveId || ''));
  if (!objective) return { ok: false, error: 'Unknown campaign objective.' };
  const state = campaignState(player, safeAt);
  if (!state.completed.includes(objective.id)) return { ok: false, error: 'Objective is not complete yet.' };
  if (state.claimed.includes(objective.id)) return { ok: false, error: 'Reward already claimed.' };
  state.claimed.push(objective.id);
  player.coins = Math.max(0, Math.floor(Number(player.coins) || 0)) + objective.reward.coins;
  if (player.currencies) player.currencies.coins = player.coins;
  const before = Math.max(1, Math.floor(Number(player.level) || 1));
  player.xp = Math.max(0, Math.floor(Number(player.xp) || 0)) + objective.reward.xp;
  player.level = Math.min(MAX_LEVEL, Math.max(before, levelForXp(player.xp)));
  const result = {
    ok: true, objectiveId: objective.id, coins: objective.reward.coins,
    xp: objective.reward.xp, leveledUp: player.level > before
  };
  if (requestId) rememberRequest(player, scope, requestId, result, safeAt);
  return result;
}

/** Public story view. Hides server validation details and exposes only safe fields. */
export function campaignView(player, at = 0) {
  const state = campaignState(player, at);
  const completed = new Set(state.completed);
  const claimed = new Set(state.claimed);
  const objectives = CAMPAIGN_OBJECTIVES.map((objective) => {
    const value = metricValue(player, objective.metric, state);
    return {
      id: objective.id, chapter: objective.chapter, order: objective.order,
      title: objective.title, description: objective.description,
      metric: objective.metric, target: objective.target,
      progress: Math.min(objective.target, Math.max(0, value)),
      done: completed.has(objective.id), claimed: claimed.has(objective.id),
      reward: objective.reward
    };
  });
  const next = nextCampaignObjective([...completed]);
  let reachedIncomplete = false;
  const chapters = CAMPAIGN_CHAPTERS.map((chapter) => {
    const items = objectives.filter((item) => item.chapter === chapter.number);
    const done = items.filter((item) => item.done).length;
    const allDone = done === items.length;
    const allClaimed = items.every((item) => item.claimed);
    const status = allDone && allClaimed ? 'complete' : allDone ? 'ready' : reachedIncomplete ? 'locked' : 'active';
    if (!allDone) reachedIncomplete = true;
    return {
      id: chapter.id, number: chapter.number, title: chapter.title, summary: chapter.summary,
      message: chapter.message, done, total: items.length, status
    };
  });
  const done = objectives.filter((item) => item.done).length;
  const current = next ? {
    ...objectives.find((item) => item.id === next.id),
    chapterId: 'ch' + String(next.chapter).padStart(2, '0'),
    chapterTitle: CAMPAIGN_CHAPTERS.find((chapter) => chapter.number === next.chapter)?.title ?? ''
  } : null;
  const message = next ? campaignChapterMessage(next.chapter) : 'All forty objectives are complete. The seven lights shine for Family Day 2027.';
  return {
    chapters, objectives, current, message,
    done, total: objectives.length, percent: Math.round((done / objectives.length) * 100),
    claimed: objectives.filter((item) => item.claimed).length,
    counters: { ...state.counters }
  };
}
