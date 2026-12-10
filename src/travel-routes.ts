/**
 * V0.6 jeepney-stop travel model for the built 180x180 m island.
 * All coordinates reference actual existing walkable districts.
 */
export type StopId =
  | 'residences' | 'town-plaza' | 'marketplace' | 'barangay'
  | 'family-garden' | 'jeepney-stop' | 'dubai-creek';

export type Stop = Readonly<{
  id: StopId; name: string; subtitle: string; x: number; z: number;
  radius: number; icon: string;
}>;
export const STOPS: readonly Stop[] = [
 {id:'residences',name:'Residential District',subtitle:'30 vacant home plots',x:0,z:25,radius:9,icon:'⌂'},
 {id:'town-plaza',name:'Central Fountain',subtitle:'Village gathering place',x:0,z:10,radius:8,icon:'★'},
 {id:'barangay',name:'Sari-sari Store',subtitle:'Future tutorial guide',x:-12,z:76,radius:8,icon:'✿'},
 {id:'jeepney-stop',name:'Jeepney Stop',subtitle:'Village entrance transport',x:13,z:74,radius:8,icon:'▰'}
] as const;

export const TRAVEL_DURATION_MS = 2200;
export const STORAGE_KEY = 'isla-familia:jeepney-stations-v2';
const WORLD_SIZE = 170;

export function isStopId(value: unknown): value is StopId {
  return typeof value === 'string' && STOPS.some(stop => stop.id === value);
}
export function safeUnlocks(input: unknown): Set<StopId> {
  const ids = new Set<StopId>(['residences']);
  if (Array.isArray(input)) {
    for (const value of input) if (isStopId(value)) ids.add(value);
  }
  return ids;
}
export function discoverStops(x: number, z: number, unlocks: Set<StopId>): StopId[] {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return [];
  return STOPS.filter(stop => !unlocks.has(stop.id) &&
    Math.hypot(x - stop.x, z - stop.z) <= stop.radius).map(stop => stop.id);
}
export function canTravel(from: StopId | null, to: StopId, unlocked: Set<StopId>): boolean {
  return from !== to && unlocked.has(to) && isStopId(to);
}
export function closestStop(x: number, z: number): Stop {
  return STOPS.reduce((best, stop) =>
    Math.hypot(x - stop.x, z - stop.z) <
    Math.hypot(x - best.x, z - best.z) ? stop : best, STOPS[0]);
}
/** Project actual world coordinates onto the same north-up 320x190 card. */
export function toMapPoint(x: number, z: number): { x: number; y: number } {
  const sx = Math.max(-85, Math.min(85, x));
  const sz = Math.max(-85, Math.min(85, z));
  return {
    x: 26 + ((sx + 85) / WORLD_SIZE) * 268,
    y: 18 + ((sz + 85) / WORLD_SIZE) * 154
  };
}
export function routePosition(from: { x: number; z: number },
  to: { x: number; z: number }, progress: number): { x: number; y: number } {
  const a = toMapPoint(from.x, from.z);
  const b = toMapPoint(to.x, to.z);
  const t = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
