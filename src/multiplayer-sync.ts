/** Multiplayer sync helpers (§29). Movement validation and reconnect. */

export const MAX_PLAYERS = 30;

export type MoveSample = { x: number; z: number; t: number };

export function validateMove(prev: MoveSample | null, next: MoveSample, maxSpeed = 12): boolean {
  if (!prev) return true;
  const dt = Math.max(0.001, (next.t - prev.t) / 1000);
  const dist = Math.hypot(next.x - prev.x, next.z - prev.z);
  return dist / dt <= maxSpeed;
}

export function canJoin(currentCount: number): boolean {
  return currentCount < MAX_PLAYERS;
}

export function reconnectDelay(attempt: number): number {
  return Math.min(30000, 1000 * Math.pow(2, Math.max(0, attempt)));
}

export function sanitizePosition(x: number, z: number): { x: number; z: number } {
  const clamp = (v: number) => Math.max(-85, Math.min(85, Math.round(v * 100) / 100));
  return { x: clamp(x), z: clamp(z) };
}
