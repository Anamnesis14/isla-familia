/** Villager schedule helpers. Each villager has a spot for each day part. */

export type DayPart = 'morning' | 'afternoon' | 'evening';
export type Plan = { villager: string; morning: string; afternoon: string; evening: string };

export function spotAt(plan: Plan, part: DayPart): string {
  if (part === 'morning') return plan.morning;
  if (part === 'afternoon') return plan.afternoon;
  return plan.evening;
}

export function whoIsAt(plans: Plan[], part: DayPart, place: string): string[] {
  return plans.filter((p) => spotAt(p, part) === place).map((p) => p.villager);
}

export function partFromHour(hour: number): DayPart {
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}
