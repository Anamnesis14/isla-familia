import { Color3, MeshBuilder, Scene, StandardMaterial, Vector3 } from '@babylonjs/core';

/** Extra cozy island props. Geometry is static, non-interactive and mobile-budgeted. */
export function addIslandAtmosphere(scene: Scene): void {
  const mat=(name:string,hex:string)=>{
    const m=new StandardMaterial(name,scene);
    m.diffuseColor=Color3.FromHexString(hex);
    m.specularColor=Color3.FromHexString('#141414').scale(.09);
    return m;
  };
  const wood=mat('atmosphere painted wood','#936d50');
  const pale=mat('atmosphere cream','#f7e5c7');
  const warm=mat('atmosphere lantern gold','#f6c675');
  const rose=mat('atmosphere rose','#e58d98');
  const leaf=mat('atmosphere leaf','#78aa73');
  const blue=mat('atmosphere bunting blue','#7dbdc0');
  const ground=mat('atmosphere path stone','#e1cdb0');
  const cube=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial)=>{
    const mesh=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);
    mesh.position.set(x,y,z);mesh.material=m;mesh.isPickable=false;return mesh;
  };
  const orb=(name:string,x:number,y:number,z:number,d:number,m:StandardMaterial)=>{
    const mesh=MeshBuilder.CreateSphere(name,{diameter:d,segments:7},scene);
    mesh.position.set(x,y,z);mesh.material=m;mesh.isPickable=false;return mesh;
  };
  // Welcome arch on the south approach to the town plaza; player can walk underneath.
  const z=22;
  cube('island welcome arch left post',-4,2.3,z,.35,4.6,.35,wood);
  cube('island welcome arch right post',4,2.3,z,.35,4.6,.35,wood);
  cube('island welcome arch crossbar',0,4.65,z,8.5,.55,.4,pale);
  for(let i=0;i<7;i++){
    const x=-3.3+i*1.1;
    const pennant=MeshBuilder.CreateCylinder('island welcome festival pennant',{
      diameterTop:.03,diameterBottom:.64,height:.85,tessellation:3
    },scene);
    pennant.position=new Vector3(x,3.95,z);
    pennant.rotation.z=Math.PI;
    pennant.material=i%3===0?rose:i%3===1?blue:warm;
    pennant.isPickable=false;
  }
  // Flower boxes near homes, spaced clear of road centerlines.
  const pots:[number,number][]=[[-43,35],[-33,35],[-25,46],[-15,46],[15,46],[25,46],[33,35],[43,35]];
  for(const [x,pz] of pots){
    cube('family flower planter',x,.34,pz,2.2,.65,.85,wood);
    for(let i=0;i<3;i++){
      orb('family flower leaf',x+(i-1)*.6,.79,pz,.6,leaf);
      orb('family flower bloom',x+(i-1)*.6,1.06,pz,.35,i%2?rose:warm);
    }
  }
  // Low-poly lantern bollards light the edges of the plaza without dynamic lights.
  for(let i=0;i<8;i++){
    const angle=(i+.5)*Math.PI/4;
    const x=Math.cos(angle)*13.8,pz=Math.sin(angle)*13.8;
    cube('plaza lantern post',x,.67,pz,.18,1.35,.18,wood);
    orb('plaza lantern globe',x,1.42,pz,.45,warm);
    cube('plaza lantern cap',x,1.73,pz,.56,.12,.56,pale);
  }
  // Rounded pebble stepping stones make the residential verge less empty.
  for(let i=0;i<14;i++){
    const x=-47+i*7.2;
    if(Math.abs(x)<8)continue;
    const pebble=MeshBuilder.CreateSphere('garden pebble',{diameter:1,segments:6},scene);
    pebble.position.set(x,.14,51);
    pebble.scaling.set(.68,.18,.5);
    pebble.material=ground;pebble.isPickable=false;
  }
  scene.metadata={...(scene.metadata||{}),atmospherePass:'v1.1',festivalPennants:7};
}
