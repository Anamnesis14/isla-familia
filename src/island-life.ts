import {
  Quaternion,
  Color3,
  Mesh,
  MeshBuilder,
  PBRMaterial,
  Scene,
  SceneLoader,
  TransformNode,
  Vector3,
} from '@babylonjs/core';
import { Craft, coral, gold, ink, indigo, jade, milk, wood, person } from './village-craft';
import { distance, guideHomes, point, reef, TAU, fireworks, type Point } from './expansion-layout';
import { STOPS } from './travel-routes';

type Offer = (title: string, caption: string, perform: () => void, priority?: number) => void;
const { sin, cos } = Math;
// Small animals have separate foot pivots, snouts, ears and bill profiles.
function smallAnimal(actor: TransformNode, species: string) {
  const c = new Craft(),
    rabbit = species === 'Rabbit',
    goat = species === 'Goat',
    bird = !rabbit && !goat;
  const fur = goat ? '#ce966b' : species === 'Duck' ? '#ffd463' : '#fff1cd';
  c.oval(fur, 0, 0.54, 0, 0.73, 0.75, 1.04);
  c.oval(fur, 0, 0.91, -0.39, 0.73, 0.71, 0.67);
  if (species === 'Chicken')
    for (let i = 0; i < 3; i++) c.oval(coral, 0, 1.24, -0.64 + i * 0.17, 0.19, 0.28, 0.24);
  if (bird) c.oval('#f58e26', 0, 0.83, -0.76, 0.36, 0.129, 0.35);
  else {
    c.oval(milk, 0, 0.8, -0.63, 0.49, 0.29, 0.26);
    c.oval('#aa6461', 0, 0.85, -0.75, 0.135, 0.089, 0.073);
  }
  c.oval(milk, 0, 0.76, 0.41, 0.38, 0.37, 0.45);
  const feet: Mesh[] = [];
  for (const side of [-1, 1]) {
    if (bird) c.oval(species === 'Duck' ? '#d89b29' : '#eacdb5', side * 0.34, 0.59, 0, 0.23, 0.48, 0.74);
    else {
      c.oval(fur, side * 0.19, 1.28, -0.38, 0.213, rabbit ? 0.92 : 0.41, 0.169, 0, -side * 0.32);
      c.oval('#eba599', side * 0.19, 1.31, -0.463, 0.113, rabbit ? 0.61 : 0.24, 0.063, 0, -side * 0.32);
      if (goat) c.round(wood, side * 0.11, 1.42, -0.28, 0.168, 0.46, 0.168, true);
    }
    c.oval(ink, side * 0.164, 0.978, -0.694, 0.097, 0.123, 0.062);
    c.oval(milk, side * 0.169, 0.999, -0.722, 0.031);
    for (const end of bird ? [0] : [-1, 1]) {
      const f = new Craft();
      f.oval(bird ? gold : fur, 0, -0.16, 0, 0.15, 0.46, 0.149);
      f.oval(bird ? gold : goat ? ink : milk, 0, -0.37, -0.07, 0.207, 0.128, 0.32);
      const mesh = f.finish(actor, 'little paw');
      mesh.position.set(side * 0.195, 0.444, end * 0.295);
      feet.push(mesh);
    }
  }
  const body = c.finish(actor, species);
  return (step: number, eating: boolean) => {
    feet.forEach((f, i) => (f.rotation.x = (i === 0 || i === 3 ? 1 : -1) * step));
    body.rotation.x = eating ? -0.39 + 0.11 * sin(step * 6) : -0.043 * Math.abs(step);
  };
}
function animal(scene: Scene, kind: string, x: number, z: number, r: number, index: number) {
  const root = new TransformNode('Island animal ' + kind, scene);
  const species =
    kind === 'Carabao' ? 'Bull' : kind === 'Unicorn' ? 'Horse_White' : kind === 'Deer' ? 'Deer' : '';
  let happy = 0,
    phase = index,
    ready = !species,
    action = '',
    step = species ? null : smallAnimal(root, kind);
  const f = new Craft();
  f.oval(coral, -0.113, 0.11, 0, 0.29, 0.29, 0.19);
  f.oval(coral, 0.113, 0.11, 0, 0.29, 0.29, 0.19);
  f.block(coral, 0, -0.019, 0, 0.31, 0.31, 0.16, 0, 0, 0.785);
  const heart = f.finish(root, 'Feed reaction', true);
  heart.billboardMode = Mesh.BILLBOARDMODE_ALL;
  heart.isVisible = false;
  const meal = new Craft();
  for (let j = 0; j < 7; j++)
    meal.oval(j % 2 ? gold : jade, 0.33 * sin(j), 0.09, -0.96 + 0.21 * cos(j), 0.123);
  const food = meal.finish(root, 'Grain and leaves');
  food.isVisible = false;
  let animate = (_clip: string) => {};
  if (species)
    void SceneLoader.ImportMeshAsync('', '/models/', species + '.glb', scene)
      .then((model) => {
        model.animationGroups.forEach((g) => g.stop());
        const body = model.meshes[0],
          bounds = body.getHierarchyBoundingVectors();
        const scale =
          (kind === 'Unicorn' ? 2.66 : kind === 'Deer' ? 1.94 : 2.1) / (bounds.max.y - bounds.min.y);
        body.scaling.scaleInPlace(scale);
        body.position.y = -bounds.min.y * scale;
        body.parent = root;
        body.rotationQuaternion?.multiplyInPlace(Quaternion.RotationYawPitchRoll(Math.PI, 0, 0));
        model.meshes.forEach((m) => {
          m.isPickable = false;
          m.checkCollisions = false;
          if (m.material instanceof PBRMaterial) {
            if (kind === 'Carabao' && m.material.name.startsWith('Main'))
              m.material.albedoColor = new Color3(0.145, 0.157, 0.2);
            if (kind === 'Unicorn' && m.material.name === 'Hair')
              m.material.albedoColor = new Color3(0.36, 0.23, 0.79);
          }
        });
        if (kind === 'Unicorn') {
          const head = model.transformNodes.find((n) => n.name === 'Head');
          if (head) {
            head.computeWorldMatrix(true);
            const horn = new Craft();
            horn.round(gold, 0, 0.34, 0, 0.224, 0.8, 0.224, true);
            const mesh = horn.finish(root, 'unicorn spiral horn');
            const pos = Vector3.TransformCoordinates(
              head.getAbsolutePosition(),
              root.computeWorldMatrix(true).clone().invert(),
            );
            mesh.position.set(pos.x, pos.y + 0.25, pos.z - 0.25);
            mesh.computeWorldMatrix(true);
            mesh.setParent(head);
          }
        }
        animate = (clip: string) => {
          if (clip === action) return;
          action = clip;
          for (const g of model.animationGroups)
            if (g.name.endsWith('|' + clip)) g.start(true);
            else g.stop();
        };
        ready = true;
      })
      .catch(() => {
        step = smallAnimal(root, 'Goat');
        ready = true;
        console.warn('Animal fallback', kind);
      });
  return {
    root,
    update: (p: Point, dt: number, offer: Offer) => {
      // Keep the living farm visible from its bridge and entrance, not only at feeding range.
      if (Math.hypot(p.x - x, p.z - z) > 86) {
        root.setEnabled(false);
        animate('off');
        return;
      }
      root.setEnabled(true);
      happy = Math.max(happy - dt, 0);
      const near = distance(p, root.position) < 3.65;
      const pace = near || happy > 0 ? 0 : 0.31 + 0.09 * cos(phase * 4);
      phase += dt * pace;
      // Two slower rhythms give each animal a gently wandering, non-repeating path.
      // Their local ranges stay within the Farm meadow and away from island cliffs.
      const u = sin(phase),
        v = cos(phase),
        roam = 0.8 + 0.16 * cos(phase * 0.37 + index);
      root.position.set(
        x + r * (roam * u + 0.16 * sin(phase * 0.19 + index)),
        0.151 + (happy > 1.5 ? 0.25 * sin(((2.25 - happy) * Math.PI) / 0.75) : 0),
        z + r * (0.53 * roam * v + 0.13 * cos(phase * 0.23 + index)),
      );
      root.rotation.y = near
        ? Math.atan2(root.position.x - p.x, root.position.z - p.z)
        : Math.atan2(-v, u * 0.53);
      step?.(sin(phase * 18 + happy * 6) * (pace ? 0.44 : 0.1), happy > 0);
      animate(happy > 0 ? 'Eating' : near ? 'Idle' : 'Walk');
      heart.isVisible = happy > 0;
      food.isVisible = happy > 0;
      heart.position.y = (species ? 2.72 : 1.93) + 0.22 * sin(happy * 5);
      if (near && ready && happy <= 0)
        offer(
          'Feed',
          kind,
          () => {
            happy = 2.25;
          },
          4 - distance(p, root.position) * 0.1,
        );
    },
  };
}

const animals = [
  ['Chicken', -5.8, 186, 1.66],
  ['Duck', 6.27, 185, 1.73],
  ['Goat', -8, 199.45, 2.31],
  ['Rabbit', 10, 199, 1.55],
  ['Carabao', -9, 229.4, 3.4],
  ['Duck', 32, 169, 2],
  ['Chicken', 18, 230, 1.58],
  ['Deer', 106, -199, 3.15],
  ['Unicorn', 107, -184, 2.54],
  ['Rabbit', 94, -198, 1.7],
] as const;
function shoal(scene: Scene) {
  const group = new TransformNode('Coral reef life', scene);
  const school = new Craft();
  for (let i = 0; i < 10; i++) {
    const x = sin(i) * 3,
      y = 0.54 * sin(i * 8),
      z = i * 0.69;
    const hue = i % 2 ? gold : coral;
    school.oval(hue, x, y, z, 1.04, 0.56, 0.31);
    school.oval(milk, x - 0.02, y, z, 0.23, 0.58, 0.33);
    school.oval(hue, x - 0.57, y, z, 0.34, 0.51, 0.12);
    school.oval(ink, x + 0.31, y + 0.048, z - 0.096, 0.109);
  }
  const fish = school.finish(group, 'Striped reef fish');
  const crab = new Craft();
  crab.oval(coral, 0, 0.18, 0, 0.74, 0.43, 0.59);
  for (const s of [-1, 1]) {
    crab.oval(ink, s * 0.14, 0.4, 0, 0.111);
    crab.oval(coral, s * 0.53, 0.31, -0.21, 0.34, 0.37, 0.3);
    for (let k = 0; k < 3; k++)
      crab.block(coral, s * 0.37, 0.108, k * 0.167 - 0.19, 0.51, 0.091, 0.078, 0, 0, -0.31 * s);
  }
  const shell = crab.finish(group, 'Beach crab');
  return (t: number, p: Point) => {
    group.setEnabled(distance(p, reef) < 91);
    fish.position.set(reef.x + 9 * sin(0.41 * t), -5 + sin(t), reef.z - 6 + 8 * cos(0.41 * t));
    fish.rotation.y = 0.41 * t;
    shell.position.set(198 + 2 * sin(t), -0.176, 168 + 0.52 * cos(t));
  };
}
function fairyGarden(scene: Scene) {
  const root = new TransformNode('Fairy garden', scene);
  const sprites = new Craft();
  for (let i = 0; i < 40; i++)
    sprites.oval(i % 2 ? gold : '#aaffde', sin(i * 4.7) * 10, 1.6 + 1.17 * sin(i), cos(i * 2.39) * 8, 0.094);
  const dust = sprites.finish(root, 'Forest lights', true);
  const wings = [-1, 1].map((s) => {
    const wing = new Craft();
    wing.oval('#f995cb', s * 0.24, 0, 0, 0.58, 0.118, 0.45);
    wing.oval('#8e78eb', s * 0.2, 0, 0.24, 0.44, 0.103, 0.35);
    return wing.finish(root, 'Fairy wing', true);
  });
  const flashes = new Craft();
  for (let i = 0; i < 42; i++) {
    const a = i * 2.4;
    flashes.oval(
      [gold, coral, milk, jade][i % 4],
      sin(a) * 9 * sin(i),
      cos(a) * 9,
      sin(a) * 9 * cos(i),
      0.44,
    );
  }
  const spark = flashes.finish(new TransformNode('Sky show', scene), 'Fiesta fireworks', true);
  return (t: number, p: Point, day: number) => {
    root.setEnabled(Math.hypot(p.x - 116, p.z + 185) < 48);
    dust.position.set(116 + cos(t), 0.68 * sin(t), -185 + sin(t));
    for (const [i, wing] of wings.entries()) {
      wing.position.set(111 + 2 * sin(t), 1.9 + 0.53 * cos(t * 2), -191 + 2 * cos(t));
      wing.rotation.z = sin(t * 16) * (i ? 1 : -1);
    }
    spark.isVisible = day < 0.26 && distance(p, fireworks) < 73;
    if (spark.isVisible) {
      const a = (t % 3) / 3;
      spark.scaling.setAll(Math.sqrt(a));
      spark.visibility = 1 - a * a;
      spark.position.set(fireworks.x + 14 * sin(Math.floor(t / 3)), 22 - 9 * a * a, fireworks.z + 21);
    }
  };
}
export function createIslandLife(scene: Scene, say: (name: string, text: string) => void) {
  const roster = new Map<number, ReturnType<typeof animal>>(),
    guides = new Map<number, ReturnType<typeof person>>();
  let elapsed = 0;
  const pin = new Set<string>();
  const marine = shoal(scene),
    fairies = fairyGarden(scene);
  return {
    // Quest systems request the entrance only while their step is active.
    pinGuide: (id: string, enabled: boolean) => {
      if (enabled) pin.add(id);
      else pin.delete(id);
    },
    update(p: Point, dt: number, offer: Offer, day: number) {
      elapsed += dt;
      marine(elapsed, p);
      fairies(elapsed, p, day);
      animals.forEach(([kind, x, z, r], i) => {
        // Preload roaming animals before the player reaches the Farm arrival arch.
        if (!roster.has(i) && Math.hypot(p.x - x, p.z - z) < 72)
          roster.set(i, animal(scene, kind, x, z, r, i));
        roster.get(i)?.update(p, dt, offer);
      });
      guideHomes.forEach(([id, name, x, z, text], i) => {
        const near = Math.hypot(p.x - x, p.z - z) < 67;
        if (!guides.has(i) && near)
          guides.set(
            i,
            person(scene, new TransformNode(name + ' route', scene), name, i, i === 0 || i === 3),
          );
        const npc = guides.get(i);
        if (!npc) return;
        const { actor } = npc;
        actor.setEnabled(near);
        if (!near) return;
        const gate = STOPS.find((s) => s.id === id)!;
        const t = elapsed * 0.36 + i,
          atGate = pin.has(id);
        if (atGate) actor.position.set(gate.x + 2.1, 0.154, gate.z);
        else if (
          distance(p, actor.position) > 3.5 ||
          Math.hypot(actor.position.x - x, actor.position.z - z) > 4
        )
          actor.position.set(x + 1.65 * sin(t), 0.147, z + 1.48 * cos(t));
        const d = distance(p, actor.position);
        npc.step(d < 3.5 || atGate ? 0 : 0.34 * sin(elapsed * 4.5));
        actor.rotation.y =
          d < 4.5 ? Math.atan2(actor.position.x - p.x, actor.position.z - p.z) : t - Math.PI / 2;
        // Prioritize the nearest guide versus a roaming animal by distance:
        // an animal passing behind the guide must not hide the Talk action.
        // Directly approaching the animal still keeps Feed available.
        if (d < 4.5) offer('Talk', name, () => say(name, text), 4.1 - d * 0.1);
      });
    },
  };
}
