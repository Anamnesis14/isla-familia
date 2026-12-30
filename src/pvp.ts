/** PvP duel consent helpers (§§23-30). */

export type DuelRequest = { from: string; to: string; at: number; accepted: boolean };

export function requestDuel(from: string, to: string, nowMs = Date.now()): DuelRequest {
  return { from, to, at: nowMs, accepted: false };
}

export function acceptDuel(req: DuelRequest, by: string): DuelRequest {
  if (by !== req.to) return req;
  return { ...req, accepted: true };
}

export function canDuel(req: DuelRequest, safeZone: boolean): boolean {
  if (safeZone) return false;
  return req.accepted;
}
