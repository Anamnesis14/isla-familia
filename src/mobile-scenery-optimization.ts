import { Mesh, Scene, StandardMaterial } from '@babylonjs/core';

/**
 * Street props are original, static scenery. Merge only adjacent districts
 * with the same material: nearby flowers and lantern trim stay crisp, while
 * a phone renders a handful of batches instead of hundreds of draw calls.
 *
 * This intentionally does NOT merge buildings, player collisions, church
 * animation, floating UI labels, home parcels, or any later-loaded GLB.
 */
export function batchBayanihanStreet(scene:Scene,originals:readonly Mesh[]):number {
  const materials=new WeakMap<StandardMaterial,number>();
  const groups=new Map<string,Mesh[]>();
  let nextId=0;
  for(const mesh of originals){
    if(mesh.isDisposed() || mesh.checkCollisions || mesh.parent ||
       mesh.skeleton || mesh.morphTargetManager || mesh.actionManager ||
       !(mesh.material instanceof StandardMaterial))continue;
    let id=materials.get(mesh.material);
    if(id===undefined){id=nextId++;materials.set(mesh.material,id);}
    const district=mesh.position.z>15?'north':mesh.position.z< -15?'south':'plaza';
    const key=district+':'+id;
    const list=groups.get(key)??[];
    list.push(mesh);groups.set(key,list);
  }
  let removed=0;
  for(const [key,meshes] of groups){
    if(meshes.length<2)continue;
    try{
      const material=meshes[0].material;
      const combined=Mesh.MergeMeshes(meshes,true,true);
      if(!combined)continue;
      combined.name='Bayanihan painted street batch '+key;
      combined.material=material;
      combined.isPickable=false;combined.checkCollisions=false;
      combined.receiveShadows=false;
      combined.freezeWorldMatrix();
      removed+=meshes.length-1;
    }catch(error){
      console.warn('Avenue scenery batching left original meshes intact',key,error);
    }
  }
  scene.metadata={...scene.metadata,mergedStreetDrawCalls:removed};
  return removed;
}

/** Deliberately conservative ranges: only tiny nonessential details disappear
 * when they would occupy a few pixels; original large structures never vanish.
 * Distance uses the player's world position, not a camera zoom threshold.
 */
export function detailDrawDistance(radius:number):number {
  if(!Number.isFinite(radius)||radius<=0)return Infinity;
  if(radius<.35)return 48;
  if(radius<.9)return 72;
  if(radius<1.75)return 105;
  if(radius<3.5)return 145;
  return Infinity;
}
export function shouldShowDetail(distance:number,drawDistance:number,wasVisible:boolean):boolean {
  if(!Number.isFinite(distance))return wasVisible;
  if(!Number.isFinite(drawDistance))return true;
  // 8m hysteresis prevents foliage flicker at the edge of a cull band.
  return distance<=(drawDistance+(wasVisible?8:-8));
}

type Detail={mesh:Mesh;x:number;z:number;draw:number;shown:boolean};
export function createBayanihanDetailLod(scene:Scene){
  const details:Detail[]=[];
  // Never affect gameplay meshes, navigation, the church's cutaway roof,
  // imported characters, interactive objects, animated water or transport.
  const excluded=/(?:basilica|church|chapel|player|avatar|npc |vendor|guide|character|animated|fountain|water|ocean|sea\b|shore|coast|terrain|ground|bridge|landing|station|jeepney|sky|cloud|bird|shadow|bell|candle|plot|residential|house|sari-sari|store|sign|arch|door|window|marker|billboard)/i;
  for(const mesh of scene.meshes){
    if(!(mesh instanceof Mesh)||mesh.parent||mesh.isDisposed()||
       !mesh.isVisible||!mesh.isEnabled()||mesh.checkCollisions||
       mesh.skeleton||mesh.morphTargetManager||mesh.actionManager||
       mesh.thinInstanceCount>0||excluded.test(mesh.name))continue;
    try{
      mesh.computeWorldMatrix(true);
      const sphere=mesh.getBoundingInfo().boundingSphere;
      const center=sphere.centerWorld,radius=sphere.radiusWorld;
      const draw=detailDrawDistance(radius);
      if(!Number.isFinite(draw) || !Number.isFinite(center.x)||
         !Number.isFinite(center.z)||Math.hypot(center.x,center.z)>119)continue;
      details.push({mesh,x:center.x,z:center.z,draw,shown:true});
    }catch{/* Optional scenery may lack bounding information. */}
  }
  let lastX=NaN,lastZ=NaN,hidden=0;
  const update=(x:number,z:number)=>{
    if(!Number.isFinite(x)||!Number.isFinite(z))return;
    // Hysteresis handles the visual transition. The costly scan only occurs
    // after the player moves 3m, including instantly on jeepney arrival.
    if(Number.isFinite(lastX) && Math.hypot(x-lastX,z-lastZ)<3)return;
    lastX=x;lastZ=z;
    for(const item of details){
      if(item.mesh.isDisposed())continue;
      const d=Math.hypot(x-item.x,z-item.z);
      const show=shouldShowDetail(d,item.draw,item.shown);
      if(show===item.shown)continue;
      item.shown=show;
      item.mesh.setEnabled(show);
      hidden+=show?-1:1;
    }
    scene.metadata={...scene.metadata,mobileSceneryCandidates:details.length,
      mobileSceneryHidden:hidden};
  };
  return {update,stats:()=>({candidates:details.length,hidden})};
}
