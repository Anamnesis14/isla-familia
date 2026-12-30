/** Leaderboard helpers (§§23-30). */

export type ScoreEntry = { playerId: string; name: string; score: number; at: number };

export function sortScores(entries: ScoreEntry[]): ScoreEntry[] {
  return [...entries].sort((a, b) => b.score - a.score || a.at - b.at);
}

export function topScores(entries: ScoreEntry[], limit = 10): ScoreEntry[] {
  return sortScores(entries).slice(0, Math.max(0, limit));
}

export function rankFor(entries: ScoreEntry[], playerId: string): number {
  const sorted = sortScores(entries);
  const index = sorted.findIndex((e) => e.playerId === playerId);
  return index < 0 ? 0 : index + 1;
}

export function upsertScore(entries: ScoreEntry[], entry: ScoreEntry): ScoreEntry[] {
  const rest = entries.filter((e) => e.playerId !== entry.playerId);
  const previous = entries.find((e) => e.playerId === entry.playerId);
  const best = previous && previous.score > entry.score ? previous : entry;
  return [...rest, best];
}
