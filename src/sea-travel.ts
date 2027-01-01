import {
  Color3,
  Scene,
  StandardMaterial,
  TransformNode,
  Vector3,
  type HemisphericLight,
  type DirectionalLight,
  type DynamicTexture,
} from '@babylonjs/core';
import { buildBancas, MOORINGS, SEA_LEVEL } from './fishing-harbor';
import { villageCoastRadius, scenicCoastElevation } from './organic-islands';
import { ISLANDS, canExploreArchipelago } from './outer-islands';
import { bridgeShoreHeight } from './bridge-shore-clearance';
import {
  clamp01,
  coastHome,
  distance,
  docks,
  lakeSurface,
  point,
  reef,
  type Point,
} from './expansion-layout';

import {worldCycle,worldCycleAtHour} from './night-world';

const phases = [0.62, 1.47, 2.53, 3.64, 4.52, 5.71];
const coasts = ISLANDS.map((site, i) => ({
  ...site,
  phase: phases[i],
  name: site.id === 'farm' ? 'Farm Island' : site.id + ' painted',
  approaches: [
    Math.atan2(-site.x, -site.z),
    ...(site.id === 'farm' ? [Math.atan2(176, -90)] : site.id === 'fishing' ? [Math.atan2(-176, 90), 0] : []),
  ],
}));
export const oceanEdge = 293;
export function shoreline(p: Point, dry = canExploreArchipelago(p.x, p.z)) {
  const lake = lakeSurface(p);
  if (lake === 'stone') return 0.56;
  if (lake === 'lake') return null;
  if (dry) return 0.11;
  const { x, z } = p;
  if (Math.abs(x) < 137 && Math.abs(z) < 137) {
    const { t, sculpted } = coastHome(x, z);
    if (t < 1) {
      const shelf = clamp01((34 - Math.abs(x)) / 12) * clamp01((-z - 78) / 10) * clamp01((120 + z) / 12);
      const h = bridgeShoreHeight(x, z, sculpted * (1 - shelf) - 0.07 * shelf, ISLANDS);
      return h > SEA_LEVEL + 0.27 ? h : null;
    }
  }
  for (const site of coasts) {
    const r = distance(site, p);
    if (r > (site.id === 'festival' ? 118 : 69)) continue;
    const a = Math.atan2(x - site.x, z - site.z);
    const radius = villageCoastRadius(site.name, a, site.phase),
      extra = r - radius;
    if (extra > 8.05) continue;
    const walk = site.id === 'festival' ? Math.min(92, radius - 3.5) : 48;
    const peak = 0.095 + scenicCoastElevation(a, radius, walk, site.phase, site.approaches);
    if (extra < 0) return 0.095 + (peak - 0.095) * clamp01((r - walk) / (radius - walk));
    if (extra < 1.25) return peak + ((-0.14 - peak) * extra) / 1.25;
    if (extra < 6.7) return -0.14 - (0.13 * (extra - 1.25)) / 5.45;
    return -0.27 - (extra - 6.7) * 0.74;
  }
  return null;
}
export function canSail(p: Point) {
  if (Math.max(Math.abs(p.x), Math.abs(p.z)) > oceanEdge - 7) return false;
  if (MOORINGS.slice(3).some((m) => Math.hypot(p.x - 176 - m.u, p.z - 115 - m.v) < 12)) return false;
  // Test the whole sweep of both outrigger floats, including during turns.
  for (let i = 0; i <= 12; i++) {
    const a = (i * Math.PI) / 6;
    const q = i === 12 ? p : { x: p.x + 6.6 * Math.sin(a), z: p.z + 6.6 * Math.cos(a) };
    if (shoreline(q) !== null || lakeSurface(q)) return false;
  }
  return true;
}
export function callBanca(scene: Scene, dock: number) {
  const paint = (key: string) => scene.getMaterialByName('outer islands ' + key) as StandardMaterial;
  const parent = new TransformNode('Personal banca', scene);
  const boat = buildBancas(
    scene,
    parent,
    0,
    0,
    {
      skyBlue: paint('fishing blue'),
      flowers: paint('coral'),
      mint: paint('mint'),
      golden: paint('sun gold'),
      cream: paint('festival ivory rice paper'),
      rails: paint('brown rails'),
      timber: paint('honey timber'),
      teal: paint('sea turquoise'),
    },
    [0],
  )[0];
  const pos = docks[dock].launch;
  boat.position.set(pos.x, SEA_LEVEL, pos.z);
  boat.rotation.setAll(0);
  return { parent, boat };
}
export function steerBanca(boat: TransformNode, dir: Vector3, dt: number, elapsed: number) {
  const p = boat.position;
  if (dir.lengthSquared() > 0.02) {
    const turn = Math.atan2(-dir.z, dir.x) - boat.rotation.y;
    boat.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 5);
    const d = dt * 11.5 * Math.max(0, Math.cos(turn));
    const next = point(p.x + d * Math.cos(boat.rotation.y), p.z - d * Math.sin(boat.rotation.y));
    if (canSail(next)) {
      p.x = next.x;
      p.z = next.z;
    }
  }
  p.y = SEA_LEVEL + 0.09 * Math.sin(2 * elapsed);
  boat.rotation.x = 0.027 * Math.sin(elapsed * 1.56);
}
export function inReef(p: Point) {
  return distance(p, reef) < 28 && shoreline(p) === null;
}

export function createLighting(scene: Scene, skyLight: HemisphericLight, sun: DirectionalLight) {
  const sky = scene.getMaterialByName('Isla Familia painted clear midday sky') as StandardMaterial;
  const ocean = scene.getMaterialByName('painted turquoise sea') as StandardMaterial;
  const surface = ocean.diffuseTexture as DynamicTexture;
  const clock = document.createElement('span');
  clock.className = 'isla-clock';
  document.querySelector('.isla-location-ribbon strong')?.after(clock);
  let offset = 0,
    minutes = 40,
    previous = '',
    last = 0;
  const host = location.hostname,
    local = host === 'localhost' || host === '127.0.0.1';
  // QA hour overrides remain local-only, and can be changed between rendered frames.
  const fixtureHour=()=>local?new URLSearchParams(location.search).get('qaTime'):null;
  async function sync() {
    const start = Date.now();
    try {
      const response = await fetch('/api/clock', { cache: 'no-store' });
      if (!response.ok || !response.headers.get('content-type')?.includes('json')) return;
      const data = await response.json(),
        end = Date.now();
      if (Number.isFinite(data.now) && end - start < 5000) offset = data.now - (start + end) / 2;
      if (Number.isFinite(data.dayMinutes) && data.dayMinutes > 0) minutes = data.dayMinutes;
    } catch {
      /* The same wall-clock cycle works in a standalone Vite preview. */
    }
  }
  void sync();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void sync();
  });
  const skyNight = new Color3(0.24, 0.36, 0.66),
    skyDay = Color3.White(),
    blue = new Color3(0.81, 0.91, 0.94),
    depth = new Color3(0.059, 0.45, 0.55);
  const night = new Color3(0.70, 0.80, 1),
    daylight = new Color3(0.91, 0.99, 1),
    sunlight = new Color3(1, 0.91, 0.76);
  let state = worldCycle(Date.now(),minutes);
  return (submerged: boolean) => {
    const now = Date.now() + offset;
    if (now - last >= 200 || now < last) {
      last = now;
      const fixture=fixtureHour();
      state = fixture===null?worldCycle(now,minutes):worldCycleAtHour(Number(fixture));
      const h = Math.floor(state.hour),
        m = Math.floor((state.hour % 1) * 60);
      const text = (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm')+(state.hostile?' · Night':'');
      clock.dataset.phase=state.phase;
      clock.title=state.hostile?'Night creatures roam the Farm, Enchanted Forest and Fighting grounds. All stations and Bayanihan are safe.':state.phase;
      if (text !== previous) clock.textContent = previous = text;
    }
    const { day, sunset } = state;
    skyLight.intensity = submerged ? 0.94 : 0.72 + 0.12 * day;
    Color3.LerpToRef(night, daylight, day, skyLight.diffuse);
    sun.intensity = 0.24 + 0.62 * day;
    sun.diffuse.set(sunlight.r, sunlight.g - 0.26 * sunset, sunlight.b - 0.32 * sunset);
    Color3.LerpToRef(skyNight, skyDay, day, sky.emissiveColor);
    sky.emissiveColor.r += sunset * 0.24;
    Color3.LerpToRef(skyNight, blue, day, scene.fogColor);
    if (submerged) scene.fogColor.copyFrom(depth);
    scene.clearColor.set(scene.fogColor.r, scene.fogColor.g, scene.fogColor.b, 1);
    scene.fogStart = submerged ? 1 : 85;
    scene.fogEnd = submerged ? 31 : 325;
    surface.uOffset = (now % 180000) / 180000;
    surface.vOffset = 0.018 * Math.sin(now / 5400);
    // Also show the softly moving surface from the reef. The short dive
    // camera frustum removes the sky dome and distant islands.
    if (ocean.backFaceCulling === submerged) ocean.backFaceCulling = !submerged;
    if (submerged) ocean.diffuseColor.set(0.15, 0.68, 0.73);
    else ocean.diffuseColor.set(0.96, 1, 0.989);
    return state;
  };
}

