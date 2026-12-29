import { AbstractMesh, Color3, DirectionalLight, Mesh, MeshBuilder, Scene, SceneLoader, ShadowGenerator, StandardMaterial, TransformNode, Vector3, VertexData } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

export const VILLAGE_PROPS = [
 {file:'building_market_green',x:-21,z:68.2,y:.03,scale:2.8,angle:Math.PI,collider:true},
 {file:'crate_open',x:-18.6,z:69.5,y:.05,scale:3.5,angle:.3,collider:false},
 {file:'barrel',x:-23.5,z:69.2,y:.05,scale:4,angle:.4,collider:false},
 {file:'sack',x:-23.1,z:67.4,y:.05,scale:6,angle:1.4,collider:false},
 {file:'crate_open',x:-18.9,z:65.5,y:.05,scale:3,angle:2,collider:false},
 {file:'barrel',x:-17.4,z:65.1,y:.05,scale:3.4,angle:1.8,collider:false},
] as const;

/** Small imported shop-side vignette, original parol lanterns, and drifting clouds.
 * The entrance, residential plots, jeepney arrival, guide and roads are untouched. */
export function dressBayanihanScene(scene:Scene){
 const clouds: {root:TransformNode;x:number;z:number;phase:number}[]=[];
 const groups=new Map<string,(typeof VILLAGE_PROPS)[number][]>();
 for(const p of VILLAGE_PROPS){const list=groups.get(p.file)??[];list.push(p);groups.set(p.file,list);}
 for(const [file,placements] of groups){
  void SceneLoader.LoadAssetContainerAsync('/models/','kaykit-'+file+'.glb',scene).then(container=>{
   for(const [i,p] of placements.entries()){
    const entries=container.instantiateModelsToScene(n=>'kaykit '+file+' '+i+' '+n,false,{doNotInstantiate:false});
    const root=new TransformNode('village prop '+file+' '+i,scene);
    root.position.set(p.x,p.y,p.z);root.scaling.setAll(p.scale);root.rotation.y=p.angle;
    for(const node of entries.rootNodes)if(node instanceof TransformNode)node.parent=root;
    const meshes=root.getChildMeshes();
    if(!meshes.some(m=>m.getTotalVertices()>0)){root.dispose();continue;}
    for(const m of meshes){m.isPickable=false;m.checkCollisions=false;}
    if(p.collider){const c=MeshBuilder.CreateBox('shop-side stall collision',{width:4.7,height:2.7,depth:3.5},scene);c.position.set(p.x,1.35,p.z);c.isVisible=false;c.isPickable=false;c.checkCollisions=true;}
   }
  }).catch(e=>console.warn('Optional village prop unavailable',file,e));
 }
 void SceneLoader.LoadAssetContainerAsync('/models/','kaykit-cloud_big.glb',scene).then(container=>{
  for(let i=0;i<7;i++){
   const a=i*2*Math.PI/7;const x=Math.cos(a)*112,z=Math.sin(a)*112;
   const entries=container.instantiateModelsToScene(n=>'floating cloud '+i+' '+n,false,{doNotInstantiate:false});
   const root=new TransformNode('far cloud '+i,scene);root.position.set(x,21+i%3*4,z);root.scaling.setAll(5.8+i%3);
   for(const node of entries.rootNodes)if(node instanceof TransformNode)node.parent=root;
   for(const m of root.getChildMeshes()){m.isPickable=false;m.checkCollisions=false;}
   clouds.push({root,x,z,phase:i*.9});
  }
 }).catch(e=>console.warn('Optional cloud asset unavailable',e));
 // Original, dimensional Filipino star lanterns (parol), with warm translucent-paper colors.
 const gold=new StandardMaterial('parol golden rim',scene);gold.diffuseColor=Color3.FromHexString('#e5b65d');gold.emissiveColor=new Color3(.14,.08,.018);
 const paper=new StandardMaterial('parol warm paper',scene);paper.diffuseColor=Color3.FromHexString('#fff0a6');paper.emissiveColor=new Color3(.36,.24,.06);paper.backFaceCulling=false;
 function star(x:number,y:number,z:number,size:number){
  const vertices=[0,0,.09],indices:number[]=[];
  for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=(i%2===0?1:.43)*size;vertices.push(Math.cos(a)*r,Math.sin(a)*r,0);}
  for(let i=0;i<10;i++)indices.push(0,1+i,1+(i+1)%10);
  const normals:number[]=[];VertexData.ComputeNormals(vertices,indices,normals);
  const data=new VertexData();data.positions=vertices;data.indices=indices;data.normals=normals;
  const m=new Mesh('handcrafted Filipino parol',scene);data.applyToMesh(m);m.position.set(x,y,z);m.material=paper;m.isPickable=false;
  const path=Array.from({length:11},(_,i)=>{const a=Math.PI/2+i*Math.PI/5,r=(i%2===0?1:.43)*size;return new Vector3(x+Math.cos(a)*r,y+Math.sin(a)*r,z+.01);});
  const rim=MeshBuilder.CreateTube('parol bamboo outline',{path,radius:.025,tessellation:5},scene);rim.material=gold;rim.isPickable=false;
  for(const dx of [-.15,.15]){const tassel=MeshBuilder.CreateCylinder('parol tassel',{diameterTop:.025,diameterBottom:.13,height:.5,tessellation:8},scene);tassel.position.set(x+dx,y-size*.81-.22,z);tassel.material=gold;tassel.isPickable=false;}
 }
 for(const x of [-14.6,-9.4])star(x,3.0,72.5,.39);
 for(const x of [-5.45,5.45])star(x,4.55,49.8,.53);
 let clock=0;
 return {update(dt:number){clock=(clock+dt)%240;for(const c of clouds)c.root.position.x=c.x+Math.sin(clock*.025+c.phase)*8;}};
}

/** A bounded local shadow map follows the player instead of rendering the entire island.
 * Only the Sharp quality setting enables it; Battery and Balanced keep the
 * existing baked/contact shadows. */
export function createVillageShadows(scene:Scene,sun:DirectionalLight,player:AbstractMesh,quality:()=>string) {
 // On mobile, the moving 1024px shadow frustum snaps by 0.5m and its
 // half-second caster refresh makes building and foliage shadows jump as
 // the character walks. Keep sunlight and prepainted/contact shadows instead.
 // This also avoids a costly offscreen shadow render on battery-limited GPUs.
 if(typeof window!=='undefined' && window.matchMedia?.('(pointer: coarse)').matches){
  scene.shadowsEnabled=false;
  return {update(_dt:number){}};
 }
 let shadow:ShadowGenerator;
 try{shadow=new ShadowGenerator(1024,sun);}catch(e){console.warn('Local shadows unavailable; using contact shadows',e);return {update(_dt:number){}};}
 shadow.usePoissonSampling=true;shadow.bias=.0008;shadow.normalBias=.035;shadow.setDarkness(.22);
 sun.shadowFrustumSize=56;sun.shadowMinZ=1;sun.shadowMaxZ=105;
 const map=shadow.getShadowMap();
 let timer=1,enabled=true;
 let cachedCasters:AbstractMesh[]=[];
 function update(dt:number){
  const wants=quality()==='sharp';
  if(wants!==enabled){enabled=wants;scene.shadowsEnabled=wants;timer=1;}
  if(!wants||!map)return;
  // Follow the player along the same directional light ray; quantize to avoid shimmer.
  const x=Math.round(player.position.x*2)/2,z=Math.round(player.position.z*2)/2;
  sun.position.set(x+20,40,z-18);
  timer+=dt;
  if(timer>=.5){
   timer=0;
   const casters:AbstractMesh[]=[];
   // Only dry Earth terrain receives and casts the moving sun shadow.
   // Water surfaces (sea, lake, pond, fountain, river) and fully underwater
   // terrain (sandy skirts, reef, seabed) never receive the semi-transparent shadow map.
   const notEarth=/shadow|shade|cloud|billboard|marker|ripple|water|pond|lake|lagoon|ocean|sea\b|river|creek|stream|canal|pool|reef|seabed|paraw|sign|blade|parol/i;
   for(const m of scene.meshes){
    if(notEarth.test(m.name)){m.receiveShadows=false;continue;}
    if(!m.isEnabled()||!m.isVisible||!m.material||m.getTotalVertices()===0)continue;
    m.computeWorldMatrix(true);
    const b=m.getBoundingInfo().boundingBox;
    // Ground and road receive, but never cast. Ignore thin decorative surfaces.
    // A mesh whose highest point is below ground level is underwater: keep it dry.
    m.receiveShadows=b.maximumWorld.y>=0;
    if(!m.receiveShadows)continue;
    const h=b.maximumWorld.y-b.minimumWorld.y;
    if(h<.4||b.maximumWorld.y<.5||/shoreline/i.test(m.name))continue;
    const dx=Math.max(0,b.minimumWorld.x-x,x-b.maximumWorld.x),dz=Math.max(0,b.minimumWorld.z-z,z-b.maximumWorld.z);
    if(Math.hypot(dx,dz)>33)continue;
    casters.push(m);
   }
   cachedCasters=casters;
  }
  // The explorer's own meshes are cast every frame so the shadow stays under
  // the moving character even when the surrounding caster list is cached.
  const avatar:AbstractMesh[]=[];
  for(const m of player.getChildMeshes(false)){
   if(!m.isEnabled()||!m.isVisible||m.getTotalVertices()===0||/contact shadow|footstep dust/i.test(m.name))continue;
   avatar.push(m);
  }
  map.renderList=cachedCasters.concat(avatar);
 }
 return {update};
}
