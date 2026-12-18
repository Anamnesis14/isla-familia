import { Color3, DynamicTexture, Matrix, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode } from '@babylonjs/core';
import { buildOrganicIsland } from './organic-islands';

/** Farm Island: a separate playable landmass north of Bayanihan, linked by a walkable bridge. */
export function buildFarmIsland(scene: Scene) {
  const mat=(name:string,hex:string)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);return m;};
  const green=mat('farm island meadow','#86ba72'),sand=mat('farm island beach','#ead29f'),soil=mat('farm planting soil','#855e3c'),wood=mat('farm bridge timber','#aa7850'),rail=mat('farm bridge rails','#674b38'),cream=mat('farm cottage cream','#f6e4b8'),red=mat('farm barn roof','#b95443'),leaves=mat('farm leaves','#4e9865'),crop=mat('farm crops','#76b65c'),gold=mat('farm golden harvest','#edc65e'),water=mat('farm pond','#6bc5d1');
  const box=(name:string,w:number,h:number,d:number,x:number,y:number,z:number,m:StandardMaterial)=>{const o=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);o.position.set(x,y,z);o.material=m;o.isPickable=false;return o;};
  const cyl=(name:string,d:number,h:number,x:number,y:number,z:number,m:StandardMaterial)=>{const o=MeshBuilder.CreateCylinder(name,{diameter:d,height:h,tessellation:12},scene);o.position.set(x,y,z);o.material=m;o.isPickable=false;return o;};
  // The sea is already drawn by Bayanihan Coast; this island is genuinely separated by water.
  // The farm's organic meadow and sandy coast replace both circular cylinders.
  // The contour stays above the existing 48m navigation boundary and overlaps
  // the old bridge landings without closing any public walking routes.
  buildOrganicIsland(scene,{name:'Farm Island',x:0,z:205,phase:.62,grass:green,sand});
  // Bridge spans the sea gap; continuous top surface at village ground level.
  box('Bayanihan Farm pedestrian bridge',10,.38,64,0,-.12,127,wood);
  for(const side of [-1,1]){
    box('Farm bridge edge beam',.35,.55,64,side*5,.27,127,rail);
    for(let z=96;z<=158;z+=7.5){
      box('Farm bridge baluster',.32,1.55,.34,side*5,.96,z,rail);
      cyl('Farm bridge piling',.6,3,side*4.8,-1.4,z,wood);
    }
    box('Farm bridge handrail',.32,.25,64,side*5,1.72,127,rail);
  }
  // Preserve the permanent 64m Farm bridge and natural shoreline, but defer
  // expensive crops, trees, structures and market signage until a visitor nears.
  let detailGroup:TransformNode|null=null;
  let detailBuild:Generator<void,TransformNode,void>|null=null;
  let prewarming=false;
  let natureGroup:TransformNode|null=null;
  const createFarmDetails=function*():Generator<void,TransformNode,void>{
  const decor=new TransformNode('Farm Village cullable scenery',scene);
  decor.setEnabled(false);
  // Capture each farm-only batch immediately, so asynchronously loaded
  // Bayanihan nature models can never slip into the Farm's material merger.
  let originalMeshCount=scene.meshes.length;
  const createdMeshes:Mesh[]=[];
  const captureFarmMeshes=()=>{
    for(const mesh of scene.meshes.slice(originalMeshCount)){
      if(mesh instanceof Mesh){createdMeshes.push(mesh);mesh.parent=decor;}
    }
    originalMeshCount=scene.meshes.length;
  };
  box('Farm village main path',8,.12,76,0,.06,198,sand);
  box('Farm village cross path',67,.12,5,0,.07,202,sand);
  // Eight distinct planting fields, but all 168 vegetables share three GPU
  // meshes. Thin-instance matrices avoid creating hundreds of meshes before
  // the visitor even sees the farm; planting positions and colors stay intact.
  const cropPositions={stems:[] as number[],golden:[] as number[],leafy:[] as number[]};
  const place=(target:number[],x:number,y:number,z:number)=>{
    const matrix=Matrix.Translation(x,y,z).m;
    for(let k=0;k<16;k++)target.push(matrix[k]);
  };
  for(let side of [-1,1])for(let row=0;row<4;row++){
    const x=side*19,z=175+row*16;
    box('Farm cultivated field',24,.18,11,x,.12,z,soil);
    for(let line=0;line<3;line++)for(let j=0;j<7;j++){
      const px=x-10+j*3.25,pz=z-3+line*3;
      place(cropPositions.stems,px,.53,pz);
      place((row+line)%3===0?cropPositions.golden:cropPositions.leafy,px,.92,pz);
    }
  }
  const stem=MeshBuilder.CreateCylinder('Farm vegetable stem',{diameter:.22,height:.6,tessellation:8},scene);
  stem.material=crop;stem.isPickable=false;stem.checkCollisions=false;
  stem.thinInstanceSetBuffer('matrix',Float32Array.from(cropPositions.stems),16);
  stem.thinInstanceRefreshBoundingInfo();
  for(const [name,material,transforms] of [
    ['Farm golden vegetable',gold,cropPositions.golden],
    ['Farm leafy vegetable',leaves,cropPositions.leafy]
  ] as const){
    const head=MeshBuilder.CreateSphere(name,{diameter:.95,segments:8},scene);
    head.material=material;head.isPickable=false;head.checkCollisions=false;
    head.thinInstanceSetBuffer('matrix',Float32Array.from(transforms),16);
    head.thinInstanceRefreshBoundingInfo();
  }
  captureFarmMeshes();
  yield; // crop field geometry/168 instanced vegetables ready
  // Barn, cottage and a prominent windmill make the new village identifiable from the bridge.
  box('Farm red barn',14,8,11,-28,4,237,cream);
  box('Farm red barn roof',16,1.4,13,-28,8.7,237,red);
  // Existing barn silhouette, dressed with painted timber trim and roof edging.
  for(const side of [-1,1]){
    box('Farm barn roof fascia',.25,.48,13.4,-28+side*7.95,8.12,237,wood);
    box('Farm barn front corner trim',.28,7.2,.3,-28+side*6.8,4,231.42,wood);
  }
  box('Farm barn ridge detail',15.6,.18,.32,-28,9.49,237,red);
  box('Farm barn doorway',5,5,.22,-28,2.5,231.35,wood);
  box('Farm cottage',11,6,9,29,3,235,cream);
  box('Farm cottage roof',13,1.2,11,29,6.5,235,red);
  for(const side of [-1,1]){
    box('Farm cottage painted eave',.22,.32,11.3,29+side*6.42,5.96,235,wood);
    box('Farm cottage front corner trim',.22,5.5,.22,29+side*5.25,3,230.43,wood);
  }
  box('Farm cottage ridge trim',12.7,.16,.3,29,7.17,235,red);
  cyl('Farm windmill tower',5,15,0,7.5,245,cream);
  const rotor=MeshBuilder.CreateSphere('Farm windmill hub',{diameter:1.5},scene);rotor.position.set(0,13,242.3);rotor.material=wood;
  for(let i=0;i<4;i++){
    const blade=box('Farm windmill blade',1.3,7,.3,0,16.8,242.3,wood);
    blade.rotation.z=i*Math.PI/2;
    blade.position.set(Math.sin(i*Math.PI/2)*3.7,13+Math.cos(i*Math.PI/2)*3.7,242.3);
  }
  const pond=MeshBuilder.CreateCylinder('Farm freshwater pond',{diameter:13,height:.05,tessellation:32},scene);pond.position.set(35,.1,172);pond.material=water;
  for(let i=0;i<15;i++){
    const a=i*2.399,dist=31+(i%4)*3,x=Math.cos(a)*dist,z=205+Math.sin(a)*dist;
    if(Math.abs(x)<12&&z<170)continue;
    cyl('Farm fruit tree trunk',.7,4,x,2,z,wood);
    const crown=MeshBuilder.CreateSphere('Farm fruit tree crown',{diameter:5.5,segments:10},scene);
    crown.position.set(x,5.1,z);crown.material=leaves;
    // Asymmetric secondary foliage adds orchard volume without moving trees.
    const tuft=MeshBuilder.CreateSphere('Farm orchard layered canopy',{diameter:3.35,segments:8},scene);
    tuft.position.set(x+((i%3)-1)*1.15,6.35,z+((i%4)-1.5)*.65);
    tuft.scaling.y=.72;tuft.material=i%3===0?crop:leaves;tuft.isPickable=false;
  }
  const tex=new DynamicTexture('Farm village sign text',{width:1024,height:256},scene,false);
  tex.drawText('FARM VILLAGE',null,174,'bold 105px Arial','#fff7df','#7a5138',true);
  const signMat=new StandardMaterial('Farm welcome sign',scene);signMat.diffuseTexture=tex;signMat.backFaceCulling=false;
  for(const side of [-1,1])box('Farm arch timber post',.8,6,.8,side*5.8,3,164,wood);
  box('Farm entrance arch board',12.5,1.6,.5,0,6.1,164,wood);
  signMat.backFaceCulling=true;
  const sign=MeshBuilder.CreatePlane('Farm Village arch lettering',{width:12,height:1.4},scene);
  sign.position.set(0,6.1,163.7);sign.rotation.y=0;sign.material=signMat; // Plane front is -Z, toward arriving visitors.
  captureFarmMeshes();
  yield; // barn, orchard, windmill, arch and pond ready
  // All captured farm details are already children of the disabled farm node.
  const batches=new Map<StandardMaterial,Mesh[]>();
  for(const mesh of createdMeshes){
    if(mesh.thinInstanceCount>0)continue;
    if(mesh.material instanceof StandardMaterial){
      const list=batches.get(mesh.material)??[];
      list.push(mesh);
      batches.set(mesh.material,list);
    }
  }
  for(const [material,meshes] of batches){
    if(meshes.length<2)continue;
    const merged=Mesh.MergeMeshes(meshes,true,true);
    if(merged){
      merged.name='Farm Village batched '+material.name;
      merged.material=material;merged.isPickable=false;merged.checkCollisions=false;
      // Some farm material names contain 'bridge', but their grouped crops,
      // cottages and trees are still scenery and must be culled together.
      merged.parent=decor;
      yield; // merge at most one shared material in each rendering frame
    }
  }
  return decor;
  };
  return {
    bridgeStart:95,bridgeEnd:159,centerZ:205,
    preload(targetX:number,targetZ:number){
      if(Math.hypot(targetX,targetZ-205)<48)prewarming=true;
    },
    update(playerX:number,playerZ:number){
      const distance=Math.hypot(playerX,playerZ-205);
      // Build ahead of shore, but never on the spawn frame (distance=150m).
      if((distance<132||prewarming)&&!detailGroup&&!detailBuild)detailBuild=createFarmDetails();
      if(detailBuild){
        try{
          const progress=detailBuild.next();
          if(progress.done){detailGroup=progress.value;detailBuild=null;prewarming=false;}
        }catch(error){
          detailBuild=null;
          console.warn('Optional Farm scenery could not be completed',error);
        }
      }
      if(detailGroup){
        const visible=distance<183;
        if(detailGroup.isEnabled()!==visible)detailGroup.setEnabled(visible);
      }
      // Quaternius trees load asynchronously on first approach. Keep that
      // optional textured vegetation on the same village visibility budget.
      if(!natureGroup)natureGroup=scene.getTransformNodeByName('Farm Village textured nature');
      if(natureGroup){
        const visible=distance<183;
        if(natureGroup.isEnabled()!==visible)natureGroup.setEnabled(visible);
      }
    }
  };
}
