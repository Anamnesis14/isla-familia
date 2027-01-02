import { enchantedLakeWater } from './destination-materials';
import { dressGate } from './village-gates';
import { Mesh, Scene, TransformNode } from '@babylonjs/core';
import {
  Craft,
  wood,
  teak,
  gold,
  leaf,
  sage,
  jade,
  milk,
  coral,
  lagoon,
  indigo,
  ink,
  pavilion,
  label,
} from './village-craft';
import {
  point,
  gateFrame,
  onGateApproach,
  plots,
  lake,
  stones,
  treehouses,
  lighthouse,
  dining,
  summit,
  targets,
  routes,
  TAU,
  midway,
  fireworks,
  reef,
  distance,
  type Waypoint,
  type Passage,
} from './expansion-layout';
import { VILLAGE_CENTERS, type StopId } from './travel-routes';
import { keepPlayerVisible } from './clear-view';

const palette = [coral, gold, jade, indigo, '#cf7b94'];
const sin = Math.sin,
  cos = Math.cos;
function walkway(c: Craft, route: Passage) {
  const { path, width: w, name } = route;
  for (let j = 1; j < path.length; j++) {
    const a = path[j - 1],
      b = path[j],
      length = distance(a, b),
      angle = Math.atan2(b.x - a.x, b.z - a.z);
    if (a.y === b.y && (name === 'Canopy' || name === 'Ridge')) continue;
    const steps = Math.max(1, Math.ceil(Math.max(length / 0.64, Math.abs(b.y - a.y) / 0.26)));
    const at = (t: number, off = 0, h = 0) =>
      point(
        a.x + (b.x - a.x) * t + off * cos(angle),
        a.z + (b.z - a.z) * t - off * sin(angle),
        a.y + (b.y - a.y) * t + h,
      );
    for (let i = 0; i < steps; i++) {
      const p = at((i + 0.5) / steps);
      c.block(
        i % 3 === 0 ? '#bc8054' : '#d19b63',
        p.x,
        p.y - 0.103,
        p.z,
        w,
        0.21,
        (length / steps) * (name === 'Beacon' ? 1.19 : 0.98),
        angle,
      );
      for (const side of [-1, 1]) {
        const off = side * (w / 2 - 0.065);
        if (i % 4 === 0) {
          const q = at(i / steps, off);
          c.round(teak, q.x, q.y + 0.41, q.z, 0.123, 1.12);
          c.round(gold, q.x, q.y + 0.99, q.z, 0.175, 0.11);
        }
        if (i % 8 === 0 && name !== 'Beacon' && p.y > 0.9) {
          const q = at((i + 0.5) / steps, off);
          c.round(wood, q.x, q.y / 2, q.z, 0.27, q.y);
        }
      }
    }
    for (const side of [-1, 1]) {
      const off = side * (w / 2 - 0.065);
      c.pole(teak, at(0, off, -0.19), at(1, off, -0.19), 0.23);
      c.pole(name === 'Balance' ? gold : wood, at(0, off, 0.88), at(1, off, 0.88), 0.105);
    }
  }
}
function farm(c: Craft, root: TransformNode) {
  for (const plot of plots) {
    const { x, z, angle: a } = plot;
    // Raise and frame every personal parcel so its four beds stand out from the meadow.
    // All structural pieces are batched into the existing district craft mesh.
    c.block('#e6c28c', x, 0.22, z, 3.47, 0.25, 5.44, a);
    c.block('#9b6042', x, 0.37, z, 3.24, 0.12, 5.18, a);
    for (const side of [-1, 1]) {
      c.block(teak, x + side * 1.72 * cos(a), 0.43, z - side * 1.72 * sin(a), 0.13, 0.30, 5.48, a);
      c.block(teak, x + side * 2.72 * sin(a), 0.43, z + side * 2.72 * cos(a), 3.55, 0.30, 0.13, a);
    }
    for (const [u, v] of plot.beds) {
      const xx = x + u * cos(a) + v * sin(a),
        zz = z - u * sin(a) + v * cos(a);
      c.block('#865031', xx, 0.51, zz, 1.52, 0.29, 2.38, a);
      for (let i = -2; i <= 2; i++)
        c.block('#613922', xx + i * 0.379 * sin(a), 0.678, zz + i * 0.379 * cos(a), 1.26, 0.049, 0.16, a);
      for (const side of [-1, 1])
        c.block('#e9b468', xx + side * 0.75 * cos(a), 0.57, zz - side * 0.75 * sin(a), 0.095, 0.26, 2.45, a);
    }
    const xx = x - 2.98 * sin(a),
      zz = z - 2.98 * cos(a);
    c.round(teak, xx, 0.55, zz, 0.105, 0.91);
    c.block(palette[plot.group], xx, 1.01, zz, 1.22, 0.53, 0.12, a);
    // Number each plot with an actual readable sign, not just a colored marker.
    label(root, String(plot.id).padStart(2, '0'),
      xx - 0.082 * sin(a), 1.02, zz - 0.082 * cos(a),
      1.08, a, palette[plot.group]);
  }
  for (let i = 0; i < 5; i++) {
    const z = 175 + Math.floor(i / 2) * 16,
      x = (i % 2 ? 1 : -1) * 18;
    label(
      root,
      'BUKID  ' + String(i * 6 + 1).padStart(2, '0') + ' – ' + (i * 6 + 6),
      x,
      1.46,
      z - 5.1,
      4,
      0,
      ['#267460', '#a8533b', '#3d6b86', '#8d514c', '#557a43'][i],
    );
    for (const s of [-1, 1]) c.round(teak, x + 1.53 * s, 0.75, z - 5.05, 0.14, 1.37);
    for (let k = i % 2 ? -1 : 0; k < (i % 2 ? 15 : 16); k++) {
      const pathX = x + (k - 7) * 1.72;
      c.block('#e8c792', pathX, 0.133, z + 6.37 + 0.51 * sin(k * 0.65), 1.7, 0.06, 1.72, 0);
    }
  }
  // Stepped paddies curve along the barn side, away from the main road.
  for (let row = 0; row < 4; row++)
    for (let j = 0; j < 13; j++) {
      const x = -30 + j * 1.8,
        z = 216 + row * 2.53 + sin(j * 0.46) * 1.12,
        h = 0.31 + row * 0.32;
      c.block('#977342', x, h / 2, z, 1.8, h, 2.55);
      c.block('#8fc9a1', x, h + 0.02, z, 1.79, 0.04, 2.17);
      c.block(sage, x, h + 0.068, z - 1.14, 1.79, 0.13, 0.24);
      for (let i = 0; i < 4; i++)
        c.oval(
          i % 2 ? '#cfdb58' : '#9bc635',
          x + ((i % 2) - 0.5) * 0.84,
          h + 0.28,
          z + (Math.floor(i / 2) - 0.5) * 1.1,
          0.48,
          0.71,
          0.36,
          0,
          sin(i + j) * 0.29,
        );
    }
  for (const [x, z] of [
    [-39, 195],
    [-35, 222],
    [-12, 165],
    [25, 241],
    [-37, 208],
    [37, 193],
    [-10, 242],
    [-24, 167],
    [36, 214],
    [-38, 215],
    [15, 164],
    [28, 236],
    [-35, 182],
    [36, 204],
    [-14, 232],
  ]) {
    for (let k = 0; k < 11; k++) {
      const a = k * 2.4;
      c.oval(
        k % 3 ? gold : coral,
        x + 2.54 * sin(a),
        4.65 + 0.74 * cos(k * 2.85),
        z + 2.54 * cos(a),
        0.41,
        0.53,
        0.39,
      );
    }
  }
  // A pair of tied harvested palay sheaves crowns the approach.
  for (const side of [-1, 1])
    for (let i = -3; i <= 3; i++) {
      const p = point(side * 5.8 + i * 0.42, 164, 7.55 + 0.25 * cos(i));
      c.pole(wood, point(side * 5.8, 164, 6.75), p, 0.093);
      c.oval(gold, p.x, p.y, p.z, 0.34, 0.79, 0.32, 0, -0.15 * i);
    }
}
function stall(c: Craft, root: TransformNode, x: number, z: number, i: number, title: string) {
  const hue = palette[i % palette.length];
  c.block(wood, x, 0.73, z, 3.18, 1.05, 1.6);
  c.block(milk, x, 1.28, z, 3.42, 0.12, 1.8);
  for (const side of [-1, 1]) {
    c.round(teak, x + side * 1.45, 1.79, z, 0.139, 2.77);
    c.oval(ink, x + side * 1.22, 0.55, z - 0.88, 0.85, 0.85, 0.19);
    c.oval(gold, x + side * 1.22, 0.55, z - 0.99, 0.5, 0.5, 0.07);
  }
  for (let j = -4; j <= 4; j++) {
    c.block(j % 2 ? milk : hue, x + j * 0.413, 3, z, 0.41, 0.14, 2.42, 0, -0.13);
    c.oval(j % 2 ? milk : hue, x + j * 0.413, 2.78, z - 1.19, 0.416, 0.42, 0.18);
    const x1 = x + j * 0.284;
    c.round(wood, x1, 1.66, z, 0.038, 0.73);
    if (i < 2) for (let k = 0; k < 3; k++) c.oval(i ? gold : '#dda366', x1, 1.47 + 0.19 * k, z, 0.23);
    else if (i === 2) c.block('#ae4a32', x1, 1.678, z, 0.19, 0.45, 0.23);
    else if (i === 3) {
      c.round(milk, x1, 1.55, z, 0.27, 0.41);
      c.oval('#bc92dc', x1, 1.78, z, 0.29);
    } else c.oval('#82bbc9', x1, 1.48, z, 0.23, 0.25, 0.87);
  }
  label(root, title, x, 2.66, z - 1.306, 3.52);
}
function market(c: Craft, root: TransformNode) {
  const { x, z, y } = dining;
  c.block(wood, x, y - 0.16, z, 11.45, 0.32, 8.68);
  for (const s of [-1, 1]) {
    for (const j of [-1, 0, 1]) {
      c.round(teak, x + s * 5.34, y / 2, z + j * 4, 0.33, y);
      c.round(jade, x + s * 5.34, y + 0.59, z + j * 4, 0.18, 1.2);
    }
    c.block(teak, x + s * 5.34, y + 1.2, z, 0.18, 0.14, 8.3);
    c.block(milk, x + s * 3.5, y + 1.16, z + 4, 3.7, 0.14, 0.19);
    for (const b of [-1, 1]) {
      const px = x + 2.8 * s,
        pz = z + 2 * b;
      c.round(teak, px, y + 0.53, pz, 0.23, 1.05);
      c.round(milk, px, y + 1.06, pz, 1.95, 0.19);
      c.round(teak, px, y + 1.92, pz, 0.091, 2);
      c.round(b === s ? coral : jade, px, y + 3.04, pz, 3.34, 0.8, 3.34, true);
      for (const t of [-1, 1]) c.round(wood, px + t * 1.28, y + 0.34, pz, 0.68, 0.68);
    }
  }
  c.block(wood, x, y + 1.12, z - 4.04, 10.68, 0.13, 0.15);
  label(root, 'PALENGKE', x - 3.33, 3.82, z + 4.39, 3.82, Math.PI);
  for (let i = 0; i < 4; i++) {
    const px = x + ((i % 2) - 0.5) * 5.3,
      pz = z + (Math.floor(i / 2) - 0.5) * 4.35;
    c.block(wood, px, 0.75, pz, 3.72, 1.24, 1.66);
    for (let j = 0; j < 18; j++)
      c.oval(
        [leaf, gold, '#97cad7', '#bc7252'][i],
        px + (j % 6) * 0.53 - 1.36,
        1.46 + 0.11 * sin(j),
        pz + Math.floor(j / 6) * 0.46 - 0.46,
        0.55,
        0.51,
        i === 2 ? 0.87 : 0.51,
      );
  }
  ['FISH BALLS', 'KWEK-KWEK', 'BARBECUE', 'HALO-HALO'].forEach((n, i) =>
    stall(c, root, 166 + i * 5, -97, i, n),
  );
  c.block(wood, 175, 0.47, -135, 12, 0.73, 5);
  pavilion(c, 175, -135, 0.85, 11, 4, coral);
  for (let i = 0; i < 3; i++) c.block(wood, 175, 0.22 + i * 0.19, -131.22 - i * 0.46, 6, 0.27, 0.47);
  for (const s of [-1, 1]) {
    c.block('#edd6a8', 176 + s * 7, 0.15, -157, 9, 0.09, 5);
    label(root, 'PUWESTO', 176 + s * 7, 1.4, -154, 3.7, Math.PI);
    c.round(teak, 176 + s * 7, 0.75, -154, 0.133, 1.37);
  }
}
function cave(c: Craft, root: TransformNode, x: number, z: number, magic: boolean) {
  const roof = new Craft();
  for (let j = 0; j < 6; j++)
    for (const s of [-1, 1]) {
      const rock = j % 2 ? '#536581' : '#63566a',
        xx = x + s * (4 + 0.24 * sin(j));
      c.oval(rock, xx, 1.88, z + j * 1.94, 3.45, 5.45, 3.74);
      roof.oval(rock, xx - s * 2.27, 5.24, z + j * 1.94, 5.73, 2.97, 4.26);
      if (magic) {
        c.round(j % 2 ? '#69e8d7' : '#ce96ff', xx - s * 1.85, 1, z + j * 1.94, 0.96, 2.44, 1, true);
        c.round('#faf1a7', xx - s * 1.53, 0.73, z + j * 1.94 - 0.45, 0.46, 1.45, 0.46, true);
      }
    }
  const mesh = roof.finish(root, 'Cave ceiling');
  keepPlayerVisible(root.getScene(), [mesh], {
    x,
    z: z + 5,
    halfWidth: 5.68,
    halfDepth: 7,
    bottom: 3.74,
    top: 7,
  });
  c.block(wood, x, 0.56, z + 8, 1.97, 0.95, 1.42);
  c.oval(wood, x, 1, z + 8, 2.13, 0.85, 1.55);
  for (const s of [-1, 1]) c.block(gold, x + s * 0.58, 0.84, z + 8, 0.15, 1.18, 1.57);
  c.block(gold, x, 0.89, z + 7.24, 0.44, 0.45, 0.12);
}
function cascade(c: Craft, x: number, z: number) {
  for (let i = -4; i <= 4; i++) {
    const h = 7 + 2 * cos(i * 1.51);
    c.oval('#667d75', x + i * 1.25, h * 0.5, z, 3.71, h + 1.7, 3.48);
    c.oval(leaf, x + i * 1.25, h + 0.02, z, 3.82, 1.86, 3.74);
    if (Math.abs(i) < 3) {
      c.block(i % 2 ? '#81e2df' : '#b5f2ec', x + i * 0.92, 3.55, z - 1.76, 0.97, 6.94, 0.42, 0, 0.115);
      c.oval(milk, x + i, 0.49, z - 2.26, 1.8, 0.65, 1.31);
    }
  }
  for (let j = 0; j < 12; j++)
    c.oval(lagoon, x + 0.69 * sin(j), 0.251 + j * 0.002, z - 2 - j * 0.79, 3.5, 0.18, 2.44);
}
function forest(c: Craft, root: TransformNode) {
  for (const [index, p] of treehouses.entries()) {
    const { x, z, y } = p;
    const leaves = new Craft();
    c.round(teak, x, y / 2, z, 2.25, y);
    for (let i = 0; i < 7; i++) {
      const a = (i * TAU) / 7;
      c.pole(wood, point(x, z, y * 0.52), point(x + sin(a) * 3.7, z + cos(a) * 3.7, y - 0.35), 0.41);
      leaves.oval(
        i % 2 ? leaf : jade,
        x + sin(a) * 3.62,
        y + 7.16 + 0.48 * cos(i * 3),
        z + cos(a) * 3.62,
        4.61,
        3.48,
        4.35,
      );
    }
    keepPlayerVisible(root.getScene(), [leaves.finish(root, 'Balete crowns')], {
      x,
      z,
      halfWidth: 5.9,
      halfDepth: 5.9,
      bottom: y + 5.1,
      top: y + 9,
    });
    c.round(wood, x, y - 0.22, z, 9.46, 0.41);
    c.round('#edb979', x, y - 0.041, z, 9.47, 0.084);
    const hut = new Craft();
    pavilion(hut, x, z, y, 5.54, 5.9, palette[index]);
    for (const s of [-1, 1]) {
      hut.block(milk, x + 2.48 * s, y + 0.61, z, 0.22, 1.08, 2.32);
      hut.block(teak, x + 2.48 * s, y + 1.1, z, 0.36, 0.19, 2.48);
      hut.blossom(x + 2.48 * s, y + 1.34, z, coral, 0.59);
    }
    keepPlayerVisible(root.getScene(), [hut.finish(root, 'Balete home ' + (index + 1))], {
      x,
      z,
      halfWidth: 3,
      halfDepth: 3.5,
      bottom: y + 2.9,
      top: y + 5,
    });
  }
  c.round('#97ddd8', lake.x, 0.215, lake.z, 18.65, 0.21, 14.6);
  enchantedLakeWater(root,lake.x,lake.z);
  for (let i = 0; i < 32; i++) {
    const a = (i * TAU) / 32;
    if (Math.abs(cos(a)) > 0.36 && cos(a) < 0.91)
      c.oval(
        i % 3 ? '#97bbb0' : '#ddd1a4',
        lake.x + sin(a) * 9,
        0.32,
        lake.z + cos(a) * 7,
        0.61 + 0.28 * cos(i),
        0.46,
        0.81,
      );
  }
  for (const p of stones) c.round('#c3b9a9', p.x, 0.45, p.z, 2.35, 0.23, 2.07);
  // Floating lily clusters are deliberately off the stepping-stone line.
  // Their geometry is part of the existing landscape bake (no extra draws).
  for(const [ox,oz] of [[-4.6,-3.5],[-1.6,-4.6],[3.8,-3.8],[5.6,2.9],[1.4,4.4],[-4.1,3.8]]){
    c.oval('#699e75',lake.x+ox,.43,lake.z+oz,1.35,.08,1.02);
    c.oval('#8cc29a',lake.x+ox-.38,.45,lake.z+oz+.52,.82,.07,.68);
    c.blossom(lake.x+ox-.12,.5,lake.z+oz,'#f6b4df',.56);
  }

  cascade(c, 116, -170);
  cave(c, root, 136, -204, true);
  for (let i = 0; i < 36; i++) {
    const a = i * 2.4,
      x = 116 + cos(a) * (9.4 + (i % 4)),
      z = -185 + sin(a) * (7.4 + (i % 4));
    if (Math.abs(z + 185) < 2) continue;
    c.shrub(x, z, 1.32, palette[i % 5]);
    c.round(milk, x, 0.59, z, 0.28, 1);
    c.oval(i % 2 ? '#b780e0' : coral, x, 1, z, 1.18, 0.68, 1.13);
  }
}
function fishing(c: Craft, root: TransformNode) {
  const { x, z, y } = lighthouse;
  // The stairs terminate beside the lantern. Leave the stairwell open below.

  for (let j = 0; j < 25; j++) {
    const a = (j * TAU) / 25;
    const u = x + sin(a) * 5.73,
      v = z + cos(a) * 5.73;
    c.round(wood, u, y + 0.44, v, 0.129, 1.17);
    c.block(milk, u, y + 1.04, v, 1.48, 0.151, 0.15, a);
    if (cos(a) > -0.74)
      c.block('#d49d68', x + sin(a) * 4.56, y - 0.12, z + cos(a) * 4.56, 1.58, 0.21, 2.12, a);
  }
  for (let i = 0; i < 3; i++) stall(c, root, 158 + i * 5, 133, 4, ['ISDA', 'HIPON', 'PUSIT'][i]);
  for (let j = 0; j < 18; j++) {
    const a = j * 2.4,
      x = 176 + sin(a) * (53 + 2 * sin(3 * a + 1.47)),
      z = 115 + cos(a) * (53 + 2 * sin(3 * a + 1.47));
    if (Math.abs(x - 176) < 18 || Math.abs(z - 115) < 9) continue;
    c.shrub(x, z, 1.64, coral, 0.18);
  }
  const seabed = new Craft();
  seabed.round('#e1c089', reef.x, -9.44, reef.z, 89, 1.15, 68);
  for (let i = 0; i < 110; i++) {
    const a = i * 2.4,
      u = reef.x + sin(a) * (8 + (i % 25)),
      v = reef.z + cos(a) * (7 + (i % 17));
    seabed.oval('#3a858d', u, -8.66, v, 2.82, 1.53, 2.5);
    if (Math.hypot(u - 210, v - 202) < 6.5) continue;
    for (let j = 0; j < 4; j++) {
      const h = 0.45 + 0.92 * (1 + sin(i + j)),
        x = u + cos(j) * 0.67,
        z = v + sin(j) * 0.67;
      seabed.pole(
        [coral, '#c79aeb', gold, '#58b69c'][i % 4],
        point(u, v, -8.41),
        point(x, z, h - 8.15),
        0.34,
      );
      seabed.oval('#ffcc93', x, h - 8.07, z, 0.54, 0.45, 0.48);
    }
  }
  for (let i = 0; i < 14; i++) {
    const x = 202 + i,
      z = 207,
      w = 1 + 2.44 * sin((i * Math.PI) / 13);
    seabed.block(teak, x, -8.41, z, 0.94, 0.32, w * 2);
    for (const s of [-1, 1])
      seabed.block(wood, x, -7.75, z + s * w, 0.88, 1.62 + 0.57 * sin(i * 3), 0.22, 0, s * 0.26);
  }
  seabed.pole(wood, point(210, 207, -8.4), point(214, 208, -2.74), 0.41);
  seabed.block(wood, 207, -7.86, 206, 1.81, 1.08, 1.38);
  seabed.oval(gold, 207, -7.26, 206, 1.89, 0.72, 1.5);
  for (let j = 0; j < 6; j++) seabed.oval(gold, 208 + j * 0.32, -8.11, 205 + sin(j), 0.41, 0.091, 0.41);
  seabed.finish(root, 'Sampaguita reef and sunken paraw');
}
function fighting(c: Craft, root: TransformNode) {
  cave(c, root, -215, 94, false);
  cascade(c, -161, 151);
  c.round(wood, summit.x, summit.y - 0.23, summit.z, 7.8, 0.43);
  c.round('#738573', summit.x, 2.7, summit.z, 9.4, 6.95, 9.4);
  pavilion(c, summit.x, summit.z, summit.y, 5, 5, jade);
  for (const p of targets) {
    c.round(teak, p.x, 1, p.z, 0.25, 1.95);
    for (let i = 0; i < 5; i++)
      c.oval(i % 2 ? milk : coral, p.x, 1.8, p.z - i * 0.081, 1.92 - i * 0.36, 1.92 - i * 0.36, 0.22);
  }
  label(root, 'ARNIS', -163, 3.43, 130, 4.2);
  for (let k = 0; k < 12; k++)
    c.pole(wood, point(-158 + k * 0.2, 124, 0.12), point(-158 + k * 0.2, 124.43, 2.36), 0.113);
  for (let i = 0; i < 28; i++) {
    const a = i * 2.4,
      x = -176 + cos(a) * (38 + (i % 5)),
      z = 115 + sin(a) * (38 + (i % 4));
    if (x > -165 || z > 120) continue;
    for (let j = 0; j < 4; j++) {
      const u = x + sin(j),
        v = z + cos(j),
        h = 5 + sin(j + i) * 2;
      c.round(leaf, u, h / 2, v, 0.32, h);
      for (let n = 1; n < h; n += 1.2) c.round(sage, u, n, v, 0.36, 0.12);
      c.oval(sage, u, h, v, 1.22, 1.86, 1.21, 0, j * 0.23);
    }
  }
  for (let i = 0; i < 16; i++)
    c.shrub(-191 + cos(i * 0.4) * 9, 88 + sin(i * 0.4) * 5, 2.38, i % 2 ? milk : coral);
  c.oval(lagoon, -191, 0.19, 88, 9, 0.24, 6);
  for (const s of [-1, 1]) c.block(teak, -191 + s * 6, 0.63, 88, 1, 0.44, 3.78);
  label(root, 'PALARUAN', -176, 3, 140, 6.72);
  for (const s of [-1, 1]) c.round(teak, -176 + s * 3, 1.6, 140, 0.22, 3);
}

function fiesta(c: Craft, root: TransformNode) {
  const { x, z } = midway;
  stall(c, root, x, z, 0, 'PERYA');
  for (let i = -2; i <= 2; i++) {
    c.round(i % 2 ? coral : jade, x + i * 0.52, 1.58, z, 0.43, 0.55);
    c.round(milk, x + i * 0.52, 1.57, z, 0.44, 0.12);
  }
  const entrance = gateFrame(VILLAGE_CENTERS.find((site) => site.id === 'festival')!);
  for (let k = 0; k < 45; k++) {
    const a = (TAU * k) / 45,
      x = -176 + cos(a) * 40,
      z = -115 + sin(a) * 40;
    c.block(k % 2 ? '#edb36b' : '#ffda98', x, 0.149, z, 5.46, 0.049, 3.26, -a + Math.PI / 2);
    if (k % 3 === 1 && !onGateApproach(entrance, x, z)) {
      c.round(teak, x, 2.47, z, 0.19, 4.78);
      c.oval(palette[k % 5], x, 4.91, z, 1.15, 1.65, 1.15);
      c.round(gold, x, 5.7, z, 0.46, 0.16);
    }
  }
  for (const s of [-1, 1]) {
    c.round(wood, fireworks.x + s * 5, 2.11, fireworks.z, 0.34, 4.1);
    for (let i = 0; i < 9; i++)
      c.blossom(fireworks.x + s * 5, i * 0.47 + 0.44, fireworks.z - 0.14, palette[i % 5], 0.55);
  }
  c.block(wood, fireworks.x, 4.16, fireworks.z, 10.77, 0.73, 0.36);
  label(root, 'ISLA FAMILIA', fireworks.x, 4.16, fireworks.z - 0.19, 5.3);
}
function home(c: Craft, root: TransformNode) {
  // Match the avenue to the depot instead of leaving the arrival on grass.
  for (let j = 0; j < 9; j++)
    c.block(j % 2 ? '#ead0a7' : '#efdbb7', 5.88 + j * 1.07, 0.153, 74, 1.058, 0.068, 3.3);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = side * (6.88 + 0.58 * sin(i * 0.81)),
        z = 14 + i * 4.32;
      c.shrub(x, z, 1.35 + 0.21 * sin(i), [gold, coral, milk][i % 3]);
    }
    for (let j = 0; j < 6; j++) c.shrub(23 * side, -101 + j * 5, 1.67, coral);
    for (const z of [-100, -92, -84]) {
      c.round(teak, 21.5 * side, 1.18, z, 0.17, 2.48);
      c.oval('#ffd080', 21.5 * side, 2.59, z, 0.68, 0.9, 0.68);
      c.round(jade, 21.5 * side, 3.12, z, 1.1, 0.45, 1.1, true);
    }
    for (let j = 0; j <= 13; j++) {
      const x = side * (6.24 + j * 0.87),
        z = 49.2,
        h = 5.79 - 0.98 * sin((j * Math.PI) / 13);
      c.pole(
        teak,
        point(x, z, h),
        point(x + side * 0.87, z, 5.79 - 0.98 * sin(((j + 1) * Math.PI) / 13)),
        0.042,
      );
      c.oval(palette[j % 5], x, h - 0.31, z, 0.45, 0.66, 0.44);
      c.round(gold, x, h - 0.69, z, 0.15, 0.14);
    }
    c.round(wood, side * 18.44, 2.91, 49.2, 0.24, 5.85);
  }
}
const builders = { bayanihan: home, farm, fishing, market, forest, festival: fiesta, fighting };
const districts: Record<string, StopId> = {
  Beacon: 'fishing',
  Canopy: 'forest',
  Palengke: 'market',
  Ridge: 'fighting',
  Balance: 'fighting',
};
export function createDistricts(scene: Scene) {
  const built = new Map<StopId, TransformNode>();
  return (p: Waypoint) => {
    for (const site of VILLAGE_CENTERS) {
      const r = distance(p, site),
        range = site.id === 'bayanihan' || site.id === 'festival' ? 135 : 96;
      let root = built.get(site.id);
      if (!root && r < range) {
        root = new TransformNode(site.id + ' expansion', scene);
        const c = new Craft();
        builders[site.id](c, root);
        dressGate(root, site);
        for (const route of routes) if (districts[route.name] === site.id) walkway(c, route);
        c.finish(root, site.id + ' landscapes and trails');
        built.set(site.id, root);
      }
      if (root && root.isEnabled() !== r < range + 12) root.setEnabled(r < range + 12);
    }
  };
}
