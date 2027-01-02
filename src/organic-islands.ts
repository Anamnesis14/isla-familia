import { paintShoreFoam, waterline } from './coastal-foam.ts';
import { SEA_LEVEL } from './fishing-harbor.ts';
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

// Limit only the coast facing Bayanihan. Both the beach mesh and movement
// use this profile, so walking cannot continue onto the water between them.
export function festivalCoastRadius(a:number):number{
  const toward=(176*Math.sin(a)+115*Math.cos(a))/Math.hypot(176,115);
  const natural=organicIslandRadius(a,4.52)*1.8;
  if(toward<=0)return natural;
  const limit=(63+1.4*Math.sin(7*a)+.8*Math.cos(11*a))/toward;
  const blend=Math.max(0,1-Math.abs(limit-natural)/9);
  return Math.min(natural,limit)-2.25*blend*blend;
}

export function villageCoastRadius(name:string,a:number,phase:number):number {
  if(name==='festival painted')return festivalCoastRadius(a);
  const natural=organicIslandRadius(a,phase);
  // The Market and Forest centers are only 117.8 m apart. Taper their
  // facing beaches, keeping the full 48 m navigable plateau on both sides.
  const sign=name==='market painted'?-1:name==='forest painted'?1:0;
  const toward=sign*(76*Math.sin(a)+90*Math.cos(a))/Math.hypot(76,90);
  if(toward<=0)return natural;
  return Math.min(natural,49.3/toward);
}

type CoastOptions = {
  name:string;x:number;z:number;phase:number;
  grass:StandardMaterial;sand:StandardMaterial;parent?:TransformNode;
};

/** Painterly shore bluffs start OUTSIDE the walkable edge. They are not
 * invisible collision hills: every player route remains at the old ground
 * level while the island silhouette gains height and an organic profile.
 */
export function scenicCoastElevation(angle:number,radius:number,walkRadius:number,phase:number,approaches:readonly number[]):number {
  if(![angle,radius,walkRadius,phase].every(Number.isFinite))return 0;
  const ramp=Math.max(0,Math.min(1,(radius-walkRadius-.5)/5));
  if(ramp<=0)return 0;
  const access=approaches.reduce((nearest,direction)=>{
    const arc=Math.abs(Math.atan2(Math.sin(angle-direction),Math.cos(angle-direction)));
    return Math.min(nearest,arc);
  },Math.PI);
  // Keep every radial bridge landing and the Fishing harbour at ground level.
  const clearing=Math.max(0,Math.min(1,(access-.19)/.22));
  const rise=.8+.30*Math.sin(angle*5+phase)+.16*Math.cos(angle*9-phase);
  return ramp*ramp*(3-2*ramp)*clearing*clearing*(3-2*clearing)*Math.max(.24,rise);
}


/** 64 segments, ~480 vertices per island, one meadow mesh and one beach mesh. */
export function buildOrganicIsland(scene:Scene,opt:CoastOptions):void {
  const steps=64;
  const angles=Array.from({length:steps},(_,i)=>i*2*Math.PI/steps);
  const radii=angles.map(a=>villageCoastRadius(opt.name,a,opt.phase));
  // Separate footpaths remain level. The two Farm/Fishing connector ends
  // and the Fishing harbour also receive low, unobstructed shore corridors.
  const approaches=[Math.atan2(-opt.x,-opt.z)];
  if(opt.name==='Farm Island')approaches.push(Math.atan2(176,-90));
  if(opt.name==='fishing painted')approaches.push(Math.atan2(-176,90),0);
  const walkRadius=(i:number)=>opt.name==='festival painted'
    ?Math.min(92,radii[i]-3.5):48;
  // With a small wave in the meadow, larger places remain subtly elevated.
  const meadowRing=(fraction:number)=>angles.map((a,i)=>({
    x:opt.x+Math.sin(a)*radii[i]*fraction,
    y:.095+.018*fraction*Math.sin(a*4+opt.phase)+
      scenicCoastElevation(a,radii[i]*fraction,walkRadius(i),opt.phase,approaches),
    z:opt.z+Math.cos(a)*radii[i]*fraction
  }));
  type Point={x:number;y:number;z:number};
  function sculpt(name:string,rings:Point[][],material:StandardMaterial,center?:Point){
    const positions:number[]=[],uvs:number[]=[],indices:number[]=[],colors:number[]=[];
    const put=(p:Point)=>{
      positions.push(p.x,p.y,p.z);uvs.push(p.x/14,p.z/14);
      // Subtle deterministic warm/cool flecks break the previous flat-color
      // shoreline without generating hundreds of separate decorations.
      const variation=.96+.04*Math.sin(p.x*.23+opt.phase)*Math.cos(p.z*.19-opt.phase)
        +.02*Math.sin((p.x-p.z)*.41);
      const shade=Math.max(.87,Math.min(1.06,variation));
      // Golden dry sand fades into cooler saturated wet sand below the tide.
      const wet=material===opt.sand?Math.max(0,Math.min(1,(-p.y-.12)/1.48)):0;
      colors.push(shade*(1-.19*wet),shade*(1-.10*wet),shade*(1+.035*wet),1);
      return positions.length/3-1;
    };
    let first=0;
    if(center)put(center);
    for(const ring of rings)for(const p of ring)put(p);
    if(center){
      for(let i=0;i<steps;i++)indices.push(0,1+(i+1)%steps,1+i);
      first=1;
    }
    for(let r=0;r<rings.length-1;r++)for(let i=0;i<steps;i++){
      const a=first+r*steps+i,b=first+r*steps+(i+1)%steps;
      const c=a+steps,d=b+steps;
      indices.push(a,b,c,b,d,c);
    }
    const normals:number[]=[];VertexData.ComputeNormals(positions,indices,normals);
    const mesh=new Mesh(name,scene);
    const vertexData=new VertexData();
    vertexData.positions=positions;vertexData.indices=indices;
    vertexData.normals=normals;vertexData.uvs=uvs;vertexData.colors=colors;
    vertexData.applyToMesh(mesh);
    mesh.useVertexColors=true;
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
    meadowRing(.28),meadowRing(.54),meadowRing(.78),
    // Stop the flat meadow at the safe walking edge. Otherwise triangles
    // interpolate the raised bank through the last few metres of paving.
    angles.map((a,i)=>({x:opt.x+Math.sin(a)*walkRadius(i),y:.095,
      z:opt.z+Math.cos(a)*walkRadius(i)})),outer,bank
  ],opt.grass,{x:opt.x,y:.10,z:opt.z});
  const surf=angles.map((a,i)=>({
    x:opt.x+Math.sin(a)*(radii[i]+6.7),y:-.27,
    z:opt.z+Math.cos(a)*(radii[i]+6.7)
  }));
  // Descend into swimmable water over a sloping beach, with a submerged skirt.
  const shoal=angles.map((a,i)=>({x:opt.x+Math.sin(a)*(radii[i]+8.5),y:-1.6,
    z:opt.z+Math.cos(a)*(radii[i]+8.5)}));
  const submerged=shoal.map(p=>({...p,y:-10}));
  sculpt(opt.name+' sandy coast',[bank,surf,shoal,submerged],opt.sand);
  if(opt.name==='Farm Island'||opt.name==='fishing painted'){
    paintShoreFoam(scene,opt.name,waterline([bank,surf,shoal,submerged],SEA_LEVEL),opt.x,opt.z,SEA_LEVEL,opt.parent);
  }
  // Sand and grass touch at their shared contour: no coplanar islands,
  // no circular cookie-cutter cylinders and no gaps at bridge landings.
  opt.grass.backFaceCulling=false;
  opt.sand.backFaceCulling=false;
}

export function minimumIslandRadius():number {
  // Conservative bound: 54 - (2.4 + 1.65 + 0.8) = 49.15.
  return 49.15;
}
