import { Color3, MeshBuilder, Scene, StandardMaterial, Vector3 } from '@babylonjs/core';

/** V0.8 mobile-friendly cozy art: improve existing plaza and streets without new gameplay. */
export function addCozyDetails(scene: Scene): void {
  const mat = (name: string, color: string, emissive = 0) => {
    const m = new StandardMaterial(name, scene);
    m.diffuseColor = Color3.FromHexString(color);
    m.specularColor = new Color3(.08,.08,.07);
    if (emissive) m.emissiveColor = m.diffuseColor.scale(emissive);
    return m;
  };
  const cream=mat('v08 painted trim','#fff0d2');
  const bronze=mat('v08 warm bronze','#d5a75d');
  const dark=mat('v08 dark window trim','#386b70');
  const glass=mat('v08 glowing windows','#a5d8df',.14);
  const pink=mat('v08 blossoms pink','#ed89a5');
  const lilac=mat('v08 blossoms lilac','#bd9bcf');
  const leaf=mat('v08 shrub foliage','#5c9d6d');
  const leafLight=mat('v08 sunlit foliage','#a0bd74');
  const stone=mat('v08 fountain stone','#e5d7c0');
  const water=mat('v08 fountain ripples','#8dd5df',.2);
  water.alpha=.72;
  const flower=mat('v08 flower center','#f6d26f');
  const makeBox=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial)=>{
    const mesh=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);
    mesh.position.set(x,y,z);mesh.material=m;mesh.isPickable=false;return mesh;
  };
  const orb=(name:string,x:number,y:number,z:number,r:number,m:StandardMaterial)=>{
    const mesh=MeshBuilder.CreateSphere(name,{diameter:r,segments:6},scene);
    mesh.position.set(x,y,z);mesh.material=m;mesh.isPickable=false;return mesh;
  };
  // Building frontages are authored once in world-polish.ts. The former
  // overlapping porch/window pass was removed to prevent z-fighting and clutter.
  // Fountain water: thin concentric ripples, gold details and playful jets.
  for(const radius of [1.2,2.2,3.15]){
    const ring=MeshBuilder.CreateTorus('fountain decorative ripple '+radius,{
      diameter:radius*2,thickness:.07,tessellation:32
    },scene);
    ring.position=new Vector3(0,.82,0);ring.material=water;ring.isPickable=false;
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const x=Math.cos(a)*3.2,z=Math.sin(a)*3.2;
    orb('fountain water sparkle',x,.87,z,.17,water);
    orb('fountain brass ornament',Math.cos(a)*4.45,.78,Math.sin(a)*4.45,.23,bronze);
  }
  orb('fountain top finial',0,5.74,0,.62,bronze);
  // Sculpted fountain rim: a continuous rounded lip and inner raised coping.
  // Geometry is centered on the existing 9.2m basin and does not alter collisions.
  for (const [diameter,thickness,y,finish] of [
    [9.05,.42,.82,stone],[7.85,.19,.84,bronze],[4.35,.24,3.56,stone],
    [2.3,.18,4.61,bronze]
  ] as const) {
    const lip=MeshBuilder.CreateTorus('fountain sculpted basin lip',{
      diameter,thickness,tessellation:48
    },scene);
    lip.position.set(0,y,0);
    lip.material=finish;
    lip.isPickable=false;
  }
  // Eight short curved water streams, built from small connected capsules.
  // Avoid particles and expensive transparency sorting on mobile devices.
  for(let jet=0;jet<8;jet++){
    const angle=jet*Math.PI/4;
    for(let section=0;section<7;section++){
      const t=section/6;
      const radius=1.55+t*1.7;
      const height=3.6+Math.sin(t*Math.PI)*.62-t*2.65;
      const droplet=orb('fountain arcing water jet',
        Math.cos(angle)*radius,height,Math.sin(angle)*radius,.19,water);
      droplet.scaling.y=1.45;
    }
  }
  // Soft low-cost stone seating around the fountain, positioned outside
  // the circular plaza and away from the main east/west walking lanes.
  const benchWood=mat('plaza honey oak','#9a6847');
  for(const [x,z,turn] of [[-17,-12,0],[17,-12,0],[-17,12,0],[17,12,0]] as const){
    const seat=makeBox('plaza timber bench seat',x,.74,z,3.5,.23,.9,benchWood);
    const back=makeBox('plaza timber bench back',x,1.27,z-.38,3.5,.9,.19,benchWood);
    seat.rotation.y=turn;back.rotation.y=turn;
    for(const dx of [-1.35,1.35]){
      makeBox('plaza timber bench leg',x+dx,.37,z,.2,.72,.66,bronze);
    }
  }

  // Flowering hedges and shrubs along residential verges, never on main roads.
  const gardenSpots: readonly [number,number][]=[
    [-49,22],[-47,34],[-29,43],[-11,44],[10,44],[29,44],[48,34],[49,22],
    [-48,-13],[-28,-13],[28,-13],[48,-13],[-23,-43],[-15,-43],[16,-43],[24,-43]
  ];
  for(const [x,z] of gardenSpots){
    for(let i=0;i<3;i++){
      const dx=(i-1)*.75;
      orb('cozy flowering hedge',x+dx,.48,z+(i%2)*.4,1.05,i%2?leafLight:leaf);
      orb('cozy flower bunch',x+dx,.97,z+(i%2)*.4,.36,i%2?pink:lilac);
      orb('cozy flower heart',x+dx,1.12,z+(i%2)*.4,.13,flower);
    }
  }
  // The fountain should remain walkable around its collision perimeter.
  scene.metadata={...(scene.metadata||{}),cozyDetailPass:'v0.8',cozyBuildings:0};
}
