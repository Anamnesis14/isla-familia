/** Event helpers (§§23-30). */

export type GameEvent = {
  id: string;
  name: string;
  startAt: number;
  endAt: number;
  rewards: string[];
};

export function isActive(ev: GameEvent, nowMs: number): boolean {
  return nowMs >= ev.startAt && nowMs <= ev.endAt;
}

export function upcoming(events: GameEvent[], nowMs: number): GameEvent[] {
  return events.filter((e) => e.startAt > nowMs).sort((a, b) => a.startAt - b.startAt);
}

export function activeEvents(events: GameEvent[], nowMs: number): GameEvent[] {
  return events.filter((e) => isActive(e, nowMs));
}
