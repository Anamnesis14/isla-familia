/** The two encounter adapters share one owner and one movement policy. */
export type CombatMedium = 'land' | 'water' | null;
export type CombatActionKind = 'attack' | 'skill' | 'guard' | 'dodge';

export function combatMedium(blocked: boolean, mode: string, airborne: boolean): CombatMedium {
  if (blocked || airborne) return null;
  if (mode === 'land') return 'land';
  if (mode === 'swim' || mode === 'dive') return 'water';
  return null;
}
export function encounterOwner(classicOpen: boolean, fieldEngaged: boolean): 'classic' | 'field' | null {
  return classicOpen ? 'classic' : fieldEngaged ? 'field' : null;
}
export function compatibleMedium(medium: CombatMedium, aquatic: boolean): boolean {
  return medium === (aquatic ? 'water' : 'land');
}
export function recoveryEligible(medium: CombatMedium, protectedPlace: boolean, walkable: boolean, grounded: boolean): boolean {
  return medium === 'land' && protectedPlace && walkable && grounded;
}
export function contactInRange(gap: number, range: number, clear: boolean, available: boolean): boolean {
  return available && clear && Number.isFinite(gap) && gap <= range + .6;
}
