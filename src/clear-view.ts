import type { AbstractMesh, ArcRotateCamera, Scene } from '@babylonjs/core';

type Point={x:number;y:number;z:number};
type Bounds={x:number;z:number;halfWidth:number;halfDepth:number;bottom:number;top:number;angle?:number};

/** Clip a finite sight line to a rotated box. A roof behind the avatar or
 * behind the lens must stay visible. The camera target is above the head. */
export function crossesView(eye:Point,target:Point,box:Bounds,margin=.28){
  const x=target.x-box.x,z=target.z-box.z;
  const dx=eye.x-target.x,dz=eye.z-target.z;
  const c=Math.cos(box.angle??0),s=Math.sin(box.angle??0);
  let first=0,last=1;
  function clip(start:number,delta:number,low:number,high:number){
    if(Math.abs(delta)<1e-6)return start>=low && start<=high;
    const a=(low-start)/delta,b=(high-start)/delta;
    first=Math.max(first,Math.min(a,b));last=Math.min(last,Math.max(a,b));
    return first<=last;
  }
  const y=target.y-.96;
  return clip(c*x-s*z,c*dx-s*dz,-box.halfWidth-margin,box.halfWidth+margin)
    && clip(s*x+c*z,s*dx+c*dz,-box.halfDepth-margin,box.halfDepth+margin)
    && clip(y,eye.y-y,box.bottom-.48,box.top+.42);
}

// Keep only the few independent cutaways out of the static village batches.
export const cutaways=new WeakSet<AbstractMesh>();
export function keepPlayerVisible(scene:Scene,parts:AbstractMesh[],bounds:Bounds,occludedOpacity=.09){
  for(const part of parts)cutaways.add(part);
  let faded=false,opacity=1;
  scene.onBeforeRenderObservable.add(()=>{
    const camera=scene.activeCamera as ArcRotateCamera|null;
    if(!camera?.target||!parts.length)return;
    const t=camera.target;
    const near=Math.abs(t.x-bounds.x)<camera.radius+10 && Math.abs(t.z-bounds.z)<camera.radius+10;
    faded=near && crossesView(camera.position,t,bounds,faded?.48:.28);
    const goal=faded?occludedOpacity:1;
    if(opacity===goal)return;
    const step=Math.min(1,scene.getEngine().getDeltaTime()/(faded?95:160));
    opacity=opacity<goal?Math.min(goal,opacity+step):Math.max(goal,opacity-step);
    for(const part of parts)part.visibility=opacity;
  });
}
