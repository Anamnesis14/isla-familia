import { Color3, MeshBuilder, Scene, StandardMaterial, TransformNode } from '@babylonjs/core';
import { normalizeLook } from './character-look';

export type RemoteFigure = {
  animate: (time: number, moving: boolean) => void;
  wave: () => void;
  jump: () => void;
  dance: () => void;
};

/** Light body for other online players. Uses their saved look colors and character. */
export function buildRemoteFigure(scene: Scene, parent: TransformNode, character: string, rawLook: unknown): RemoteFigure {
  const look = normalizeLook(rawLook);
  const mat = (name: string, hex: string) => {
    const m = new StandardMaterial(name, scene);
    m.diffuseColor = Color3.FromHexString(hex);
    m.specularColor = new Color3(0.12, 0.12, 0.12);
    return m;
  };
  const skin = mat('remote skin', look.skin);
  const top = mat('remote top', look.top);
  const bottom = mat('remote bottom', look.bottom);
  const hair = mat('remote hair', look.hair);
  const eye = mat('remote eye', look.eyes);
  const dark = mat('remote dark', '#2a2020');
  const gold = mat('remote gold', '#f2c85a');

  const body = new TransformNode('remote figure', scene);
  body.parent = parent;
  const scale = /isla-chibi/.test(character || '') ? 0.86 : /^female/.test(character || '') ? 0.94 : 1;
  body.scaling.setAll(scale);

  // Legs
  const legs: TransformNode[] = [];
  for (const side of [-1, 1]) {
    const pivot = new TransformNode('remote leg', scene);
    pivot.parent = body;
    pivot.position.set(side * 0.17, 0.95, 0);
    const leg = MeshBuilder.CreateBox('remote leg', { width: 0.26, height: 0.86, depth: 0.28 }, scene);
    leg.parent = pivot; leg.position.y = -0.43; leg.material = bottom;
    const shoe = MeshBuilder.CreateBox('remote shoe', { width: 0.28, height: 0.14, depth: 0.42 }, scene);
    shoe.parent = pivot; shoe.position.set(0, -0.88, 0.06); shoe.material = dark;
    legs.push(pivot);
  }

  // Torso
  const torso = MeshBuilder.CreateCapsule('remote torso', { height: 0.98, radius: 0.3, tessellation: 12 }, scene);
  torso.parent = body; torso.position.y = 1.36; torso.material = top;

  // Arms
  const arms: TransformNode[] = [];
  for (const side of [-1, 1]) {
    const pivot = new TransformNode('remote arm', scene);
    pivot.parent = body;
    pivot.position.set(side * 0.43, 1.66, 0);
    const arm = MeshBuilder.CreateCapsule('remote arm', { height: 0.78, radius: 0.105, tessellation: 10 }, scene);
    arm.parent = pivot; arm.position.y = -0.34; arm.material = top;
    const hand = MeshBuilder.CreateSphere('remote hand', { diameter: 0.2, segments: 8 }, scene);
    hand.parent = pivot; hand.position.y = -0.76; hand.material = skin;
    arms.push(pivot);
  }

  // Neck and head
  const neck = MeshBuilder.CreateCylinder('remote neck', { diameter: 0.2, height: 0.16, tessellation: 10 }, scene);
  neck.parent = body; neck.position.y = 1.88; neck.material = skin;
  const head = MeshBuilder.CreateSphere('remote head', { diameter: 0.62, segments: 14 }, scene);
  head.parent = body; head.position.y = 2.2; head.material = skin;
  for (const side of [-1, 1]) {
    const e = MeshBuilder.CreateSphere('remote eye', { diameter: 0.09, segments: 8 }, scene);
    e.parent = body; e.position.set(side * 0.11, 2.24, 0.28); e.scaling.z = 0.5; e.material = eye;
  }
  const cap = MeshBuilder.CreateSphere('remote hair', { diameter: 0.67, segments: 14 }, scene);
  cap.parent = body; cap.position.set(0, 2.32, -0.03); cap.scaling.set(1, 0.8, 1); cap.material = hair;

  // Accessories
  const accessory = look.accessory;
  let cape: TransformNode | null = null;
  const wings: TransformNode[] = [];
  if (accessory === 'crown') {
    const band = MeshBuilder.CreateCylinder('remote crown', { diameter: 0.44, height: 0.16, tessellation: 14 }, scene);
    band.parent = body; band.position.y = 2.52; band.material = gold;
  } else if (accessory === 'hat' || accessory === 'wizard-hat') {
    const straw = mat('remote hat', accessory === 'wizard-hat' ? look.top : '#e2c07c');
    const brim = MeshBuilder.CreateCylinder('remote hat brim', { diameter: 0.92, height: 0.05, tessellation: 18 }, scene);
    brim.parent = body; brim.position.y = 2.48; brim.material = straw;
    const cone = MeshBuilder.CreateCylinder('remote hat cone', { diameterTop: 0, diameterBottom: 0.5, height: accessory === 'wizard-hat' ? 0.62 : 0.36, tessellation: 14 }, scene);
    cone.parent = body; cone.position.y = accessory === 'wizard-hat' ? 2.8 : 2.68; cone.material = straw;
  } else if (accessory === 'helmet') {
    const dome = MeshBuilder.CreateSphere('remote helmet', { diameter: 0.74, segments: 14 }, scene);
    dome.parent = body; dome.position.y = 2.26; dome.scaling.y = 0.85; dome.material = mat('remote helmet steel', look.top);
    const visor = MeshBuilder.CreateBox('remote visor', { width: 0.46, height: 0.12, depth: 0.08 }, scene);
    visor.parent = body; visor.position.set(0, 2.22, 0.31); visor.material = dark;
  } else if (accessory === 'glasses') {
    const bar = MeshBuilder.CreateBox('remote glasses', { width: 0.46, height: 0.07, depth: 0.05 }, scene);
    bar.parent = body; bar.position.set(0, 2.24, 0.31); bar.material = dark;
  } else if (accessory === 'mask') {
    const cloth = MeshBuilder.CreateBox('remote mask', { width: 0.5, height: 0.22, depth: 0.08 }, scene);
    cloth.parent = body; cloth.position.set(0, 2.08, 0.29); cloth.material = top;
  } else if (accessory === 'cape-royal' || accessory === 'cape-superhero') {
    cape = new TransformNode('remote cape pivot', scene);
    cape.parent = body; cape.position.set(0, 1.78, -0.24);
    const cloth = MeshBuilder.CreatePlane('remote cape', { width: 0.72, height: 1.05 }, scene);
    cloth.parent = cape; cloth.position.y = -0.52; cloth.rotation.x = 0.12;
    cloth.material = mat('remote cape color', accessory === 'cape-superhero' ? look.top : '#8f2f3a');
  } else if (accessory === 'wings-fairy' || accessory === 'wings-angel' || accessory === 'wings-butterfly') {
    const color = accessory === 'wings-angel' ? '#fff8ea' : accessory === 'wings-fairy' ? '#9fe8ff' : '#f39ac1';
    const wingMat = mat('remote wings', color);
    wingMat.backFaceCulling = false;
    wingMat.alpha = 0.82;
    const tipMat = mat('remote wing tips', look.top);
    tipMat.alpha = 0.78;
    for (const side of [-1, 1]) {
      const node = new TransformNode('remote wing side', scene);
      node.parent = body; node.position.set(0, 1.62, -0.2);
      const root = MeshBuilder.CreateSphere('remote wing root', { diameter: 1, segments: 8 }, scene);
      root.parent = node; root.position.set(0, 0.07, 0);
      root.scaling.set(0.2, 0.36, 0.14); root.material = wingMat;
      const upper = MeshBuilder.CreateSphere('remote wing upper', { diameter: 1, segments: 10 }, scene);
      upper.parent = node; upper.position.set(side * 0.32, 0.13, 0);
      upper.scaling.set(0.65, 0.46, 0.06); upper.rotation.z = side * 0.42; upper.material = wingMat;
      const lower = MeshBuilder.CreateSphere('remote wing lower', { diameter: 1, segments: 10 }, scene);
      lower.parent = node; lower.position.set(side * 0.25, -0.21, 0);
      lower.scaling.set(0.46, 0.36, 0.05); lower.rotation.z = -side * 0.3; lower.material = tipMat;
      wings.push(node);
    }
  }

  let waveLeft = 0, jumpLeft = 0, danceLeft = 0;
  return {
    wave() { waveLeft = 2.2; },
    jump() { jumpLeft = 1.0; },
    dance() { danceLeft = 2.2; },
    animate(time: number, moving: boolean) {
      const swing = moving ? Math.sin(time * 9) * 0.55 : Math.sin(time * 2) * 0.04;
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
      arms[0].rotation.x = -swing * 0.8;
      arms[1].rotation.x = swing * 0.8;
      if (waveLeft > 0) {
        waveLeft = Math.max(0, waveLeft - 1 / 60);
        arms[1].rotation.x = 0;
        arms[1].rotation.z = 2.3 + Math.sin(time * 10) * 0.4;
      } else if (danceLeft > 0) {
        danceLeft = Math.max(0, danceLeft - 1 / 60);
        arms[0].rotation.x = Math.sin(time * 7) * 0.6;
        arms[1].rotation.x = -Math.sin(time * 7) * 0.6;
        arms[0].rotation.z = 0.9;
        arms[1].rotation.z = -0.9;
      } else {
        arms[1].rotation.z = 0;
      }
      if (jumpLeft > 0) {
        jumpLeft = Math.max(0, jumpLeft - 1 / 60);
      }
      if (cape) cape.rotation.x = moving ? Math.sin(time * 7) * 0.12 : Math.sin(time * 2) * 0.04;
      for (const wing of wings) wing.rotation.y = Math.sin(time * (moving ? 9 : 3)) * 0.28;
    }
  };
}
