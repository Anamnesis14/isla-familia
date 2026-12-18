import { Color3, Mesh, Scene, StandardMaterial, TransformNode, VertexData } from '@babylonjs/core';

/** Soft, asymmetrical shorelines; no extra textures, downloads, or physics meshes.
 * Geometry stays outside the conservative 48m walkable boundary used by navigation.
 * A single, low-vertex contour is shared by grass, beach, and under-water banks.
 */
export function organicIslandRadius(angle:number, phase:number):number {
  return 54
    +2.4*Math.sin(angle*3+phase)
    +1.65*Math.cos(angle*5-phase*.7)
    +.8*Math.sin(angle*9+phase*1.1);
}

type CoastOptions = {
  name:string;x:number;z:number;phase:number;
  grass:StandardMaterial;sand:StandardMaterial;parent?:TransformNode;
  radiusScale?:number;
};

/** 64 segments, ~480 vertices per island, one meadow mesh and one beach mesh. */
export function buildOrganicIsland(scene:Scene,opt:CoastOptions):void {
  const steps=64;
  const angles=Array.from({length:steps},(_,i)=>i*2*Math.PI/steps);
  const radii=angles.map(a=>organicIslandRadius(a,opt.phase)*(opt.radiusScale??1));
  // With a small wave in the meadow, larger places remain subtly elevated.
  const meadowRing=(fraction:number)=>angles.map((a,i)=>({
    x:opt.x+Math.sin(a)*radii[i]*fraction,
    y:.095+.018*fraction*Math.sin(a*4+opt.phase),
    z:opt.z+Math.cos(a)*radii[i]*fraction
  }));
  type Point={x:number;y:number;z:number};
  function sculpt(name:string,rings:Point[][],material:StandardMaterial,center?:Point){
    const positions:number[]=[],uvs:number[]=[],indices:number[]=[];
    const put=(p:Point)=>{positions.push(p.x,p.y,p.z);uvs.push(p.x/14,p.z/14);return positions.length/3-1;};
    let first=0;
    if(center)put(center);
    for(const ring of rings)for(const p of ring)put(p);
    if(center){
      for(let i=0;i<steps;i++)indices.push(0,1+i,1+(i+1)%steps);
      first=1;
    }
    for(let r=0;r<rings.length-1;r++)for(let i=0;i<steps;i++){
      const a=first+r*steps+i,b=first+r*steps+(i+1)%steps;
      const c=a+steps,d=b+steps;
      indices.push(a,c,b,b,c,d);
    }
    const normals:number[]=[];VertexData.ComputeNormals(positions,indices,normals);
    const mesh=new Mesh(name,scene);
    const vertexData=new VertexData();
    vertexData.positions=positions;vertexData.indices=indices;
    vertexData.normals=normals;vertexData.uvs=uvs;
    vertexData.applyToMesh(mesh);
    mesh.material=material;mesh.isPickable=false;mesh.checkCollisions=false;
    if(opt.parent)mesh.parent=opt.parent;
    return mesh;
  }
  const outer=meadowRing(1);
  const bank=angles.map((a,i)=>({
    x:opt.x+Math.sin(a)*(radii[i]+1.25),y:-.14,
    z:opt.z+Math.cos(a)*(radii[i]+1.25)
  }));
  sculpt(opt.name+' grass plateau',[
    meadowRing(.28),meadowRing(.54),meadowRing(.78),outer,bank
  ],opt.grass,{x:opt.x,y:.10,z:opt.z});
  const surf=angles.map((a,i)=>({
    x:opt.x+Math.sin(a)*(radii[i]+6.7),y:-.27,
    z:opt.z+Math.cos(a)*(radii[i]+6.7)
  }));
  const submerged=surf.map(p=>({...p,y:-1.68}));
  sculpt(opt.name+' sandy coast',[bank,surf,submerged],opt.sand);
  // Sand and grass touch at their shared contour: no coplanar islands,
  // no circular cookie-cutter cylinders and no gaps at bridge landings.
  opt.grass.backFaceCulling=false;
  opt.sand.backFaceCulling=false;
}

export function minimumIslandRadius():number {
  // Conservative bound: 54 - (2.4 + 1.65 + 0.8) = 49.15.
  return 49.15;
}
