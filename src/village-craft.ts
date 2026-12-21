import {
  Color3,
  Mesh,
  StandardMaterial,
  TransformNode,
  Vector3,
  VertexData,
  Quaternion,
  Scene,
  MeshBuilder,
  DynamicTexture,
} from '@babylonjs/core';
import { type Waypoint, point, TAU } from './expansion-layout';

// Bake colored parts into a single vertex buffer per moving part or district.
// Reusing these templates avoids thousands of temporary Babylon nodes.
const box = VertexData.CreateBox({ size: 1 });
const globe = VertexData.CreateSphere({ segments: 3, diameter: 1 });
// Tiny blossoms, berries and button tips use a smooth 20-face hull.
// Keep the fuller sphere for faces, silhouettes and medium-sized objects.
const bud = VertexData.CreateIcoSphere({ radius: 0.5, subdivisions: 1, flat: false });
const rod = VertexData.CreateCylinder({ height: 1, diameter: 1, tessellation: 7 });
const drum = VertexData.CreateCylinder({ height: 1, diameter: 1, tessellation: 14 });
const cone = VertexData.CreateCylinder({
  height: 1,
  diameterBottom: 1,
  diameterTop: 0.035,
  tessellation: 12,
});
const axis = new Vector3(0, 1, 0);
const v = (p: Waypoint) => new Vector3(p.x, p.y, p.z);
export const wood = '#995538',
  teak = '#613e39',
  gold = '#ffbd53',
  leaf = '#438553',
  sage = '#90be5b',
  jade = '#328d7f',
  milk = '#fff0cd',
  coral = '#e65651',
  lagoon = '#43c4d3',
  indigo = '#43648c',
  ink = '#362f3e';
export class Craft {
  private positions: number[] = [];
  private normals: number[] = [];
  private indices: number[] = [];
  private colors: number[] = [];
  private add(
    d: VertexData,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    q: Quaternion,
  ) {
    const c = Color3.FromHexString(color),
      p = d.positions!,
      n = d.normals!,
      base = this.positions.length / 3;
    const temp = Vector3.Zero();
    for (let i = 0; i < p.length; i += 3) {
      temp.set(p[i] * w, p[i + 1] * h, p[i + 2] * l).rotateByQuaternionToRef(q, temp);
      this.positions.push(x + temp.x, y + temp.y, z + temp.z);
      temp
        .set(n[i] / w, n[i + 1] / h, n[i + 2] / l)
        .normalize()
        .rotateByQuaternionToRef(q, temp);
      this.normals.push(temp.x, temp.y, temp.z);
      const tone = 0.925 + 0.125 * p[i + 1] + 0.045 * temp.y;
      this.colors.push(c.r * tone, c.g * tone, c.b * tone, 1);
    }
    for (const index of d.indices!) this.indices.push(base + index);
  }
  block(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    this.add(box, c, x, y, z, w, h, l, Quaternion.RotationYawPitchRoll(yaw, pitch, roll));
  }
  oval(c: string, x: number, y: number, z: number, w: number, h = w, l = w, yaw = 0, tilt = 0) {
    this.add(
      Math.max(w, h, l) < 0.46 ? bud : globe,
      c,
      x,
      y,
      z,
      w,
      h,
      l,
      Quaternion.RotationYawPitchRoll(yaw, 0, tilt),
    );
  }
  round(c: string, x: number, y: number, z: number, w: number, h: number, l = w, tip = false) {
    this.add(tip ? cone : Math.max(w, l) < 0.32 ? rod : drum, c, x, y, z, w, h, l, Quaternion.Identity());
  }
  pole(c: string, a: Waypoint, b: Waypoint, d: number) {
    const direction = v(b).subtract(v(a)),
      len = direction.length();
    if (len < 1e-5) return;
    const q = Quaternion.Identity();
    Quaternion.FromUnitVectorsToRef(axis, direction.normalize(), q);
    this.add(d < 0.32 ? rod : drum, c, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, d, len, d, q);
  }
  blossom(x: number, y: number, z: number, color: string, r = 0.26) {
    for (let i = 0; i < 5; i++)
      this.oval(
        color,
        x + Math.sin((i * TAU) / 5) * r * 0.42,
        y,
        z + Math.cos((i * TAU) / 5) * r * 0.42,
        r * 0.77,
        r * 0.48,
        r * 0.77,
      );
    this.oval(gold, x, y + r * 0.19, z, r * 0.63, r * 0.42, r * 0.63);
  }
  shrub(x: number, z: number, size: number, hue: string, y = 0.12) {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        u = x + 0.27 * size * Math.cos(a),
        w = z + 0.27 * size * Math.sin(a);
      this.oval(i % 2 ? sage : leaf, u, y + 0.25 * size, w, size * 0.59, size * 0.54, size * 0.54);
      if (i % 2) this.blossom(u, y + 0.51 * size, w, hue, size * 0.22);
    }
  }
  finish(parent: TransformNode, name: string, lit = false) {
    const scene = parent.getScene();
    const data = new VertexData();
    data.positions = Float32Array.from(this.positions);
    data.normals = Float32Array.from(this.normals);
    data.indices =
      this.positions.length > 3 * 65535 ? Uint32Array.from(this.indices) : Uint16Array.from(this.indices);
    data.colors = Float32Array.from(this.colors);
    const node = new Mesh(name, scene);
    data.applyToMesh(node);
    node.useVertexColors = true;
    node.parent = parent;
    node.isPickable = false;
    const key = lit ? 'Firefly pigment' : 'Painted island craft';
    let mat = scene.getMaterialByName(key) as StandardMaterial | null;
    if (!mat) {
      mat = new StandardMaterial(key, scene);
      mat.specularColor = Color3.Black();
      mat.emissiveColor = Color3.White().scale(lit ? 0.72 : 0.065);
    }
    node.material = mat;
    return node;
  }
}
export function label(
  parent: TransformNode,
  name: string,
  x: number,
  y: number,
  z: number,
  width: number,
  angle = 0,
  bg = '#286667',
) {
  const scene = parent.getScene(),
    tex = new DynamicTexture(name, { width: 512, height: 96 }, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#ffd697';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 84);
  ctx.fillStyle = milk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(name, 256, 49, 464);
  tex.update();
  const mat = new StandardMaterial(name + ' lettering', scene);
  mat.diffuseTexture = tex;
  mat.specularColor = Color3.Black();
  mat.emissiveColor = new Color3(0.27, 0.24, 0.18);
  const panel = MeshBuilder.CreatePlane(name, { width, height: (width * 96) / 512 }, scene);
  panel.material = mat;
  panel.position.set(x, y, z);
  panel.rotation.y = angle;
  panel.parent = parent;
  panel.isPickable = false;
  return panel;
}
export function pavilion(c: Craft, x: number, z: number, y: number, w: number, d: number, paint: string) {
  for (const side of [-1, 1]) {
    for (const back of [-1, 1]) {
      const xx = x + side * (w / 2 - 0.32),
        zz = z + back * (d / 2 - 0.32);
      c.round(teak, xx, y + 1.7, zz, 0.24, 3.4);
      c.round(gold, xx, y + 2.98, zz, 0.33, 0.18);
      c.oval(coral, xx - side * 0.34, y + 2.64, zz, 0.44, 0.62, 0.44);
    }
    c.block(paint, x + side * w * 0.255, y + 3.78, z, w * 0.59, 0.24, d + 0.95, 0, 0, -side * 0.32);
    c.block(wood, x + side * w * 0.52, y + 3.78 - w * 0.09, z, 0.19, 0.35, d + 1.1);
    for (let i = 0; i <= Math.ceil(d); i++)
      c.block(
        i % 2 ? paint : gold,
        x + side * w * 0.255,
        y + 3.92,
        z + (i / Math.ceil(d) - 0.5) * (d + 0.8),
        w * 0.59,
        0.09,
        0.085,
        0,
        0,
        -side * 0.32,
      );
  }
  c.block(teak, x, y + 3.97 + w * 0.078, z, 0.34, 0.27, d + 1.23);
}
export function person(scene: Scene, parent: TransformNode, name: string, i: number, elder = false) {
  const actor = new TransformNode(name, scene);
  actor.parent = parent;
  const c = new Craft(),
    skin = ['#cc8866', '#eba276', '#bf7954'][i % 3],
    apron = [jade, indigo, coral, '#9a648e', gold, leaf][i % 6],
    hair = elder ? '#e3ded0' : ink;
  c.oval(apron, 0, 0.92, 0, 1.13, 1.31, 0.96);
  c.oval(milk, 0, 1.35, 0, 0.77, 0.29, 0.77);
  c.oval(skin, 0, 1.84, 0, 1.35, 1.24, 1.23);
  c.oval(hair, 0, 2.04, 0.12, 1.43, 1.16, 1.21);
  c.oval(hair, 0, 2.32, -0.34, 1.23, 0.31, 0.48);
  for (const s of [-1, 1]) {
    c.oval(skin, s * 0.61, 1.8, 0, 0.26, 0.33, 0.28);
    c.oval(ink, s * 0.242, 1.86, -0.562, 0.149, 0.208, 0.099);
    c.oval(milk, s * 0.242 - 0.02, 1.9, -0.612, 0.052);
    c.oval(hair, s * 0.245, 2.06, -0.545, 0.222, 0.072, 0.053, 0, -s * 0.11);
    c.oval('#eb836c', s * 0.37, 1.7, -0.503, 0.158, 0.069, 0.06);
    c.oval(apron, s * 0.54, 1.07, 0, 0.34, 0.62, 0.44, 0, s * 0.18);
    c.oval(skin, s * 0.59, 0.79, -0.09, 0.31, 0.36, 0.32);
    if (elder) c.oval(hair, s * 0.113, 1.655, -0.584, 0.314, 0.139, 0.128, 0, -s * 0.26);
  }
  c.oval('#903c37', 0, 1.594, -0.553, 0.174, 0.069, 0.052);
  if (i % 3 === 0 || elder) {
    c.round('#efba68', 0, 2.39, 0, 1.98, 0.095);
    c.round('#ffd883', 0, 2.62, 0, 1.77, 0.45, 1.77, true);
    c.round(apron, 0, 2.48, 0, 1.47, 0.094);
  } else c.blossom(0.52, 2.33, -0.3, coral, 0.28);
  c.oval(gold, 0, 1.22, -0.45, 0.115);
  c.block(milk, 0, 0.92, -0.473, 0.37, 0.25, 0.04);
  c.finish(actor, name + ' costume');
  const feet = [-1, 1].map((s) => {
    const leg = new Craft();
    leg.oval(indigo, 0, -0.18, 0, 0.4, 0.54, 0.4);
    leg.oval(teak, 0, -0.424, -0.065, 0.4, 0.25, 0.55);
    const f = leg.finish(actor, name + ' sandal');
    f.position.set(s * 0.222, 0.55, 0);
    return f;
  });
  return {
    actor,
    step: (t: number) => {
      feet[0].rotation.x = t;
      feet[1].rotation.x = -t;
    },
  };
}
