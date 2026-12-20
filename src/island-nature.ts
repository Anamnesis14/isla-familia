import { AssetContainer, Scene, SceneLoader, TransformNode, Vector3 } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

/** The same licensed Quaternius CC0 models already used in Bayanihan.
 * Instanced tree geometry creates richer village silhouettes without another
 * asset pack or duplicating expensive vertex and texture buffers per tree.
 * See public/models/NATURE-CREDITS.md for the original source and license.
 */
type Destination={id:string;center:Vector3;node:TransformNode};
type TreePlacement={id:string;x:number;z:number;variant:number;scale:number};
const positions:TreePlacement[]=[
  // Farm orchard is supplemented, not displaced; leave the central fields open.
  {id:'farm',x:-37,z:-23,variant:1,scale:.72},
  {id:'farm',x:38,z:18,variant:0,scale:.74},
  {id:'farm',x:-36,z:32,variant:2,scale:.82},
  // Fishing: shady bank near huts and docks, no blocking the central pier.
  {id:'fishing',x:-31,z:-28,variant:1,scale:.82},
  {id:'fishing',x:35,z:-25,variant:2,scale:.86},
  {id:'fishing',x:34,z:30,variant:0,scale:.68},
  {id:'fishing',x:-40,z:12,variant:2,scale:.68},
  {id:'fishing',x:40,z:10,variant:1,scale:.66},
  // Additional perimeter canopy fills empty shore silhouettes without
  // obstructing docks, bridge arrivals or the village's walkable center.
  {id:'fishing',x:-44,z:-7,variant:0,scale:.69},
  {id:'fishing',x:44,z:-4,variant:1,scale:.65},
  {id:'fishing',x:-24,z:40,variant:2,scale:.73},
  {id:'fishing',x:25,z:39,variant:0,scale:.72},
  // Market shade stays outside the ring of inward-facing stores.
  {id:'market',x:-41,z:19,variant:0,scale:.68},
  {id:'market',x:39,z:23,variant:1,scale:.72},
  {id:'market',x:-39,z:-28,variant:2,scale:.66},
  {id:'market',x:39,z:-29,variant:0,scale:.64},
  // Extra mature trees define the silhouette of the enchanted forest.
  {id:'forest',x:-43,z:-12,variant:2,scale:1.25},
  {id:'forest',x:43,z:-11,variant:1,scale:1.15},
  {id:'forest',x:-30,z:32,variant:0,scale:1.12},
  {id:'forest',x:28,z:36,variant:2,scale:1.30},
  {id:'forest',x:-42,z:23,variant:1,scale:1.16},
  {id:'forest',x:40,z:18,variant:0,scale:1.12},
  {id:'forest',x:-42,z:-34,variant:0,scale:1.05},
  {id:'forest',x:42,z:-33,variant:2,scale:1.04},
  {id:'forest',x:-24,z:-43,variant:1,scale:1.09},
  {id:'forest',x:24,z:43,variant:1,scale:1.08},
  // Festival: greenery is a soft backdrop, stage and fiesta court unobstructed.
  {id:'festival',x:-37,z:-27,variant:1,scale:.91},
  {id:'festival',x:37,z:-28,variant:0,scale:.88},
  {id:'festival',x:-39,z:30,variant:2,scale:.85},
  {id:'festival',x:40,z:29,variant:1,scale:.74},
  {id:'festival',x:-42,z:4,variant:0,scale:.71},
  // Training spectators retain clear routes around the arena.
  {id:'fighting',x:-39,z:35,variant:1,scale:.82},
  {id:'fighting',x:38,z:35,variant:0,scale:.79},
  {id:'fighting',x:-42,z:-26,variant:2,scale:.68},
  {id:'fighting',x:42,z:-25,variant:1,scale:.69}
];

// A per-scene cache avoids downloading and decoding the same licensed GLBs
// every time a visitor crosses between islands. Do not load unused species.
const assetCache=new WeakMap<Scene,Map<string,Promise<AssetContainer>>>();
function getSharedNature(scene:Scene,file:string):Promise<AssetContainer>{
  let byFile=assetCache.get(scene);
  if(!byFile){byFile=new Map();assetCache.set(scene,byFile);}
  let loading=byFile.get(file);
  if(!loading){
    loading=SceneLoader.LoadAssetContainerAsync('/models/',file,scene);
    byFile.set(file,loading);
  }
  return loading;
}

/** Populate only the approached destination; never instantiate faraway trees. */
export async function installIslandNature(scene:Scene,destinations:Destination[],destinationId='forest'):Promise<number> {
  const selected=positions.map((p,i)=>({p,i})).filter(({p})=>p.id===destinationId);
  if(!selected.length)return 0;
  const farmRoot=destinationId==='farm'?new TransformNode('Farm Village textured nature',scene):null;
  const byId=new Map(destinations.map(d=>[d.id,d]));
  let installed=0;
  const filenames=['nature-tree1.glb','nature-tree2.glb','nature-tree3.glb'];
  const heights=[7.265,7.643,9.438];
  await Promise.allSettled(filenames.map(async(file,variant)=>{
    if(!selected.some(({p})=>p.variant===variant))return;
    const container=await getSharedNature(scene,file);
    for(const {p,i} of selected){
      if(p.variant!==variant)continue;
      let holder:TransformNode|undefined;
      try{
        const parent=p.id==='farm'?farmRoot:byId.get(p.id)?.node;
        if(!parent)continue;
        const meshes=container.instantiateModelsToScene(n=>'island nature '+p.id+' '+i+' '+n,false,{doNotInstantiate:false});
        holder=new TransformNode('licensed textured '+p.id+' tree '+i,scene);
        const size=6.8*p.scale/heights[variant];
        const center=p.id==='farm'?new Vector3(0,0,205):byId.get(p.id)!.center;
        holder.position.set(center.x+p.x,.2428*size+.09,center.z+p.z);
        holder.scaling.setAll(size);
        holder.rotation.y=i*2.399;
        holder.parent=parent;
        for(const node of meshes.rootNodes)if(node instanceof TransformNode)node.parent=holder;
        const children=holder.getChildMeshes();
        if(!children.some(m=>m.getTotalVertices()>0))throw new Error('Empty glTF tree');
        for(const mesh of children){mesh.isPickable=false;mesh.checkCollisions=false;}
        installed++;
      }catch(error){
        holder?.dispose();
        console.warn('Optional outer-island nature fallback',error);
      }
    }
  }));
  scene.metadata={...scene.metadata,outerVillageLicensedTrees:(Number(scene.metadata?.outerVillageLicensedTrees)||0)+installed};
  return installed;
}
