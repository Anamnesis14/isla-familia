import { Color3, MeshBuilder, Scene, StandardMaterial } from '@babylonjs/core';

/** Original lightweight landmark and garden models, built in batches for phone browsers. */
export function addVillageLandmarks(scene: Scene): void {
  const paint=(name:string,hex:string)=>{
    const m=new StandardMaterial(name,scene);
    m.diffuseColor=Color3.FromHexString(hex);
    m.specularColor=Color3.FromHexString('#252525').scale(.12);
    return m;
  };
  const ivory=paint('landmark ivory','#fff0cf');
  const terracotta=paint('landmark terracotta','#ca7056');
  const teal=paint('landmark teal','#4b9e9a');
  const honey=paint('landmark honey','#e9b968');
  const timber=paint('landmark dark timber','#825a43');
  const foliage=paint('landmark lush leaf','#5e9c70');
  const lightLeaf=paint('landmark lime leaf','#91bb7b');
  const flower=paint('landmark coral flowers','#ee91a5');
  const stone=paint('landmark steps','#c9bba5');
  const box=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,material:StandardMaterial)=>{
    const mesh=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);
    mesh.position.set(x,y,z);mesh.material=material;mesh.isPickable=false;return mesh;
  };
  const sphere=(name:string,x:number,y:number,z:number,diameter:number,material:StandardMaterial)=>{
    const mesh=MeshBuilder.CreateSphere(name,{diameter,segments:8},scene);
    mesh.position.set(x,y,z);mesh.material=material;mesh.isPickable=false;return mesh;
  };
  // Distinctive Town Hall clock tower, offset on the facade so the entrance remains open.
  const hallZ=-37+12/2+.28;
  box('Town Hall clock tower',-6,9.4,hallZ-.35,3.2,4.4,2.8,ivory);
  const clock=MeshBuilder.CreateCylinder('Town Hall clock face',{diameter:1.75,height:.16,tessellation:20},scene);
  clock.position.set(-6,10.35,hallZ+1.12);
  clock.rotation.x=Math.PI/2;
  clock.material=honey;
  clock.isPickable=false;
  box('Town Hall clock hand vertical',-6,10.55,hallZ+1.23,.12,.52,.08,timber);
  box('Town Hall clock hand horizontal',-5.81,10.34,hallZ+1.23,.48,.12,.08,timber);
  const top=MeshBuilder.CreateCylinder('Town Hall bell roof',{diameterTop:0,diameterBottom:4.2,height:2.2,tessellation:4},scene);
  top.position.set(-6,12.7,hallZ-.35);top.rotation.y=Math.PI/4;top.material=terracotta;top.isPickable=false;
  // Three market stalls with striped canopies and counters in front of the market.
  for(let i=0;i<3;i++){
    const x=30+i*5.5,z=-22;
    box('market artisan counter',x,.95,z,3.3,.3,1.1,timber);
    for(const dx of [-1.5,1.5])box('market canopy post',x+dx,1.9,z, .15,3.5,.15,ivory);
    for(let stripe=0;stripe<6;stripe++)box('market striped awning',x-1.35+stripe*.54,3.63,z, .53,.14,2.3,stripe%2?ivory:teal);
    box('market goods basket',x,.45,z-.9,1.1,.7,.7,honey);
  }
  // Community hall exterior pergola and climbing vines.
  for(const dx of [-6,-3,0,3,6]){
    box('community pergola beam',-36+dx,3.1,-22.5,.22,.3,3.2,timber);
    sphere('community pergola foliage',-36+dx,3.38,-22.7,1.35,dx%2?lightLeaf:foliage);
  }
  // Rounded garden stepping stones near the plaza: decorative, no new colliders.
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    const r=17.5;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const tile=MeshBuilder.CreateCylinder('plaza oval stepping stone',{diameter:1.25,height:.07,tessellation:10},scene);
    tile.position.set(x,.13,z);tile.scaling.z=.7;tile.material=stone;tile.isPickable=false;
  }
  // Distinctive foliage clusters on verges, away from the roads and collision zones.
  const verges:[number,number][]=[[-52,49],[-44,52],[-31,54],[-13,54],[13,54],[31,54],[44,52],[52,49],
    [-52,15],[52,15],[-52,-17],[52,-17],[-27,-49],[27,-49]];
  for(const [x,z] of verges){
    for(let k=0;k<3;k++){
      const dx=(k-1)*.85;
      sphere('rounded layered shrub',x+dx,.65,z+(k%2)*.4,1.45,k%2?lightLeaf:foliage);
      sphere('rounded shrub blossoms',x+dx,.98,z+(k%2)*.4,.38,flower);
    }
  }
  scene.metadata={...(scene.metadata||{}),landmarkPass:'batch-v1.1',landmarkStalls:3};
}
