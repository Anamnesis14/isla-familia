/** Umbra campaign (§§03-05,25-26). Ten chapters, forty objectives, guided by Aling Tala. */

export type CampaignMetric =
  | 'discovered' | 'level' | 'field-kill' | 'achievements'
  | 'garden-harvest' | 'errand-vendor' | 'fishing-catch' | 'reef-dive'
  | 'arnis-practice' | 'trade' | 'friends' | 'lot'
  | 'delivery-complete' | 'boss-kill' | 'title' | 'house' | 'duel-win';

export type CampaignReward = { coins: number; xp: number };

export type CampaignObjectiveDef = {
  id: string;
  chapter: number;
  order: number;
  title: string;
  description: string;
  metric: CampaignMetric;
  target: number;
  reward: CampaignReward;
};

export type CampaignChapterDef = {
  id: string;
  number: number;
  title: string;
  summary: string;
  message: string;
  objectives: readonly CampaignObjectiveDef[];
};

/** Legacy shape kept for existing UI imports. */
export type CampaignObjective = { id: string; title: string; section: string; done: boolean };

const CHAPTER_COUNT = 10;
const OBJECTIVES_PER_CHAPTER = 4;

function defineChapter(
  number: number,
  title: string,
  summary: string,
  message: string,
  rows: ReadonlyArray<readonly [string, string, CampaignMetric, number]>
): CampaignChapterDef {
  const chapterId = 'ch' + String(number).padStart(2, '0');
  const objectives = rows.map(([objectiveTitle, description, metric, target], index) => ({
    id: chapterId + '-' + String(index + 1).padStart(2, '0'),
    chapter: number,
    order: (number - 1) * OBJECTIVES_PER_CHAPTER + index + 1,
    title: objectiveTitle,
    description,
    metric,
    target,
    reward: { coins: 20 + number * 5, xp: 8 + number * 2 }
  }));
  return { id: chapterId, number, title, summary, message, objectives };
}

export const CAMPAIGN_CHAPTERS: readonly CampaignChapterDef[] = [
  defineChapter(1, 'A New Morning', 'Begin the morning of Family Day in Bayanihan and take the first steps of the journey.',
    'Welcome, explorer. The seven lights of home are waiting.',
    [
      ['Follow the path', 'Discover another village station.', 'discovered', 2],
      ['Grow stronger', 'Reach level 2.', 'level', 2],
      ['First skirmish', 'Defeat one wild creature.', 'field-kill', 1],
      ['First light', 'Earn one achievement.', 'achievements', 1]
    ]),
  defineChapter(2, "The Farmer's Light", 'Help the Farm Village bring in the morning harvest.',
    'Every meal begins with a seed. The Farm Village keeps the first light fed.',
    [
      ['Plant and gather', 'Harvest three crops.', 'garden-harvest', 3],
      ['Village helper', 'Finish one errand for a vendor.', 'errand-vendor', 1],
      ['Steady hands', 'Reach level 3.', 'level', 3],
      ['Three shores', 'Discover three village stations.', 'discovered', 3]
    ]),
  defineChapter(3, "The Fisher's Light", 'Visit the Fishing Village and learn from the sea.',
    'The sea gives to those who wait with open hands. Listen to the waves.',
    [
      ['Cast the line', 'Catch two fish.', 'fishing-catch', 2],
      ['Dive the reef', 'Complete one reef dive.', 'reef-dive', 1],
      ['Hold your ground', 'Defeat three wild creatures.', 'field-kill', 3],
      ['Tide caller', 'Reach level 5.', 'level', 5]
    ]),
  defineChapter(4, "The Maker's Light", 'Practice your craft and meet the people of the islands.',
    'A light shared with a neighbor burns longer. Make a friend today.',
    [
      ['Train with the stick', 'Complete two Arnis practice sessions.', 'arnis-practice', 2],
      ['First trade', 'Complete one trade with another explorer.', 'trade', 1],
      ['Make a friend', 'Add one friend.', 'friends', 1],
      ['Four corners', 'Discover four village stations.', 'discovered', 4]
    ]),
  defineChapter(5, "The Healer's Light", 'Make a home and keep the village healthy.',
    'A home is not a roof. It is the people who return to it.',
    [
      ['Claim a home lot', 'Claim one home plot.', 'lot', 1],
      ['Finish a delivery', 'Complete one delivery.', 'delivery-complete', 1],
      ['Keep two badges', 'Earn two achievements.', 'achievements', 2],
      ['Kind hands', 'Reach level 8.', 'level', 8]
    ]),
  defineChapter(6, "The Guardian's Light", 'Defend the islands from the shadows of Umbra.',
    'Stand firm. The guardian of home does not need to be fearless, only present.',
    [
      ['Defend the shore', 'Defeat eight wild creatures.', 'field-kill', 8],
      ['Topple a boss', 'Defeat one boss creature.', 'boss-kill', 1],
      ['Choose a title', 'Set an earned explorer title.', 'title', 1],
      ['Guardian path', 'Reach level 10.', 'level', 10]
    ]),
  defineChapter(7, "The Trader's Light", 'Trade, deliver and build a home in the Market Village.',
    'Fair trade and honest work keep a village alive.',
    [
      ['Trade three times', 'Complete three trades.', 'trade', 3],
      ['Run three errands', 'Finish three vendor errands.', 'errand-vendor', 3],
      ['Harvest six crops', 'Harvest six crops.', 'garden-harvest', 6],
      ['Own a house design', 'Buy or place a house design.', 'house', 1]
    ]),
  defineChapter(8, "The Explorer's Light", 'Walk all seven villages and see the whole archipelago.',
    'Seven villages, seven lights. You have walked where the winds meet.',
    [
      ['Discover all seven villages', 'Discover all seven village stations.', 'discovered', 7],
      ['Wide horizons', 'Reach level 15.', 'level', 15],
      ['Win fifteen fights', 'Defeat fifteen wild creatures.', 'field-kill', 15],
      ['Four badges', 'Earn four achievements.', 'achievements', 4]
    ]),
  defineChapter(9, "The Champion's Light", 'Test your strength in the arena and face the great creatures.',
    'A champion lifts others. Your light now shows the way for new explorers.',
    [
      ['Win a duel', 'Win one consensual duel.', 'duel-win', 1],
      ['Topple three bosses', 'Defeat three boss creatures.', 'boss-kill', 3],
      ['Catch five fish', 'Catch five fish.', 'fishing-catch', 5],
      ['Champion path', 'Reach level 20.', 'level', 20]
    ]),
  defineChapter(10, 'The Seven Lights', 'Complete the seven lights and celebrate Family Day 2027.',
    'The parol shines again. Every light you lit is a home you can return to.',
    [
      ['Earn every achievement', 'Earn all six server achievements.', 'achievements', 6],
      ['Gather ten harvests', 'Harvest ten crops.', 'garden-harvest', 10],
      ['Make three friends', 'Add three friends.', 'friends', 3],
      ['Family Day', 'Reach level 25.', 'level', 25]
    ])
];

export const CAMPAIGN_OBJECTIVES: readonly CampaignObjectiveDef[] = CAMPAIGN_CHAPTERS.flatMap((chapter) => chapter.objectives);
export const CAMPAIGN_OBJECTIVE_COUNT = 40;
export const CAMPAIGN_CHAPTER_COUNT = 10;

export const CAMPAIGN_METRIC_LABELS: Record<CampaignMetric, string> = {
  discovered: 'Villages discovered',
  level: 'Explorer level',
  'field-kill': 'Creatures defeated',
  achievements: 'Achievements earned',
  'garden-harvest': 'Crops harvested',
  'errand-vendor': 'Vendor errands',
  'fishing-catch': 'Fish caught',
  'reef-dive': 'Reef dives',
  'arnis-practice': 'Arnis sessions',
  trade: 'Trades completed',
  friends: 'Friends',
  lot: 'Home plots claimed',
  'delivery-complete': 'Deliveries completed',
  'boss-kill': 'Bosses defeated',
  title: 'Chosen title',
  house: 'House designs owned',
  'duel-win': 'Duels won'
};

export const ALING_TALA_MESSAGES: string[] = CAMPAIGN_CHAPTERS.map((chapter) => chapter.message);

export function alingTalaMessage(progress: number): string {
  const index = Math.min(ALING_TALA_MESSAGES.length - 1, Math.max(0, Math.floor(progress)));
  return ALING_TALA_MESSAGES[index];
}

export function campaignObjectiveById(id: string): CampaignObjectiveDef | null {
  return CAMPAIGN_OBJECTIVES.find((objective) => objective.id === id) ?? null;
}

export function campaignChapterById(id: string): CampaignChapterDef | null {
  return CAMPAIGN_CHAPTERS.find((chapter) => chapter.id === id) ?? null;
}

export function campaignChapterForObjective(id: string): CampaignChapterDef | null {
  const objective = campaignObjectiveById(id);
  return objective ? campaignChapterById('ch' + String(objective.chapter).padStart(2, '0')) : null;
}

export function campaignChapterMessage(chapterNumber: number): string {
  const chapter = CAMPAIGN_CHAPTERS.find((item) => item.number === Math.max(1, Math.floor(chapterNumber)));
  return chapter ? chapter.message : '';
}

export function nextCampaignObjective(completedIds: readonly string[]): CampaignObjectiveDef | null {
  const done = new Set(completedIds || []);
  return CAMPAIGN_OBJECTIVES.find((objective) => !done.has(objective.id)) ?? null;
}

export function objectivesForChapter(chapterNumber: number): readonly CampaignObjectiveDef[] {
  return CAMPAIGN_CHAPTERS.find((chapter) => chapter.number === chapterNumber)?.objectives ?? [];
}

/** Legacy helpers kept for existing imports. */
export function makeObjectives(titles: string[]): CampaignObjective[] {
  return titles.map((title, i) => ({ id: 'obj-' + (i + 1), title, section: 'campaign', done: false }));
}

export function completeObjective(objectives: CampaignObjective[], id: string): CampaignObjective[] {
  return objectives.map((o) => (o.id === id ? { ...o, done: true } : o));
}

export function campaignProgress(objectives: CampaignObjective[]): { done: number; total: number; percent: number } {
  const total = objectives.length;
  const done = objectives.filter((o) => o.done).length;
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

export function catchUp(completedIds: string[], all: CampaignObjective[]): CampaignObjective[] {
  const set = new Set(completedIds);
  return all.map((o) => (set.has(o.id) ? { ...o, done: true } : o));
}
