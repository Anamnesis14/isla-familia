/** Friend list helpers. Keep a small list and mark who is online. */

export type Friend = { id: string; name: string; lastSeenDay: number };

export const MAX_FRIENDS = 50;

export function addFriend(list: Friend[], friend: Friend): Friend[] {
  if (list.some((f) => f.id === friend.id)) return list;
  if (list.length >= MAX_FRIENDS) return list;
  return [...list, friend];
}

export function removeFriend(list: Friend[], id: string): Friend[] {
  return list.filter((f) => f.id !== id);
}

export function isOnline(friend: Friend, today: number): boolean {
  return friend.lastSeenDay === today;
}

export function onlineFriends(list: Friend[], today: number): Friend[] {
  return list.filter((f) => isOnline(f, today));
}
