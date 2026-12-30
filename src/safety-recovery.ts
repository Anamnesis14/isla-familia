/** Safety and recovery helpers (§28). Safe zones, respawn, recovery. */

export type SafeZone = { id: string; name: string; x: number; z: number; radius: number };

export const SAFE_ZONES: SafeZone[] = [
  { id: 'church', name: 'Church plaza', x: 0, z: 0, radius: 12 },
  { id: 'home', name: 'Home lot', x: 5, z: 5, radius: 6 },
  { id: 'station', name: 'Jeepney station', x: -10, z: -10, radius: 5 },
];

export function isInSafeZone(x: number, z: number, zones: SafeZone[] = SAFE_ZONES): boolean {
  return zones.some((z0) => Math.hypot(x - z0.x, z - z0.z) <= z0.radius);
}

export function nearestSafeZone(x: number, z: number, zones: SafeZone[] = SAFE_ZONES): SafeZone | null {
  if (!zones.length) return null;
  return zones.reduce((best, cur) => (Math.hypot(x - cur.x, z - cur.z) < Math.hypot(x - best.x, z - best.z) ? cur : best));
}

export function respawnPoint(x: number, z: number, zones: SafeZone[] = SAFE_ZONES): { x: number; z: number } {
  const zone = nearestSafeZone(x, z, zones);
  return zone ? { x: zone.x, z: zone.z } : { x: 0, z: 0 };
}

export function recoverTrapped(x: number, z: number): { x: number; z: number } {
  // push slightly toward origin to escape interiors
  const len = Math.hypot(x, z) || 1;
  return { x: x - (x / len) * 2, z: z - (z / len) * 2 };
}

export function isProtectedArea(name: string): boolean {
  const protectedNames = ['church', 'home', 'plaza', 'station', 'quest'];
  return protectedNames.some((p) => (name || '').toLowerCase().includes(p));
}
