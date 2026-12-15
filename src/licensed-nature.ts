import { Scene, SceneLoader, Vector3 } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

/**
 * Optional CC0 Kenney scenery. The original meshes remain in place if an asset
 * fails to load; this pass never changes colliders, terrain, or player controls.
 * Source: https://github.com/Hidencod/tge-assets (Kenney, CC0-1.0).
 * Three small GLB models are bundled in public/assets/kenney/.
 */
export async function addLicensedNature(scene: Scene): Promise<void> {
  const root = '/assets/kenney/';
  const placements = [
    { file: 'tree-palm.glb', x: -78, z: 25, size: 4.4 },
    { file: 'tree-palm.glb', x: 77, z: 29, size: 4.1 },
    { file: 'tree-oak.glb', x: -72, z: -12, size: 4.5 },
    { file: 'tree-oak.glb', x: 70, z: -12, size: 4.3 },
    { file: 'tree-detailed.glb', x: -71, z: 67, size: 4.2 },
    { file: 'tree-detailed.glb', x: 71, z: 67, size: 4.2 },
  ] as const;
  // Import each unique model once and reuse cloned meshes; no added colliders.
  for (const file of [...new Set(placements.map(p => p.file))]) {
    if (scene.isDisposed) return;
    try {
      const result = await SceneLoader.ImportMeshAsync('', root, file, scene);
      if (scene.isDisposed) return;
      const base = result.meshes[0];
      if (!base) continue;
      base.setEnabled(false);
      for (const p of placements.filter(p => p.file === file)) {
        const copy = base.clone('CC0 Kenney ' + file + ' ' + p.x, null);
        if (!copy) continue;
        copy.position = new Vector3(p.x, 0, p.z);
        copy.scaling.setAll(p.size);
        copy.setEnabled(true);
        copy.getChildMeshes().forEach(mesh => { mesh.checkCollisions = false; mesh.isPickable = false; });
      }
    } catch (error) {
      console.warn('Optional CC0 scenery unavailable:', file, error);
    }
  }
}
