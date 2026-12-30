/** Party helpers. Small groups for shared activities. */

export type Party = { id: string; leader: string; members: string[] };

export const MAX_PARTY = 4;

export function createParty(id: string, leader: string): Party {
  return { id, leader, members: [leader] };
}

export function invite(party: Party, player: string): Party {
  if (party.members.includes(player)) return party;
  if (party.members.length >= MAX_PARTY) return party;
  return { ...party, members: [...party.members, player] };
}

export function leave(party: Party, player: string): Party | null {
  const members = party.members.filter((m) => m !== player);
  if (members.length === 0) return null;
  const leader = party.leader === player ? members[0] : party.leader;
  return { ...party, leader, members };
}
