/** Shared coordinates in world metres. Navigation and art consume the same routes. */
export type Point = { x: number; z: number };
export type Waypoint = Point & { y: number };
export type Passage = { name: string; path: Waypoint[]; width: number };
export const point = (x: number, z: number, y = 0.11): Waypoint => ({ x, y, z });
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const TAU = Math.PI * 2;
export const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
// Match the existing GLB gateway and the radial bridge lintels. Local +Z
// always points into town. Use the same axis for art, the HUD and route tests.
export const openingView = { x: 0, z: 61, beta: 1.43, radius: 10 };
export function gateFrame(center: Point & { id: string }) {
  const len = Math.hypot(center.x, center.z);
  const dx = len ? center.x / len : 0;
  const dz = len ? center.z / len : -1;
  const setback = center.id === 'bayanihan' ? 49 : center.id === 'farm' ? 41 : 34;
  return {
    x: center.x - dx * setback,
    z: center.z - dz * setback,
    dx,
    dz,
    yaw: Math.atan2(dx, dz),
  };
}
export function onGateApproach(gate: ReturnType<typeof gateFrame>, x: number, z: number) {
  const u = x - gate.x,
    v = z - gate.z;
  const along = u * gate.dx + v * gate.dz;
  return along >= -26 && along <= 2 && Math.abs(u * gate.dz - v * gate.dx) <= 8;
}
export function solarTime(epochMs: number, dayMinutes = 60) {
  const duration = (Number.isFinite(dayMinutes) && dayMinutes > 0 ? dayMinutes : 60) * 60000;
  const phase = ((epochMs % duration) / duration + 1.25) % 1;
  const elevation = Math.sin((phase - 0.25) * TAU);
  const t = clamp01((elevation + 0.26) / 0.62);
  return { hour: phase * 24, day: t * t * (3 - 2 * t), sunset: Math.max(0, 1 - Math.abs(elevation) * 3.2) };
}
export const plots = Array.from({ length: 30 }, (_, i) => {
  const group = Math.floor(i / 6),
    j = i % 6,
    side = group % 2 ? 1 : -1;
  const x = side * (8.5 + j * 4.2),
    z = 175 + Math.floor(group / 2) * 16 + 1.85 * Math.sin(j * 0.86 + group * 0.53);
  return {
    id: i + 1,
    group,
    x,
    z,
    angle: -side * 0.22 * Math.cos(j * 0.86 + group * 0.53),
    beds: [
      [-0.86, -1.38],
      [0.86, -1.38],
      [-0.86, 1.38],
      [0.86, 1.38],
    ],
  };
});
export const docks = [
  { gate: point(176, 184), launch: point(176, 194) },
  { gate: point(188, 183), launch: point(192, 192) },
];
export const reef = point(209, 207, -8.7);
export const lake = point(116, -185, 0.39);
export const stones = Array.from({ length: 7 }, (_, i) =>
  point(lake.x + (i - 3) * 2.25, lake.z + 1.2 * Math.sin(i * 1.3), 0.56),
);
export function lakeSurface(p: Point) {
  if (((p.x - lake.x) / 8.6) ** 2 + ((p.z - lake.z) / 6.6) ** 2 > 1) return null;
  return stones.some((s) => distance(p, s) < 1.15) ? 'stone' : 'lake';
}
export const treehouses = [
  point(72, -200, 6),
  point(72, -217, 7),
  point(91, -238, 8.5),
  point(112, -239, 8),
  point(131, -223, 6.5),
];
export const lighthouse = point(210, 130, 11.62);
export const dining = point(193, -118, 4.55);
export const summit = point(-196, 147, 6.6);
// Flat landings extend to the rim. Start the incline there so leaving a
// platform never requires a discontinuous step onto the next span.
function landings(path: Waypoint[]) {
  const result = [path[0]];
  const rim = (a: Waypoint, b: Waypoint) => {
    const radius = treehouses.includes(a) ? 4.4 : a === summit ? 3.6 : 0;
    if (!radius) return;
    const f = radius / distance(a, b);
    result.push(point(a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f, a.y));
  };
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    rim(a, b);
    rim(b, a);
    result.push(b);
  }
  return result;
}
export const routes: Passage[] = [
  {
    name: 'Beacon',
    width: 2.15,
    path: Array.from({ length: 65 }, (_, i) => {
      const angle = (i * TAU) / 32;
      return point(210 + 4.65 * Math.sin(angle), 130 - 4.65 * Math.cos(angle), 0.12 + (i * 11.5) / 64);
    }),
  },
  { name: 'Canopy', width: 2.45, path: landings([point(82, -188), ...treehouses, point(137, -208)]) },
  { name: 'Palengke', width: 2.6, path: [point(193, -104), point(193, -114, 4.55)] },
  {
    name: 'Ridge',
    width: 2.35,
    path: landings([point(-213, 126), point(-214, 136, 2.4), summit, point(-179, 154, 4), point(-169, 150)]),
  },
  {
    name: 'Balance',
    width: 1.35,
    path: [point(-151, 121), point(-146, 126, 2.6), point(-146, 139, 2.6), point(-154, 146)],
  },
];
export function project(p: Point, a: Waypoint, b: Waypoint) {
  const u = b.x - a.x,
    v = b.z - a.z;
  const t = clamp01(((p.x - a.x) * u + (p.z - a.z) * v) / (u * u + v * v || 1));
  return { offset: Math.hypot(p.x - a.x - u * t, p.z - a.z - v * t), height: a.y + (b.y - a.y) * t };
}
// Select a reachable surface, not merely the highest. In particular, a player
// can pass below a sky bridge and climb both revolutions of the spiral stairs.
export function elevation(p: Point, last: number): number | null {
  let best = Infinity,
    height: number | null = null;
  function tryHeight(y: number, offset: number) {
    const delta = Math.abs(last - y);
    if (delta > 0.68) return;
    const score = offset + delta * 0.45;
    if (score < best) {
      best = score;
      height = y;
    }
  }
  for (const route of routes) {
    const origin = route.path[0];
    if (distance(origin, p) > (route.name === 'Canopy' ? 80 : route.name === 'Ridge' ? 65 : 30)) continue;
    for (let i = 1; i < route.path.length; i++) {
      const r = project(p, route.path[i - 1], route.path[i]);
      if (r.offset <= route.width / 2) tryHeight(r.height, r.offset);
    }
  }
  for (const house of treehouses) if (distance(house, p) < 4.5) tryHeight(house.y, 0);
  const r = distance(lighthouse, p);
  if (r >= 2.65 && r < 5.68 && (r < 3.7 || (p.z - lighthouse.z) / r > -0.74)) tryHeight(lighthouse.y, 0);
  if (Math.abs(p.x - dining.x) < 5.5 && Math.abs(p.z - dining.z) < 4.1) tryHeight(dining.y, 0);
  if (distance(p, summit) < 3.7) tryHeight(summit.y, 0);
  return height;
}
export function marketFront(i: number, r = 29.8) {
  const angle = Math.atan2(-176, 115) + 0.45 + ((i + 0.5) * (TAU - 0.9)) / 20;
  return { ...point(176 + Math.sin(angle) * r, -115 + Math.cos(angle) * r), angle };
}
export const guideHomes = [
  [
    'farm',
    'Lolo Ambo',
    -3,
    184,
    'Magandang araw! Come see the rice terraces by the windmill. Lapit ka sa mga hayop, then tap Feed.',
  ],
  [
    'fishing',
    'Mang Nestor',
    168,
    114,
    'Tara, sakay! Follow the long pier to call your banca. The reef is beyond the two docks.',
  ],
  [
    'market',
    'Ate Sari',
    166,
    -110,
    'Tuloy po kayo! Step inside a shop or try the stairs beside the palengke for the plaza view.',
  ],
  [
    'forest',
    'Lola Hiraya',
    86,
    -194,
    'Dahan-dahan lang. Start at the stairs west of the lake. Five homes share one path in the trees.',
  ],
  [
    'festival',
    'Kuya Jun',
    -165,
    -109,
    'Maligayang pista! Enter through a ticket arch to ride. The wheel is west of the stage.',
  ],
  [
    'fighting',
    'Guro Lito',
    -165,
    113,
    'Mabuhay! Practice Arnis at the painted targets. There’s a rope trail past the bamboo.',
  ],
] as const;
export const targets = [point(-160, 126), point(-163, 130), point(-167, 133)];
export const dojo = point(-161, 83);
export const midway = point(-207, -115);
export const fireworks = point(-173, -55);
export function coastHome(x: number, z: number) {
  const a = Math.atan2(z, x),
    c = Math.cos(a),
    s = Math.sin(a);
  const outer =
    106 / Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, 0.2) +
    20 * Math.max(0, -s) ** 12 +
    2.3 * Math.sin(a * 5) +
    1.2 * Math.cos(a * 9);
  const inner = 89 / Math.max(Math.abs(c), Math.abs(s));
  const t = clamp01((Math.hypot(x, z) - inner) / (outer - inner));
  return {
    outer,
    t,
    sculpted: -0.05 - 2.1 * t * t + 4.1 * Math.sin(t * Math.PI) * (0.5 + 0.5 * Math.sin(a * 4 + 1)) ** 2,
  };
}

// Behind the far eight market stalls, outside the arrival lane and vendor paths.
export const marketHouses = Array.from('ABCDEFGH', (letter,i) => ({
  ...marketFront(i+6,43.5), file: 'building_'+letter+'.gltf'
}));
