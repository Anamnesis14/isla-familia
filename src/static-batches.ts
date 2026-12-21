import { Mesh, StandardMaterial, type AbstractMesh } from '@babylonjs/core';

/** A shared paint does not imply a shared vertex format. In particular a
 * handmade gable may lack UVs while the porch that uses its paint has them.
 * Babylon rejects a mixed merge, which used to restart a whole village. */
export function* compatibleBatches(byMaterial: Map<StandardMaterial, Mesh[]>) {
  for (const [material, meshes] of byMaterial) {
    const layouts = new Map<string, Mesh[]>();
    for (const mesh of meshes) {
      const key = mesh.getVerticesDataKinds().sort().join('|');
      let group = layouts.get(key);
      if (!group) layouts.set(key, (group = []));
      group.push(mesh);
    }
    for (const group of layouts.values()) yield [material, group] as const;
  }
}

/** Only pass the stationary bridge trim created synchronously after the deck.
 * The actual walking surface keeps its material, UVs and navigation geometry. */
export function batchBridgeTrim(parts: readonly AbstractMesh[], bridge: string) {
  const paints = new Map<StandardMaterial, Mesh[]>();
  for (const part of parts) {
    if (
      !(part instanceof Mesh) ||
      !(part.material instanceof StandardMaterial) ||
      part.parent ||
      part.checkCollisions ||
      part.skeleton ||
      part.morphTargetManager ||
      part.actionManager
    )
      continue;
    const list = paints.get(part.material) ?? [];
    list.push(part);
    paints.set(part.material, list);
  }
  for (const [paint, pieces] of compatibleBatches(paints)) {
    if (pieces.length < 2) continue;
    const mesh = Mesh.MergeMeshes(pieces, true, true);
    if (!mesh) continue;
    mesh.name = bridge + ' trim ' + paint.name;
    mesh.material = paint;
    mesh.isPickable = false;
    mesh.freezeWorldMatrix();
  }
}
