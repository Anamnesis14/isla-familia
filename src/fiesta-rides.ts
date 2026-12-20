import { Mesh, Scene, TransformNode, Vector3 } from '@babylonjs/core';
import { Craft, teak, wood, gold, coral, milk, jade, indigo, label } from './village-craft';
import { point, TAU, type Waypoint } from './expansion-layout';

export type Ride = {
  name: string;
  orbit: boolean;
  gate: Waypoint;
  step: (t: number, dt: number, axis: Vector3) => { seat: Vector3; yaw: number };
};
const rides = new WeakMap<Scene, Ride[]>();
export const festivalRides = (scene: Scene) => rides.get(scene) ?? [];
export const animatedParts = new WeakSet<Mesh>();
const sin = Math.sin,
  cos = Math.cos;
export const trackPoint = (a: number) =>
  point(10.82 * sin(a), 9.42 * cos(a), 3.46 + 1.65 * sin(a * 2) + 0.76 * cos(a * 3));
export function rigRide(
  group: TransformNode,
  index: number,
  name: string,
  x: number,
  z: number,
  r: number,
  first: number,
) {
  const scene = group.getScene();
  const pieces = scene.meshes.slice(first).filter((m): m is Mesh => m instanceof Mesh);
  const pivot = (px: number, py: number, pz: number) => {
    const root = new TransformNode(name + ' motion', scene);
    root.position.set(px, py, pz);
    root.parent = group;
    return root;
  };
  const attach = (node: TransformNode, part: Mesh) => {
    part.setParent(node);
    animatedParts.add(part);
  };
  const gate = point(x, z - r - 3);
  label(group, name, gate.x, 2.89, gate.z - 2.18, 4.6);
  const render = (t: number, dt: number, axis: Vector3) => ({ seat: Vector3.Zero(), yaw: 0 });
  let step: typeof render;
  if (index === 0) {
    const wheel = pivot(x, 13, z);
    const cars: TransformNode[] = [];
    for (const m of pieces) {
      if (m.name.endsWith('passenger cabin')) {
        const node = pivot(m.position.x, m.position.y + 0.89, z);
        cars.push(node);
        attach(node, m);
        m.scaling.y = 0.53;
        m.position.y = -0.86;
      } else if (m.name.endsWith('cabin canopy')) {
        const node = cars.at(-1)!;
        attach(node, m);
        m.position.y = 1.43;
        const bars = new Craft();
        for (const side of [-1, 1]) bars.round(teak, side * 0.98, 0.35, 0, 0.11, 2.12);
        animatedParts.add(bars.finish(node, 'cabin rails'));
      } else if (!m.name.endsWith('A frame')) attach(wheel, m);
    }
    step = (t) => {
      const a = (t * TAU) / 28;
      wheel.rotation.z = -a;
      cars.forEach((car, k) =>
        car.position.set(x + sin(a + (k * TAU) / 8) * 9.3, 13 + cos(a + (k * TAU) / 8) * 9.3, z),
      );
      return { seat: cars[4].position.add(new Vector3(0, 0.59, 0)), yaw: Math.PI };
    };
  } else if (index === 2) {
    const boat = pivot(x, 12.5, z);
    for (const m of pieces) if (!m.name.endsWith('support')) attach(boat, m);
    step = (t) => {
      const a = 0.8 * sin(t * 1.15);
      boat.rotation.z = a;
      return {
        seat: new Vector3(x + 3.4 * cos(a) + 5.62 * sin(a), 12.5 + 3.4 * sin(a) - 5.62 * cos(a), z + 0.35),
        yaw: Math.PI,
      };
    };
  } else if (index === 4) {
    const cars: TransformNode[] = [];
    for (const m of pieces) {
      if (m.name.endsWith('colorful body')) {
        const node = pivot(m.position.x, 0, m.position.z);
        cars.push(node);
        attach(node, m);
        const tire = new Craft();
        tire.oval(teak, 0, 0.94, 0, 4.16, 0.57, 4.79);
        for (const s of [-1, 1]) tire.oval(milk, s * 1.04, 1.35, 2.1, 0.44, 0.36, 0.15);
        animatedParts.add(tire.finish(node, 'rubber bumper'));
      } else if (m.name.endsWith('cushioned seat')) {
        attach(cars.at(-1)!, m);
        m.position.z = -0.76;
      }
    }
    step = (t, dt, axis) => {
      for (let i = 1; i < 6; i++) {
        const car = cars[i];
        car.position.set(
          x + ((i % 3) - 1) * 6.7 + 1.45 * sin(t + i),
          0,
          z + (i < 3 ? -4 : 4) + 1.6 * cos(t * 1.35 + i),
        );
        car.rotation.y = t + i;
      }
      const car = cars[0],
        p = car.position;
      if (axis.lengthSquared() > 0.01) car.rotation.y = Math.atan2(axis.x, axis.z);
      p.addInPlace(axis.scale(dt * 8));
      for (const other of cars.slice(1)) {
        const offset = p.subtract(other.position);
        if (offset.length() < 4.4) p.copyFrom(other.position.add(offset.normalize().scale(4.4)));
      }
      p.x = Math.max(x - 9, Math.min(x + 9, p.x));
      p.z = Math.max(z - 7, Math.min(z + 7, p.z));
      return { seat: p.add(new Vector3(0, 2.54, 0)), yaw: car.rotation.y };
    };
  } else if (index === 5) {
    const rails = new Craft(),
      train: Mesh[] = [];
    for (let j = 0; j < 80; j++) {
      const a = (j * TAU) / 80,
        p = trackPoint(a),
        q = trackPoint(a + TAU / 80);
      for (const s of [-1, 1])
        rails.pole(
          coral,
          point(p.x + sin(a) * s, p.z + cos(a) * s, p.y),
          point(q.x + sin(a + TAU / 80) * s, q.z + cos(a + TAU / 80) * s, q.y),
          0.24,
        );
      rails.block(teak, p.x, p.y - 0.14, p.z, 2.59, 0.168, 0.24, a - Math.PI / 2);
      if (j % 4 === 0) rails.round(wood, p.x, p.y / 2, p.z, 0.44, p.y);
    }
    const railMesh = rails.finish(group, 'festival elevated coaster rails');
    railMesh.position.set(x, 0, z);
    for (const col of [coral, indigo, gold]) {
      const cart = new Craft();
      cart.block(col, 0, 0.47, 0, 2.48, 0.65, 2.78);
      for (const s of [-1, 1]) cart.block(col, s * 1.16, 0.95, 0, 0.21, 0.87, 2.77);
      cart.block(teak, 0, 1.26, -1.11, 2.19, 1.1, 0.27);
      cart.block(milk, 0, 1.33, 0.83, 2.26, 0.19, 0.19);
      const node = cart.finish(group, 'festival coaster car');
      train.push(node);
      animatedParts.add(node);
    }
    step = (t) => {
      const a = t * 0.78 - 0.13 * sin(t * 1.56);
      train.forEach((car, i) => {
        const u = a - i * 0.32,
          p = trackPoint(u),
          q = trackPoint(u + 0.012);
        car.position.set(x + p.x, p.y, z + p.z);
        car.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
        car.rotation.x = -Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z));
      });
      return { seat: train[0].position.add(new Vector3(0, 1.84, 0)), yaw: train[0].rotation.y };
    };
  } else {
    const spinner = pivot(x, 0, z);
    const radius = index === 1 ? 7.1 : index === 3 ? 5.5 : 7.5;
    for (const m of pieces) {
      if (!/pony|riding pole|teacup|swing chairs (suspension|passenger|backrest)/.test(m.name)) continue;
      if (index === 1 && m.name.endsWith('riding pole')) m.position.x -= 0.57 * Math.cos(m.rotation.y);
      attach(spinner, m);
    }
    // Group the rotating carousel horses by paint, maintaining their local pivot.
    if (index === 1) {
      spinner.position.setAll(0);
      spinner.computeWorldMatrix(true);
      const byPaint = new Map<number, Mesh[]>();
      for (const m of spinner.getChildMeshes() as Mesh[]) {
        const id = m.material!.uniqueId;
        if (!byPaint.has(id)) byPaint.set(id, []);
        byPaint.get(id)!.push(m);
        m.computeWorldMatrix(true);
      }
      for (const list of byPaint.values()) {
        const batch = Mesh.MergeMeshes(list, true, true);
        if (!batch) continue;
        batch.parent = spinner;
        batch.isPickable = false;
        animatedParts.add(batch);
      }
      spinner.position.set(x, 0, z);
    }
    step = (t) => {
      const a = t * (index === 1 ? 0.46 : index === 3 ? 1.15 : 0.82);
      spinner.rotation.y = a;
      const offset = index === 3 ? 0.84 : index === 1 ? 0 : 0.15;
      return {
        seat: new Vector3(
          x + sin(a) * radius + cos(a) * offset,
          index === 1 ? 3.61 : index === 3 ? 2.55 : 7.62,
          z + cos(a) * radius - sin(a) * offset,
        ),
        yaw: a + Math.PI / 2,
      };
    };
  }
  step(0, 0, Vector3.Zero());
  const list = festivalRides(scene);
  list.push({ name, gate, step, orbit: index === 1 || index === 3 || index === 6 });
  rides.set(scene, list);
}
