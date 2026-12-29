import { Scene, TransformNode, type ShaderMaterial } from '@babylonjs/core';
import { normalizeLook, type CharacterLook } from './character-look';
import { Part } from './sculpt';
import { heroPigments } from './hero-weave';

export type RemoteFigure = {
  animate: (time: number, moving: boolean) => void;
  wave: () => void;
};

// Every remote figure in a scene shares one vertex-colour material, so a
// crowded village never compiles extra shaders.
const pigments = new WeakMap<Scene, ShaderMaterial>();
function remotePigment(scene: Scene) {
  let material = pigments.get(scene);
  if (!material) {
    material = heroPigments(scene);
    pigments.set(scene, material);
  }
  return material;
}

/**
 * Light chibi figure for other online players. It uses the same palette,
 * hair, face, outfit colours and accessories as the local explorer, and
 * animates with local gait blending instead of network hair or cloth bones.
 */
export function buildRemoteFigure(scene: Scene, parent: TransformNode, character: string, rawLook: unknown): RemoteFigure {
  const look = normalizeLook(rawLook);
  const mat = remotePigment(scene);
  const skin = look.skin;
  const hair = look.hair === '#354267' ? '#292648' : look.hair;
  const top = look.top;
  const bottom = look.bottom;
  const eyes = look.eyes;
  const gold = '#f4c95d';
  const cream = '#fff2d0';
  const boot = '#6b3d2c';
  const accessory = look.accessory;
  const role = look.archetype.split('-')[1] ?? look.archetype;

  const body = new TransformNode('remote figure', scene);
  body.parent = parent;
  const scale = /isla-chibi/.test(character || '') ? 0.94 : /^female/.test(character || '') ? 0.97 : 1;
  body.scaling.setAll(scale);

  // Torso tunic with hem, belt and collar. The pivot sits at the waist.
  const torsoNode = new TransformNode('remote torso pivot', scene);
  torsoNode.parent = body;
  torsoNode.position.set(0, 0.76, 0);
  const torso = new Part();
  torso.shape(bottom, [[-0.09, 0.245, 0.175], [0.0, 0.252, 0.18], [0.08, 0.24, 0.165]], 18);
  torso.shape(top, [[0.02, 0.228, 0.158], [0.12, 0.245, 0.17], [0.28, 0.27, 0.18],
    [0.42, 0.285, 0.185], [0.52, 0.275, 0.17], [0.59, 0.20, 0.15], [0.63, 0.115, 0.10]], 18);
  torso.shape('#7a4a30', [[0.155, 0.256, 0.18], [0.20, 0.256, 0.18]], 18);
  torso.oval(gold, 0, 0.178, 0.187, 0.05, 0.05, 0.022);
  torso.shape(cream, [[0.59, 0.175, 0.14], [0.65, 0.105, 0.088]], 18);
  torso.oval(gold, 0, 0.41, 0.19, 0.042, 0.058, 0.02);
  torso.oval(look.eyes, 0, 0.41, 0.207, 0.018, 0.026, 0.01);
  // Neck
  torso.shape(skin, [[0.61, 0.092, 0.088], [0.72, 0.086, 0.084]], 12);
  torso.finish('remote tunic', torsoNode, mat);

  // Head with face, hair and headwear. Pivot at the neck.
  const headNode = new TransformNode('remote head pivot', scene);
  headNode.parent = body;
  headNode.position.set(0, 1.38, 0);
  const head = new Part();
  head.oval(skin, 0, 0.27, 0, 0.455, 0.385, 0.415, 0, 16);
  for (const side of [-1, 1]) {
    head.oval(skin, side * 0.45, 0.24, 0.02, 0.07, 0.095, 0.055);
    head.oval('#ff9aa0', side * 0.27, 0.155, 0.335, 0.06, 0.032, 0.02);
    head.oval('#241a22', side * 0.165, 0.255, 0.375, 0.06, 0.082, 0.032);
    head.oval(eyes, side * 0.165, 0.245, 0.388, 0.042, 0.058, 0.024);
    head.oval('#1b1420', side * 0.165, 0.25, 0.402, 0.024, 0.036, 0.014);
    head.oval('#ffffff', side * 0.145, 0.285, 0.41, 0.014, 0.017, 0.008);
  }
  head.oval('#8a3f48', 0, 0.11, 0.4, 0.045, 0.015, 0.012);
  // Hair: back cap, nape, fringe locks, side locks and a soft crown tuft.
  head.oval(hair, 0, 0.43, -0.05, 0.475, 0.28, 0.405);
  head.oval(hair, 0, 0.17, -0.17, 0.44, 0.30, 0.30);
  head.oval(hair, -0.28, 0.38, 0.30, 0.14, 0.11, 0.105, 0.35);
  head.oval(hair, -0.08, 0.42, 0.335, 0.16, 0.105, 0.10, 0.1);
  head.oval(hair, 0.14, 0.41, 0.335, 0.15, 0.11, 0.10, -0.15);
  head.oval(hair, 0.32, 0.36, 0.285, 0.13, 0.11, 0.10, -0.4);
  for (const side of [-1, 1]) head.oval(hair, side * 0.445, 0.14, 0.10, 0.07, 0.18, 0.10);
  head.sweep(hair, [[0.04, 0.6, 0.1, 0.08], [0.13, 0.71, 0.05, 0.05], [0.21, 0.78, 0.0, 0]], 0.8, 8);
  if (look.cut === 'tail' || look.cut === 'waves') {
    head.sweep(hair, [[0, 0.42, -0.36, 0.15], [0.04, 0.12, -0.5, 0.15], [0.07, -0.2, -0.55, 0.13],
      [0.09, -0.52, -0.5, 0.09], [0.11, -0.72, -0.42, 0]], 1, 10);
    head.oval(gold, 0, 0.4, -0.39, 0.075, 0.055, 0.06);
  }
  if (accessory === 'crown') {
    head.shape(gold, [[0.62, 0.335, 0.32], [0.64, 0.35, 0.335], [0.71, 0.335, 0.32]], 20);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      head.oval(gold, Math.sin(a) * 0.3, 0.8 - (i % 2 ? 0.045 : 0), Math.cos(a) * 0.285, 0.05, 0.105, 0.04, 0);
      if (i % 2 === 0) head.oval('#e7324b', Math.sin(a) * 0.315, 0.69, Math.cos(a) * 0.3, 0.03, 0.03, 0.02);
    }
  } else if (accessory === 'hat' || accessory === 'wizard-hat') {
    const mage = accessory === 'wizard-hat';
    const felt = mage ? top : '#e2c07c';
    head.shape(felt, [[0.58, 0.62, 0.6], [0.61, 0.63, 0.61]], 20);
    head.shape(felt, mage
      ? [[0.6, 0.31, 0.3], [0.86, 0.21, 0.2], [1.08, 0.08, 0.07], [1.2, 0.02, 0.02, 0.06]]
      : [[0.6, 0.32, 0.31], [0.82, 0.24, 0.23], [0.93, 0.1, 0.1], [0.96, 0, 0]], 18);
    head.shape(mage ? gold : top, [[0.6, 0.325, 0.315], [0.64, 0.315, 0.305]], 18);
  } else if (accessory === 'helmet') {
    head.oval('#9aa6b0', 0, 0.43, -0.02, 0.5, 0.34, 0.45, 0, 16);
    head.oval('#2c3440', 0, 0.3, 0.4, 0.34, 0.07, 0.055);
    head.oval(gold, 0, 0.68, 0.06, 0.06, 0.16, 0.04);
  } else if (accessory === 'glasses') {
    for (const side of [-1, 1]) {
      head.oval('#2c3440', side * 0.165, 0.255, 0.415, 0.11, 0.085, 0.018);
      head.oval('#bfe8f2', side * 0.165, 0.255, 0.428, 0.082, 0.062, 0.01);
    }
    head.oval('#2c3440', 0, 0.26, 0.42, 0.05, 0.015, 0.012);
  } else if (accessory === 'mask') {
    head.oval(top, 0, 0.1, 0.4, 0.27, 0.105, 0.06);
  }
  head.finish('remote head', headNode, mat);

  // Arms: pivots at the shoulders. Sleeves, cuffs and hands share one mesh.
  const arms: TransformNode[] = [];
  for (const side of [-1, 1]) {
    const pivot = new TransformNode('remote arm pivot', scene);
    pivot.parent = body;
    pivot.position.set(side * 0.33, 1.28, 0);
    const arm = new Part();
    arm.shape(top, [[-0.34, 0.10, 0.10], [-0.24, 0.108, 0.108], [-0.06, 0.105, 0.105], [0.02, 0.1, 0.1]], 14);
    arm.shape(gold, [[-0.36, 0.102, 0.102], [-0.335, 0.106, 0.106]], 14);
    arm.shape(skin, [[-0.42, 0.072, 0.075], [-0.3, 0.078, 0.08]], 12);
    arm.oval(skin, 0, -0.46, 0.005, 0.075, 0.085, 0.072);
    if (role === 'brawler') {
      arm.oval('#7a212a', 0, -0.47, 0.008, 0.105, 0.1, 0.1);
      arm.shape(gold, [[-0.27, 0.11, 0.11], [-0.24, 0.11, 0.11]], 14);
    }
    arm.finish('remote sleeve', pivot, mat);
    arms.push(pivot);
  }

  // Legs: pivots at the hips. Breeches, boots and soles share one mesh.
  const legs: TransformNode[] = [];
  for (const side of [-1, 1]) {
    const pivot = new TransformNode('remote leg pivot', scene);
    pivot.parent = body;
    pivot.position.set(side * 0.13, 0.8, 0);
    const leg = new Part();
    leg.shape(bottom, [[-0.46, 0.115, 0.12], [-0.3, 0.125, 0.13], [-0.08, 0.135, 0.14], [0.02, 0.128, 0.132]], 14);
    leg.shape(role === 'prince' || role === 'king' ? cream : boot, [[-0.8, 0.105, 0.16], [-0.76, 0.112, 0.172],
      [-0.6, 0.1, 0.12], [-0.44, 0.105, 0.115]], 14);
    leg.shape(gold, [[-0.47, 0.11, 0.12], [-0.44, 0.11, 0.12]], 14);
    leg.finish('remote leg', pivot, mat);
    legs.push(pivot);
  }

  // Cape: a flattened cloth tube hanging from the shoulders.
  let capePivot: TransformNode | null = null;
  if (accessory === 'cape-royal' || accessory === 'cape-superhero') {
    capePivot = new TransformNode('remote cape pivot', scene);
    capePivot.parent = body;
    capePivot.position.set(0, 1.31, -0.17);
    const cape = new Part();
    const capeColor = accessory === 'cape-superhero' ? top : '#8f2f3a';
    cape.shape(capeColor, [[-1.04, 0.33, 0.04], [-0.52, 0.3, 0.038], [0.02, 0.25, 0.035]], 16);
    cape.shape(gold, [[-1.06, 0.335, 0.045], [-1.01, 0.332, 0.042]], 16);
    cape.finish('remote cape', capePivot, mat);
  }

  // Wings: two mirrored pairs of painted lobes.
  const wings: { node: TransformNode; dir: number }[] = [];
  if (accessory === 'wings-fairy' || accessory === 'wings-angel' || accessory === 'wings-butterfly') {
    const wingColor = accessory === 'wings-angel' ? '#fff8ea' : accessory === 'wings-fairy' ? '#9fe8ff' : '#f39ac1';
    for (const side of [-1, 1]) {
      const node = new TransformNode('remote wing side', scene);
      node.parent = body;
      node.position.set(0, 1.25, -0.18);
      const wing = new Part();
      wing.oval(wingColor, side * 0.42, 0.3, 0, 0.44, 0.3, 0.035, side * 0.45);
      wing.oval(wingColor, side * 0.36, -0.06, 0, 0.32, 0.24, 0.03, -side * 0.35);
      wing.oval(top, side * 0.62, 0.36, 0, 0.2, 0.16, 0.025, side * 0.5);
      wing.finish('remote wing', node, mat);
      wings.push({ node, dir: side });
    }
  }

  let waveLeft = 0;
  let lastTime = 0;
  let moveBlend = 0;
  const idleSeed = Math.random() * 6;
  return {
    wave() { waveLeft = 2.2; },
    animate(time: number, moving: boolean) {
      const dt = Math.min(0.05, Math.max(0, time - lastTime));
      lastTime = time;
      // Blend between idle and the travelling gait locally.
      moveBlend += ((moving ? 1 : 0) - moveBlend) * (1 - Math.exp(-8 * dt));
      const stride = time * (4.2 + 5.2 * moveBlend) + idleSeed;
      const swing = Math.sin(stride) * 0.62 * moveBlend;
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
      arms[0].rotation.x = -swing * 0.72 + 0.05 * Math.sin(time * 1.3 + idleSeed) * (1 - moveBlend);
      arms[1].rotation.x = swing * 0.72 + 0.05 * Math.sin(time * 1.3 + idleSeed + 1) * (1 - moveBlend);
      arms[0].rotation.z = -0.08 - 0.06 * moveBlend;
      arms[1].rotation.z = 0.08 + 0.06 * moveBlend;
      body.position.y = Math.abs(Math.sin(stride)) * 0.045 * moveBlend +
        Math.sin(time * 1.6 + idleSeed) * 0.012 * (1 - moveBlend);
      torsoNode.rotation.y = Math.sin(stride) * 0.12 * moveBlend;
      torsoNode.rotation.x = 0.06 * moveBlend;
      headNode.rotation.y = Math.sin(time * 0.6 + idleSeed) * 0.16 * (1 - moveBlend);
      headNode.rotation.x = 0.06 * moveBlend + Math.sin(time * 0.8 + idleSeed) * 0.03 * (1 - moveBlend);
      headNode.position.y = 1.38 + Math.sin(time * 1.6 + idleSeed) * 0.006;
      if (waveLeft > 0) {
        waveLeft = Math.max(0, waveLeft - 1 / 60);
        arms[1].rotation.x = 0;
        arms[1].rotation.z = 2.3 + Math.sin(time * 10) * 0.4;
      }
      if (capePivot) {
        capePivot.rotation.x = 0.1 + moveBlend * 0.42 +
          Math.sin(time * (1.8 + moveBlend * 6) + idleSeed) * (0.05 + moveBlend * 0.07);
      }
      for (const wing of wings) wing.node.rotation.y = wing.dir * (0.18 + Math.sin(time * (moving ? 9 : 3)) * 0.3);
    }
  };
}
