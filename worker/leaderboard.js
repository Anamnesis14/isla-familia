// Public leaderboard: sort players by XP. Names, levels and XP only.
export function leaderboardEntries(players, limit = 200) {
  const entries = [];
  for (const p of players || []) {
    if (!p || typeof p !== "object") continue;
    if (typeof p.id !== "string" || !p.id) continue;
    if (typeof p.name !== "string" || !p.name.trim()) continue;
    entries.push({
      playerId: p.id,
      name: p.name.trim().slice(0, 18),
      score: Math.max(0, Math.floor(Number(p.xp) || 0)),
      at: Math.max(1, Math.floor(Number(p.level) || 1))
    });
  }
  entries.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return entries.slice(0, Math.max(0, Math.floor(Number(limit) || 0)));
}
