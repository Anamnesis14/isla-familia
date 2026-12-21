import { ArcRotateCamera, Mesh, Scene, TransformNode, Vector3 } from '@babylonjs/core';
import { Craft, wood, teak, gold, jade, indigo, coral, milk, leaf, label, person } from './village-craft';
import { MARKET_PRODUCTS, shopkeeper } from './market-vendors';

// One occupied cutaway interior at a time. Use a short view distance to
// isolate it from the world below, retaining the exterior station coordinates.
export function enterRoom(scene: Scene, camera: ArcRotateCamera, player: Mesh, id: number) {
  const dojo = id === 20,
    origin = player.position.clone();
  const root = new TransformNode('Occupied interior', scene);
  const c = new Craft(),
    color = [jade, indigo, coral, leaf, '#af6a76'][id % 5];
  const old = { alpha: camera.alpha, beta: camera.beta, radius: camera.radius, maxZ: camera.maxZ };
  for (let i = 0; i < 19; i++)
    c.block(i % 2 ? '#ce905e' : '#e1ac79', 0, -0.103, i * 0.53 - 4.78, 12, 0.201, 0.528);
  c.block(milk, 0, 3.21, -4.87, 12, 6.58, 0.27);
  for (const side of [-1, 1]) {
    c.block(milk, side * 6, 2.5, -0.2, 0.21, 5.11, 9.77);
    for (const z of [-4.6, 0, 4.6]) c.round(teak, side * 5.85, 2.75, z, 0.31, 5.5);
    for (const h of [0.47, 4.83]) c.block(color, side * 5.84, h, -0.19, 0.21, 0.33, 9.74);
    c.block('#a6d9df', side * 4, 3.34, -4.68, 2.77, 2.42, 0.15);
    for (const u of [-1.27, 0, 1.27]) c.block(wood, side * 4 + u, 3.34, -4.53, 0.13, 2.55, 0.13);
    for (const h of [2.13, 3.34, 4.56]) c.block(wood, side * 4, h, -4.47, 2.82, 0.12, 0.12);
    c.oval(gold, side * 2.69, 4.37, -3.51, 0.81, 1.13, 0.81);
    c.round(teak, side * 2.69, 5.25, -3.51, 0.063, 0.72);
  }
  c.block(color, 0, 0.036, 0.88, 7.63, 0.06, 5.32);
  for (const z of [-1.48, 3.22]) c.block(gold, 0, 0.081, z, 7.64, 0.045, 0.11);
  if (dojo) {
    for (const s of [-1, 1]) {
      c.block(wood, s * 4.7, 1, -2.4, 0.56, 1.8, 3);
      for (let i = 0; i < 6; i++)
        c.block(i % 2 ? gold : teak, s * 4.7, 1.55, -3.66 + i * 0.49, 0.101, 2.92, 0.1, 0, 0, 0.21 * s);
      c.round(wood, s * 3.12, 1.39, -3.41, 0.73, 2.8);
      for (const h of [0.94, 1.72, 2.33]) c.block(teak, s * 3.12, h, -3.33, 2.13, 0.17, 0.18);
    }
  } else {
    c.block(wood, 0, 0.69, -1.98, 7, 1.34, 1.25);
    c.block(teak, 0, 1.39, -1.98, 7.25, 0.19, 1.42);
    c.block(color, 0, 0.8, -1.33, 6.58, 0.82, 0.09);
    for (const side of [-1, 1])
      for (let shelf = 0; shelf < 3; shelf++) {
        const y = 0.48 + shelf * 1.16;
        c.block(teak, side * 5.11, y, 0, 1.36, 0.18, 7.47);
        for (let k = 0; k < 6; k++) {
          const x = side * 5.06,
            z = k * 1.21 - 3;
          const hue = [gold, jade, coral, indigo, milk][(k + id + shelf) % 5];
          switch (id % 10) {
            case 0:
              c.round(wood, x, y + 0.29, z, 0.56, 0.42);
              c.blossom(x, y + 0.72, z, hue, 0.58);
              break;
            case 1:
              c.oval(lagoonColor, x, y + 0.44, z, 0.42, 0.61, 0.94);
              c.oval(teak, x, y + 0.42, z - 0.49, 0.22, 0.41, 0.34);
              break;
            case 2:
              c.oval(hue, x, y + 0.55, z, 0.4, 0.96, 0.96);
              c.oval(gold, x - side * 0.18, y + 0.55, z, 0.26, 0.49, 0.49);
              break;
            case 3:
              c.round(hue, x, y + 0.52, z, 0.78, 0.69);
              c.round(gold, x, y + 0.92, z, 0.72, 0.1);
              break;
            case 4:
              c.oval(gold, x, y + 0.27, z, 0.88, 0.33, 0.72);
              c.oval(milk, x, y + 0.457, z, 0.33, 0.12, 0.31);
              break;
            case 5:
              c.round(hue, x, y + 0.25, z, 0.76, 0.34);
              c.round(milk, x, y + 0.45, z, 0.87, 0.14);
              break;
            case 6:
              c.round(hue, x, y + 0.44, z, 0.48, 0.74);
              c.round(teak, x, y + 0.88, z, 0.29, 0.18);
              break;
            case 7:
              for (let j = 0; j < 3; j++)
                c.block(j % 2 ? milk : hue, x, y + 0.22 + j * 0.21, z, 0.96, 0.19, 0.83);
              break;
            case 8:
              c.round(wood, x, y + 0.32, z, 0.5, 0.44);
              c.oval(wood, x, y + 0.75, z, 0.56);
              break;
            default:
              c.block(milk, x, y + 0.48, z, 0.21, 0.77, 0.88);
              c.block(color, x - 0.06 * side, y + 0.51, z, 0.21, 0.59, 0.68);
          }
        }
      }
    const vendor = person(scene, root, shopkeeper(id), id, id === 4 || id === 18);
    vendor.actor.position.set(0, 0.04, -3.31);
    vendor.actor.rotation.y = Math.PI;
  }
  c.finish(root, dojo ? 'Arnis training hall' : 'Local shop interior');
  label(root, dojo ? 'SILID ARNIS' : MARKET_PRODUCTS[id % 10].name, 0, 3.96, -4.49, 5, Math.PI);
  root.position.set(origin.x, 122, origin.z);
  player.position.set(origin.x, 123.1, origin.z + 2.4);
  player.rotation.y = Math.PI;
  Object.assign(camera, { maxZ: 32, alpha: Math.PI / 2, radius: 7.85, beta: 1.04 });
  return {
    constrain() {
      const p = player.position;
      p.x = origin.x + Math.min(3.87, Math.max(-3.87, p.x - origin.x));
      p.z = origin.z + Math.min(3.6, Math.max(dojo ? -2 : -0.73, p.z - origin.z));
      p.y = 123.1;
      camera.maxZ = 32;
      camera.radius = Math.min(10, camera.radius);
      camera.alpha = Math.max(0.85, Math.min(2.3, camera.alpha));
    },
    leave() {
      const texture = root
        .getChildMeshes()
        .find((m) => m.name === (dojo ? 'SILID ARNIS' : MARKET_PRODUCTS[id % 10].name))?.material;
      root.dispose();
      texture?.dispose(false, true);
      Object.assign(camera, old);
      player.position.copyFrom(origin);
    },
  };
}
const lagoonColor = '#70bfcc';
