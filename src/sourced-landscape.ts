import { Scene, SceneLoader, type AbstractMesh } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

/**
 * Curated CC0 GLB environment models by Quaternius. All 9 models are
 * stored locally under /models/sourced; nothing is fetched from a third-party
 * host at runtime. Placements are fixed for consistent multiplayer maps.
 * Each file loads once and is cloned for vegetation; all models are decorative,
 * not pickable, and never change movement collision or quest logic.
 *
 * Asset provenance: ASSET_PROVENANCE.md.
 */
type Spot = readonly [x: number, z: number, groundY?: number];
type Set = { file: string; height: number; positions: Spot[] };

function ring(xs: readonly number[], zs: readonly number[]): Spot[] {
  return xs.flatMap((x, i) => zs.filter((_, j) => (i + j) % 2 === 0).map(z => [x, z] as Spot));
}

const FLOWERS: Spot[] = [
  // Raised plaza planters are decorated by plaza-blooms.ts instead of tiny GLB stems.
  [-61,7],[-60,17],[-61,28],[-60,47],[-34,13],[-33,22],
  [-21,-54],[21,-54],[-35,-63],[35,-63],[48,60],[-48,60],
  [27,57],[-27,57],[48,10],[-49,11],[52,-15],[-51,-12],
  [13,25],[-13,25],[-22,-25],[22,-25]
];

const SETS: Set[] = [
  { file: 'quaternius-commontree-1.glb', height: 9.8, positions: [
    [-76,-73],[-62,-71],[-44,-74],[-27,-73],[-72,64],[-58,69],[-31,71],
    [-68,-35],[-69,35],[-21,-20],[17,-19]
  ]},
  { file: 'quaternius-commontree-3.glb', height: 9.3, positions: [
    [76,-73],[62,-71],[44,-74],[27,-73],[72,64],[58,69],[31,71],
    [68,-35],[69,35],[18,20],[-19,20]
  ]},
  { file: 'quaternius-birchtree-2.glb', height: 8.3, positions: [
    [-52,50],[-22,57],[20,56],[46,52],[-46,-51],[34,-51],[-28,10],[28,10]
  ]},
  { file: 'quaternius-palmtree-2.glb', height: 9.6, positions: [
    [65,-48],[76,-31],[66,-14],[74,8],[62,47]
  ]},
  { file: 'quaternius-bush-1.glb', height: 1.25, positions: [
    ...ring([-74,-67,-61,-54,-48,-42,-36], [9,24,43,59]),
    [41,11],[47,14],[53,18],[25,56],[-25,56]
  ]},
  { file: 'quaternius-bushberries-1.glb', height: 1.5, positions: [
    [-57,-36],[-61,-41],[-52,-44],[-68,-27],[-57,35],[-61,42],
    [44,48],[52,51],[41,-56],[48,-60],[-46,-59],[-53,-61]
  ]},
  { file: 'quaternius-flowers.glb', height: .92, positions: FLOWERS },
  { file: 'quaternius-grass.glb', height: .85, positions: [
    ...ring([-81,-76,-70,70,76,81], [-67,-56,-43,-31,31,43,56,67])
  ]},
  { file: 'quaternius-rock-moss-2.glb', height: 1.2, positions: [
    [-81,-48],[-79,-25],[-81,16],[-78,55],[-62,79],[-40,81],
    [81,-49],[79,-23],[81,18],[78,57],[62,79],[40,81]
  ]}
];

async function placeSet(scene: Scene, spec: Set): Promise<number> {
  try {
    const imported = await SceneLoader.ImportMeshAsync('', '/models/sourced/', spec.file, scene);
    const root = imported.meshes[0];
    if (!root || spec.positions.length === 0) throw new Error('Missing GLB root');
    const bounds = root.getHierarchyBoundingVectors();
    const height = bounds.max.y - bounds.min.y;
    if (!Number.isFinite(height) || height < .001) throw new Error('Invalid model size');
    const scale = spec.height / height;
    const bottom = bounds.min.y;
    root.scaling.scaleInPlace(scale);
    for (const mesh of [root, ...root.getChildMeshes()] as AbstractMesh[]) {
      mesh.checkCollisions = false;
      mesh.isPickable = false;
    }
    spec.positions.forEach(([x,z,groundY=0], i) => {
      const variation = .88 + ((i * 7) % 11) * .025;
      const placed = i === 0 ? root : root.clone('CC0 '+spec.file+' '+i, null, false);
      if (!placed) return;
      if (i !== 0) placed.scaling.scaleInPlace(variation);
      placed.position.set(x, groundY - bottom * scale * (i === 0 ? 1 : variation), z);
      placed.rotation.y = i * 2.399963229728653;
    });
    return spec.positions.length;
  } catch (error) {
    console.warn('CC0 environment asset unavailable:', spec.file, error);
    return 0;
  }
}

export function createSourcedLandscape(scene: Scene): void {
  void Promise.all(SETS.map(spec => placeSet(scene, spec))).then(counts => {
    scene.metadata = { ...(scene.metadata || {}), cc0NatureModelsLoaded: counts.filter(n => n > 0).length,
      cc0NatureInstances: counts.reduce((sum, n) => sum+n,0) };
    if (counts.some(n => n === 0)) console.warn('Some sourced models could not be loaded', counts);
  });
}
