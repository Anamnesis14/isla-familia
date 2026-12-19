import type { Mesh, StandardMaterial } from '@babylonjs/core';

/** A shared paint does not imply a shared vertex format. In particular a
 * handmade gable may lack UVs while the porch that uses its paint has them.
 * Babylon rejects a mixed merge, which used to restart a whole village. */
export function* compatibleBatches(byMaterial:Map<StandardMaterial,Mesh[]>){
  for(const [material,meshes] of byMaterial){
    const layouts=new Map<string,Mesh[]>();
    for(const mesh of meshes){
      const key=mesh.getVerticesDataKinds().sort().join('|');
      let group=layouts.get(key);
      if(!group)layouts.set(key,group=[]);
      group.push(mesh);
    }
    for(const group of layouts.values())yield [material,group] as const;
  }
}
