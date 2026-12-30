/** Festival minigame score helpers. Keep the best score for each game. */

export type Score = { game: string; player: string; points: number; day: number };

export function recordScore(list: Score[], score: Score): Score[] {
  const next = [...list, score];
  return next.sort((a, b) => b.points - a.points).slice(0, 100);
}

export function bestFor(list: Score[], game: string, player: string): number {
  return list.filter((s) => s.game === game && s.player === player).reduce((best, s) => Math.max(best, s.points), 0);
}

export function topFor(list: Score[], game: string, limit = 5): Score[] {
  return list
    .filter((s) => s.game === game)
    .sort((a, b) => b.points - a.points)
    .slice(0, Math.max(0, limit));
}
