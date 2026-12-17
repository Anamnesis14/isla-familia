/** Seven independent islands, built around Bayanihan's circular home village.
 * World axes: +Z = north (toward Farm), +X = east. All arrival coordinates
 * lie on the publicly accessible bridge approach beyond each village arch.
 * No house plots, church doors or shop counters are used as landing spots.
 */
export type StopId =
  | 'bayanihan' | 'farm' | 'fishing' | 'market'
  | 'forest' | 'festival' | 'fighting';

export type Stop = Readonly<{
  id: StopId; name: string; subtitle: string; x: number; z: number;
  radius: number; icon: string;
}>;
export const VILLAGE_CENTERS: readonly Readonly<{id:StopId;x:number;z:number}>[] = [
  {id:'bayanihan',x:0,z:0},
  {id:'farm',x:0,z:205},
  {id:'fishing',x:176,z:115},
  {id:'market',x:176,z:-115},
  {id:'forest',x:100,z:-205},
  {id:'festival',x:-176,z:-115},
  {id:'fighting',x:-176,z:115}
];
/** Seven stations, one per village. The 22-26m inward offset clears
 * entry lintels and puts travelers directly on the existing public avenue. */
export const STOPS: readonly Stop[] = [
  {id:'bayanihan',name:'Bayanihan Village',subtitle:'Home • fountain, church and jeepney',x:13,z:74,radius:10,icon:'⌂'},
  {id:'farm',name:'Farm Village',subtitle:'Harvest fields and windmill',x:0,z:179,radius:12,icon:'✿'},
  {id:'fishing',name:'Fishing Village',subtitle:'Boats, docks and lighthouse',x:154,z:101,radius:12,icon:'⚓'},
  {id:'market',name:'Market Village',subtitle:'Twenty shops around the fountain',x:155,z:-101,radius:12,icon:'▣'},
  {id:'forest',name:'Enchanted Forest',subtitle:'Moonflowers and ancient balete',x:89,z:-182,radius:12,icon:'✧'},
  {id:'festival',name:'Festival Village',subtitle:'Fiesta stalls and perya',x:-154,z:-101,radius:12,icon:'♫'},
  {id:'fighting',name:'Fighting Village',subtitle:'Training arena and family games',x:-154,z:101,radius:12,icon:'★'}
];

export const TRAVEL_DURATION_MS = 2200;
export const STORAGE_KEY = 'isla-familia:seven-stations-v3';
const WORLD_LIMIT = 260;

export function isStopId(value: unknown): value is StopId {
  return typeof value === 'string' && STOPS.some(stop => stop.id === value);
}
/** Never promote old four-town-stop progress into undiscovered outer islands. */
export function safeUnlocks(input: unknown): Set<StopId> {
  const ids = new Set<StopId>(['bayanihan']);
  if (Array.isArray(input)) for (const value of input) if (isStopId(value)) ids.add(value);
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
/** Project the full 520m archipelago into the 320x190 world map, north-up. */
export function toMapPoint(x: number, z: number): { x: number; y: number } {
  const sx = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, x));
  const sz = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, z));
  return {x:160+sx*.48,y:95-sz*.34};
}
/** Circular minimap uses the same projection direction, without clipping villages. */
export function toMiniPoint(x:number,z:number):{x:number;y:number}{
  return {x:50+Math.max(-WORLD_LIMIT,Math.min(WORLD_LIMIT,x))*.155,
    y:50-Math.max(-WORLD_LIMIT,Math.min(WORLD_LIMIT,z))*.155};
}
export function routePosition(from: { x: number; z: number },
  to: { x: number; z: number }, progress: number): { x: number; y: number } {
  const a = toMapPoint(from.x, from.z);
  const b = toMapPoint(to.x, to.z);
  const t = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
