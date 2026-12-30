/** Family tree helpers. */

export type Member = { id: string; name: string; relation: string };

export function addMember(list: Member[], member: Member): Member[] {
  if (list.some((m) => m.id === member.id)) return list;
  return [...list, member];
}

export function findMember(list: Member[], id: string): Member | undefined {
  return list.find((m) => m.id === id);
}

export function membersByRelation(list: Member[], relation: string): Member[] {
  return list.filter((m) => m.relation === relation);
}
