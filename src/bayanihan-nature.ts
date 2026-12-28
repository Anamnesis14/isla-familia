import { Mesh, Scene, SceneLoader, TransformNode } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { GARDEN_PLAN, type VillageTree } from './bayanihan-landscape-layout';

/** CC0 nature models from Quaternius, via skyline-run. One shared container per
 * species, instanced geometry/materials, independent of collision/layout. */
export type NatureFallback = { tree: VillageTree; visuals: Mesh[] };
export async function installTexturedNature(scene: Scene, trees: NatureFallback[]) {
  const files = ['nature-tree1.glb','nature-tree2.glb','nature-tree3.glb'];
  const modelHeights = [7.265,7.643,9.438];
  const results = await Promise.allSettled(files.map(async (file,index) => {
    const container = await SceneLoader.LoadAssetContainerAsync('/models/',file,scene);
    let count=0;
    trees.forEach(({tree,visuals},i)=>{
      if(i%3!==index)return;
      let holder:TransformNode|undefined;
      try {
        const entries=container.instantiateModelsToScene(n=>'nature '+i+' '+n,false,{doNotInstantiate:false});
        holder=new TransformNode('textured tree '+i,scene);
        const factor=6.5*tree.scale/modelHeights[index];
        holder.position.set(tree.x,.2428*factor,tree.z);
        holder.scaling.setAll(factor);
        holder.rotation.y=i*2.399;
        for(const node of entries.rootNodes)if(node instanceof TransformNode)node.parent=holder;
        const meshes=holder.getChildMeshes();
        if(!meshes.some(m=>m.getTotalVertices()>0))throw new Error('Empty nature model');
        for(const m of meshes){m.checkCollisions=false;m.isPickable=false;}
        for(const m of visuals)m.setEnabled(false);
        count++;
      }catch(e){holder?.dispose();console.warn('Tree fallback retained',e);}
    });
    return count;
  }));
  let shrubs=0;
  try {
    const container=await SceneLoader.LoadAssetContainerAsync('/models/','gumamela.glb',scene);
    for(const [i,bed] of GARDEN_PLAN.entries()){
      // Small decorative shrubs remain inside existing garden beds.
      const entries=container.instantiateModelsToScene(n=>'gumamela '+i+' '+n,false,{doNotInstantiate:false});
      const holder=new TransformNode('garden textured shrub '+i,scene);
      holder.position.set(bed.x, .22, bed.z);
      holder.scaling.setAll(Math.min(1.2, bed.r * .54) * (1 - .055 * (i % 3)));
      holder.rotation.y = i * 2.399;
      for(const node of entries.rootNodes)if(node instanceof TransformNode)node.parent=holder;
      for(const m of holder.getChildMeshes()){m.isPickable=false;m.checkCollisions=false;}
      shrubs++;
    }
  }catch(e){console.warn('Optional textured shrubs unavailable',e);}
  const loaded=results.reduce((n,r)=>n+(r.status==='fulfilled'?r.value:0),0);
  scene.metadata={...scene.metadata,quaterniusTrees:loaded,gumamelaShrubs:shrubs};
}
