/** Ranking and LP helpers (§23). Caps and tie-breaks. */

export type RankEntry = { playerId: string; lp: number; tieBreaks: number[] };

export const LP_CAPS: Record<string, number> = {
  kindness: 1000,
  trivia: 500,
  exploration: 800,
  competition: 1200,
};

export function clampLp(category: string, value: number): number {
  const cap = LP_CAPS[category] ?? Infinity;
  return Math.max(0, Math.min(cap, Math.floor(value || 0)));
}

export function totalLp(entries: Record<string, number>): number {
  return Object.values(entries || {}).reduce((a, b) => a + (b || 0), 0);
}

export function sortRanking(entries: RankEntry[]): RankEntry[] {
  return [...entries].sort((a, b) => {
    if (b.lp !== a.lp) return b.lp - a.lp;
    // tie-break: total LP, competition, trivia, exploration, then solo challenge
    for (let i = 0; i < Math.max(a.tieBreaks.length, b.tieBreaks.length); i++) {
      const av = a.tieBreaks[i] || 0;
      const bv = b.tieBreaks[i] || 0;
      if (bv !== av) return bv - av;
    }
    return 0;
  });
}

export function kindnessPoints(soloRescues: number, npcHelp: number, restoration: number, errands: number): number {
  return soloRescues * 5 + npcHelp * 3 + restoration * 10 + errands * 2;
}
