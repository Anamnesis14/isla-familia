/** Villager friendship helpers. Talks and gifts raise friendship points. */

export type Friend = { villager: string; points: number; level: number };

export function friendLevel(points: number): number {
  if (points >= 100) return 3;
  if (points >= 50) return 2;
  if (points >= 20) return 1;
  return 0;
}

export function addFriendship(list: Friend[], villager: string, points: number): Friend[] {
  const row = list.find((f) => f.villager === villager);
  if (!row) {
    const p = Math.max(0, points);
    return [...list, { villager, points: p, level: friendLevel(p) }];
  }
  return list.map((f) => {
    if (f.villager !== villager) return f;
    const p = Math.max(0, f.points + points);
    return { ...f, points: p, level: friendLevel(p) };
  });
}

export function bestFriend(list: Friend[]): string | null {
  if (list.length === 0) return null;
  return list.slice().sort((a, b) => b.points - a.points)[0].villager;
}
