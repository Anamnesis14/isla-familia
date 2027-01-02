import { roundedPath } from './paint-path';
import { growProduce, tillField } from './farm-produce';
import { batchBridgeTrim, compatibleBatches } from './static-batches';
import { Color3, DynamicTexture, Matrix, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode, VertexData } from '@babylonjs/core';
import { dressVillageGardens } from './island-gardens';
import { dressVisit } from './island-surfaces';
import { buildOrganicIsland } from './organic-islands';

/** Farm Island: a separate playable landmass north of Bayanihan, linked by a walkable bridge. */
export function buildFarmIsland(scene: Scene) {
  const mat=(name:string,hex:string)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);m.specularColor=new Color3(.025,.022,.018);return m;};
  const green=mat('farm island meadow','#86ba72'),sand=mat('farm island beach','#ead29f'),soil=mat('farm planting soil','#855e3c'),wood=mat('farm bridge timber','#aa7850'),rail=mat('farm bridge rails','#674b38'),cream=mat('farm cottage cream','#f6e4b8'),red=mat('farm barn roof','#b95443'),leaves=mat('farm leaves','#4e9865'),crop=mat('farm crops','#76b65c'),gold=mat('farm golden harvest','#edc65e'),water=mat('farm pond','#6bc5d1');
  const box=(name:string,w:number,h:number,d:number,x:number,y:number,z:number,m:StandardMaterial)=>{const o=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);o.position.set(x,y,z);o.material=m;o.isPickable=false;return o;};
  const cyl=(name:string,d:number,h:number,x:number,y:number,z:number,m:StandardMaterial)=>{const o=MeshBuilder.CreateCylinder(name,{diameter:d,height:h,tessellation:12},scene);o.position.set(x,y,z);o.material=m;o.isPickable=false;return o;};
  // The sea is already drawn by Bayanihan Coast; this island is genuinely separated by water.
  // The farm's organic meadow and sandy coast replace both circular cylinders.
  // The contour stays above the existing 48m navigation boundary and overlaps
  // the old bridge landings without closing any public walking routes.
  buildOrganicIsland(scene,{name:'Farm Island',x:0,z:205,phase:.62,grass:green,sand});
  // Bridge spans the sea gap; continuous top surface at village ground level.
  box('Bayanihan Farm pedestrian bridge',10,.38,64,0,-.045,127,wood);
  const trimStart=scene.meshes.length;
  for(const side of [-1,1]){
    box('Farm bridge edge beam',.35,.55,64,side*5,.27,127,rail);
    for(let z=96;z<=158;z+=7.5){
      box('Farm bridge baluster',.32,1.55,.34,side*5,.96,z,rail);
      cyl('Farm bridge piling',.6,3,side*4.8,-1.4,z,wood);
    }
    box('Farm bridge handrail',.32,.25,64,side*5,1.72,127,rail);
  }
  // A single continuous collision-safe deck remains underneath the details.
  // Raised, spaced planks read as crafted timber rather than a flat slab.
  // Gaps expose the underlying deck, never open water or broken navigation.
  for(let z=96.5;z<158;z+=2.35){
    const plank=box('Farm bridge staggered hardwood plank',9.35,.075,2.08,
      (Math.round(z*10)%3-1)*.035,.15,z,wood);
    plank.rotation.y=Math.sin(z*.61)*.0025;
  }
  // Decorative cross-bracing stays outside the 9.3m-wide walking corridor.
  for(const side of [-1,1]){
    for(let z=100;z<157;z+=15){
      const brace=box('Farm bridge diagonal timber brace',.19,.22,16.1,
        side*5.05,.95,z+7.5,rail);
      brace.rotation.x=side*.105;
    }
  }
  // Weathered timber end caps make the bridge read as a finished structure.
  // These are visual-only and remain outside the central walkable lane.
  for(const z of [95.5,158.5]){
    for(const side of [-1,1]){
      const cap=box('Farm bridge carved end post',.85,2.15,.85,side*5.05,1.05,z,wood);
      cap.rotation.y=Math.PI/4;
      const finial=MeshBuilder.CreateSphere('Farm bridge rounded post finial',{diameter:.83,segments:8},scene);
      finial.position.set(side*5.05,2.3,z);
      finial.material=gold;
      finial.isPickable=false;
    }
  }
  batchBridgeTrim(scene.meshes.slice(trimStart),'Farm bridge');
  // Preserve the permanent 64m Farm bridge and natural shoreline, but defer
  // expensive crops, trees, structures and market signage until a visitor nears.
  let detailGroup:TransformNode|null=null;
  let sails:TransformNode|undefined;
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
      if(mesh instanceof Mesh&&!mesh.parent){createdMeshes.push(mesh);mesh.parent=decor;}
    }
    originalMeshCount=scene.meshes.length;
  };
  box('Farm village main path',8,.12,76,0,.06,198,sand);
  box('Farm village cross path',67,.12,5,0,.07,202,sand);
  // The bridge finishes at z=159 and the path starts at z=160.
  // Slightly overlapping raised stones cover the shore seam without z-fighting.
  for(let step=0;step<8;step++){
    const zz=160.2+step*2.45;
    box('Farm bridge-to-orchard sandstone flagstone',7.7,.075,2.45,
      0,.165,zz,step%4===0?cream:sand);
  }
  // Keep the public route clear: planters stand outside its eight-metre width.
  for(const side of [-1,1]){
    for(const zz of [163,170]){
      cyl('Farm arrival terracotta flower planter',1.18,.58,
        side*6.4,.4,zz,red);
      const flower=MeshBuilder.CreateSphere('Farm arrival flowering shrub',
        {diameter:1.55,segments:8},scene);
      flower.position.set(side*6.4,1.02,zz);
      flower.material=side===1?gold:crop;
      flower.isPickable=false;flower.checkCollisions=false;
    }
  }
  // Retain two demonstration fields. The other six sites become personal beds and terraces.
  tillField(scene,soil);
  const produce=mat('Farm leafy and golden harvest','#ffffff');
  produce.backFaceCulling=false;produce.specularColor=Color3.Black();
  produce.disableLighting=true;produce.emissiveColor=Color3.White();
  const cropPositions={stems:[] as number[],golden:[] as number[],leafy:[] as number[]};
  const place=(target:number[],x:number,y:number,z:number)=>{
    const matrix=Matrix.Translation(x,y,z).m;
    for(let k=0;k<16;k++)target.push(matrix[k]);
  };
  for(const side of [1])for(const row of [2,3]){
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
    const head=growProduce(scene,name,material===gold);
    head.material=produce;head.isPickable=false;head.checkCollisions=false;
    head.thinInstanceSetBuffer('matrix',Float32Array.from(transforms),16);
    head.thinInstanceRefreshBoundingInfo();
  }
  // Field edges: irrigation troughs, low bamboo borders and woven trellises.
  // All ornaments sit within cultivated strips, leaving the main path open.
  const bamboo=mat('Farm sun-dried bamboo','#c59d61');
  const irrigation=mat('Farm shallow irrigation water','#7fb9ae');
  irrigation.specularColor=new Color3(.08,.12,.11);
  for(const side of [1]){
    const centerX=side*19;
    for(const row of [2,3]){
      const centerZ=175+row*16;
      for(const edge of [-1,1]){
        box('Farm field irrigation channel',.72,.045,10.4,
          centerX+edge*11.2,.245,centerZ,irrigation);
        box('Farm bamboo field border',.13,.29,10.6,
          centerX+edge*12.05,.34,centerZ,bamboo);
      }
      for(const zEdge of [-1,1]){
        box('Farm handwoven field end rail',24.1,.18,.16,
          centerX,.37,centerZ+zEdge*5.55,bamboo);
      }
    }
    // Trellises follow the outside of the plots rather than blocking crops.
    for(const z of [208,223]){
      const x=centerX+side*12.9;
      for(const offset of [-2.7,2.7]){
        cyl('Farm bamboo trellis upright',.16,2.65,x,1.38,z+offset,bamboo);
      }
      box('Farm bamboo trellis crossbar',.18,.18,5.7,x,2.58,z,bamboo);
      for(const height of [.95,1.55,2.15]){
        box('Farm trellis woven horizontal',.08,.08,5.55,x,height,z,wood);
      }
    }
  }
  // Hay bundles beside the barn: inexpensive reusable primitives, no new assets.
  for(const [x,z,scale] of [[-38,227,1],[-37,230,.82],[-35,232,.92]] as const){
    const bale=MeshBuilder.CreateCylinder('Farm stacked golden hay bale',
      {diameter:2.25*scale,height:1.55*scale,tessellation:12},scene);
    bale.position.set(x,.88*scale,z);
    bale.rotation.z=Math.PI/2;
    bale.material=gold;bale.isPickable=false;bale.checkCollisions=false;
    for(const offset of [-.42,.42]){
      const tie=MeshBuilder.CreateTorus('Farm hay bale binding twine',
        {diameter:1.65*scale,thickness:.055*scale,tessellation:12},scene);
      tie.position.set(x+offset*scale,.88*scale,z);
      tie.rotation.z=Math.PI/2;
      tie.material=wood;tie.isPickable=false;tie.checkCollisions=false;
    }
  }
  captureFarmMeshes();
  yield; // crop field geometry with instanced vegetables ready
  // Async imports can add meshes while the generator sleeps.
  originalMeshCount=scene.meshes.length;
  // Barn, cottage and a prominent windmill make the new village identifiable from the bridge.
  // Farm's farmhouse and barn use pitched, tiled roofs instead of flat caps.
  // Original positions and playable paths remain unchanged. Cosmetic meshes
  // enter the existing material merger and are culled as one island detail.
  const farmTrim=mat('Farm buttery ivory window framing','#f7e9cf');
  const farmGlass=mat('Farm soft teal window glazing','#7eafac');
  const farmShutter=mat('Farm sea-green timber shutters','#729981');
  const farmGable=mat('Farm warm gingerbread gable','#e8c69b');
  const roofTiles=new DynamicTexture('Farm hand-painted terracotta tile atlas',
    {width:256,height:256},scene,false);
  const tileCtx=roofTiles.getContext() as CanvasRenderingContext2D;
  tileCtx.fillStyle='#844939';tileCtx.fillRect(0,0,256,256);
  const terracotta=['#b85c46','#c16c50','#cb7953','#a95443'];
  for(let row=0;row<8;row++)for(let col=-1;col<9;col++){
    const xx=col*32+(row%2)*16,yy=row*32;
    tileCtx.fillStyle=terracotta[(row*5+col+12)%terracotta.length];
    tileCtx.beginPath();roundedPath(tileCtx,xx+1,yy+2,30,28,[3,3,8,8]);tileCtx.fill();
    tileCtx.strokeStyle='rgba(90,48,38,.22)';tileCtx.lineWidth=1;
    tileCtx.strokeRect(xx+3,yy+4,26,23);
    tileCtx.fillStyle='rgba(255,229,180,.17)';tileCtx.fillRect(xx+5,yy+5,21,2);
  }
  roofTiles.update();
  const tileMat=mat('Farm sculpted terracotta tiled roofs','#ffffff');
  tileMat.diffuseTexture=roofTiles;tileMat.specularColor=new Color3(.06,.05,.04);
  function pitchedRoof(name:string,x:number,z:number,w:number,d:number,y:number,rise:number){
    // Eave height is y; each pitched roof panel climbs toward the ridge.
    const slope=Math.atan2(rise,w/2),length=Math.hypot(w/2,rise);
    for(const side of [-1,1]){
      const roof=box(name+' tiled sloping roof',length+.6,.23,d+1.0,
        x+side*w/4,y+rise/2,z,tileMat);
      roof.rotation.z=-side*slope;
      box(name+' timber eave',.25,.31,d+1.13,x+side*(w/2+.15),
        y-.12,z,wood);
    }
    box(name+' terracotta ridge crest',.42,.25,d+1.12,x,y+rise+.07,z,tileMat);
    // Close both gables at the *wall*, beneath the projecting tiles.
    // A continuous tie beam fills the gap between the walls and the eaves.
    box(name+' timber wall plate',w-1.65,.43,d-1.72,x,y-.07,z,wood);
    for(const end of [-1,1]){
      const face=z+end*(d/2-.96);
      const positions=[x-w/2,y,face,x+w/2,y,face,x,y+rise,face];
      const normals:number[]=[],indices=end<0?[0,1,2]:[0,2,1];
      const data=new VertexData();VertexData.ComputeNormals(positions,indices,normals);
      data.positions=positions;data.indices=indices;data.normals=normals;
      const gable=new Mesh(name+' handmade triangular gable',scene);
      data.applyToMesh(gable);gable.material=farmGable;
      gable.isPickable=false;gable.checkCollisions=false;
      box(name+' gable crossbeam',w,.26,.33,x,y+.1,face,wood);
      for(let j=0;j<4;j++)box(name+' gable louver',w*(.24-.036*j),.12,.13,
        x,y+.53+j*.26,face+end*.085,farmShutter);
      for(const side of [-1,1]){
        const edge=box(name+' sloped bargeboard',length,.25,.24,x+side*w/4,
          y+rise/2-.10,z+end*(d/2+.47),red);
        edge.rotation.z=-side*slope;
        const brace=box(name+' gable timber truss',rise*.78,.18,.2,
          x+side*w*.24,y+rise*.23,face+end*.06,wood);
        brace.rotation.z=-side*.64;
      }
    }
  }
  function farmWindow(name:string,x:number,y:number,z:number){
    const face=name.includes('rear')?1:-1;
    box(name+' shaded glass',1.33,1.38,.10,x,y,z,farmGlass);
    for(const side of [-1,1]){
      box(name+' painted shutter',.48,1.52,.17,x+side*.98,y,z+face*.14,farmShutter);
      box(name+' vertical frame',.13,1.54,.22,x+side*.68,y,z+face*.19,farmTrim);
    }
    box(name+' wooden lintel',2.25,.19,.27,x,y+.84,z+face*.19,farmTrim);
    box(name+' sandstone sill',2.38,.17,.36,x,y-.84,z+face*.22,farmTrim);
    box(name+' center mullion',.10,1.27,.14,x,y,z+face*.24,farmTrim);
  }
  const barn=box('Farm red barn',14,8,11,-28,4,237,cream);barn.checkCollisions=true;
  // The old flat barn roof is replaced by genuine gabled terracotta geometry.
  pitchedRoof('Farm red barn roof',-28,237,16,13,8.15,3.4);
  for(const side of [-1,1]){
    box('Farm barn roof fascia',.27,.36,13.9,-28+side*8.1,8.02,237,wood);
    box('Farm barn front corner trim',.31,7.6,.32,-28+side*6.78,4,231.42,wood);
    box('Farm barn vertical sliding door rail',.22,5.1,.25,-28+side*2.5,2.58,231.28,wood);
  }
  box('Farm barn doorway',5,5,.22,-28,2.5,231.35,wood);
  for(let i=0;i<4;i++)box('Farm barn cross-braced door slat',.15,4.75,.12,
    -30+i*1.33,2.54,231.17,farmGable);
  for(const side of [-1,1]){
    box('Farm barn door X brace',.19,6.24,.12,-28,2.62,231.04,farmTrim).rotation.z=side*.76;
    farmWindow('Farm barn rear window',-28+side*3.7,4.4,242.92);
    farmWindow('Farm cottage rear window',16+side*2.66,3.48,239.94);
  }
  farmWindow('Farm barn east daylight window',-22.8,4.45,231.37);
  box('Farm barn upper round ventilation trim',2.3,.28,.19,-28,7.23,231.33,farmTrim);
  box('Farm barn hayloft shutter',2.6,1.0,.15,-28,6.39,231.24,farmShutter);
  farmWindow('Farm barn side daylight window',-33.2,4.45,231.37);

  const cottage=box('Farm cottage',11,6,9,16,3,235,cream);cottage.checkCollisions=true;
  pitchedRoof('Farm cottage roof',16,235,13,11,6.08,2.55);
  for(const side of [-1,1]){
    box('Farm cottage painted eave',.24,.30,11.6,16+side*6.6,6.04,235,wood);
    box('Farm cottage front corner trim',.24,5.6,.24,16+side*5.30,3,230.43,wood);
    farmWindow('Farm cottage shuttered front window',16+side*3.06,3.6,230.35);
    box('Farm cottage porch post',.25,2.65,.25,16+side*2.0,1.34,228.0,wood);
  }
  box('Farm cottage porch decking',6.3,.22,2.35,16,.22,228.8,farmGable);
  box('Farm cottage porch cedar awning',6.75,.21,2.55,16,2.79,228.8,tileMat);
  box('Farm cottage paneled front door',1.65,2.8,.18,16,1.42,230.32,wood);
  box('Farm cottage carved doorway lintel',2.1,.20,.32,16,2.93,230.28,farmTrim);
  box('Farm cottage painted entry step',2.35,.15,1.1,16,.16,227.7,farmGable);
  box('Farm cottage chimney',1.35,2.2,1.3,19.6,8.5,237.2,cream);
  box('Farm cottage chimney crown',1.7,.22,1.63,19.6,9.7,237.2,farmTrim);
  const tower=MeshBuilder.CreateCylinder('Farm windmill tower',
    {diameterTop:4.6,diameterBottom:7.1,height:14.5,tessellation:20},scene);
  tower.position.set(0,7.25,245);tower.material=cream;tower.isPickable=false;tower.checkCollisions=true;
  const hood=MeshBuilder.CreateCylinder('Farm windmill tiled cap',
    {diameterTop:.56,diameterBottom:6.28,height:3.65,tessellation:18},scene);
  hood.position.set(0,16.4,245);hood.material=tileMat;hood.isPickable=false;
  cyl('Farm windmill base',7.5,.74,0,.44,245,farmGable);
  cyl('Farm windmill crown',6.1,.5,0,14.46,245,wood);
  cyl('Farm windmill gallery',7.45,.47,0,8.21,245,wood);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    cyl('Farm windmill balcony spindle',.14,1.34,3.49*Math.sin(a),8.84,245+3.49*Math.cos(a),wood);
    box('Farm windmill gallery handrail',1.43,.15,.17,3.45*Math.sin(a+.196),9.45,
        245+3.45*Math.cos(a+.196),wood).rotation.y=a+.196;
  }
  box('Farm windmill door',2.08,3.36,.31,0,1.8,241.55,farmShutter);
  box('Farm windmill door frame',2.55,.26,.44,0,3.6,241.56,wood);
  farmWindow('Farm mill window',0,6.26,241.93);
  box('Farm mill stone walk',5.4,.12,6.1,0,.075,238.85,sand);
  const axle=cyl('Farm mill axle',.66,3,0,12.44,241.64,wood);
  axle.rotation.x=Math.PI/2;
  const rotor=MeshBuilder.CreateSphere('Farm windmill hub',{diameter:1.43,segments:10},scene);
  rotor.position.set(0,12.44,240.13);rotor.material=gold;
  // A single pivot with two pre-batched meshes, rather than a draw per slat.
  sails=new TransformNode('Farm turning windmill sails',scene);
  sails.position.set(0,12.44,240.65);sails.rotation.z=.58;sails.parent=decor;
  const spars:Mesh[]=[],canvas:Mesh[]=[];
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    function panel(name:string,r:number,offset:number,w:number,h:number,d:number,m:StandardMaterial){
      const part=box(name,w,h,d,Math.sin(a)*r+Math.cos(a)*offset,
        Math.cos(a)*r-Math.sin(a)*offset,m===wood?-.1:0,m);
      part.rotation.z=-a;
      (m===wood?spars:canvas).push(part);
    }
    panel('Farm windmill spar',4,0,.24,8,.28,wood);
    panel('Farm windmill blade',5.32,1,1.85,5.26,.11,farmTrim);
    panel('Farm windmill sail edge',5.32,1.93,.13,5.39,.16,wood);
    for(let j=0;j<=6;j++)panel('Farm windmill sail batten',2.7+j*.87,1,2.1,.115,.17,wood);
  }
  for(const parts of [spars,canvas]){
    const batch=Mesh.MergeMeshes(parts,true,true);
    if(batch){batch.parent=sails;batch.isPickable=false;}
  }
  const pond=MeshBuilder.CreateCylinder('Farm freshwater pond',{diameter:13,height:.05,tessellation:32},scene);pond.position.set(33,.14,176);pond.material=water;
  for(let i=0;i<15;i++){
    // Keep crowns away from gables and crop beds, and leave the diagonal
    // Farm–Fishing landing clear. The two rows frame the existing orchard.
    const [x,z]=[[-39,195],[-35,222],[-12,165],[25,241],[-37,208],
      [37,193],[-10,242],[-24,167],[36,214],[-38,215],[15,164],
      [28,236],[-35,182],[36,204],[-14,232]][i];
    cyl('Farm fruit tree trunk',.7,4,x,2,z,wood);
    const crown=MeshBuilder.CreateSphere('Farm fruit tree crown',{diameter:5.5,segments:10},scene);
    crown.position.set(x,5.1,z);crown.material=leaves;
    // Asymmetric secondary foliage adds orchard volume without moving trees.
    const tuft=MeshBuilder.CreateSphere('Farm orchard layered canopy',{diameter:3.35,segments:8},scene);
    tuft.position.set(x+((i%3)-1)*1.15,6.35,z+((i%4)-1.5)*.65);
    tuft.scaling.y=.72;tuft.material=i%3===0?crop:leaves;tuft.isPickable=false;
  }
  const tex=new DynamicTexture('Farm village sign text',{width:1152,height:136},scene,false);
  tex.drawText('FARM VILLAGE',null,103,'bold 96px Arial','#fff7df','#7a5138',true);
  const signMat=new StandardMaterial('Farm welcome sign',scene);signMat.diffuseTexture=tex;signMat.backFaceCulling=false;
  for(const side of [-1,1])box('Farm arch timber post',.8,6,.8,side*5.8,3,164,wood);
  box('Farm entrance arch board',12.5,1.6,.5,0,6.1,164,wood);
  signMat.backFaceCulling=true;
  const sign=MeshBuilder.CreatePlane('Farm Village arch lettering',{width:12,height:1.4},scene);
  sign.position.set(0,6.1,163.7);sign.rotation.y=0;sign.material=signMat; // Plane front is -Z, toward arriving visitors.
  const inland=sign.clone('Farm Village inward lettering');
  inland.position.z=164.3;inland.rotation.y=Math.PI;
  captureFarmMeshes();
  yield; // barn, orchard, windmill, arch and pond ready
  // All captured farm details are already children of the disabled farm node.
  dressVisit(scene,'farm',0,205,createdMeshes);
  dressVillageGardens(scene,'farm',decor,createdMeshes);
  yield;
  const batches=new Map<StandardMaterial,Mesh[]>();
  for(const mesh of createdMeshes){
    if(mesh.thinInstanceCount>0||mesh.checkCollisions)continue;
    if(mesh.material instanceof StandardMaterial){
      const list=batches.get(mesh.material)??[];
      list.push(mesh);
      batches.set(mesh.material,list);
    }
  }
  for(const [material,meshes] of compatibleBatches(batches)){
    if(meshes.length<2)continue;
    const merged=Mesh.MergeMeshes(meshes,true,true);
    if(merged){
      merged.name='Farm Village batched '+material.name;
      merged.material=material;merged.isPickable=false;merged.checkCollisions=false;
      // Some farm material names contain 'bridge', but their grouped crops,
      // cottages and trees are still scenery and must be culled together.
      merged.parent=decor;
      merged.freezeWorldMatrix();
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
        if(visible&&sails)sails.rotation.z+=Math.min(100,scene.getEngine().getDeltaTime())*.00028;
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
