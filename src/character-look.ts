import type { HeroMotionFrame } from './hero-motion';
import { heroStyles } from './hero-styles';
import {
  Color3, Material, MeshBuilder, PBRMaterial, Scene, SceneLoader, StandardMaterial, Texture, TransformNode, Vector3,
  type AbstractMesh, type BaseTexture, type Mesh
} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { MeshoptCompression } from '@babylonjs/core/Meshes/Compression/meshoptCompression';

// Compressed GLB files (EXT_meshopt_compression) need the meshopt decoder.
// Serve our own copy so the game never depends on an external CDN.
MeshoptCompression.Configuration = { decoder: { url: '/vendor/meshopt_decoder.js' } };

/** Stage 02 character look: archetype presets, color options, modular accessories.
 * Everything here is cosmetic. It grants no powers, weapons, pets or equipment. */

export type Expression = 'smile' | 'bright' | 'calm' | 'brave' | 'shy';
export type Accessory =
  'none' | 'crown' | 'hat' | 'wizard-hat' | 'helmet' | 'glasses' | 'mask' |
  'cape-royal' | 'cape-superhero' | 'wings-fairy' | 'wings-angel' | 'wings-butterfly' | 'boots';

export type CharacterLook = {
  face?:string;
  cut?:string;
  eyeShape?:string;
  archetype: string;
  skin: string;
  hair: string;
  eyes: string;
  expression: Expression;
  top: string;
  bottom: string;
  accessory: Accessory;
};

export type LookOption = { key: string; label: string; color?: string };
export type ArchetypeOption = {
  key: string; label: string; tagline: string;
  defaults: Omit<CharacterLook, 'archetype'>;
};

export const SKIN_TONES: LookOption[] = [
  { key: 'sunlit', label: 'Sunlit', color: '#ffb479' },
  { key: 'porcelain', label: 'Porcelain', color: '#f7dcc8' },
  { key: 'peach', label: 'Peach', color: '#f0b08a' },
  { key: 'honey', label: 'Honey', color: '#d99a6c' },
  { key: 'amber', label: 'Amber', color: '#b97a4e' },
  { key: 'cocoa', label: 'Cocoa', color: '#8b5a3c' },
  { key: 'espresso', label: 'Espresso', color: '#5f3d2a' }
];
export const HAIR_COLORS: LookOption[] = [
  { key: 'midnight', label: 'Midnight', color: '#354267' },
  { key: 'raven', label: 'Raven', color: '#2c2430' },
  { key: 'chestnut', label: 'Chestnut', color: '#5a3624' },
  { key: 'auburn', label: 'Auburn', color: '#8a4424' },
  { key: 'honey', label: 'Honey', color: '#c98a3a' },
  { key: 'gold', label: 'Gold', color: '#e6c368' },
  { key: 'rose', label: 'Rose', color: '#c25c7a' },
  { key: 'ocean', label: 'Ocean', color: '#2f6f8f' },
  { key: 'lilac', label: 'Lilac', color: '#9a7ad1' },
  { key: 'silver', label: 'Silver', color: '#cfd6dc' }
];
export const EYE_COLORS: LookOption[] = [
  { key: 'dark', label: 'Dark', color: '#2a2020' },
  { key: 'brown', label: 'Brown', color: '#6b3f1f' },
  { key: 'hazel', label: 'Hazel', color: '#a86a2c' },
  { key: 'green', label: 'Green', color: '#3f8f5a' },
  { key: 'blue', label: 'Blue', color: '#3f6fb5' },
  { key: 'violet', label: 'Violet', color: '#7a4fa3' }
];
export const TOP_COLORS: LookOption[] = [
  { key: 'linen', label: 'Linen', color: '#e6d5b0' },
  { key: 'coral', label: 'Coral', color: '#e2574c' },
  { key: 'sunset', label: 'Sunset', color: '#f08a3c' },
  { key: 'sunflower', label: 'Sunflower', color: '#f2c94c' },
  { key: 'leaf', label: 'Leaf', color: '#4f9a5f' },
  { key: 'lagoon', label: 'Lagoon', color: '#3ba3a0' },
  { key: 'sky', label: 'Sky', color: '#4a86c9' },
  { key: 'royal', label: 'Royal', color: '#5b53b8' },
  { key: 'orchid', label: 'Orchid', color: '#b061c9' },
  { key: 'rose', label: 'Rose', color: '#d8618f' },
  { key: 'cloud', label: 'Cloud', color: '#e8e4dc' },
  { key: 'charcoal', label: 'Charcoal', color: '#3a3f47' },
  { key: 'gold', label: 'Gold', color: '#d4a94a' }
];
export const BOTTOM_COLORS: LookOption[] = [
  { key: 'navy', label: 'Navy', color: '#2f4567' },
  { key: 'denim', label: 'Denim', color: '#3f6a9f' },
  { key: 'charcoal', label: 'Charcoal', color: '#33363d' },
  { key: 'earth', label: 'Earth', color: '#6b4a33' },
  { key: 'olive', label: 'Olive', color: '#5f6b3a' },
  { key: 'plum', label: 'Plum', color: '#5b3a63' },
  { key: 'sand', label: 'Sand', color: '#c9b28a' },
  { key: 'crimson', label: 'Crimson', color: '#8f2f3a' }
];
export const EXPRESSIONS: LookOption[] = [
  { key: 'smile', label: 'Smile' },
  { key: 'bright', label: 'Bright' },
  { key: 'calm', label: 'Calm' },
  { key: 'brave', label: 'Brave' },
  { key: 'shy', label: 'Shy' }
];
export const ACCESSORIES: LookOption[] = [
  { key: 'none', label: 'None' },
  { key: 'crown', label: 'Crown' },
  { key: 'hat', label: 'Sun hat' },
  { key: 'wizard-hat', label: 'Wizard hat' },
  { key: 'helmet', label: 'Helmet' },
  { key: 'glasses', label: 'Glasses' },
  { key: 'mask', label: 'Mask' },
  { key: 'cape-royal', label: 'Royal cape' },
  { key: 'cape-superhero', label: 'Hero cape' },
  { key: 'wings-fairy', label: 'Fairy wings' },
  { key: 'wings-angel', label: 'Angel wings' },
  { key: 'wings-butterfly', label: 'Butterfly wings' },
  { key: 'boots', label: 'Boots' }
];

const skin = '#f0b08a';
export const ARCHETYPES: ArchetypeOption[] = [
  { key: 'adventurer', label: 'Adventurer', tagline: 'Ready for the open road', defaults: { skin, hair: '#5a3624', eyes: '#6b3f1f', expression: 'smile', top: '#d9b77a', bottom: '#6b4a33', accessory: 'hat' } },
  { key: 'superhero', label: 'Superhero', tagline: 'Bright, bold and kind', defaults: { skin, hair: '#2c2430', eyes: '#3f6fb5', expression: 'bright', top: '#3b6fd0', bottom: '#c73f47', accessory: 'cape-superhero' } },
  { key: 'armored-hero', label: 'Armored Hero', tagline: 'Steady and sturdy', defaults: { skin: '#d99a6c', hair: '#2c2430', eyes: '#6b3f1f', expression: 'brave', top: '#9aa6b0', bottom: '#4c5560', accessory: 'helmet' } },
  { key: 'archer', label: 'Archer', tagline: 'Sharp eyes for the forest', defaults: { skin, hair: '#8a4424', eyes: '#3f8f5a', expression: 'brave', top: '#4f9a5f', bottom: '#6b4a33', accessory: 'none' } },
  { key: 'princess', label: 'Princess', tagline: 'Grace with a warm heart', defaults: { skin: '#f7dcc8', hair: '#e6c368', eyes: '#3f6fb5', expression: 'calm', top: '#e681a8', bottom: '#b04a78', accessory: 'crown' } },
  { key: 'king', label: 'King', tagline: 'A fair and cheerful ruler', defaults: { skin: '#b97a4e', hair: '#5a3624', eyes: '#6b3f1f', expression: 'calm', top: '#6b4fb8', bottom: '#8f2f3a', accessory: 'crown' } },
  { key: 'fairy', label: 'Fairy', tagline: 'A whisper of island magic', defaults: { skin: '#f7dcc8', hair: '#c25c7a', eyes: '#7a4fa3', expression: 'bright', top: '#7ce0c4', bottom: '#9a7ad1', accessory: 'wings-fairy' } },
  { key: 'wizard', label: 'Wizard', tagline: 'Curious mind, kind spells', defaults: { skin: '#d99a6c', hair: '#cfd6dc', eyes: '#3f6fb5', expression: 'calm', top: '#4b3f9a', bottom: '#333a63', accessory: 'wizard-hat' } },
  { key: 'knight', label: 'Knight', tagline: 'Courage with honor', defaults: { skin, hair: '#5a3624', eyes: '#3f8f5a', expression: 'brave', top: '#7e8894', bottom: '#3a3f47', accessory: 'helmet' } },
  { key: 'guardian', label: 'Guardian', tagline: 'A shield for family and friends', defaults: { skin: '#8b5a3c', hair: '#2c2430', eyes: '#6b3f1f', expression: 'brave', top: '#2f8f8a', bottom: '#6b4a33', accessory: 'cape-royal' } },
  ...heroStyles,
];

export const DEFAULT_LOOK: CharacterLook = {
  archetype: ARCHETYPES[0].key,
  ...ARCHETYPES[0].defaults
};

const HEX = /^#[0-9a-f]{6}$/i;

const pickColor = (list: LookOption[], value: unknown, fallback: string) =>
  list.find(item => item.key === value || item.color === value)?.color ?? fallback;

export function normalizeLook(value: unknown): CharacterLook {
  const raw = (value && typeof value === 'object' ? value : {}) as Partial<CharacterLook>;
  const archetype = ARCHETYPES.find(item => item.key === raw.archetype) ?? ARCHETYPES[0];
  return {
    archetype: archetype.key,
    face:['oval','soft','round'].includes(raw.face??'')?raw.face:'round',
    cut:['spikes','tail','swept','waves'].includes(raw.cut??'')?raw.cut:undefined,
    eyeShape:['keen','wide','classic'].includes(raw.eyeShape??'')?raw.eyeShape:'classic',
    skin: pickColor(SKIN_TONES, raw.skin, archetype.defaults.skin),
    hair: pickColor(HAIR_COLORS, raw.hair, archetype.defaults.hair),
    eyes: pickColor(EYE_COLORS, raw.eyes, archetype.defaults.eyes),
    expression: (EXPRESSIONS.some(item => item.key === raw.expression) ? raw.expression : archetype.defaults.expression) as Expression,
    top: pickColor(TOP_COLORS, raw.top, archetype.defaults.top),
    bottom: pickColor(BOTTOM_COLORS, raw.bottom, archetype.defaults.bottom),
    accessory: (ACCESSORIES.some(item => item.key === raw.accessory) ? raw.accessory : archetype.defaults.accessory) as Accessory
  };
}

export function lookFromArchetype(key: string): CharacterLook {
  const archetype = ARCHETYPES.find(item => item.key === key) ?? ARCHETYPES[0];
  return normalizeLook({ ...archetype.defaults, archetype: archetype.key });
}

// The world and its portrait use the same class for older saves. The
// profile itself keeps its original key, colours and accessories.
const legacyRoles = new Map([
  ['wizard','wizard'], ['archer','archer'], ['knight','sword'],
  ['princess','prince'], ['king','king']
]);
export function heroVisual(look:CharacterLook): CharacterLook | null {
  if (look.archetype.startsWith('hero-')) return look;
  const role=legacyRoles.get(look.archetype);
  return role ? { ...look, archetype: 'hero-'+role+'-0' } : null;
}

export function randomLook(random: () => number = Math.random): CharacterLook {
  const classic=ARCHETYPES.filter(a=>!a.key.startsWith("hero-"));
  const idx = (list: LookOption[]) => Math.floor(random() * list.length) % list.length;
  return {
    archetype: classic[Math.floor(random() * classic.length) % classic.length].key,
    skin: SKIN_TONES[idx(SKIN_TONES)].color!,
    hair: HAIR_COLORS[idx(HAIR_COLORS)].color!,
    eyes: EYE_COLORS[idx(EYE_COLORS)].color!,
    expression: EXPRESSIONS[idx(EXPRESSIONS)].key as Expression,
    top: TOP_COLORS[idx(TOP_COLORS)].color!,
    bottom: BOTTOM_COLORS[idx(BOTTOM_COLORS)].color!,
    accessory: ACCESSORIES[idx(ACCESSORIES)].key as Accessory
  };
}

export function lookSummary(look: CharacterLook): string {
  const archetype = ARCHETYPES.find(item => item.key === look.archetype)?.label ?? look.archetype;
  return archetype;
}
export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX.test(value);
}

/* ---------- texture color swaps (skin, hair, eyes, top, bottom) ---------- */

type Pixels = { data: Uint8ClampedArray; width: number; height: number; invertY: boolean };
type MaterialBase = { base: Pixels; invertY: boolean; current: BaseTexture | null; material: Material };
const materialBases = new WeakMap<Material, MaterialBase>();
const textureReads = new WeakMap<BaseTexture, Promise<Pixels | null>>();

function getBaseTexture(material: Material): BaseTexture | null {
  const mat = material as Material & { albedoTexture?: BaseTexture | null; diffuseTexture?: BaseTexture | null };
  return mat.albedoTexture ?? mat.diffuseTexture ?? null;
}

function readPixels(texture: BaseTexture): Promise<Pixels | null> {
  const cached = textureReads.get(texture);
  if (cached) return cached;
  const job = (async (): Promise<Pixels | null> => {
    try {
      if (typeof ImageData === 'undefined') return null;
      const size = texture.getSize();
      const pending = texture.readPixels();
      if (!pending) return null;
      const raw = await pending;
      if (!raw || !size || !size.width || !size.height) return null;
      const width = size.width, height = size.height;
      const bytes = raw instanceof Uint8Array
        ? raw
        : new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
      if (bytes.length < width * height * 4) return null;
      const data = new Uint8ClampedArray(width * height * 4);
      // GLB textures normally upload without a Y flip. Undo only the flip
      // actually applied at import so the painted atlas retains the mesh UVs.
      const invertY=(texture as Texture).invertY ?? false;
      for(let y=0;y<height;y++){
        const row=invertY?height-1-y:y;
        data.set(bytes.subarray(row*width*4,(row+1)*width*4),y*width*4);
      }
      return { data, width, height, invertY };
    } catch { return null; }
  })();
  textureReads.set(texture, job);
  return job;
}

const clampByte = (n: number) => Math.max(0, Math.min(255, Math.round(n)));

function paintLook(base: Pixels, look: CharacterLook): string | null {
  if (typeof document === 'undefined') return null;
  const { width, height, data } = base;
  const source = data;
  const out = new Uint8ClampedArray(source);
  // Bundled skater atlases share a torso region. The female rig uses dark
  // bodice panels and red sleeves, the male rig uses coral with white trim.
  const bundled=look.archetype.startsWith('hero-') && width===1024 && height===1024;
  const darkBodice=bundled && source[(700*width+320)*4]<80;
  const swatches = [
    hexRgb(look.skin), hexRgb(look.hair), hexRgb(look.eyes), hexRgb(look.top), hexRgb(look.bottom)
  ];
  const sums = [0, 0, 0, 0, 0], counts = [0, 0, 0, 0, 0];
  const kind = new Uint8Array(width * height);

  for (let y = 0; y < height; y++) {
    const fy = (y + 0.5) / height;
    for (let x = 0; x < width; x++) {
      const fx = (x + 0.5) / width;
      const i = (y * width + x) * 4;
      const r = source[i], g = source[i + 1], b = source[i + 2], a = source[i + 3];
      if (a < 16) continue;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      let cat = -1;
      if (bundled && fy>=0.478 && fx<0.625) {
        const redFabric=r>140 && g<145 && b<145 && r-g>55;
        const bodice=darkBodice && max<100 && max-min<20 && fx>0.12 && fx<0.51;
        if(redFabric || bodice)cat=3;
      } else if (fx > 0.24 && fx < 0.40 && fy > 0.18 && fy < 0.30 && max < 105 && max - min < 55) {
        cat = 2; // eye and brow pixels in the face area
      } else if (fy < 0.33 && fx < 0.64 && r >= 24 && r <= 130 && g < 74 && b < 64 && r > g + 10) {
        cat = 1; // hair
      } else if (r >= 188 && g >= 112 && g <= 202 && b >= 84 && b <= 178 && r - b > 45 && r - g > 22) {
        cat = 0; // skin
      } else if (fx >= 0.145 && fx <= 0.628 && fy >= 0.47 && fy <= 0.995 &&
        ((r > 145 && g < 118 && b < 118 && r - g > 55 && r - b > 55) || max < 74)) {
        cat = 3; // shirt and top
      } else if (fx >= 0.60 && fy >= 0.735 && ((b > r + 22 && b > 84) || max < 74)) {
        cat = 4; // trousers and leggings
      }
      if (cat < 0) continue;
      kind[y * width + x] = cat + 1;
      sums[cat] += lum;
      counts[cat]++;
    }
  }
  let painted = false;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const k = kind[y * width + x];
      if (!k) continue;
      const cat = k - 1;
      const i = (y * width + x) * 4;
      const r = source[i], g = source[i + 1], b = source[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const mean = counts[cat] ? sums[cat] / counts[cat] : 120;
      const scale = cat===3 && darkBodice
        ? Math.min(1.18,0.72+lum/240)
        : Math.max(0.5, Math.min(1.45, lum / Math.max(28, mean)));
      const target = swatches[cat];
      out[i] = clampByte(target[0] * scale);
      out[i + 1] = clampByte(target[1] * scale);
      out[i + 2] = clampByte(target[2] * scale);
      painted = true;
    }
  }
  if (!painted) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.putImageData(new ImageData(out, width, height), 0, 0);
  return canvas.toDataURL('image/png');
}

function hexRgb(hex: string): [number, number, number] {
  const value = isHexColor(hex) ? hex.slice(1) : 'f0b08a';
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
}

/** Apply the saved look colors to the loaded model's texture, with a soft tint fallback. */
const paintJobs=new WeakMap<AbstractMesh,symbol>();
// Babylon caches data textures by name, even when their pixels change.
let paintRevision=0;
export async function applyLookToModel(
  root: AbstractMesh, look: CharacterLook, scene: Scene, onLoad?: () => void
): Promise<void> {
  const job=Symbol();
  paintJobs.set(root,job);
  const materials = new Set<Material>();
  const meshes = [root, ...root.getChildMeshes()];
  for (const mesh of meshes) if (mesh.material) materials.add(mesh.material);
  for (const material of materials) {
    let entry = materialBases.get(material);
    if (!entry) {
      const texture = getBaseTexture(material);
      if (!texture) continue;
      const base = await readPixels(texture);
      if(root.isDisposed() || scene.isDisposed || paintJobs.get(root)!==job)return;
      if (!base) {
        // Fallback: a subtle whole-material tint in the chosen top color.
        const pbr = material as PBRMaterial;
        if (pbr.albedoColor) pbr.albedoColor = Color3.Lerp(Color3.White(), Color3.FromHexString(look.top), 0.3);
        continue;
      }
      entry = { base, invertY: base.invertY, current: null, material };
      materialBases.set(material, entry);
      root.onDisposeObservable.addOnce(()=>texture.dispose());
    }
    const url = paintLook(entry.base, look);
    if (!url) continue;
    const next = Texture.LoadFromDataString('explorer-look-'+(++paintRevision), url, scene, true, undefined, entry.invertY);
    const pbr = material as PBRMaterial & { diffuseTexture?: BaseTexture | null };
    if (pbr.albedoTexture) pbr.albedoTexture = next;
    else if (pbr.diffuseTexture) pbr.diffuseTexture = next;
    // The original imported texture is no longer referenced by the material.
    // Keep it until the owning model is removed in case other meshes share it.
    const previous = entry.current;
    entry.current = next;
    if (previous && previous !== next) previous.dispose();
  }
  onLoad?.();
}

/* ---------- modular accessories (cosmetic meshes attached to the model) ---------- */

export type HeroEmoteKind = 'wave' | 'dance' | 'jump' | 'celebrate' | 'attack' | 'defend' | 'cast' | 'fish' | 'ride' | 'interact' | 'feedPet' | 'sit' | 'turn';
/** A short pose: creator previews and in-world character actions both use it. */
export type HeroEmote = { kind: HeroEmoteKind; t: number };
export type Attachment = {
  kind: Accessory;
  root: TransformNode;
  animate: (time: number, moving: boolean, emote?: HeroEmote, frame?: HeroMotionFrame) => void;
};
/** Movement state that drives cloth and wing motion. 0..1 speed, signed turn rate. */
export const motionDrive = { speed: 0, turn: 0 };
type Bounds = { min: Vector3; max: Vector3 };

function solid(scene: Scene, name: string, hex: string, emissive = 0.08, alpha = 1): StandardMaterial {
  const material = new StandardMaterial(name, scene);
  material.diffuseColor = Color3.FromHexString(hex);
  material.specularColor = new Color3(0.18, 0.18, 0.18);
  material.emissiveColor = Color3.FromHexString(hex).scale(emissive);
  if (alpha < 1) { material.alpha = alpha; material.backFaceCulling = false; }
  return material;
}

export function buildAccessory(kind: Accessory, look: CharacterLook, scene: Scene, parent: TransformNode, bounds: Bounds): Attachment | null {
  if (kind === 'none') return null;
  const top = bounds.max.y, bottom = bounds.min.y;
  const h = Math.max(0.2, top - bottom);
  const cx = (bounds.min.x + bounds.max.x) / 2, cz = (bounds.min.z + bounds.max.z) / 2;
  const width = Math.max(0.1, bounds.max.x - bounds.min.x);
  const depth = Math.max(0.1, bounds.max.z - bounds.min.z);
  const headR = h * 0.132;
  const headY = top - headR * 1.15;
  const faceZ = cz + depth * 0.34 + headR * 0.32;
  const backZ = cz - depth * 0.3 - headR * 0.28;
  const root = new TransformNode('look ' + kind, scene);
  root.parent = parent;
  let animate: Attachment['animate'] = () => {};

  if (kind === 'crown' || kind === 'helmet' || kind === 'hat' || kind === 'wizard-hat') {
    const group = new TransformNode('look head ' + kind, scene);
    group.parent = root;
    group.position.set(cx, top, cz);
    if (kind === 'crown') {
      const gold = solid(scene, 'look crown gold', '#f2c85a', 0.35);
      const band = MeshBuilder.CreateCylinder('look crown band', { diameter: headR * 2.05, height: headR * 0.55, tessellation: 16 }, scene);
      band.material = gold; band.parent = group; band.position.y = -headR * 0.38;
      const ruby = solid(scene, 'look crown gem', '#e0485a', 0.4);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const spike = MeshBuilder.CreateCylinder('look crown spike', { diameterTop: 0, diameterBottom: headR * 0.34, height: headR * 0.62, tessellation: 8 }, scene);
        spike.material = gold; spike.parent = group;
        spike.position.set(Math.sin(angle) * headR * 1.02, -headR * 0.02, Math.cos(angle) * headR * 1.02);
        if (i % 2 === 0) {
          const gem = MeshBuilder.CreateSphere('look crown jewel', { diameter: headR * 0.2, segments: 6 }, scene);
          gem.material = ruby; gem.parent = group;
          gem.position.set(Math.sin(angle) * headR * 1.06, headR * 0.32, Math.cos(angle) * headR * 1.06);
        }
      }
    } else if (kind === 'helmet') {
      const steel = solid(scene, 'look helmet steel', look.top, 0.16);
      const dark = solid(scene, 'look helmet visor', '#2c3440', 0.05);
      const dome = MeshBuilder.CreateSphere('look helmet dome', { diameter: headR * 2.55, segments: 16 }, scene);
      dome.material = steel; dome.parent = group; dome.position.y = -headR * 0.95; dome.scaling.y = 0.82;
      const visor = MeshBuilder.CreateBox('look helmet visor', { width: headR * 1.7, height: headR * 0.42, depth: headR * 0.2 }, scene);
      visor.material = dark; visor.parent = group;
      visor.position.set(0, -headR * 1.12, faceZ - cz - headR * 0.15);
      const crest = MeshBuilder.CreateBox('look helmet crest', { width: headR * 0.22, height: headR * 0.55, depth: headR * 1.6 }, scene);
      crest.material = solid(scene, 'look helmet crest', '#e8c95c', 0.3); crest.parent = group; crest.position.y = -headR * 0.18;
    } else {
      const straw = kind === 'wizard-hat' ? look.top : '#e2c07c';
      const hat = solid(scene, 'look hat felt', straw, 0.08);
      const brim = MeshBuilder.CreateCylinder('look hat brim', { diameter: headR * 3.5, height: headR * 0.14, tessellation: 20 }, scene);
      brim.material = hat; brim.parent = group; brim.position.y = -headR * 0.28;
      const cone = MeshBuilder.CreateCylinder('look hat crown', { diameterTop: 0, diameterBottom: headR * 1.75, height: headR * (kind === 'wizard-hat' ? 2.3 : 1.35), tessellation: 16 }, scene);
      cone.material = hat; cone.parent = group;
      cone.position.y = headR * (kind === 'wizard-hat' ? 0.85 : 0.36);
      const band = MeshBuilder.CreateCylinder('look hat band', { diameter: headR * 1.82, height: headR * 0.24, tessellation: 16 }, scene);
      band.material = solid(scene, 'look hat band', kind === 'wizard-hat' ? '#f2c85a' : look.top, 0.25);
      band.parent = group; band.position.y = -headR * 0.1;
    }
  } else if (kind === 'glasses' || kind === 'mask') {
    const group = new TransformNode('look face ' + kind, scene);
    group.parent = root;
    group.position.set(cx, headY + headR * 0.04, faceZ);
    if (kind === 'glasses') {
      const frame = solid(scene, 'look glasses frame', '#2c3440', 0.05, 0.92);
      for (const side of [-1, 1]) {
        const ring = MeshBuilder.CreateTorus('look glasses lens', { diameter: headR * 0.72, thickness: headR * 0.1, tessellation: 18 }, scene);
        ring.material = frame; ring.parent = group;
        ring.rotation.x = Math.PI / 2;
        ring.position.x = side * headR * 0.42;
      }
      const bridge = MeshBuilder.CreateBox('look glasses bridge', { width: headR * 0.32, height: headR * 0.08, depth: headR * 0.08 }, scene);
      bridge.material = frame; bridge.parent = group;
    } else {
      const mask = MeshBuilder.CreateSphere('look mask', { diameter: headR * 1.62, segments: 12 }, scene);
      mask.material = solid(scene, 'look mask cloth', look.top, 0.05);
      mask.parent = group; mask.scaling.set(1, 0.42, 0.22); mask.position.z = headR * 0.12;
    }
  } else if (kind === 'cape-royal' || kind === 'cape-superhero') {
    const hero = kind === 'cape-superhero';
    const capeH = h * (hero ? 0.46 : 0.56), capeW = h * (hero ? 0.44 : 0.34);
    const capeRoot = new TransformNode('look cape pivot', scene);
    capeRoot.parent = root;
    capeRoot.position.set(cx, top - headR * 1.35, backZ);
    // Cloth is a short chain of panels. Each panel lags behind the one above
    // it, so the hem trails, lifts with speed and swings on turns.
    const clothMat = solid(scene, 'look cape color', hero ? look.top : '#8f2f3a', 0.05, 0.96);
    clothMat.backFaceCulling = false;
    const trimMat = solid(scene, 'look cape trim', '#f2c85a', 0.3, 0.96);
    trimMat.backFaceCulling = false;
    const rows = 3, segH = capeH / rows;
    const cloth: { node: TransformNode; angle: number; vel: number; side: number; sideVel: number }[] = [];
    let attachTo: TransformNode = capeRoot;
    for (let row = 0; row < rows; row++) {
      const seg = new TransformNode('look cape segment ' + row, scene);
      seg.parent = attachTo;
      seg.position.y = row === 0 ? -headR * 0.1 : -segH;
      const w = capeW * (1 - row * 0.07);
      const panel = MeshBuilder.CreatePlane('look cape cloth ' + row, { width: w, height: segH * 1.05 }, scene);
      panel.parent = seg; panel.position.y = -segH / 2; panel.material = clothMat;
      if (row === rows - 1) {
        const hem = MeshBuilder.CreatePlane('look cape hem ' + row, { width: w, height: segH * 0.2 }, scene);
        hem.parent = seg; hem.position.set(0, -segH * 0.9, -0.006); hem.material = trimMat;
      }
      cloth.push({ node: seg, angle: row === 0 ? 0.08 : 0.05, vel: 0, side: 0, sideVel: 0 });
      attachTo = seg;
    }
    const collar = MeshBuilder.CreateTorus('look cape collar', { diameter: headR * 1.95, thickness: headR * 0.16, tessellation: 16 }, scene);
    collar.material = trimMat;
    collar.parent = capeRoot; collar.position.y = capeH * 0.02;
    let lastCape = 0;
    animate = (time, moving) => {
      const dt = Math.min(0.05, Math.max(0.008, time - lastCape)); lastCape = time;
      const speed = motionDrive.speed, turn = motionDrive.turn;
      for (let i = 0; i < cloth.length; i++) {
        const c = cloth[i];
        const wave = Math.sin(time * (1.7 + speed * 6.5) - i * 0.8);
        // Higher rows are stiffer; the hem trails and flaps the most.
        const target = 0.07 + speed * (0.17 + i * 0.07) +
          wave * (0.015 + i * 0.012 + speed * (0.015 + i * 0.02));
        c.vel += (target - c.angle) * (60 - i * 14) * dt;
        c.vel *= Math.exp(-(8.5 - i * 0.8) * dt);
        c.angle += c.vel * dt;
        c.node.rotation.x = c.angle;
        // Swing sideways when the body turns, and ripple a little in idle wind.
        const swayTarget = Math.max(-0.35, Math.min(0.35,
          -turn * (0.025 + i * 0.02) + Math.sin(time * 1.1 - i * 0.9) * 0.018 * (1 - speed * 0.5)));
        c.sideVel += (swayTarget - c.side) * 34 * dt;
        c.sideVel *= Math.exp(-5.5 * dt);
        c.side += c.sideVel * dt;
        c.node.rotation.z = c.side;
      }
    };
  } else if (kind === 'wings-fairy' || kind === 'wings-angel' || kind === 'wings-butterfly') {
    const color = kind === 'wings-angel' ? '#fff8ea' : kind === 'wings-fairy' ? '#9fe8ff' : '#f39ac1';
    const alpha = kind === 'wings-angel' ? 0.78 : 0.82;
    const pivot = new TransformNode('look wings pivot', scene);
    pivot.parent = root;
    // The wing pair joins between the shoulder blades. Put that join on the
    // upper back so the wings touch the body instead of floating behind it.
    // Push the join a little farther back so the wings do not sink into the back.
    pivot.position.set(cx, top - h * 0.32, cz - depth * 0.30 - headR * 0.10);
    const wingW = headR * (kind === 'wings-angel' ? 3.9 : 3.25);
    const wingH = headR * (kind === 'wings-angel' ? 2.8 : 2.35);
    const wingMat = solid(scene, 'look wing color', color, 0.18, alpha);
    const tipMat = solid(scene, 'look wing tip color', look.top, 0.16, alpha * 0.9);
    const shapeMeshes: Mesh[] = [];
    const lobe = (node: TransformNode, material: typeof wingMat, name: string, w: number, l: number, x: number, y: number, tilt: number) => {
      const leaf = MeshBuilder.CreateSphere(name, { diameter: 1, segments: 10 }, scene);
      leaf.parent = node; leaf.position.set(x, y, 0);
      leaf.scaling.set(w, l, Math.min(w, l) * 0.12); leaf.rotation.z = tilt;
      leaf.material = material; shapeMeshes.push(leaf);
      return leaf;
    };
    // Wing root sits inside the back so the wings stay joined to the body.
    lobe(pivot, wingMat, 'look wing root', wingW * 0.3, wingH * 0.5, 0, wingH * 0.04, 0);
    const pairs: { side: TransformNode; sideDir: number; upper: boolean }[] = [];
    for (const dir of [-1, 1]) {
      const node = new TransformNode('look wing side', scene);
      node.parent = pivot;
      // Two rounded lobes per side read as wings, not one flat rectangle.
      lobe(node, wingMat, 'look wing upper', wingW * 0.7, wingH * 0.62, dir * wingW * 0.34, wingH * 0.2, dir * 0.42);
      lobe(node, wingMat, 'look wing lower', wingW * 0.5, wingH * 0.5, dir * wingW * 0.28, -wingH * 0.3, -dir * 0.3);
      lobe(node, tipMat, 'look wing tip', wingW * 0.34, wingH * 0.3, dir * wingW * 0.5, wingH * 0.36, dir * 0.5);
      pairs.push({ side: node, sideDir: dir, upper: true });
    }
    // CC0 wing pair (Mint, white angel wings) with the game's tint per kind.
    // The simple shapes above show until the model is ready and are a fallback.
    const mount = new TransformNode('look wing model', scene);
    mount.parent = pivot;
    // The model's arch faces forward over the shoulders and its long feathers
    // hang behind, so it faces the same way as the character.
    const tilt = new TransformNode('look wing tilt', scene);
    tilt.parent = mount;
    tilt.rotation.x = 0.12;
    const span = headR * (kind === 'wings-angel' ? 8.6 : 7.6);
    const wingScale = span / 1.89;
    // The model's join point is above its origin; offset it onto the pivot.
    const joinY = 0.29 * wingScale, joinZ = 0.06 * wingScale;
    let modelReady = false, released = false;
    root.onDisposeObservable.add(() => { released = true; });
    void SceneLoader.ImportMeshAsync('', '/models/', 'wing-pair.glb', scene).then((loaded) => {
      const holder = loaded.meshes[0];
      if (released) { holder.dispose(false, true); return; }
      holder.parent = tilt;
      holder.position.set(0, -joinY, -joinZ);
      holder.rotation.set(0, 0, 0);
      holder.scaling.setAll(wingScale);
      for (const mesh of loaded.meshes) {
        mesh.isPickable = false;
        const pbr = mesh.material as PBRMaterial | null;
        if (pbr && 'albedoColor' in pbr) {
          pbr.albedoColor = Color3.FromHexString(color);
          pbr.metallic = 0; pbr.roughness = 0.9;
          pbr.backFaceCulling = false;
          if (alpha < 1) { pbr.alpha = alpha; pbr.transparencyMode = Material.MATERIAL_ALPHABLEND; }
        }
      }
      for (const leaf of shapeMeshes) leaf.dispose();
      modelReady = true;
    }).catch((error) => console.warn('Wing model failed to load', error));
    let wingSwing = 0, wingSwingVel = 0, wingTilt = 0.12, wingTiltVel = 0, wingLast = 0;
    animate = (time, moving) => {
      const dt = Math.min(0.05, Math.max(0.008, time - wingLast)); wingLast = time;
      const drive = motionDrive.speed, turn = motionDrive.turn;
      if (modelReady) {
        // Springy wing beat: light in idle, louder at speed, and lagging on turns.
        const targetSwing = Math.sin(time * (moving ? 8.5 : 2.6)) * (0.12 + drive * 0.24) - turn * 0.06;
        wingSwingVel += (targetSwing - wingSwing) * 70 * dt;
        wingSwingVel *= Math.exp(-7 * dt);
        wingSwing += wingSwingVel * dt;
        mount.rotation.y = wingSwing;
        const targetTilt = 0.12 + drive * 0.12 + Math.sin(time * 2.2 + 0.6) * 0.03;
        wingTiltVel += (targetTilt - wingTilt) * 55 * dt;
        wingTiltVel *= Math.exp(-6 * dt);
        wingTilt += wingTiltVel * dt;
        tilt.rotation.x = wingTilt;
        return;
      }
      const swing = Math.sin(time * (moving ? 9 : 3.2)) * (0.14 + drive * 0.32) - turn * 0.16;
      for (const item of pairs) item.side.rotation.y = item.sideDir * (0.35 + swing);
    };
  } else if (kind === 'boots') {
    const group = new TransformNode('look boots', scene);
    group.parent = root;
    const shade = Color3.FromHexString(look.bottom).scale(0.7).toHexString();
    const leather = solid(scene, 'look boot leather', shade, 0.05);
    for (const side of [-1, 1]) {
      const boot = MeshBuilder.CreateCylinder('look boot', { diameter: headR * 0.95, height: headR * 0.8, tessellation: 10 }, scene);
      boot.material = leather; boot.parent = group;
      boot.position.set(cx + side * width * 0.17, bottom + headR * 0.4, cz + depth * 0.05);
    }
  }
  if (!root.getChildMeshes().length) { root.dispose(); return null; }
  return { kind, root, animate };
}
