/** House visit helpers. Owners allow or block visitors. */

export type VisitRule = { owner: string; allow: boolean; guests: string[] };

export function canVisit(rule: VisitRule, guest: string): boolean {
  if (guest === rule.owner) return true;
  if (!rule.allow) return false;
  return rule.guests.length === 0 || rule.guests.includes(guest);
}

export function addGuest(rule: VisitRule, guest: string): VisitRule {
  if (rule.guests.includes(guest)) return rule;
  return { ...rule, guests: [...rule.guests, guest] };
}

export function removeGuest(rule: VisitRule, guest: string): VisitRule {
  return { ...rule, guests: rule.guests.filter((g) => g !== guest) };
}
