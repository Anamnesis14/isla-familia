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
  // Lightweight facade details add readable scale to otherwise plain box buildings.
  const buildings: readonly [string,number,number,number,number,number][]=[
    ['Town Hall',0,-37,20,12,9],['Marketplace',36,-31,18,13,6],
    ['Community Hall',-36,-31,17,13,7],
    ['Home 1',-38,28,11,9,5.5],['Home 2',-20,39,11,9,5.5],
    ['Home 3',20,39,11,9,5.5],['Home 4',39,28,11,9,5.5],
    ['Home 5',-38,-5,11,9,5.5],['Home 6',38,-5,11,9,5.5]
  ];
  for(const [name,x,z,w,d,h] of buildings){
    const front=z+d/2+.17;
    makeBox(name+' porch step',x,.18,front+.8,3.5,.25,1.3,stone);
    makeBox(name+' porch canopy',x,2.83,front+.7,4.4,.16,1.7,bronze);
    makeBox(name+' door frame top',x,2.55,front,.2,.13,.22,cream).rotation.z=Math.PI/2;
    // Layered timber porch: slim posts, a pitched entry canopy and a visible threshold.
    // All decorative meshes are non-colliding, so paths and entrances remain usable.
    for(const dx of [-1.75,1.75]){
      makeBox(name+' porch timber post',x+dx,1.55,front+1.15,.18,2.75,.18,bronze);
      makeBox(name+' porch post footing',x+dx,.24,front+1.15,.42,.32,.42,stone);
    }
    const porchLeft=makeBox(name+' porch sloping canopy left',x-.98,3.18,front+.75,2.3,.18,2.15,bronze);
    porchLeft.rotation.z=-.24;
    const porchRight=makeBox(name+' porch sloping canopy right',x+.98,3.18,front+.75,2.3,.18,2.15,bronze);
    porchRight.rotation.z=.24;
    makeBox(name+' doorway threshold',x,.12,front+.24,1.9,.14,.55,cream);
    for(const dx of [-w*.3,w*.3]){
      const wx=x+dx;
      makeBox(name+' window upper trim',wx,h*.58+.71,front,1.55,.13,.22,cream);
      makeBox(name+' window sill',wx,h*.58-.73,front,1.7,.14,.34,cream);
      makeBox(name+' window mullion',wx,h*.58,front,.12,1.3,.22,dark);
      makeBox(name+' window glass inset',wx,h*.58,front+.05,.48,.92,.07,glass);
    }
    for(const dx of [-w*.46,w*.46]){
      makeBox(name+' corner pilaster',x+dx,h*.43,front-.08,.26,h*.86,.32,cream);
    }
  }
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
  scene.metadata={...(scene.metadata||{}),cozyDetailPass:'v0.8',cozyBuildings:buildings.length};
}
