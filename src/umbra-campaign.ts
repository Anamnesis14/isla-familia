/** Umbra campaign helpers (§§03-05,25-26). Forty objectives guided by Aling Tala. */

export type CampaignObjective = { id: string; title: string; section: string; done: boolean };

export const ALING_TALA_MESSAGES: string[] = [
  'Welcome, explorer. The seven lights of home are waiting.',
  'Each village holds a star. Light them all to restore the parol.',
  'When you feel lost, follow the compass and ask a neighbor.',
  'Even a small step keeps the light burning.',
];

export function alingTalaMessage(progress: number): string {
  const index = Math.min(ALING_TALA_MESSAGES.length - 1, Math.max(0, Math.floor(progress)));
  return ALING_TALA_MESSAGES[index];
}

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

export const CAMPAIGN_OBJECTIVE_COUNT = 40;
