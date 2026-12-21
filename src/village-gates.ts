import type { TransformNode } from '@babylonjs/core';
import { gateFrame, point, TAU } from './expansion-layout';
import { Craft, jade, teak, wood, leaf, sage, gold, coral, lagoon, milk, indigo } from './village-craft';
import { keepPlayerVisible } from './clear-view';
import type { StopId } from './travel-routes';

type Village = { id: StopId; x: number; z: number };

/** Crown the existing timber frames. Nothing projects into the 8m avenue
 * below the letter boards. All pieces share one buffer per streamed gate. */
export function dressGate(root: TransformNode, village: Village) {
  const { id } = village;
  if (id === 'bayanihan') return; // Its imported gateway has its own carved arch and stars.
  const frame = gateFrame(village);
  const c = new Craft();
  const { sin, cos } = Math;
  const beam = (color: string, x: number, y: number, u: number, v: number, d: number, z = 0) =>
    c.pole(color, point(x, z, y), point(u, z, v), d);
  const sides = [-1, 1];
  const post = id === 'farm' ? 5.8 : 5.7;
  const band = {
    farm: leaf,
    forest: '#684d61',
    fishing: lagoon,
    market: gold,
    fighting: coral,
    festival: gold,
  }[id];
  for (const s of sides) {
    const x = post * s;
    for (const h of [0.54, 1.14, 4.92]) {
      c.round(band, x, h, 0, 1.57, 0.23);
      c.round(milk, x, h + 0.17, 0, 1.52, 0.075);
    }
    // Hang the lanterns outboard so both sides can read the full name.
    const u = s * 6.92;
    beam(teak, x, 5, s * 7.22, 5, 0.16);
    beam(teak, u, 5, u, 4.38, 0.081);
    c.oval(id === 'forest' ? '#e6acff' : gold, u, 3.93, 0, 0.72, 1.07, 0.72);
    for (const y of [3.43, 4.43]) c.round(teak, u, y, 0, 0.45, 0.14);
    beam(band, u, 3.39, u, 2.93, 0.13);
  }
  if (id === 'farm') {
    // Two bowed rice panicles over the lintel, with a rising harvest sun.
    c.oval('#fd9640', 0, 7.44, 0, 2.45, 1.76, 0.43);
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.38;
      beam(gold, 1.4 * sin(a), 7.35 + cos(a), 1.92 * sin(a), 7.35 + 1.58 * cos(a), 0.16);
    }
    for (const s of sides) {
      for (let i = 0; i < 9; i++) {
        const x = (6.08 - i * 0.49) * s,
          y = 6.91 + 0.94 * sin(i * 0.33);
        beam(leaf, x, y, x - s * 0.49, 6.91 + 0.94 * sin((i + 1) * 0.33), 0.15);
        c.oval(i % 2 ? '#eca83d' : gold, x, y + 0.33, 0, 0.32, 0.86, 0.31, 0, -0.72 * s);
      }
    }
  } else if (id === 'fishing') {
    // A striped outrigger and its triangular sail, framed by waves.
    for (const s of sides) {
      for (let i = 0; i < 9; i++) {
        const x = i * 0.72;
        const h = (t: number) => 7.1 + 0.24 * sin(t * 1.22);
        beam(lagoon, s * x, h(i), s * (x + 0.72), h(i + 1), 0.35);
        beam(milk, s * x, h(i) + 0.2, s * (x + 0.72), h(i + 1) + 0.2, 0.13);
      }
      beam(indigo, s * 1.56, 7.38, s * 2.52, 7.92, 0.4);
    }
    c.block(indigo, 0, 7.41, 0, 3.32, 0.4, 0.42);
    beam(teak, -0.55, 7.54, -0.55, 10.12, 0.145);
    for (let i = 0; i < 10; i++) {
      const w = 2.05 - i * 0.2;
      c.block(i % 4 < 2 ? milk : coral, -0.52 + w / 2, 7.86 + i * 0.219, 0, w, 0.22, 0.21);
    }
  } else if (id === 'forest') {
    // Twin balete trunks meet above the sign. Flowering vines grow outwards.
    c.oval(jade, 0, 7.64, 0, 2.2, 1.56, 1.5);
    for (const face of sides) {
      for (let i = 0; i < 5; i++) {
        const angle = (i * TAU) / 5;
        c.oval(
          '#edabff',
          0.48 * sin(angle),
          7.75 + 0.48 * cos(angle),
          face * 0.88,
          0.46,
          0.82,
          0.38,
          0,
          -angle,
        );
      }
      c.oval(gold, 0, 7.75, face * 1.05, 0.55);
    }
    for (const s of sides) {
      c.round(wood, s * post, 2.6, 0, 1.42, 5.2);
      for (let i = 0; i < 7; i++) {
        const x = s * (5.69 - 0.82 * i),
          y = 6.98 + 1.26 * sin(i * 0.41);
        beam(teak, x, y, x - 0.82 * s, 6.98 + 1.26 * sin((i + 1) * 0.41), 0.45);
        c.oval(i % 2 ? jade : leaf, x, y + 0.49, 0, 2.35, 1.55, 1.66, 0, s * 0.25);
        for (const face of sides) {
          c.oval(i % 2 ? '#c08ddd' : '#ffbed7', x, y + 0.17, face * 0.74, 0.42, 0.43, 0.41);
          c.oval(sage, x + 0.33, y + 0.31, face * 0.69, 0.71, 0.34, 0.39, 0, 0.63);
        }
      }
      for (const face of sides) {
        const x = s * post;
        c.pole(wood, point(x + s * 1.23, face * 0.96, 0.15), point(x, face * 0.49, 2.5), 0.51);
        c.pole(teak, point(x, face * 0.49, 1.17), point(x - s * 0.24, face * 0.56, 5.2), 0.44);
        for (let i = 0; i < 4; i++)
          c.oval(
            i % 2 ? leaf : sage,
            x + s * (0.52 - i * 0.27),
            1.5 + i * 0.87,
            face * 0.81,
            1.34,
            0.54,
            0.39,
            0,
            s * (i % 2 ? -0.76 : 0.76),
          );
      }
    }
  } else if (id === 'festival') {
    // A five-point parol and two ribbons of hand-painted pennants.
    const star = (i: number) => {
      const r = i % 2 ? 0.73 : 1.58;
      return point(sin((i * TAU) / 10) * r, 0, 8.23 + cos((i * TAU) / 10) * r);
    };
    for (let i = 0; i < 10; i++) {
      c.pole(gold, star(i), star(i + 1), 0.22);
      if (!(i % 2)) c.pole(coral, point(0, 0, 8.23), star(i), 0.23);
    }
    c.oval(gold, 0, 8.23, 0, 1.08);
    for (const s of sides) {
      beam(jade, s * 6.18, 6.71, s * 6.18, 8.6, 0.23);
      c.oval(gold, s * 6.18, 8.67, 0, 0.45);
      const strand = (i: number) => point(s * (1 + i * 0.74), 0, 8.46 - 0.67 * sin((i * Math.PI) / 7));
      for (let i = 0; i < 7; i++) {
        c.pole(teak, strand(i), strand(i + 1), 0.095);
        const a = strand(i + 0.5);
        c.block([gold, jade, coral, lagoon][i % 4], a.x, a.y - 0.38, 0, 0.51, 0.51, 0.21, 0, 0, Math.PI / 4);
      }
    }
  } else if (id === 'fighting') {
    // Swept wooden eaves with bound rattan sticks above the training court.
    for (const s of sides) {
      beam(wood, -s * 1.96, 6.91, s * 2.33, 9.15, 0.27, s * 0.16);
      beam(coral, s * 1.63, 8.79, s * 2.33, 9.15, 0.31, s * 0.16);
      beam(indigo, 0, 7.12, s * 5.46, 7.12, 0.52);
      beam(indigo, s * 5.27, 7.12, s * 7.27, 7.94, 0.51);
      beam(gold, s * 5.35, 6.89, s * 7.27, 7.68, 0.18);
      c.oval(gold, s * 7.26, 7.97, 0, 0.52);
    }
    c.oval(coral, 0, 8.02, 0, 1.49, 1.49, 0.78);
    for (const face of sides) c.oval(gold, 0, 8.02, face * 0.36, 0.78, 0.78, 0.21);
  }
  const mesh = c.finish(root, id + ' gate carving');
  mesh.position.set(frame.x, 0, frame.z);
  mesh.rotation.y = frame.yaw;
  keepPlayerVisible(root.getScene(), [mesh], {
    ...frame,
    angle: frame.yaw,
    halfWidth: 6.5,
    halfDepth: 0.7,
    bottom: 6.65,
    top: 10.22,
  });
}
