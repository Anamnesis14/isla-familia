import {marketHouses,lake,project,routes,distance as gap} from './expansion-layout';
import {rigRide,animatedParts} from './fiesta-rides';
import { insideBasilicaHeadland } from './basilica-headland';
import { cutaways, keepPlayerVisible } from './clear-view';
import { fishingMat } from './fishing-racks';
import { batchBridgeTrim, compatibleBatches } from './static-batches';
import { SceneLoader, Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, Texture, TransformNode, Vector3, Vector4, VertexBuffer, VertexData } from '@babylonjs/core';
import { dressVillageGardens } from './island-gardens';
import { dressVisit, mapBoardwalk, narraDeck } from './island-surfaces';
import { buildOrganicIsland, organicIslandRadius, festivalCoastRadius } from './organic-islands';
import { buildBancas, HARBOR, onFishingDeck } from './fishing-harbor';
import { installIslandNature } from './island-nature';

/** The six surrounding destinations of Isla Familia. Farm is built separately. */
export const ISLANDS = [
  { id: 'farm', name: 'FARM VILLAGE', x: 0, z: 205, theme: 'farm' },
  { id: 'fishing', name: 'FISHING VILLAGE', x: 176, z: 115, theme: 'fishing' },
  { id: 'market', name: 'MARKET VILLAGE', x: 176, z: -115, theme: 'market' },
  { id: 'forest', name: 'ENCHANTED FOREST', x: 100, z: -205, theme: 'forest' },
  { id: 'festival', name: 'FESTIVAL VILLAGE', x: -176, z: -115, theme: 'festival' },
  { id: 'fighting', name: 'FIGHTING VILLAGE', x: -176, z: 115, theme: 'fighting' }
] as const;

export type IslandId = typeof ISLANDS[number]['id'];
type Island = typeof ISLANDS[number];

const distance = (a:number,b:number) => Math.hypot(a,b);

/** A shared geometric boundary: no invisible land between the archipelago's islands. */
export function canExploreArchipelago(x:number,z:number):boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (Math.abs(x)<=88 && Math.abs(z)<=88) return true;
  // Follow the sculpted south headland, not a square sea-floor boundary.
  if(insideBasilicaHeadland(x,z))return true;
  for (const island of ISLANDS) {
    const localX=x-island.x,localZ=z-island.z;
    const radialDistance=distance(localX,localZ);
    // Festival's larger shore is a wavy coastline, not a perfect circle.
    // The old 92m circular collision allowance crossed into the sea wherever
    // the organic island narrows. Keep feet landward of the visible beach.
    if(island.id==='festival'){
      const a=Math.atan2(localX,localZ);
      const coastRadius=festivalCoastRadius(a);
      if(radialDistance<=Math.min(92,coastRadius-3.5))return true;
    }else if(radialDistance<=48)return true;
    if(island.id==='fishing'&&onFishingDeck(localX,localZ))return true;
    const len=distance(island.x,island.z);
    const along=(x*island.x+z*island.z)/len;
    const across=Math.abs(x*island.z-z*island.x)/len;
    // The bridge includes a little inland approach on both ends.
    if (along>=78 && along<=len-42 && across<=4.4) return true;
  }
  // Direct Farm–Fishing connection, independent of Bayanihan's radial bridges.
  const ax=0, az=205, bx=176, bz=115;
  const dx=bx-ax, dz=bz-az, length=Math.hypot(dx,dz);
  const t=((x-ax)*dx+(z-az)*dz)/(length*length);
  const cross=Math.abs((x-ax)*dz-(z-az)*dx)/length;
  if(t>=40/length && t<=1-40/length && cross<=4.2)return true;
  return false;
}

/** Lightweight painted island meshes, designed for mobile GPU culling by destination. */
export function buildOuterIslands(scene:Scene) {
  const mat=(name:string,hex:string,glow=false)=>{
    const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);
    m.specularColor=new Color3(.08,.08,.08);
    if(glow)m.emissiveColor=m.diffuseColor.scale(.35);
    return m;
  };
  const grass=mat('outer islands soft meadow','#7bb469');
  const sand=mat('outer islands sandy coast','#f0cf9e');
  const timber=mat('outer islands honey timber','#a46e47');
  const rails=mat('outer islands brown rails','#684834');
  const stone=mat('outer islands cream stone','#f0dfbc');
  const roof=mat('outer islands terracotta','#b55242');
  const skyBlue=mat('outer islands fishing blue','#4692ad');
  const mint=mat('outer islands mint','#6ab48c');
  const leaves=mat('outer islands canopy','#3c9867');
  const darkLeaves=mat('outer islands forest green','#316f57');
  const lavender=mat('outer islands lilac','#ae8ed3');
  const flowers=mat('outer islands coral','#f08b88');
  const golden=mat('outer islands sun gold','#eeb858');
  const soil=mat('outer islands soil','#906449');
  const dark=mat('outer islands dark iron','#4c5061');
  const teal=mat('outer islands sea turquoise','#54bdcd');
  const glow=mat('outer islands enchanted fireflies','#efdf99',true);
  const cream=mat('outer islands festival ivory rice paper','#fff1d2');

  // One shared, original 256px painterly colorwash supplies depth and grain
  // to large surfaces. Rich diffuse color comes from the actual material,
  // not additional heavyweight image files or costly realtime lighting.
  const colorwash=new DynamicTexture('outer islands shared painterly material grain',{width:256,height:256},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
  const washCtx=colorwash.getContext() as CanvasRenderingContext2D;
  washCtx.fillStyle='#faf8f2';washCtx.fillRect(0,0,256,256);
  let seed=2027;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<680;i++){
    const px=random()*256,py=random()*256,length=2+random()*27;
    washCtx.strokeStyle=i%4===0?'rgba(93,74,48,.07)':i%4===1?'rgba(255,255,255,.8)':'rgba(112,105,66,.035)';
    washCtx.lineWidth=.3+random()*2.2;
    washCtx.beginPath();washCtx.moveTo(px,py);washCtx.lineTo(px+length,py+(random()-.5)*3);washCtx.stroke();
  }
  for(let i=0;i<33;i++){
    washCtx.fillStyle=i%2===0?'rgba(248,227,176,.12)':'rgba(102,136,92,.05)';
    washCtx.beginPath();
    washCtx.ellipse(random()*256,random()*256,6+random()*25,2+random()*8,random()*Math.PI,0,Math.PI*2);
    washCtx.fill();
  }
  colorwash.update();
  colorwash.wrapU=Texture.WRAP_ADDRESSMODE;colorwash.wrapV=Texture.WRAP_ADDRESSMODE;
  colorwash.anisotropicFilteringLevel=2;
  // Materials for every outer village use original tiled paint atlases.
  // This improves roof and timber detail without changing any scene geometry,
  // adding models, or increasing mesh counts across the archipelago.
  const tileAtlas=new DynamicTexture('Isla villages hand-painted terracotta roof tiles',
    {width:256,height:256},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
  const tileCtx=tileAtlas.getContext() as CanvasRenderingContext2D;
  tileCtx.fillStyle='#dddddd';tileCtx.fillRect(0,0,256,256);
  const tonalTiles=['#f3ded3','#e9c1ab','#ffd6b6','#dcb19f'];
  for(let row=0;row<8;row++)for(let col=-1;col<9;col++){
    const tx=col*32+(row%2)*16,ty=row*32;
    tileCtx.fillStyle=tonalTiles[(row*7+col+20)%tonalTiles.length];
    // Quadratic path works on older iOS Safari versions where Canvas
    // roundRect is unavailable; avoid failing the entire island generator.
    const left=tx+1,top=ty+2,right=left+30,bottom=top+28;
    tileCtx.beginPath();
    tileCtx.moveTo(left+3,top);
    tileCtx.lineTo(right-3,top);
    tileCtx.quadraticCurveTo(right,top,right,top+3);
    tileCtx.lineTo(right,bottom-8);
    tileCtx.quadraticCurveTo(right,bottom,right-8,bottom);
    tileCtx.lineTo(left+8,bottom);
    tileCtx.quadraticCurveTo(left,bottom,left,bottom-8);
    tileCtx.lineTo(left,top+3);
    tileCtx.quadraticCurveTo(left,top,left+3,top);
    tileCtx.closePath();tileCtx.fill();
    tileCtx.strokeStyle='rgba(97,56,41,.20)';tileCtx.lineWidth=1;
    tileCtx.strokeRect(tx+3,ty+4,26,22);
    tileCtx.fillStyle='rgba(255,248,216,.25)';
    tileCtx.fillRect(tx+6,ty+6,20,2);
  }
  tileAtlas.wrapU=Texture.WRAP_ADDRESSMODE;tileAtlas.wrapV=Texture.WRAP_ADDRESSMODE;
  tileAtlas.anisotropicFilteringLevel=4;tileAtlas.update();

  const timberAtlas=new DynamicTexture('Isla villages weathered honey timber grain',
    {width:256,height:256},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
  const timberCtx=timberAtlas.getContext() as CanvasRenderingContext2D;
  timberCtx.fillStyle='#f1dfc1';timberCtx.fillRect(0,0,256,256);
  for(let row=0;row<8;row++){
    const yy=row*32;
    timberCtx.fillStyle=row%3===0?'#e4be92':row%3===1?'#efcda3':'#dbb48a';
    timberCtx.fillRect(0,yy+2,256,29);
    timberCtx.strokeStyle='rgba(112,74,43,.25)';timberCtx.lineWidth=1;
    timberCtx.beginPath();timberCtx.moveTo(0,yy+3);timberCtx.lineTo(256,yy+3);timberCtx.stroke();
    for(let stripe=0;stripe<10;stripe++){
      timberCtx.strokeStyle=stripe%2?'rgba(255,245,216,.23)':'rgba(99,65,47,.12)';
      const sx=(stripe*37+row*13)%256;
      timberCtx.beginPath();timberCtx.moveTo(sx,yy+7);
      timberCtx.bezierCurveTo(sx+13,yy+13,sx-7,yy+21,sx+18,yy+28);
      timberCtx.stroke();
    }
  }
  timberAtlas.wrapU=Texture.WRAP_ADDRESSMODE;timberAtlas.wrapV=Texture.WRAP_ADDRESSMODE;
  timberAtlas.anisotropicFilteringLevel=4;timberAtlas.update();
  // Keep the existing clay/roof palette: the atlas supplies tonal variation
  // instead of recoloring all villages to the same generic brown.
  roof.diffuseTexture=tileAtlas;
  roof.specularColor=new Color3(.045,.036,.031);
  timber.diffuseTexture=timberAtlas;
  timber.specularColor=new Color3(.035,.031,.026);
  // Shared forest pigment: irregular translucent leaf rosettes create rich
  // dappled crowns on Fishing palms, Market greenery, Forest balete, Festival
  // borders and Fighting village trees, without new draw calls or materials.
  const canopyAtlas=new DynamicTexture('Isla villages painterly foliage pigment',
    {width:256,height:256},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
  const canopyCtx=canopyAtlas.getContext() as CanvasRenderingContext2D;
  canopyCtx.fillStyle='#f1f1ec';canopyCtx.fillRect(0,0,256,256);
  const pigments=['rgba(54,113,83,.34)','rgba(148,191,111,.36)',
    'rgba(224,239,171,.38)','rgba(39,94,68,.22)','rgba(255,250,213,.30)'];
  for(let i=0;i<1250;i++){
    const px=random()*256,py=random()*256,rx=1.5+random()*7,ry=1+random()*4;
    canopyCtx.fillStyle=pigments[i%pigments.length];
    canopyCtx.beginPath();canopyCtx.ellipse(px,py,rx,ry,
      random()*Math.PI*2,0,Math.PI*2);canopyCtx.fill();
  }
  for(let i=0;i<150;i++){
    const px=random()*256,py=random()*256;
    canopyCtx.fillStyle=i%3===0?'rgba(255,243,203,.39)':'rgba(51,114,71,.18)';
    for(let petal=0;petal<3;petal++){
      const a=petal*Math.PI*2/3;
      canopyCtx.beginPath();canopyCtx.ellipse(px+Math.cos(a)*3,
        py+Math.sin(a)*3,3.6,1.7,a,0,Math.PI*2);canopyCtx.fill();
    }
  }
  canopyAtlas.wrapU=Texture.WRAP_ADDRESSMODE;canopyAtlas.wrapV=Texture.WRAP_ADDRESSMODE;
  canopyAtlas.anisotropicFilteringLevel=2;canopyAtlas.update();
  leaves.diffuseTexture=canopyAtlas;
  darkLeaves.diffuseTexture=canopyAtlas;
  leaves.specularColor=Color3.Black();
  darkLeaves.specularColor=Color3.Black();
  for(const painted of [grass,sand,stone,soil]){
    painted.diffuseTexture=colorwash;
    painted.specularColor=new Color3(.028,.028,.026);
  }

  // Share the plank texture with the main pier.
  const bridgeDeckMat=narraDeck(scene);
  // The six shoreline silhouettes and bridge approaches stay visible.
  // Detailed stalls, props and vegetation are cullable as separate islands.
  const bridgeRoot=new TransformNode('outer always-visible bridge approaches',scene);
  const groups:{ id:string;center:Vector3;node:TransformNode;built:boolean;
    createDetails:()=>Generator<void,void,void>;pending?:Generator<void,void,void> }[]=[];
  for(const island of ISLANDS.filter(i=>i.id!=='farm')) {
    const group=new TransformNode(island.id+' destination',scene);
    // Keep each waterfront home independently fadeable when rotating
    // a phone camera behind the building. Its collision shell stays solid.
    const homes:{parts:Mesh[];bounds:Parameters<typeof keepPlayerVisible>[2]}[]=[];
    function recordHome(start:number,x:number,z:number,halfWidth:number,halfDepth:number){
      const parts=scene.meshes.slice(start).filter((m):m is Mesh=>
        m instanceof Mesh && !m.checkCollisions && m.material instanceof StandardMaterial);
      homes.push({parts,bounds:{x,z,halfWidth,halfDepth,bottom:0,top:8.6}});
    }
    const center=new Vector3(island.x,0,island.z);
    // Defer costly village meshes until a traveler actually approaches.
    function parentFor(name:string){
      // A bridge-to-plaza path is local paving. Only actual bridges and
      // handrails stay visible between visits.
      if(name.includes('bridge-to-'))return group;
      return name.includes('bridge')?bridgeRoot:group;
    }
    const box=(name:string,w:number,h:number,d:number,x:number,y:number,z:number,m:StandardMaterial,rot=0)=>{
      const o=MeshBuilder.CreateBox(island.id+' '+name,{width:w,height:h,depth:d},scene);
      o.position.set(x,y,z);o.rotation.y=rot;o.material=m;
      o.parent=parentFor(name);o.isPickable=false;return o;
    };
    // Invisible, SIMPLE collision proxies: hundreds of decorative roof tiles,
    // lanterns and small props stay non-colliding, but major structures are
    // solid. Proxies cull with their village and are excluded from batching.
    const obstacle=(name:string,w:number,h:number,d:number,x:number,y:number,z:number,rot=0)=>{
      const mesh=MeshBuilder.CreateBox(island.id+' solid '+name,
        {width:w,height:h,depth:d},scene);
      mesh.position.set(x,y,z);mesh.rotation.y=rot;
      mesh.parent=group;mesh.isPickable=false;
      mesh.isVisible=false;mesh.checkCollisions=true;
      return mesh;
    };
    const cyl=(name:string,r:number,h:number,x:number,y:number,z:number,m:StandardMaterial,segments=12)=>{
      const o=MeshBuilder.CreateCylinder(island.id+' '+name,{diameter:r,height:h,tessellation:segments},scene);
      o.position.set(x,y,z);o.material=m;o.parent=parentFor(name);o.isPickable=false;return o;
    };
    const sphere=(name:string,r:number,x:number,y:number,z:number,m:StandardMaterial)=>{
      const o=MeshBuilder.CreateSphere(island.id+' '+name,{diameter:r,segments:9},scene);
      o.position.set(x,y,z);o.material=m;o.parent=group;o.isPickable=false;return o;
    };
    const x=island.x,z=island.z,len=distance(x,z),dx=x/len,dz=z/len;
    const crossX=dz,crossZ=-dx,angle=Math.atan2(dx,dz);
    // The center village shoreline ends around radius 100; the next island begins at len-49.
    // End at the first paving stone. Grass can rise to .113, and the last
    // section of wood must stay visible after the bridge reaches the bank.
    const start=95,end=len-44.2,middle=(start+end)*.5;
    const crossing=box('walkable bridge deck',9.5,.34,end-start,dx*middle,.0,dz*middle,bridgeDeckMat,angle);
    mapBoardwalk(crossing,bridgeDeckMat);
    for(const sign of [-1,1]){
      const sx=sign*4.55*crossX,sz=sign*4.55*crossZ;
      box('bridge edge',.35,.4,end-start,dx*middle+sx,.31,dz*middle+sz,rails,angle);
      box('bridge handrail',.28,.22,end-start,dx*middle+sx,1.55,dz*middle+sz,rails,angle);
      const bays=Math.ceil((end-start)/7.5);
      for(let j=0;j<=bays;j++){
        const d=start+.25+(end-start-.5)*j/bays;
        box('bridge safety upright',.25,1.35,.28,dx*d+sx,.88,dz*d+sz,rails,angle);
        cyl('bridge supporting piling',.53,3,dx*d+sx,-1.48,dz*d+sz,timber);
        cyl('bridge carved post cap',.5,.15,dx*d+sx,1.72,dz*d+sz,timber,8);
        if(j===0||j===bays){
          cyl('bridge landing column',.78,1.98,dx*d+sx,.99,dz*d+sz,timber,10);
          cyl('bridge golden collar',.83,.16,dx*d+sx,1.86,dz*d+sz,golden,10);
        }
      }
    }
    // Original, sculpted coastal profiles. Each island has a different shore
    // silhouette instead of identical flat-topped circular cylinders.
    const coastPhases:Record<string,number>={fishing:1.47,market:2.53,forest:3.64,festival:4.52,fighting:5.71};
    buildOrganicIsland(scene,{
      name:island.id+' painted',x,z,phase:coastPhases[island.id],
      grass:island.id==='fighting'?soil:grass,sand
    });
    // Spread village construction over frames instead of creating all meshes
    // and merging all storefronts in a single lag-inducing frame.
    const createDetails=function*():Generator<void,void,void>{
    if(island.id==='market'){
      // Do not run the generic full-length road and crossing through the
      // fountain. A short bridge approach ends at the open central plaza.
      box('market clear bridge-to-plaza avenue',8,.13,21,x-dx*25.5,.08,z-dz*25.5,stone,angle);
      // Discrete tangent paving around the gathering court, with a narrow
      // gap between sections to prevent coplanar flickering on moving cameras.
      for(let j=0;j<24;j++){
        const a=(j+.5)*Math.PI*2/24;
        box('market pedestrian circular walkway',5.4,.10,4.2,
          x+Math.sin(a)*22,.085,z+Math.cos(a)*22,stone,a);
      }
    }else{
      box('arrival boulevard',8,.13,73,x,.08,z,stone,angle);
      const crossZ0=z+dz*7,crossX0=x+dx*7;
      box('village crossing',64,.10,4.2,crossX0,.08,crossZ0,stone,angle);
    }
    // Theme-colored gateway with visible village name on both faces.
    // Market's carved arch and pillars are unique to its shopping district.
    // The fishing entrance uses warm bamboo instead of the bright cyan
    // structural frame that clashed with the nearby stilt-house timber.
    const gateMaterial=island.id==='market'?mint:island.id==='fishing'?timber:island.id==='forest'?darkLeaves:island.id==='festival'?flowers:island.id==='fighting'?soil:timber;
    for(const s of [-1,1]) {
      const xx=x-dx*34+s*5.7*crossX,zz=z-dz*34+s*5.7*crossZ;
      box('entrance gateway post',1.0,6,1.0,xx,3,zz,gateMaterial,angle);
      if(island.id==='market'){
        cyl('market ornate gateway column base',1.8,.55,xx,.32,zz,stone,12);
        cyl('market ornate gateway capital',1.5,.45,xx,6.05,zz,golden,12);
        sphere('market entry lantern',.85,xx,4.55,zz-dz*.65,golden);
      }
    }
    const lintel=box('entrance gateway lintel',12.6,1.5,.65,x-dx*34,6,z-dz*34,gateMaterial,angle);
    const overhead=[lintel];
    if(island.id==='market'){
      const archPath=Array.from({length:17},(_,j)=>{
        const t=j/16*Math.PI,span=6.0*Math.cos(t),height=6.86+2.1*Math.sin(t);
        return new Vector3(x-dx*34+crossX*span,height,z-dz*34+crossZ*span);
      });
      const arch=MeshBuilder.CreateTube('market decorative curved welcome arch',{path:archPath,radius:.26,tessellation:8},scene);
      arch.material=golden;arch.parent=group;arch.isPickable=false;
      box('market entrance carved crown',2.2,.72,.9,x-dx*34,8.73,z-dz*34,golden,angle);
    }
    const signTex=new DynamicTexture(island.id+' welcome lettering',{width:1440,height:144},scene,false);
    signTex.drawText(island.name,null,107,'bold 98px Arial','#fff6db','#705138',true);
    const signMat=new StandardMaterial(island.id+' sign material',scene);
    signMat.diffuseTexture=signTex;signMat.emissiveColor=new Color3(.30,.30,.30);
    // Separate front and rear signs already exist: never render mirrored backs.
    signMat.backFaceCulling=true;
    // Offset lettering from the wooden lintel so the opaque timber cannot hide it.
    // Show an outward-facing and inward-facing sign for both arrival directions.
    for(const side of [-1,1]){
      const board=MeshBuilder.CreatePlane(island.id+' village nameboard',{width:12,height:1.2},scene);
      board.position.set(x-dx*34+dx*side*.38,6,z-dz*34+dz*side*.38);
      // Babylon's plane FRONT normal is local -Z; point each face outward/inward.
      board.rotation.y=angle+(side===1?Math.PI:0);
      board.material=signMat;board.parent=group;board.isPickable=false;
      overhead.push(board);
    }
    keepPlayerVisible(scene,overhead,{x:x-dx*34,z:z-dz*34,halfWidth:6.3,halfDepth:.4,bottom:5.25,top:6.75,angle});
    // Shared handcrafted arrival landscaping: all five destinations get a
    // recognizable flower-lined threshold without obstructing the 8m road.
    // Use existing shared materials so static geometry can still be batched.
    const arrivalFlower=island.id==='forest'?lavender:
      island.id==='fighting'?golden:island.id==='fishing'?skyBlue:flowers;
    for(const side of [-1,1]){
      for(let row=0;row<5;row++){
        const along=-29+row*11.5;
        const lateral=side*(9.5+(row%2)*1.4);
        const px=x+dx*along+crossX*lateral;
        const pz=z+dz*along+crossZ*lateral;
        // Skip crossing paths, the arena floor, the harbor and cottage porches.
        if(island.id==='fighting'&&Math.hypot(px-x,pz-z-10)<24)continue;
        if(island.id==='fishing'){
          const u=px-x,v=pz-z;
          if(Math.abs(u)<5||Math.abs(90*u+176*v)/Math.hypot(90,176)<5||
            (Math.abs(u-23)<8&&Math.abs(v+1)<9)||
            (Math.abs(u+23)<8&&Math.abs(v-28)<9))continue;
        }
        // Low clustered shrubs avoid hiding shops, landmarks or the arch text.
        const mound=sphere('arrival flowering shrub canopy',2.5,
          px,.95,pz,row%3===0?mint:leaves);
        mound.scaling.set(1.1,.55,.92);
        for(let petal=0;petal<3;petal++){
          const a=(petal*2.399+row*.8);
          const bloom=sphere('arrival flower blossom',.46,
            px+Math.cos(a)*.76,1.28,pz+Math.sin(a)*.64,arrivalFlower);
          bloom.scaling.y=.65;
        }
        if(row===1||row===4){
          const pebble=sphere('arrival warm shoreline stone',1.45,
            px+side*1.9,.32,pz+.65,sand);
          pebble.scaling.set(1.3,.34,.82);
        }
      }
    }
    yield; // roads, arch, lettering and garden threshold ready
    // A recognisable silhouette for each island; details are deliberately modular.
    switch(island.id) {
      case 'fishing': {
        // The shore arrival uses the same radial coordinate system as the
        // bridge and arch, so the paved route does not stop on bare grass.
        // Shared stone/timber materials keep this mobile-friendly.
        for(let step=0;step<13;step++){
          const along=43-step*2.45;
          const px=x-dx*along,pz=z-dz*along;
          box('fishing bridge-to-harbor shellstone footpath',
            7.7,.085,2.45,px,.16,pz,step%4===0?sand:stone,angle);
          if(step===4||step===10){
            for(const side of [-1,1]){
              const sx=px+crossX*side*6.3,sz=pz+crossZ*side*6.3;
              cyl('fishing harbor rope bollard',.46,1.15,sx,.66,sz,timber,10);
              cyl('fishing harbor bollard brass cap',.57,.14,sx,1.28,sz,golden,10);
            }
          }
        }
        function fishingGable(hx:number,hz:number,half:number,depth:number,eave:number,peak:number){
          for(const end of [-1,1]){
            const faceZ=hz+end*depth;
            const positions=[hx-half,eave,faceZ,hx+half,eave,faceZ,hx,peak,faceZ];
            const indices=end===-1?[0,1,2]:[0,2,1],normals:number[]=[];
            VertexData.ComputeNormals(positions,indices,normals);
            const data=new VertexData();
            data.positions=positions;data.indices=indices;data.normals=normals;
            data.uvs=[0,0,1,0,.5,1];
            const gable=new Mesh('fishing carved oyster-shell nipa gable',scene);
            data.applyToMesh(gable);gable.material=stone;gable.parent=group;
            gable.isPickable=false;gable.checkCollisions=false;
            box('fishing gable tie beam',half*2+.18,.23,.19,hx,eave+.09,faceZ,timber);
            for(let slit=0;slit<4;slit++)
              box('fishing bamboo gable ventilation louver',half*(.7-.1*slit),.11,.13,
                hx,eave+.46+slit*.235,faceZ+end*.064,rails);
            for(const side of [-1,1]){
              const rake=box('fishing carved gable fascia',Math.hypot(half,peak-eave),.22,.17,
                hx+side*half*.5,(eave+peak)*.5,faceZ,timber);
              rake.rotation.z=-side*Math.atan2(peak-eave,half);
            }
          }
        }
        // The direct Farm bridge has a separate landing. Carry its deck
        // into the village, then connect the pier and angling walkway.
        const toFarm=Math.hypot(176,90);
        box('fishing bridge-to-quay paving',6.4,.055,40.3,
          x-20*176/toFarm,.131,z+20*90/toFarm,stone,Math.atan2(-176,90));
        box('fishing bridge-to-pier paving',6.8,.06,24.65,x,.153,z+12.29,stone);
        box('fishing bridge-to-gangway paving',12.4,.055,3.8,x+6,.124,z+23,stone);
        box('fishing bridge-to-platform paving',3.8,.08,10.1,x+12,.131,z+26.05,stone);
        // Waterfront huts with framed ends and open central porch bays.
        for(const s of [-1,1]) {
          // Leave both the angled arrival road and the Farm connection clear.
          const hx=x+s*23,hz=z+(s<0?28:-1),firstPart=scene.meshes.length;
          box('fishermen hut',12,5,10,hx,2.5,hz,stone);
          obstacle('fishing hut main solid shell',11.6,4.85,9.6,hx,2.52,hz);
          // Distinct gabled blue nipa roofs; depth, eaves and a carved ridge.
          // The former floating, flat roof box made both cabins look identical.
          const nipaRoof=new TransformNode('fishing raised nipa gable '+s,scene);
          nipaRoof.position.set(hx,0,hz);nipaRoof.parent=group;
          for(const side of [-1,1]){
            const panel=MeshBuilder.CreateBox('fishing steep nipa palm roof panel',{
              width:7.1,height:.3,depth:12.7
            },scene);
            panel.position.set(side*3.25,6.05,0);
            panel.rotation.z=-side*.34;
            panel.material=roof;
            panel.parent=nipaRoof;panel.isPickable=false;
            box('fishing veranda shutter',1.3,1.72,.14,
              hx+side*3.7,3.15,hz-5.2,timber);
            box('fishing veranda window',1.10,1.45,.2,
              hx+side*3.7,3.15,hz-5.32,golden);
            for(let p=0;p<3;p++)box('fishing roof bamboo binding',.13,.13,12.9,
              hx+side*(.9+p*1.55),7.37-(.9+p*1.55)*Math.tan(.34),hz,rails);
          }
          box('fishing nipa ridge crown',.55,.40,13.1,hx,7.23,hz,timber);
          // Painted eave edges and porch joinery keep the original hut form.
          for(const edge of [-1,1]){
            box('fishing nipa roof weathered eave trim',.24,.28,12.8,
              hx+edge*6.53,4.86,hz,timber);
            box('fishing porch carved support',.25,3.9,.25,
              hx+edge*5.3,2.21,hz-6.95,rails);
          }
          // Original waterside vernacular details. All meshes use existing
          // shared materials and enter the Fishing village's cullable batch.
          // The hut entrance stays clear; only the side porch has low rails.
          for(const side of [-1,1]){
            const wx=hx+side*3.65;
            box('fishing oyster-white window lintel',2.10,.20,.30,
              wx,4.17,hz-5.45,stone);
            box('fishing oyster-white window sill',2.20,.20,.40,
              wx,2.12,hz-5.45,stone);
            box('fishing carved vertical window trim',.14,1.88,.25,
              wx+side*.86,3.16,hz-5.5,stone);
            box('fishing carved center mullion',.095,1.52,.25,
              wx,3.17,hz-5.52,timber);
            // Decorative side railing is outside the central doorway.
            box('fishing balustrade top handrail',2.95,.16,.19,
              hx+side*4.72,1.33,hz-7.27,rails);
            for(let rail=0;rail<3;rail++)
              box('fishing porch baluster',.13,.75,.15,
                hx+side*(3.55+rail*.65),.92,hz-7.27,stone);
          }
          fishingGable(hx,hz,6.25,5.04,4.95,7.22);
          const awning=box('fishing shaded porch awning',12,.24,2.85,hx,4.36,hz-6.1,skyBlue);
          awning.rotation.x=-.18;
          box('fishing porch entry step',3.3,.23,1,hx,.21,hz-7.68,timber);
          box('fishing front doorway carved lintel',3.0,.24,.31,
            hx,3.39,hz-5.30,stone);
          for(const side of [-1,1]){
            const wx=hx+side*3.33;
            box('fishing rear window frame',2.74,2.11,.20,wx,2.97,hz+5.04,rails);
            box('fishing rear capiz glass',2.5,1.88,.14,wx,2.97,hz+5.18,teal);
            box('fishing rear window sill',3.04,.16,.45,wx,1.91,hz+5.15,cream);
            box('fishing rear window mullion',.14,1.95,.12,wx,2.97,hz+5.26,cream);
            box('fishing rear window crossbar',2.5,.12,.13,wx,2.97,hz+5.26,cream);
            box('fishing rear shutter valance',3.23,.17,1.13,wx,4.17,hz+5.34,skyBlue).rotation.x=.19;
            box('fishing side window trim',.19,2.16,2.79,hx+side*6.05,2.89,hz,rails);
            for(const pane of [-1,1]){
              box('fishing corner upright',.22,5.1,.22,hx+side*5.94,2.55,hz+pane*4.95,timber);
              box('fishing side window pane',.13,1.85,1.12,hx+side*6.19,2.89,hz+pane*.63,teal);
            }
            box('fishing side window sill',.53,.16,3.02,hx+side*6.2,1.83,hz,cream);
          }
          box('hut wide door',2.4,3.2,.2,hx,1.65,hz-5.12,timber);
          box('fishing door painted center panel',1.67,2.45,.12,
            hx,1.69,hz-5.27,skyBlue);
          box('fishing door warm brass knob',.18,.18,.22,
            hx+.72,1.76,hz-5.43,golden);
          box('fishing porch veranda',12.7,.25,2.4,hx,.43,hz-6.2,timber);
          for(let k=0;k<4;k++)cyl('stilt foot',.5,2,hx+(k%2?4:-4),.2,hz+(k<2?3:-3),timber);
          recordHome(firstPart,hx,hz,6.18,5.32);
        }
        // Three additional coastal homes face the sea, set back from the
        // central footpath and lighthouse. Low stilt foundations, balconies,
        // pitched roofs and window shutters use shared island materials.
        for(const [i,shoreX,shoreZ] of [[0,-21,-31],[1,35,-16],[2,-35,3]] as const){
          const hx=x+shoreX,hz=z+shoreZ,firstPart=scene.meshes.length;
          const accent=[skyBlue,roof,mint][i];
          for(const px of [-3.7,3.7])for(const pz of [-5.28,-2,3.45]){
            cyl('fishing sea cottage stilt',.56,2.35,hx+px,1.15,hz+pz,timber,10);
            cyl('fishing cottage stilt stone footing',.84,.42,hx+px,.26,hz+pz,stone,10);
          }
          box('fishing sea cottage raised floor',9.2,.35,8.4,hx,2.25,hz,timber);
          box('fishing sea cottage pastel wall',8.1,4.1,7.6,hx,4.45,hz,
            i===0?cream:i===1?mint:stone);
          obstacle('fishing cottage stilt foundation',8.3,6.4,7.8,hx,3.24,hz);
          fishingGable(hx,hz,4.15,3.83,6.38,8.35);
          for(const side of [-1,1]){
            const panel=box('fishing sea cottage pitched nipa roof',
              5.4,.3,9.5,hx+side*2.25,7.29,hz,i===1?skyBlue:roof);
            panel.rotation.z=-side*.43;
            box('fishing cottage eaves',.26,.27,9.64,hx+side*4.65,6.16,hz,timber);
            box('fishing cottage porch knee brace',.27,2.64,.22,
              hx+side*2.93,1.28,hz-5.28,timber).rotation.z=side*.63;
            for(const end of [-1,1]){
              box('fishing cottage corner molding',.23,4.12,.23,
                hx+side*4,4.45,hz+end*3.76,timber);
              const wx=hx+side*2.52,wz=hz+end*3.9;
              box('fishing cottage framed window',1.78,1.8,.2,wx,4.81,wz,rails);
              box('fishing cottage sea glass',1.48,1.56,.12,wx,4.81,wz+end*.13,teal);
              for(const dir of [-1,1])
                box('fishing cottage painted shutter',.36,1.83,.22,wx+dir*1.09,4.81,wz,accent);
              box('fishing window vertical mullion',.12,1.56,.12,wx,4.81,wz+end*.2,cream);
              box('fishing window horizontal mullion',1.57,.10,.12,wx,4.89,wz+end*.2,cream);
              box('fishing cottage window sill',2.5,.15,.47,wx,3.89,wz,cream);
            }
            box('fishing sea cottage side window',.17,1.85,2.5,hx+side*4.09,4.82,hz,rails);
            for(const rz of [-.55,.55])
              box('fishing cottage capiz side pane',.12,1.56,.95,hx+side*4.2,4.82,hz+rz,teal);
            box('fishing cottage balcony post',.23,3.48,.23,hx+side*3.7,4.05,hz-5.28,timber);
            box('fishing sea cottage veranda rail',2.8,.16,.18,hx+side*2.8,3.47,hz-5.55,cream);
            for(let j=0;j<5;j++)
              box('fishing deck spindle',.14,1.06,.14,hx+side*(1.46+j*.65),2.96,hz-5.55,timber);
            box('fishing stair stringer',.18,.38,4.23,hx+side*1.17,1.02,hz-7.29,rails).rotation.x=-.56;
            box('fishing stair handrail',.16,.18,4.35,hx+side*1.42,2.3,hz-7.31,timber).rotation.x=-.56;
            box('fishing lower stair post',.19,1.32,.19,hx+side*1.42,.74,hz-9,timber);
          }
          box('fishing ridge cap',.46,.32,9.7,hx,8.37,hz,timber);
          box('fishing sea cottage veranda',9,.31,1.63,hx,2.27,hz-4.97,timber);
          box('fishing veranda sunshade',9.1,.22,2.54,hx,5.98,hz-4.9,accent).rotation.x=-.16;
          box('fishing sea cottage entrance',1.85,2.99,.18,hx,3.92,hz-3.88,rails);
          box('fishing cottage door panel',1.53,2.75,.16,hx,3.87,hz-4.04,accent);
          sphere('fishing cottage door knob',.19,hx+.55,3.85,hz-4.16,golden);
          for(let step=0;step<7;step++)
            box('fishing cottage timber stair',2.68,.29,.54,
              hx,1.985-step*.29,hz-6.04-step*.51,timber);
          recordHome(firstPart,hx,hz,4.63,4.33);
        }
        // Both docks reach open water. Planks, edge posts, player limits
        // and the moorings are now defined relative to the same shoreline.
        for(const dock of HARBOR){
          const length=dock.end-dock.start,mid=(dock.end+dock.start)*.5;
          const deck=box(dock.name,dock.width,.34,length,x+dock.u,0,z+mid,bridgeDeckMat);
          mapBoardwalk(deck,bridgeDeckMat);
          for(const side of [-1,1]){
            const px=x+dock.u+side*(dock.width/2-.16);
            box('fishing pier weathered timber edge',.22,.13,length,px,.20,z+mid,rails);
            const n=Math.ceil(length/6);
            for(let k=0;k<=n;k++){
              const pz=z+dock.start+.35+(length-.7)*k/n;
              cyl('fishing platform timber piling',.44,4.1,px,-1,pz,timber,9);
              cyl('fishing harbor rope binding',.49,.16,px,.88,pz,cream,9);
              cyl('fishing platform capped post',.51,.08,px,1.06,pz,rails,9);
            }
            if(dock.width===12)
              box('fishing platform safety side rail',.2,.18,length-.6,px,1.06,z+mid,rails);
          }
        }
        for(const side of [-1,1])for(let i=0;i<6;i++){
          const a=side*(.46+.085*i),radius=organicIslandRadius(a,1.47)+3.1+(i%3);
          const rock=sphere('fishing harbor smooth shoreline stone',1.2+(i%2)*.5,
            x+Math.sin(a)*radius,-.09,z+Math.cos(a)*radius,stone);
          rock.scaling.set(1.25,.48,.82);
        }
        yield; // allow a frame between the cottages and the boat geometry
        buildBancas(scene,group,x,z,{skyBlue,flowers,mint,golden,cream,rails,timber,teal},[3,4]);
        yield;
        const mats=fishingMat(scene);
        const binding=new Vector4(0,0,1,.01);
        for(let i=0;i<7;i++){
          // Keep the bridge, landing and jeepney stop clear.
          const px=x+[-10,1,10,19,27,13,26][i],pz=z+[-25,-20,-27,-19,-24,-11,-12][i];
          const frame:Mesh[]=[];
          for(const side of [-1,1]){
            for(const end of [-1,1]){
              frame.push(cyl('fish drying rack',.14,2.2,px+end*2.23,1.11,pz+side*.72,timber,8));
            }
            frame.push(box('fish drying rack binding',5,.16,.13,px,2.19,pz+side*.85,timber));
          }
          const top=MeshBuilder.CreateBox('woven fishing rack',{width:5,height:.15,depth:1.8,
            faceUV:[binding,binding,binding,binding,new Vector4(0,0,1,1),binding]},scene);
          top.position.set(px,2.2,pz);top.parent=group;top.material=mats;top.isPickable=false;
          const support=Mesh.MergeMeshes(frame,true,true);
          if(support){support.parent=group;support.material=timber;support.isPickable=false;}
          keepPlayerVisible(scene,support?[top,support]:[top,...frame],{
            x:px,z:pz,halfWidth:2.5,halfDepth:.91,bottom:2.08,top:2.3
          });
        }
        // A recognizable coastal lantern tower anchors the horizon without
        // extra real-time point lights, reflections, or imported textures.
        const lighthouseX=x+34,lighthouseZ=z+15;
        obstacle('fishing lighthouse base',4.75,10,4.75,lighthouseX,5,lighthouseZ);
        const firstBeaconPart=scene.meshes.length;
        cyl('fishing painted shoreline lighthouse foundation',6.7,.6,
          lighthouseX,.32,lighthouseZ,stone,16);
        const tower=MeshBuilder.CreateCylinder('fishing lighthouse tapered stone tower',{
          diameterTop:3.6,diameterBottom:5.4,height:10.8,tessellation:16
        },scene);
        tower.position.set(lighthouseX,5.7,lighthouseZ);
        tower.material=stone;tower.parent=group;tower.isPickable=false;
        for(let h=1;h<=3;h++)cyl('fishing lighthouse turquoise horizontal bands',
          4.8,.44,lighthouseX,1.45+h*2.47,lighthouseZ,skyBlue,16);
        cyl('fishing lighthouse balcony gallery',7.2,.42,
          lighthouseX,11.4,lighthouseZ,timber,16);
        cyl('fishing lighthouse glass lantern room',3.8,3.2,
          lighthouseX,13.1,lighthouseZ,teal,12);
        const beaconRoof=MeshBuilder.CreateCylinder('fishing lighthouse conical red roof',{
          diameterTop:0,diameterBottom:5.2,height:1.8,tessellation:12
        },scene);
        beaconRoof.position.set(lighthouseX,15.62,lighthouseZ);
        beaconRoof.material=roof;beaconRoof.parent=group;beaconRoof.isPickable=false;
        sphere('fishing lighthouse warm amber beacon',1.65,
          lighthouseX,13.4,lighthouseZ,golden);
        keepPlayerVisible(scene,scene.meshes.slice(firstBeaconPart),{
          x:lighthouseX,z:lighthouseZ,halfWidth:2.54,halfDepth:2.54,bottom:.25,top:16.55
        },.045);
        break;
      }
      case 'market': {
        // A continuous stone arrival promenade leads from the bridge to the
        // market's fountain court. Keep the central basin and trading ring free.
        // Adjacent stones share an edge along the entire avenue.
        for(let step=0;step<12;step++){
          const along=43-step*2.45;
          const px=x-dx*along,pz=z-dz*along;
          box('market bridge-to-plaza cream cobblestone walk',
            7.7,.085,2.45,px,.16,pz,step%5===0?sand:stone,angle);
          if(step===2||step===7){
            for(const side of [-1,1]){
              const edgeX=px+crossX*side*6.4;
              const edgeZ=pz+crossZ*side*6.4;
              cyl('market arrival terracotta planter',.83,.65,
                edgeX,.43,edgeZ,roof,10);
              const flower=sphere('market arrival flowering shrub',1.1,
                edgeX,1.03,edgeZ,side===1?flowers:mint);
              flower.scaling.y=.72;
            }
          }
        }
        // A radial marketplace: twenty storefronts form one clear ring around
        // the fountain, and every entrance and counter faces inward.
        const centerX=x,centerZ=z;
        // The arrival boulevard remains open along the bridge-facing axis.
        // One paved social court is shared by the trading and gathering areas.
        cyl('market meeting plaza foundation',33,.12,centerX,.135,centerZ,stone,48);
        obstacle('market fountain basin',6.6,1.1,6.6,centerX,.6,centerZ);
        cyl('market fountain carved basin',8,.68,centerX,.55,centerZ,stone,32);
        cyl('market fountain water',7,.045,centerX,.91,centerZ,teal,32);
        cyl('market fountain centerpiece',1.35,2.35,centerX,2.04,centerZ,stone,20);
        cyl('market fountain top bowl',3.2,.32,centerX,3.35,centerZ,stone,24);
        cyl('market fountain top water',2.7,.042,centerX,3.535,centerZ,teal,24);
        // Six sculpted water streams make the two-tier fountain read as
        // flowing water even without a real-time reflection or particle emitter.
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3,stream=MeshBuilder.CreateTube('market fountain flowing water strand',{
            path:Array.from({length:9},(_,j)=>{
              const t=j/8,r=1.46+1.57*t;
              return new Vector3(x+Math.cos(a)*r,3.48+.23*Math.sin(t*Math.PI)-2.50*t*t,z+Math.sin(a)*r);
            }),radius:.085,tessellation:5
          },scene);
          stream.material=teal;stream.parent=group;stream.isPickable=false;stream.checkCollisions=false;
        }
        // Preserve the fountain shape, add a carved floral rim and low
        // flowering planters beyond its basin (never in the walkable center).
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6;
          const petal=sphere('market fountain carved lotus petal',.78,
            centerX+Math.cos(a)*3.55,1.01,centerZ+Math.sin(a)*3.55,stone);
          petal.scaling.set(.85,.28,.55);
          petal.rotation.y=-a;
        }
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4,px=centerX+Math.cos(a)*13.4,pz=centerZ+Math.sin(a)*13.4;
          if((px-x)*dx+(pz-z)*dz<0&&Math.abs((px-x)*dz-(pz-z)*dx)<5)continue;
          cyl('market fountain garden clay planter',.95,.54,px,.34,pz,roof,10);
          const bloom=sphere('market fountain garden flowering canopy',1.15,
            px,.91,pz,i%2===0?flowers:mint);
          bloom.scaling.y=.68;
        }
        const awnings=[roof,golden,skyBlue,mint,flowers];
        const shopNames=[
          'HALAMANAN','PAMINGWIT','PANDAYAN','BAHAY KUBO',
          'KUSINA NI LOLA','PET STORE','BOTIKA NG BAYAN',
          'BIHIS ISLA','GAWANG KAMAY','LAKBAY ISLA'
        ] as const;
        // Shared handpainted sign atlas: ten departments in one texture instead
        // of twenty separate 512x128 canvases/materials on every player's phone.
        const storeAtlas=new DynamicTexture('market ten named shops atlas',{width:1024,height:512},scene,false);
        const storeCtx=storeAtlas.getContext() as CanvasRenderingContext2D;
        storeCtx.fillStyle='#7d523b';storeCtx.fillRect(0,0,1024,512);
        shopNames.forEach((name,i)=>{
          const left=(i%4)*256,top=Math.floor(i/4)*128;
          storeCtx.fillStyle='#49352c';storeCtx.fillRect(left+5,top+5,246,118);
          storeCtx.fillStyle='#fff0cd';storeCtx.fillRect(left+10,top+10,236,108);
          storeCtx.fillStyle='#5c795f';storeCtx.fillRect(left+15,top+15,226,98);
          storeCtx.strokeStyle='#c9a36b';storeCtx.lineWidth=3;
          storeCtx.strokeRect(left+20,top+20,216,88);
          storeCtx.fillStyle='#fff7d7';storeCtx.font='bold '+(name.length>12?23:name.length>9?29:35)+'px Arial';
          storeCtx.textAlign='center';storeCtx.textBaseline='middle';
          storeCtx.fillText(name,left+128,top+65,208);
        });
        storeAtlas.update();
        const storeSignMat=new StandardMaterial('market shared storefront signboard',scene);
        storeSignMat.diffuseTexture=storeAtlas;
        storeSignMat.emissiveColor=new Color3(.22,.22,.20);
        storeSignMat.specularColor=Color3.Black();
        // Customers must see real text, never a mirrored backface.
        storeSignMat.backFaceCulling=true;

        const ringRadius=34;
        const arrivalAngle=Math.atan2(-dx,-dz);
        const storefrontCount=20;
        const opening=.90; // keep the arch-to-plaza sightline clear
        for(let i=0;i<storefrontCount;i++){
          const a=arrivalAngle+opening/2+(i+.5)*(Math.PI*2-opening)/storefrontCount;
          const radialX=Math.sin(a),radialZ=Math.cos(a);
          const xx=centerX+ringRadius*radialX,zz=centerZ+ringRadius*radialZ;
          // The local +Z side is the entrance, oriented toward the fountain.
          const faceAngle=Math.atan2(-radialX,-radialZ);
          const tx=-radialZ,tz=radialX; // tangential axis
          const shop=shopNames[i%shopNames.length];
          const awning=awnings[i%awnings.length];
          const at=(t:number,depth:number)=>({
            x:xx+tx*t-radialX*depth,
            z:zz+tz*t-radialZ*depth
          });
          const stall=box('market '+shop+' shop '+i+' wooden base',7,.55,6,xx,.34,zz,timber,faceAngle);
          stall.checkCollisions=false;
          // The plaza-facing customer lane remains open. Only the counter
          // and rear panel block walking through stock and shop interiors.
          const rearBarrier=at(0,-2.6);
          obstacle('market '+shop+' rear barrier',6.7,2.7,.25,
            rearBarrier.x,1.83,rearBarrier.z,faceAngle);
          const counterBarrier=at(0,1.3);
          obstacle('market '+shop+' customer counter',5.55,1.0,.83,
            counterBarrier.x,.92,counterBarrier.z,faceAngle);
          // Stylized pitched roof with a raised central crest, layered awning,
          // back panel and fabric trim instead of a bare floating rectangular box.
          box('market '+shop+' shop '+i+' back wall',7,2.8,.26,
            xx+radialX*2.6,1.83,zz+radialZ*2.6,stone,faceAngle);
          // Two actual sloped roof planes, not another flat rectangular canopy.
          // Rotate each roof in shop-local space so its ridge always points
          // toward the fountain regardless of the stall's place on the ring.
          const roofRoot=new TransformNode('market '+shop+' roof '+i,scene);
          roofRoot.position.set(xx,0,zz);roofRoot.rotation.y=faceAngle;roofRoot.parent=group;
          for(const side of [-1,1]){
            const panel=MeshBuilder.CreateBox('market '+shop+' pitched roof panel',{
              width:4.07,height:.22,depth:6.6
            },scene);
            panel.position.set(side*1.925,3.9,0);
            panel.rotation.z=-side*Math.atan2(1.2,3.85);
            panel.material=awning;panel.parent=roofRoot;panel.isPickable=false;
          }
          box('market '+shop+' painted roof crest',.58,.40,6.85,xx,4.57,zz,roof,faceAngle);
          // Bright alternating fabric strips make each storefront readable
          // from the fountain without heavy downloaded texture assets.
          for(let stripe=0;stripe<6;stripe++){
            const top=at((stripe-2.5)*1.05,3.03);
            box('market '+shop+' striped hanging awning',1.02,.33,.68,
              top.x,3.34,top.z,stripe%2===0?awning:stone,faceAngle);
          }
          for(const t of [-3.1,3.1]){
            const front=at(t,2.55),rear=at(t,-2.55);
            box('market '+shop+' veranda post',.23,3.2,.23,front.x,1.71,front.z,rails);
            box('market '+shop+' rear post',.23,3.2,.23,rear.x,1.71,rear.z,rails);
          }
          const counter=at(0,1.30);
          box('market '+shop+' counter',5.8,1.03,.85,counter.x,.93,counter.z,timber,faceAngle);
          // Distinct painted pilasters and shopfront craftwork, all located
          // behind the public fountain walkway. Uses the existing shared
          // materials and culling; there are no invisible collision walls.
          const shopPaint=i%3===0?mint:i%3===1?skyBlue:flowers;
          for(const side of [-1,1]){
            const end=at(side*3.25,-.45);
            box('market '+shop+' rendered plaster storefront pier',
              .26,2.35,.35,end.x,2.08,end.z,stone,faceAngle);
            const cornice=at(side*2.95,-2.5);
            box('market '+shop+' upper decorative timber bracket',
              .65,.22,.55,cornice.x,3.34,cornice.z,rails,faceAngle);
            const hanging=at(side*2.4,1.42);
            cyl('market '+shop+' painted ceramic hanging pot',
              .40,.32,hanging.x,2.20,hanging.z,roof,8);
            sphere('market '+shop+' flower in hanging pot',
              .55,hanging.x,2.54,hanging.z,side===1?mint:flowers);
          }
          // Colored strips line the eaves, instead of replacing the roof
          // with an unrelated uniform shader or extra downloaded asset.
          for(const side of [-1,1]){
            const eave=at(side*3.52,0);
            box('market '+shop+' hand-painted fascia',
              .18,.30,6.65,eave.x,3.63,eave.z,shopPaint,faceAngle);
          }
          // Small hanging lanterns and handcrafted counter trims give each
          // shop a warm Filipino night-market identity without real lights,
          // extra draw-heavy shadows or blocking the customer walkway.
          for(const side of [-1,1]){
            const lamp=at(side*2.65,2.05);
            box('market '+shop+' hanging lantern suspension',.065,.55,.065,
              lamp.x,3.02,lamp.z,rails);
            const lantern=sphere('market '+shop+' amber capiz lantern',.46,
              lamp.x,2.66,lamp.z,golden);
            lantern.scaling.y=1.24;
            const tassel=box('market '+shop+' lantern tassel',.055,.34,.055,
              lamp.x,2.20,lamp.z,roof);
            tassel.checkCollisions=false;
          }
          const trim=at(0,1.85);
          box('market '+shop+' carved counter apron',5.65,.19,.12,
            trim.x,1.40,trim.z,shopPaint,faceAngle);
          const threshold=at(0,2.58);
          box('market '+shop+' carved shop entrance threshold',
            5.4,.13,.44,threshold.x,.32,threshold.z,stone,faceAngle);
          // Small, distinct 3D merchandise for the ten departments. All use
          // shared materials and geometries, not downloaded proprietary assets.
          for(let j=-1;j<=1;j++){
            const item=at(j*1.68,1.35);
            switch(i%shopNames.length){
              case 0: { // Plants: terracotta pots with leafy topiary
                cyl('market nursery clay pot',.62,.55,item.x,1.48,item.z,roof);
                sphere('market nursery living plant',.94,item.x,2.0,item.z,j===0?flowers:leaves);
                break;
              }
              case 1: { // Fishing: vertical rods and blue gear baskets
                cyl('market fishing tackle basket',.78,.45,item.x,1.43,item.z,skyBlue);
                const rod=box('market fishing rod',.07,1.75,.07,item.x,2.22,item.z,rails);
                rod.rotation.z=j*.17;
                break;
              }
              case 2: { // Fighting: bronze-gold training shields
                cyl('market polished armor shield',.78,.17,item.x,1.65,item.z,golden,12);
                box('market training sword hilt',.16,.7,.16,item.x,2.05,item.z,rails);
                break;
              }
              case 3: { // Decoration: colorful lamps
                box('market home decor lamp base',.58,.28,.58,item.x,1.55,item.z,stone);
                sphere('market home decor lampshade',.9,item.x,1.94,item.z,j===0?golden:flowers);
                break;
              }
              case 4: { // Food: baked goods and serving trays
                cyl('market bakery serving tray',.82,.17,item.x,1.5,item.z,stone);
                sphere('market bakery pastry',.7,item.x,1.73,item.z,golden);
                break;
              }
              case 5: { // Pets: pet bowls with little toys
                cyl('market pet feeding bowl',.86,.25,item.x,1.52,item.z,skyBlue);
                sphere('market pet toy',.55,item.x,1.76,item.z,j===0?flowers:golden);
                break;
              }
              case 6: { // Medicine: herbal jars and glass bottles
                cyl('market herbal medicine jar',.49,.72,item.x,1.71,item.z,mint);
                cyl('market medicine stopper',.52,.15,item.x,2.13,item.z,stone);
                break;
              }
              case 7: { // Fashion: folded textile stacks
                for(let layer=0;layer<3;layer++)
                  box('market colorful cloth fabric',.92,.14,.56,item.x,1.49+layer*.17,item.z,
                    [lavender,flowers,skyBlue][(j+layer+3)%3]);
                break;
              }
              case 8: { // Crafting: crates with wood and tools
                box('market woodcraft crate',.7,.63,.7,item.x,1.57,item.z,timber);
                box('market woodcraft tool handle',.13,.72,.13,item.x,2.16,item.z,rails);
                break;
              }
              case 9: { // Adventure: rolled maps and explorer supplies
                box('market adventurer maps',.9,.18,.7,item.x,1.54,item.z,stone);
                cyl('market explorer scroll',.31,.72,item.x,1.87,item.z,golden,10);
                break;
              }
            }
          }
          // Store signs sit over the customer-facing (+Z) entrance.
          const plaque=at(0,2.72);
          box('market shop sign wooden backing',6.8,.75,.21,plaque.x,2.75,plaque.z,rails,faceAngle);
          const label=MeshBuilder.CreatePlane('market '+shop+' readable shop sign',{width:6.5,height:.64},scene);
          label.position.set(plaque.x-radialX*.13,2.75,plaque.z-radialZ*.13);
          // Plane front normal is -Z, opposite of the stall's local +Z entrance.
          label.rotation.y=faceAngle+Math.PI;label.material=storeSignMat;label.parent=group;label.isPickable=false;
          const index=i%shopNames.length,col=index%4,row=Math.floor(index/4);
          const uv=label.getVerticesData(VertexBuffer.UVKind);
          if(uv){
            const u0=(col*256+10)/1024,v0=(row*128+10)/512;
            const uw=236/1024,vh=108/512;
            for(let j=0;j<uv.length;j+=2){
              uv[j]=u0+uv[j]*uw;
              uv[j+1]=1-v0-vh+uv[j+1]*vh;
            }
            label.setVerticesData(VertexBuffer.UVKind,uv);
          }
          if(i%4===3)yield; // 4 market shops per rendering frame
        }
        // Lamps and greenery frame the social plaza without obstructing the fountain.
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4+.20,px=x+Math.sin(a)*19,pz=z+Math.cos(a)*19;
          if((px-x)*dx+(pz-z)*dz<0&&Math.abs((px-x)*dz-(pz-z)*dx)<5.3)continue;
          cyl('market plaza garden planter',1.6,.55,px,.30,pz,timber);
          sphere('market plaza flower shrub',1.6,px,.94,pz,i%2?mint:flowers);
        }
        // A subtle civic monument outside the outer shop ring, not in the arrival lane.
        for(const side of [-1,1]){
          const px=x+crossX*side*42,pz=z+crossZ*side*42;
          cyl('market perimeter palm trunk',.6,5.8,px,2.9,pz,timber);
          sphere('market perimeter palm crown',5.2,px,6.5,pz,leaves);
        }
        break;
      }
      case 'forest': {
        // Mossy flagstones link the arrival bridge to the sanctuary while
        // preserving the existing clear eight-metre central walking lane.
        for(let step=0;step<12;step++){
          const along=43-step*2.45;
          const px=x-dx*along,pz=z-dz*along;
          box('enchanted forest bridge-to-sanctuary mossy flagstone',
            7.5,.08,2.45,px,.16,pz,step%4===0?mint:stone,angle);
          if(step===3||step===9){
            for(const side of [-1,1]){
              const sx=px+crossX*side*6.8,sz=pz+crossZ*side*6.8;
              cyl('forest arrival carved stone pedestal',.75,.62,sx,.39,sz,stone,10);
              const lamp=sphere('forest arrival firefly lantern',.9,sx,1.12,sz,glow);
              lamp.scaling.y=1.22;
            }
          }
        }
        // The Enchanted Forest is a destination, not another ring of generic
        // trees: a monumental balete sanctuary, hillside moon hut and two
        // arched thresholds. All scenery is static and merged by material.
        // Local side/along coordinates keep the eight-metre public road clear.
        const forestAt=(side:number,along:number)=>({
          x:x+crossX*side+dx*along,
          z:z+crossZ*side+dz*along
        });
        const curved=(name:string,path:Vector3[],radius:number,material:StandardMaterial)=>{
          const mesh=MeshBuilder.CreateTube(island.id+' '+name,{
            path,radius,tessellation:7,cap:Mesh.CAP_ALL
          },scene);
          mesh.material=material;mesh.parent=group;mesh.isPickable=false;
          mesh.checkCollisions=false;return mesh;
        };
        // Mature forest canopy; licensed Quaternius trees load on arrival too.
        for(let i=0;i<16;i++){
          const a=i*2.399,r=25+(i%4)*5.2;
          const side=Math.cos(a)*r,along=Math.sin(a)*r;
          // Clear both the arrival road and the shrine's public approach.
          if(Math.abs(side)<7.5)continue;
          const p=forestAt(side,along);
          const trail=routes.find(r=>r.name==='Canopy')!.path;
          if(gap(p,lake)<10||trail.some((b,i)=>i>0&&project(p,trail[i-1],b).offset<5.6))continue;
          cyl('forest trunk',1.1,6.8,p.x,3.4,p.z,timber);
          const canopy=sphere('forest canopy',6.8,p.x,7.5,p.z,i%3?darkLeaves:mint);
          canopy.scaling.y=.88;
          // Small offset leaf masses soften the existing round silhouette.
          // They share the existing foliage materials and merge into the
          // island's cullable scenery; paths and trunk locations stay fixed.
          for(let cluster=0;cluster<3;cluster++){
            const theta=cluster*2.094+i*.43;
            const leaf=sphere('forest layered leafy crown',3.9,
              p.x+Math.cos(theta)*2.1,7.1+(cluster%2)*1.35,
              p.z+Math.sin(theta)*2.1,cluster===1?mint:i%2?leaves:darkLeaves);
            leaf.scaling.y=.69;
          }
          if(i%3===0){
            cyl('glowing mushroom stalk',.62,1.7,p.x+1.7,.85,p.z-1.3,stone);
            const cap=sphere('glowing mushroom crown',2.5,p.x+1.7,1.85,p.z-1.3,i%2?lavender:glow);
            cap.scaling.y=.34;
          }
        }
        // Tiny firefly clusters tucked into the understory. The shared glow
        // material avoids per-firefly lights and keeps the mobile scene cheap.
        // Keep the bridge axis and shrine approach completely clear.
        for(let cluster=0;cluster<12;cluster++){
          const a=cluster*2.39996;
          const side=Math.cos(a)*(21+(cluster%3)*5);
          const along=Math.sin(a)*(21+(cluster%3)*5);
          if(Math.abs(side)<9)continue;
          const center=forestAt(side,along);
          if(gap(center,lake)<9.7)continue;
          for(let dot=0;dot<4;dot++){
            const theta=dot*Math.PI*.5+cluster*.31;
            const firefly=sphere('enchanted forest firefly luminous mote',.17,
              center.x+Math.cos(theta)*(1.0+dot*.24),
              1.15+(dot%3)*.68,
              center.z+Math.sin(theta)*(1.0+dot*.24),glow);
            firefly.isPickable=false;firefly.checkCollisions=false;
          }
          const toadstool=forestAt(side+1.5,along-1.2);
          cyl('enchanted forest miniature mushroom stem',.24,.74,
            toadstool.x,.39,toadstool.z,cream,8);
          const cap=sphere('enchanted forest miniature violet mushroom cap',1.15,
            toadstool.x,.83,toadstool.z,cluster%2?lavender:flowers);
          cap.scaling.y=.38;cap.isPickable=false;
        }
        // Low painterly flower patches around the sanctuary's outer rim.
        // Decorative only: no collision or change to exploration routes.
        for(let i=0;i<18;i++){
          const a=i*2.39996,rad=32+(i%3)*2.2;
          const p=forestAt(Math.cos(a)*rad,Math.sin(a)*rad);
          const bloom=sphere('forest floor moonflower cluster',.82,
            p.x,.39,p.z,i%3===0?lavender:i%3===1?flowers:glow);
          bloom.scaling.y=.36;
        }
        // An original, walk-up moonflower balete tree with twisting exposed
        // roots, branching upper boughs and clustered painterly foliage.
        const heart=forestAt(18,17);
        cyl('ancient forest heart stump',12,1.2,heart.x,.52,heart.z,timber,24);
        const firstBaletePart=scene.meshes.length;
        const baleteTrunk=MeshBuilder.CreateCylinder('moonflower balete wide trunk',{
          diameterBottom:5.8,diameterTop:2.75,height:10.8,tessellation:14
        },scene);
        baleteTrunk.position.set(heart.x,5.55,heart.z);
        baleteTrunk.material=rails;baleteTrunk.parent=group;baleteTrunk.isPickable=false;
        const baleteHeart=MeshBuilder.CreateCylinder('moonflower balete narrow heartwood',{
          diameterBottom:3.25,diameterTop:1.38,height:4.4,tessellation:12
        },scene);
        baleteHeart.position.set(heart.x,10.1,heart.z);
        baleteHeart.material=timber;baleteHeart.parent=group;baleteHeart.isPickable=false;
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3,ca=Math.cos(a),sa=Math.sin(a);
          curved('balete spreading sculpted roots',[
            new Vector3(heart.x,1.9,heart.z),
            new Vector3(heart.x+ca*2.2,.87,heart.z+sa*2.2),
            new Vector3(heart.x+ca*4.8,.35,heart.z+sa*4.8)
          ],.48,timber);
          curved('balete flowing wooden crown bough',[
            new Vector3(heart.x+ca*.6,8.1,heart.z+sa*.6),
            new Vector3(heart.x+ca*2.3,10.8,heart.z+sa*1.7),
            new Vector3(heart.x+ca*4.8,13.2,heart.z+sa*3.2),
            new Vector3(heart.x+ca*6.1,13.6,heart.z+sa*4.7)
          ],.32,rails);
          const leaf=MeshBuilder.CreateIcoSphere(island.id+' balete airy painterly crown',{
            radius:3.8,subdivisions:2
          },scene);
          leaf.position.set(heart.x+ca*5.15,14.0+(i%2)*1.1,heart.z+sa*4.6);
          leaf.scaling.set(1.2,.76,1.05);
          leaf.material=i%3===0?mint:i%2===0?darkLeaves:leaves;
          leaf.parent=group;leaf.isPickable=false;
          const lantern=sphere('moonflower hanging luminous seed',.7,
            heart.x+ca*4.7,10.7+(i%3)*.65,heart.z+sa*3.5,glow);
          lantern.scaling.y=1.28;
          curved('balete hanging seed vine',[
            new Vector3(heart.x+ca*4.7,13.0,heart.z+sa*3.5),
            new Vector3(heart.x+ca*4.7,11.2,heart.z+sa*3.5)
          ],.065,darkLeaves);
        }
        const crown=MeshBuilder.CreateIcoSphere(island.id+' balete silver-mint upper canopy',{
          radius:4.8,subdivisions:2
        },scene);
        crown.position.set(heart.x,16.7,heart.z);
        crown.scaling.set(1.16,.69,1.16);
        crown.material=mint;crown.parent=group;crown.isPickable=false;
        const crystal=sphere('forest heart glow',4.2,heart.x,18.8,heart.z,glow);
        crystal.scaling.set(.44,.95,.44);
        // Keep the elevated crossing visible when the lens enters the balete.
        const highBranches=scene.meshes.slice(firstBaletePart).filter((m):m is Mesh=>
          m instanceof Mesh && m.material instanceof StandardMaterial);
        homes.push({parts:highBranches,bounds:{
          x:heart.x,z:heart.z,halfWidth:8,halfDepth:7.7,bottom:6.6,top:20
        }});
        // A tiny walkable-looking crescent glade beneath the tree; no added
        // collision barriers and no path-blocking prefab.
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6,r=8.3;
          const p=forestAt(18+Math.sin(a)*r,17+Math.cos(a)*r);
          const stoneStep=cyl('moonflower ground petal paving',1.25,.12,p.x,.12,p.z,
            i%3===0?lavender:stone,10);
          stoneStep.scaling.z=.72;
        }
        // Storybook moonlit nipa pavilion placed on the other side of the path.
        const hut=forestAt(-21,16);
        const facing=angle;
        box('enchanted nipa pavilion stilts',10,1.1,8,hut.x,.74,hut.z,timber,facing);
        box('enchanted nipa pavilion cream walls',9,4.1,7.4,hut.x,3.4,hut.z,stone,facing);
        obstacle('enchanted nipa pavilion solid house',8.6,4.9,7.0,
          hut.x,2.70,hut.z,facing);
        const hutRoot=new TransformNode('Enchanted nipa hut gabled roof',scene);
        hutRoot.position.set(hut.x,0,hut.z);hutRoot.rotation.y=facing;hutRoot.parent=group;
        for(const side of [-1,1]){
          const panel=MeshBuilder.CreateBox('enchanted moon hut sloping leaf roof',{
            width:5.4,height:.27,depth:9.2
          },scene);
          panel.position.set(side*2.38,6.13,0);
          panel.rotation.z=-side*.32;panel.material=darkLeaves;
          panel.parent=hutRoot;panel.isPickable=false;
          box('enchanted pavilion porch pillar',.42,3.4,.42,
            hut.x+crossX*side*3.8-dx*2.9,3.2,
            hut.z+crossZ*side*3.8-dz*2.9,timber,facing);
        }
        box('enchanted pavilion carved ridge',.44,.45,9.3,hut.x,7.12,hut.z,mint,facing);
        const porch=forestAt(-21,11.4);
        box('enchanted moon cottage wide porch',9,.24,2.1,porch.x,1.37,porch.z,timber,facing);
        box('enchanted moon cottage turquoise door',2.15,2.88,.17,
          hut.x-dx*3.8,2.94,hut.z-dz*3.8,skyBlue,facing);
        for(const offset of [-2.7,2.7]){
          const w=forestAt(-21+offset,12.1);
          box('enchanted pavilion honey window',1.1,1.22,.17,
            w.x,4.1,w.z,golden,facing);
        }
        // Original enchanted-cottage woodwork: moonstone window surrounds,
        // carved eaves and flower-box gardens. Keep every decoration attached
        // to the same cullable village and outside the public path.
        for(const offset of [-2.7,2.7]){
          const w=forestAt(-21+offset,12.1);
          box('enchanted cottage moonstone window lintel',1.58,.17,.26,
            w.x,4.83,w.z-dz*.16,cream,facing);
          box('enchanted cottage moonstone window sill',1.74,.17,.38,
            w.x,3.42,w.z-dz*.23,cream,facing);
          for(const edge of [-1,1]){
            box('enchanted cottage carved window shutter',.28,1.42,.21,
              w.x+crossX*edge*.76,4.09,w.z+crossZ*edge*.76-dz*.17,
              mint,facing);
          }
          box('enchanted cottage window flowerbox',1.64,.36,.45,
            w.x,3.24,w.z-dz*.42,timber,facing);
          for(let flower=0;flower<3;flower++){
            const lateral=(flower-1)*.42;
            sphere('enchanted cottage flowerbox moonblossom',.36,
              w.x+crossX*lateral,3.56,w.z+crossZ*lateral-dz*.45,
              flower===1?lavender:flowers);
          }
        }
        for(const side of [-1,1]){
          box('enchanted cottage curved roof edge timber fascia',.24,.31,9.52,
            hut.x+crossX*side*5.15,5.47,
            hut.z+crossZ*side*5.15,timber,facing);
          box('enchanted cottage carved porch balustrade',.22,.23,1.72,
            porch.x+crossX*side*3.95,2.08,
            porch.z+crossZ*side*3.95,rails,facing);
        }
        box('enchanted cottage doorway carved moonstone lintel',2.62,.24,.32,
          hut.x-dx*3.86,4.51,hut.z-dz*3.86,cream,facing);
        box('enchanted cottage crescent doorway inset',1.28,1.78,.20,
          hut.x-dx*3.97,2.96,hut.z-dz*3.97,lavender,facing);
        // Inner welcome arch: clear eight-metre road span and high walk-through
        // height. It reinforces a fairy-tale island identity from far away.
        const archCenter=forestAt(0,-12);
        const archPath=Array.from({length:19},(_,i)=>{
          const t=i/18*Math.PI,side=6.4*Math.cos(t);
          const p=forestAt(side,-12);
          return new Vector3(p.x,5.2+3.25*Math.sin(t),p.z);
        });
        curved('moonflower forest curved sanctuary arch',archPath,.32,lavender);
        for(const side of [-1,1]){
          const p=forestAt(side*6.4,-12);
          cyl('forest moonflower arch carved plinth',1.75,1.1,p.x,.56,p.z,stone,12);
          sphere('forest arch suspended starlight',1.0,p.x,5.0,p.z,golden);
        }
        // Moonstone landmarks and low luminous crystal clusters along the
        // perimeter—not on any public road or at the entrance.
        for(let i=0;i<16;i++){
          const a=i*2.399,side=Math.sin(a)*35,along=Math.cos(a)*35;
          if(Math.abs(side)<8)continue;
          const p=forestAt(side,along);
          const shards=cyl('forest carved amethyst runestone',.68,1.25+(i%3)*.45,
            p.x,.72+(i%3)*.23,p.z,lavender,7);
          shards.rotation.z=(i%2===0?1:-1)*.12;
          const star=sphere('forest fairy crystal',.62,p.x,1.62+(i%3)*.45,p.z,glow);
          star.scaling.y=1.25;
        }
        break;
      }
            case 'festival': {
        // A continuous, bridge-aligned fiesta welcome walk. Unlike a world-Z
        // path, this follows the island's radial entrance on every coastline.
        // Raised decorative pavers avoid z-fighting with the organic ground.
        for(let step=0;step<17;step++){
          // Butt the slabs edge to edge to avoid overlapping coplanar faces.
          const along=43-step*2.45;
          const px=x-dx*along,pz=z-dz*along;
          box('festival bridge-to-plaza terracotta stepping pavement',
            7.7,.085,2.45,px,.16,pz,step%4===0?cream:stone,angle);
          if(step%3===0){
            for(const side of [-1,1]){
              const edgeX=px+crossX*side*6.7;
              const edgeZ=pz+crossZ*side*6.7;
              cyl('festival welcome glazed planter',.67,.63,edgeX,.45,edgeZ,roof,10);
              const bloom=sphere('festival welcome flowering topiary',1.1,
                edgeX,1.12,edgeZ,side===-1?flowers:mint);
              bloom.scaling.y=.83;
            }
          }
        }
        // Filipino fiesta island: real dimensional banderitas, themed shops,
        // sculpted parols and a pitched-roof performance pavilion.
        // All scenery is static and will be batched by shared material.
        box('festival patterned dance court',31,.20,26,x,.14,z+10,sand);
        // The colored floor markings sit 0.06m above the solid dance court
        // surface, eliminating coplanar z-fighting.
        const fiestaCenterZ=z+10;
        const fiestaRing=MeshBuilder.CreateTorus('festival sunburst dance-floor inlay',{
          diameter:24,thickness:.11,tessellation:40
        },scene);
        fiestaRing.position.set(x,.31,fiestaCenterZ);
        fiestaRing.material=golden;fiestaRing.parent=group;fiestaRing.isPickable=false;
        for(let i=0;i<16;i++){
          const a=i*Math.PI/8;
          box('festival colorful sunburst paving ray',2.0,.055,.35,
            x+Math.sin(a)*9.8,.315,fiestaCenterZ+Math.cos(a)*9.8,
            i%2===0?flowers:mint,a);
        }
        box('festival raised bamboo performance stage',23,1.2,11,x,.7,z+32,timber);
        box('festival bamboo stage proscenium wall',22,5.3,.38,x,4.08,z+37.0,stone);
        obstacle('festival stage rear wall',21.7,5.2,.35,x,4.08,z+37.0);
        for(const side of [-1,1])for(const dep of [-1,1]){
          box('festival stage carved timber post',.52,7,.52,x+side*11.1,4.7,z+32+dep*5,timber);
          box('festival stage golden column foot',.86,.46,.86,x+side*11.1,1.6,z+32+dep*5,golden);
        }
        // Genuine hipped roof planes are the stage landmark, not a flat box.
        const stageRoofRoot=new TransformNode('festival original pitched nipa performance roof',scene);
        stageRoofRoot.position.set(x,0,z+32);stageRoofRoot.parent=group;
        for(const side of [-1,1]){
          const panel=MeshBuilder.CreateBox('festival steep painted nipa stage roof',{
            width:12.6,height:.36,depth:14.2
          },scene);
          panel.position.set(side*6.05,8.45,0);
          panel.rotation.z=-side*.27;
          panel.material=side===-1?roof:flowers;
          panel.parent=stageRoofRoot;panel.isPickable=false;panel.checkCollisions=false;
        }
        box('festival golden nipa roof ridge',.72,.48,14.4,x,10.0,z+32,golden);
        // Dress the existing pavilion instead of replacing its silhouette.
        // Exposed bamboo rafters and colored stage edging remain static scenery.
        for(const side of [-1,1]){
          for(const depth of [-5.5,0,5.5]){
            const rafter=box('festival exposed bamboo stage roof rafter',11.9,.14,.18,
              x+side*5.95,8.08,z+32+depth,timber);
            rafter.rotation.z=-side*.27;
          }
          box('festival carved stage floor edging',.22,.38,11.6,
            x+side*11.4,1.29,z+32,golden);
        }
        // A complete original stage façade: decorative beamwork, woven
        // bamboo backdrop and draped theater wings. No player barriers.
        for(const side of [-1,1]){
          const bx=x+side*10.4;
          box('festival carved stage proscenium bracket',.76,.35,.53,
            bx,6.92,z+26.80,golden);
          box('festival layered stage theater drapery',1.40,4.30,.18,
            bx,4.33,z+26.58,side===-1?flowers:skyBlue);
          for(let fold=0;fold<3;fold++)
            box('festival festival-cloth drapery fold',.16,3.78,.23,
              bx+side*(fold-1)*.30,4.24,z+26.42,cream);
        }
        // Contrasting wood lattice behind performers instead of flat plaster.
        for(let stripe=0;stripe<9;stripe++){
          box('festival performance bamboo backdrop lattice',
            .12,3.40,.16,x+(stripe-4)*2.4,4.48,z+36.73,timber);
        }
        for(const level of [3.00,4.18,5.40])
          box('festival performance stage horizontal bamboo weaving',
            20.8,.12,.19,x,level,z+36.55,rails);
        for(let ornament=0;ornament<7;ornament++){
          const px=x+(ornament-3)*2.95;
          sphere('festival stage floral crest ornament',.45,
            px,7.31,z+26.29,ornament%2?golden:flowers);
        }
                box('festival painted performance stage front fascia',22.9,.32,.24,
          x,1.32,z+26.42,flowers);
        for(let i=-4;i<=4;i++){
          box('festival scalloped fascia painted trim',2.20,.27,.36,
            x+i*2.45,7.28,z+25, i%2===0?golden:cream);
        }
        // A sun-shaped woven crest above the stage and pendant lanterns
        // give the performance pavilion a distinct fiesta silhouette.
        const crest=MeshBuilder.CreateTorus('festival golden stage sun crest',{
          diameter:2.55,thickness:.19,tessellation:24
        },scene);
        crest.rotation.x=Math.PI/2;crest.position.set(x,7.33,z+25.0);
        crest.material=golden;crest.parent=group;crest.isPickable=false;
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          const ray=box('festival stage sun woven ray',.18,.62,.18,x+1.65*Math.sin(a),7.33+1.65*Math.cos(a),z+25.0,golden);
          ray.rotation.z=-a;
        }
        for(const side of [-1,1]){
          const lamp=sphere('festival suspended capiz stage lantern',1.12,x+side*8.7,6.10,z+25.8,cream);
          lamp.scaling.y=1.34;
          box('festival stage lantern suspension',.075,.86,.075,x+side*8.7,7.07,z+25.8,rails);
        }
        // Four architectural fiesta stalls on the sides of the open court,
        // each displaying merchandise matching its store's purpose.
        const stallLabels=['KAKANIN','PALAMIG','PERYA GAMES','HANDICRAFT'] as const;
        const stallAtlas=new DynamicTexture('festival four Filipino stall labels atlas',
          {width:512,height:256},scene,false);
        const ctx=stallAtlas.getContext() as CanvasRenderingContext2D;
        ctx.fillStyle='#80543e';ctx.fillRect(0,0,512,256);
        for(let i=0;i<4;i++){
          const sx=(i%2)*256,sy=Math.floor(i/2)*128;
          ctx.fillStyle='#f9e8b9';ctx.fillRect(sx+6,sy+6,244,116);
          ctx.fillStyle='#795541';ctx.fillRect(sx+12,sy+12,232,104);
          ctx.strokeStyle='#f9d37c';ctx.lineWidth=3;ctx.strokeRect(sx+17,sy+17,222,94);
          ctx.fillStyle='#fff9df';ctx.textAlign='center';ctx.textBaseline='middle';
          ctx.font='bold '+(stallLabels[i].length>10?29:38)+'px Arial';
          ctx.fillText(stallLabels[i],sx+128,sy+65,212);
        }
        stallAtlas.update();
        const stallLetters=new StandardMaterial('festival shared readable stall lettering',scene);
        stallLetters.diffuseTexture=stallAtlas;
        stallLetters.emissiveColor=new Color3(.18,.15,.12);
        stallLetters.backFaceCulling=true;
        const kioskColors=[flowers,skyBlue,golden,mint];
        for(let i=0;i<4;i++){
          const side=i<2?-1:1,row=i%2;
          // Keep all kiosks behind and to the sides of the welcome arch; the
          // original right-hand kiosk sat directly inside its entrance.
          // Position stalls relative to the bridge-facing entrance, not world Z.
          // Their centers sit well outside the 11.4m arch opening and the
          // straight walk from the bridge to the festival dance court.
          const along=12+row*16,across=side*35;
          const bx=x-dx*along+crossX*across;
          const bz=z-dz*along+crossZ*across;
          const heading=Math.atan2(crossX,crossZ)+Math.PI/2;
          box('festival distinct '+stallLabels[i]+' nipa kiosk plaster',6.6,3.1,6.0,
            bx,2.03,bz,stone,heading);
          box('festival '+stallLabels[i]+' customer counter',6.6,1.0,.8,
            bx-side*3.0,.92,bz,timber,heading);
          const kioskRoof=new TransformNode('festival '+stallLabels[i]+' nipa roof',scene);
          kioskRoof.position.set(bx,0,bz);
          kioskRoof.rotation.y=heading;kioskRoof.parent=group;
          for(const roofSide of [-1,1]){
            const pane=MeshBuilder.CreateBox('festival '+stallLabels[i]+' sculpted pitched roof',{
              width:3.75,height:.28,depth:7.05
            },scene);
            pane.position.set(roofSide*1.77,4.43,0);
            pane.rotation.z=-roofSide*.39;
            pane.material=kioskColors[i];pane.parent=kioskRoof;
            pane.isPickable=false;pane.checkCollisions=false;
          }
          box('festival '+stallLabels[i]+' roof crest',.47,.40,7.24,bx,5.23,bz,golden,heading);
          for(const d of [-2.8,2.8]){
            box('festival kiosk bamboo veranda post',.25,2.2,.25,
              bx-side*3.2,1.55,bz+d,timber);
          }
          const backing=box('festival stall timber signboard',5.6,.76,.19,
            bx-side*3.35,3.09,bz,rails,heading);
          backing.isPickable=false;
          const label=MeshBuilder.CreatePlane('festival '+stallLabels[i]+' readable storefront name',
            {width:5.45,height:.70},scene);
          label.position.set(bx-side*3.48,3.09,bz);
          // Babylon planes face local -Z. side*PI/2 points towards the court.
          label.rotation.y=heading;label.material=stallLetters;label.parent=group;
          label.isPickable=false;label.checkCollisions=false;
          const uv=label.getVerticesData(VertexBuffer.UVKind);
          if(uv){
            const sx=(i%2)*256,sy=Math.floor(i/2)*128;
            for(let k=0;k<uv.length;k+=2){
              uv[k]=(sx+6)/512+uv[k]*244/512;
              uv[k+1]=1-(sy+6+116)/256+uv[k+1]*116/256;
            }
            label.setVerticesData(VertexBuffer.UVKind,uv);
          }
          for(let j=-1;j<=1;j++){
            const itemX=bx-side*2.54,itemZ=bz+j*1.55;
            if(i===0){ // kakanin and rice cakes
              cyl('festival kakanin bilao display',.93,.12,itemX,1.55,itemZ,roof,12);
              sphere('festival suman puto colorful delicacies',.55,itemX,1.77,itemZ,j===0?flowers:golden);
            } else if(i===1){ // cold drinks
              cyl('festival palamig fruit juice glass',.55,.88,itemX,1.86,itemZ,skyBlue,10);
              box('festival sugar cane straw',.09,.67,.09,itemX,2.55,itemZ,cream);
            } else if(i===2){ // perya prizes
              sphere('festival perya stuffed toy prize',.67,itemX,1.86,itemZ,j===0?mint:flowers);
              sphere('festival perya plush head',.45,itemX,2.25,itemZ,cream);
            } else { // handcrafted pottery
              cyl('festival handcraft woven terracotta pot',.71,.78,itemX,1.72,itemZ,roof,12);
              sphere('festival handcraft ornamental flowers',.46,itemX,2.23,itemZ,flowers);
            }
          }
        }
        // Flower pots add color to the existing kiosks without changing their
        // positions, entrances or the open dance court.
        for(let i=0;i<4;i++){
          const side=i<2?-1:1,row=i%2;
          const along=12+row*16,across=side*35;
          const bx=x-dx*along+crossX*across;
          const bz=z-dz*along+crossZ*across;
          for(const offset of [-2.15,2.15]){
            const px=bx-side*3.0,pz=bz+offset;
            cyl('festival kiosk painted clay flowerpot',.58,.47,px,.35,pz,roof,9);
            const shrub=sphere('festival kiosk flowering shrub',1.1,
              px,.89,pz,i%2===0?flowers:mint);
            shrub.scaling.y=.72;
          }
        }
        yield; // performance-friendly pause after the four detailed stores
        // Banderitas are triangles on four gently dipping strings; three shared
        // colored geometry batches replace forty cuboid flags.
        const banderitaColors=[flowers,golden,skyBlue];
        const pennants=banderitaColors.map(()=>({positions:[] as number[],indices:[] as number[]}));
        for(let line=0;line<4;line++){
          // The last string meets the arrival road diagonally. Finish it
          // before the gateway so no flag crosses the parol or the name.
          const zz=z-26+line*15.5, span=line===3?54:68;
          const ropePath=Array.from({length:9},(_,i)=>{
            const t=i/8;
            return new Vector3(x-34+t*span,7.40-1.05*Math.sin(t*Math.PI),zz);
          });
          const rope=MeshBuilder.CreateTube('festival four cotton pennant ropes',{
            path:ropePath,radius:.035,tessellation:4
          },scene);rope.material=rails;rope.parent=group;rope.isPickable=false;
          for(let j=0;j<13;j++){
            const xx=x-32+j*(span-4)/12,tt=(xx-x+34)/span;
            const y=7.4-1.05*Math.sin(tt*Math.PI);
            const data=pennants[(j+line)%pennants.length];
            const base=data.positions.length/3;
            data.positions.push(xx-.96,y,zz,xx+.96,y,zz,xx,y-1.68,zz+.14);
            data.indices.push(base,base+1,base+2);
          }
        }
        for(let c=0;c<pennants.length;c++){
          const data=pennants[c],normals:number[]=[];
          VertexData.ComputeNormals(data.positions,data.indices,normals);
          const flags=new Mesh('festival watercolor triangular banderitas '+c,scene);
          const geom=new VertexData();
          geom.positions=data.positions;geom.indices=data.indices;geom.normals=normals;
          geom.applyToMesh(flags);
          const paper=new StandardMaterial('festival cloth pennant paint '+c,scene);
          paper.diffuseColor=(banderitaColors[c] as StandardMaterial).diffuseColor.clone();
          paper.specularColor=Color3.Black();paper.backFaceCulling=false;
          flags.material=paper;flags.parent=group;flags.isPickable=false;flags.checkCollisions=false;
        }
        // Eight original five-point parols with bamboo frames instead of
        // primitive glowing spheres; they decorate the accessible plaza.
        const parolPaper=new StandardMaterial('festival Filipino parol rice paper',scene);
        parolPaper.diffuseColor=Color3.FromHexString('#f9d38b');
        parolPaper.emissiveColor=new Color3(.26,.14,.06);
        parolPaper.backFaceCulling=false;
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4+.13,px=x+Math.cos(a)*37,pz=z+Math.sin(a)*33;
          cyl('festival lantern bamboo street post',.31,5.1,px,2.55,pz,timber,9);
          const positions=[0,0,.045],indices:number[]=[],outline:Vector3[]=[];
          for(let t=0;t<10;t++){
            const at=t*Math.PI/5-Math.PI/2,r=t%2===0?1.06:.47;
            const fx=Math.cos(at)*r,fy=Math.sin(at)*r;
            positions.push(fx,fy,0);outline.push(new Vector3(px+fx,5.45+fy,pz));
          }
          for(let t=0;t<10;t++)indices.push(0,t+1,(t+1)%10+1);
          const normals:number[]=[];VertexData.ComputeNormals(positions,indices,normals);
          const paper=new Mesh('festival glowing Filipino five point parol',scene);
          const geometry=new VertexData();
          geometry.positions=positions;geometry.indices=indices;geometry.normals=normals;
          geometry.applyToMesh(paper);paper.position.set(px,5.45,pz);
          paper.material=parolPaper;paper.parent=group;paper.isPickable=false;paper.checkCollisions=false;
          outline.push(outline[0].clone());
          const frame=MeshBuilder.CreateTube('festival parol golden bamboo star ribs',{
            path:outline,radius:.052,tessellation:4
          },scene);frame.material=golden;frame.parent=group;frame.isPickable=false;
          for(const side of [-1,1]){
            cyl('festival parol dangling tassel',.10,.63,px+side*.25,4.05,pz,golden,7);
          }
        }
        // A compact perya landmark, placed off the main walking routes.
        const wheelX=x-25,wheelZ=z-24,wheelY=6.6;
        const wheel=MeshBuilder.CreateTorus('festival perya ornamental ferris wheel rim',{
          diameter:10,thickness:.23,tessellation:32
        },scene);
        wheel.rotation.x=Math.PI/2;wheel.position.set(wheelX,wheelY,wheelZ);
        wheel.material=golden;wheel.parent=group;wheel.isPickable=false;
        for(const side of [-1,1]){
          const support=box('festival perya painted A-frame support',.42,7.1,.52,
            wheelX+side*1.6,3.5,wheelZ,rails);
          support.rotation.z=side*.40;
        }
        for(let j=0;j<8;j++){
          const a=j*Math.PI/4;
          const spoke=box('festival perya radial wheel spoke',.12,4.85,.12,
            wheelX+Math.sin(a)*2.45,wheelY+Math.cos(a)*2.45,wheelZ,golden);
          spoke.rotation.z=-a;
          const cx=wheelX+Math.sin(a)*4.8,cy=wheelY+Math.cos(a)*4.8;
          box('festival perya colorful gondola',1.55,.75,.95,cx,cy-.42,wheelZ,
            kioskColors[j%4]);
          box('festival perya gondola canopy',1.7,.18,1.05,cx,cy+.53,wheelZ,cream);
        }
        // The fairground occupies a larger landscaped amusement precinct.
        // Keep the original stage, kiosks and central dance court untouched.
        // All seven ride footprints are separated for safe queuing and access.
        // Rig each passenger assembly separately from
        // the static material merger below.
        const rideSites=[
          {name:'GRAND FERRIS WHEEL',u:-65,v:12,r:13},
          {name:'CAROUSEL',u:54,v:1,r:12},
          {name:'PIRATE SHIP',u:-58,v:46,r:13},
          {name:'TEACUPS',u:25,v:48,r:11},
          {name:'BUMPER CARS',u:-57,v:-43,r:13},
          {name:'MINI COASTER',u:57,v:-43,r:14},
          {name:'SWING CHAIRS',u:0,v:71,r:12}
        ] as const;
        // Continuous walkable promenade from the existing fiesta court to
        // every attraction. Narrower than the 7m central avenue, but wide
        // enough for mobile player navigation and queuing.
        for(const site of rideSites){
          const endX=x+site.u,endZ=z+site.v-site.r-3;
          const startX=x,startZ=z+(site.v>=0?24:-20);
          const length=Math.hypot(endX-startX,endZ-startZ);
          const heading=Math.atan2(endX-startX,endZ-startZ);
          const tiles=Math.ceil(length/3);
          for(let step=0;step<tiles;step++){
            const t=(step+.5)/tiles;
            box('festival ride accessible paved connector',3.7,.09,length/tiles-.015,
              startX+(endX-startX)*t,.21,startZ+(endZ-startZ)*t,
              stone,heading);
          }
        }
        const ridePalette=[skyBlue,flowers,golden,mint,lavender,roof,cream];
        for(let i=0;i<rideSites.length;i++){
          const site=rideSites[i],rx=x+site.u,rz=z+site.v;
          const color=ridePalette[i];
          // Grounded raised ride apron with a distinct ticket queue and sign.
          cyl('festival '+site.name+' circular ride apron',site.r*2,.3,
            rx,.14,rz,i%2?cream:sand,32);
          const queueX=rx,queueZ=rz-site.r-3;
          box('festival '+site.name+' public boarding queue',3.2,.12,6,
            queueX,.17,queueZ,stone);
          for(const side of [-1,1])
            cyl('festival '+site.name+' ticket queue post',.25,1.5,
              queueX+side*2.0,.8,queueZ,rails,8);
          // Seven cohesive ticket portals, each colored to match its ride.
          // The center remains open for boarding and no collision wall is added.
          for(const side of [-1,1]){
            const px=queueX+side*2.25;
            box('festival '+site.name+' ticket portal timber upright',
              .26,2.8,.26,px,1.55,queueZ-2.0,timber);
            sphere('festival '+site.name+' ticket portal flower finial',
              .48,px,3.07,queueZ-2.0,side===1?color:golden);
            for(const offset of [-1,1]){
              const postZ=queueZ+offset*1.75;
              cyl('festival '+site.name+' boarding rope stanchion',
                .22,.96,queueX+side*2.05,.58,postZ,rails,8);
            }
          }
          box('festival '+site.name+' ticket arch header',
            4.85,.44,.32,queueX,2.89,queueZ-2.0,color);
          box('festival '+site.name+' ticket arch gold trim',
            4.6,.10,.37,queueX,3.15,queueZ-2.0,golden);
          for(const side of [-1,1]){
            box('festival '+site.name+' boarding queue rope',
              .08,.08,3.5,queueX+side*2.05,1.02,queueZ,cream);
          }
          const firstMoving=scene.meshes.length;
          if(i===0){ // large second ferris wheel with eight passenger cars
            const wheel=MeshBuilder.CreateTorus('festival grand ferris wheel',
              {diameter:19,thickness:.42,tessellation:48},scene);
            wheel.rotation.x=Math.PI/2;wheel.position.set(rx,13,rz);
            wheel.material=golden;wheel.parent=group;wheel.isPickable=false;
            for(let k=0;k<8;k++){
              const a=k*Math.PI/4;
              const cx=rx+Math.sin(a)*9.3,cy=13+Math.cos(a)*9.3;
              const arm=box('festival ferris radial spoke',.25,9.3,.25,
                rx+Math.sin(a)*4.65,13+Math.cos(a)*4.65,rz,timber);
              arm.rotation.z=-a;
              box('festival ferris passenger cabin',2.2,1.65,1.7,
                cx,cy-.9,rz,ridePalette[k%7]);
              box('festival ferris cabin canopy',2.45,.23,1.9,
                cx,cy+.18,rz,cream);
            }
            for(const side of [-1,1]){
              const leg=box('festival ferris A frame',.6,14,.6,
                rx+side*3.0,7.1,rz,rails);
              leg.rotation.z=side*.25;
            }
          }else if(i===1){ // two-level ornamental carousel
            cyl('festival carousel circular deck',19,.65,rx,.54,rz,timber,32);
            cyl('festival carousel center pillar',1.7,9,rx,5.1,rz,golden,16);
            cyl('festival carousel broad canopy',21,.55,rx,9.3,rz,flowers,32);
            cyl('festival carousel gilded cornice',21.15,.22,rx,9.08,rz,golden,32);
            for(let j=0;j<16;j++){
              // Canvas stripes share a curved profile from the rim to the mast.
              const strip=(a:number)=>[[10.5,9.6],[6,10.6],[2.6,11.95],[.3,13]]
                .map(([r,h])=>new Vector3(rx+Math.sin(a)*r,h,rz+Math.cos(a)*r));
              const canopy=MeshBuilder.CreateRibbon('festival striped carousel tent',{
                pathArray:[strip(j*Math.PI/8),strip((j+.5)*Math.PI/8),strip((j+1)*Math.PI/8)],
                sideOrientation:Mesh.DOUBLESIDE
              },scene);
              canopy.parent=group;canopy.isPickable=false;canopy.material=j%2?cream:flowers;
              const a=(j+.5)*Math.PI/8;
              const swag=sphere('festival scalloped canopy trim',1,rx+10.14*Math.sin(a),9.05,
                rz+10.14*Math.cos(a),j%2?cream:flowers);
              swag.rotation.y=a;swag.scaling.set(4.06,1.55,.52);
            }
            sphere('festival golden carousel finial',1.32,rx,13.32,rz,golden);
            for(let k=0;k<8;k++){
              const a=k*Math.PI/4,cx=rx+Math.sin(a)*7.1,cz=rz+Math.cos(a)*7.1;
              cyl('festival carousel brass riding pole',.18,8.32,cx,4.98,cz,golden,8);
              const horse=sphere('festival carousel pastel riding pony',2.2,
                cx,2.1,cz,k%2?cream:skyBlue);
              horse.scaling.set(1.3,.72,.65);
              horse.rotation.y=-a;
              const ponyPaint=k%2?cream:skyBlue;
              const piece=(name:string,u:number,y:number,v:number,d:number,paint:StandardMaterial)=>{
                const part=sphere('festival carousel pony '+name,d,cx+u*Math.cos(a)-v*Math.sin(a),y,
                  cz+u*Math.sin(a)+v*Math.cos(a),paint);
                part.rotation.y=-a;return part;
              };
              piece('neck',.8,2.65,0,.95,ponyPaint).scaling.y=1.65;
              piece('head',1.12,3.2,0,1.1,ponyPaint).scaling.x=1.26;
              piece('saddle',0,2.7,0,1.2,flowers).scaling.set(1.24,.5,1.1);
              piece('tail',-1.32,1.96,0,.72,golden).scaling.y=1.9;
              for(const side of [-1,1]){
                piece('eye',1.23,3.32,side*.52,.18,rails);
                piece('ear',.88,3.77,side*.25,.31,ponyPaint).scaling.y=1.77;
                for(const leg of [-1,1])piece('leg',leg*.81,1.46,side*.36,.42,ponyPaint).scaling.y=2.4;
              }
            }
          }else if(i===2){ // giant rocking ship suspended from A frames
            for(const side of [-1,1]){
              const beam=box('festival pirate ship support',.75,11,.75,
                rx+side*5,5.6,rz,rails);
              beam.rotation.z=side*.26;
            }
            const hull=sphere('festival pirate ship passenger hull',16,
              rx,4.6,rz,roof);hull.scaling.set(1,.25,.37);
            box('festival pirate ship timber seat row',12,.35,2.5,
              rx,5.25,rz,timber);
            box('festival pirate ship mast',.35,9,.35,rx,9,rz,rails);
            box('festival pirate ship striped sail',6,4,.15,rx,11.4,rz,cream);
          }else if(i===3){ // five colorful teacups on a circular turntable
            cyl('festival teacup spinning floor',18,.42,rx,.48,rz,mint,32);
            for(let k=0;k<5;k++){
              const a=k*Math.PI*2/5,cx=rx+Math.sin(a)*5.5,cz=rz+Math.cos(a)*5.5;
              const bowl=MeshBuilder.CreateLathe('festival teacup passenger bowl',{
                shape:[[0,.7],[.93,.7],[1.52,1.09],[1.83,1.84],[1.87,2.24],
                  [1.71,2.24],[1.55,1.59],[1.2,1.16],[0,1.16]].map(([r,h])=>new Vector3(r,h,0)),
                tessellation:20,sideOrientation:Mesh.DOUBLESIDE
              },scene);
              bowl.position.set(cx,0,cz);bowl.parent=group;bowl.isPickable=false;bowl.material=ridePalette[k];
              const rim=MeshBuilder.CreateTorus('festival teacup porcelain rim',
                {diameter:3.57,thickness:.19,tessellation:20},scene);
              rim.position.set(cx,2.24,cz);rim.parent=group;rim.isPickable=false;rim.material=cream;
              const handle=MeshBuilder.CreateTorus('festival teacup curved handle',
                {diameter:1.36,thickness:.23,tessellation:14},scene);
              handle.rotation.set(Math.PI/2,a-Math.PI/2,0);
              handle.position.set(cx+1.9*Math.sin(a),1.53,cz+1.9*Math.cos(a));
              handle.parent=group;handle.isPickable=false;handle.material=ridePalette[k];
              cyl('festival teacup seating base',2.65,.37,cx,1.42,cz,cream,16);
              cyl('festival teacup spindle',.18,.79,cx,1.97,cz,rails,8);
              cyl('festival teacup center steering wheel',.85,.16,cx,2.36,cz,golden,12);
            }
          }else if(i===4){ // fenced bumper-car arena with six vehicles
            box('festival bumper car rink',23,.42,19,rx,.4,rz,stone);
            for(const side of [-1,1]){
              box('festival bumper rink edge',.4,1.0,19,
                rx+side*11.5,.9,rz,flowers);
              box('festival bumper rink rail',23,1,.4,
                rx,.9,rz+side*9.5,flowers);
            }
            for(let k=0;k<6;k++){
              const cx=rx+(k%3-1)*6.7,cz=rz+(Math.floor(k/3)-.5)*8;
              box('festival bumper car colorful body',3.5,1.0,4.2,
                cx,1.1,cz,ridePalette[k]);
              box('festival bumper car cushioned seat',2.1,.9,1.8,
                cx,1.9,cz,rails);
            }
           }else if(i===5){
            // The elevated rail mesh and carts share a sampled curve in rigRide.
          }else{ // suspended chair swing ride
            cyl('festival swing chairs tower',2.2,11,rx,5.8,rz,golden,16);
            cyl('festival swing chairs broad canopy',18,.65,
              rx,11.5,rz,flowers,32);
            for(let k=0;k<10;k++){
              const a=k*Math.PI/5,cx=rx+Math.sin(a)*7.5,cz=rz+Math.cos(a)*7.5;
              cyl('festival swing chairs suspension',.12,4.5,
                cx,8.8,cz,rails,6);
              box('festival swing chairs passenger seat',2.0,.32,1.3,
                cx,6.4,cz,ridePalette[k%7]);
              box('festival swing chairs backrest',2.0,1.4,.2,
                cx,7.1,cz-.58,ridePalette[k%7]);
            }
          }
          rigRide(group,i,site.name,rx,rz,site.r,firstMoving);
        }
        yield; // finish fiesta skyline before static batch merge
        break;
      }
      case 'fighting': {
        // A compact training-ground arrival path stays aligned with the
        // radial bridge, ending before the arena's open central sand.
        for(let step=0;step<11;step++){
          const along=43-step*2.5;
          const px=x-dx*along,pz=z-dz*along;
          box('fighting village bridge-to-arena sandstone pavement',
            7.7,.085,2.5,px,.16,pz,step%4===0?golden:stone,angle);
          if(step===3||step===8){
            for(const side of [-1,1]){
              const sx=px+crossX*side*7.1,sz=pz+crossZ*side*7.1;
              cyl('fighting arrival timber post',.45,3.0,sx,1.55,sz,timber,8);
              sphere('fighting arrival pennant finial',.6,sx,3.2,sz,roof);
            }
          }
        }
        // Adventure training grounds only; no player combat or character systems.
        // An open ring preserves the walkable central sand area.
        cyl('fighting arena sculpted sand platform',40,.26,x,.18,z+10,sand,48);
        const ring=MeshBuilder.CreateTorus('fighting arena carved open boundary ring',{
          diameter:43,thickness:.37,tessellation:48
        },scene);ring.position.set(x,.33,z+10);ring.material=rails;
        ring.parent=group;ring.isPickable=false;ring.checkCollisions=false;
        for(const d of [32,35.5]){
          const circle=MeshBuilder.CreateTorus('fighting challenge concentric inlay',{
            diameter:d,thickness:.09,tessellation:40
          },scene);
          circle.position.set(x,.335,z+10);circle.material=golden;
          circle.parent=group;circle.isPickable=false;circle.checkCollisions=false;
        }
        // Tiered wooden spectator galleries border the arena but do not block
        // the bridge-facing southern entrance or the open public training court.
        for(const side of [-1,1]){
          for(let step=0;step<3;step++){
            const bx=x+side*(31.0+step*1.6);
            box('fighting village bamboo amphitheater sandstone tier',2.1,.55+step*.42,24,
              bx,.31+step*.21,z+14,step===0?stone:timber);
            for(const dz of [-9,-3,3,9]){
              box('fighting carved spectator seat',2.2,.22,2.8,
                bx,.70+step*.44,z+14+dz,step%2===0?golden:cream);
            }
          }
          for(const dz of [-9,9]){
            box('fighting gallery banner timber standard',.31,4.5,.31,
              x+side*37,2.25,z+14+dz,timber);
            const banner=box('fighting family tournament embroidered hanging banner',
              .13,2.15,1.45,x+side*37,4.02,z+14+dz,side===-1?flowers:roof);
            banner.rotation.z=side*.08;
          }
        }
        // Shaded gallery eaves, clearly supported at their outside edge.
        // The inner spectator aisle and training arena remain open.
        for(const side of [-1,1]){
          for(const offset of [-11,11]){
            box('fighting gallery canopy bamboo support',.34,5.4,.34,x+side*37,2.7,z+14+offset,timber);
          }
          const awning=box('fighting gallery sloped tiled canopy',8.8,.25,24.8,
            x+side*34.2,5.18,z+14,roof);
          awning.rotation.z=side*.16;
          box('fighting gallery canopy golden fascia',.22,.29,25.0,x+side*29.9,4.47,z+14,golden);
        }
        // Two storybook bamboo training pavilions with sloped layered rooflines.
        // Their fronts face the central ring and equipment matches the village.
        for(const side of [-1,1]){
          // The eastern pavilion used to straddle the diagonal bridge.
          // Fit its whole roof and collider on the verge south of the arch.
          const bx=x+(side>0?20:-33),bz=z-(side>0?32:21),heading=side*Math.PI/2;
          box('fighting dojo training hut warm plaster',7.8,3.1,7.0,
            bx,2.0,bz,stone,heading);
          obstacle('fighting dojo solid training pavilion',7.35,3.0,6.65,
            bx,1.98,bz,heading);
          const veranda=box('fighting shaded bamboo dojo veranda',7.0,.28,1.32,
            bx-side*4.1,.48,bz,timber,heading);
          veranda.checkCollisions=false;
          const dojoRoof=new TransformNode('fighting Philippine training pavilion roof',scene);
          dojoRoof.position.set(bx,0,bz);dojoRoof.rotation.y=heading;dojoRoof.parent=group;
          for(const roofSide of [-1,1]){
            const panel=MeshBuilder.CreateBox('fighting ornate dojo double pitched roof',{
              width:4.48,height:.29,depth:8.45
            },scene);
            panel.position.set(roofSide*2.06,4.56,0);
            panel.rotation.z=-roofSide*.34;
            panel.material=side===-1?roof:darkLeaves;
            panel.parent=dojoRoof;panel.isPickable=false;panel.checkCollisions=false;
          }
          box('fighting dojo curved ridge gold',.43,.43,8.5,bx,5.30,bz,golden,heading);
          // Preserve both dojo silhouettes; add bamboo roof ends and
          // ornamental brackets using the existing shared materials.
          for(const roofSide of [-1,1]){
            const fascia=box('fighting dojo painted eave fascia',.23,.28,8.6,
              bx,3.87,bz+roofSide*4.12,timber,heading);
            fascia.checkCollisions=false;
          }
          for(const depth of [-3.0,3.0]){
            box('fighting dojo carved timber roof bracket',.35,.9,.36,
              bx-side*3.6,3.44,bz+depth,rails,heading);
          }
          for(const dz of [-2.9,2.9]){
            box('fighting dojo veranda column',.28,3.1,.28,
              bx-side*3.8,1.71,bz+dz,timber);
          }
          // A painted geometric gable and timber lattice distinguish these
          // pavilions from the village's market kiosks. They stay attached to
          // the cullable detail group, with no new collision barriers.
          const frontX=bx-side*3.64;
          box('fighting dojo carved temple door surround',.28,2.73,.28,
            frontX,2.15,bz-1.38,timber);
          box('fighting dojo carved temple door surround',.28,2.73,.28,
            frontX,2.15,bz+1.38,timber);
          box('fighting dojo gold entrance lintel',.24,.32,3.08,
            frontX,3.56,bz,golden);
          box('fighting dojo blue-green lacquered entrance',.19,2.39,2.18,
            frontX,1.79,bz,mint);
          for(const offset of [-2.43,2.43]){
            box('fighting dojo shoji lattice backing',.19,1.54,.94,
              frontX,2.42,bz+offset,cream);
            for(let pane=0;pane<3;pane++)
              box('fighting dojo shoji carved timber slat',.22,.085,1.04,
                frontX,1.87+pane*.49,bz+offset,rails);
          }
          // Two-tone cedar crossbars complement the existing roof.
          for(const elevation of [3.75,4.08])
            box('fighting dojo upper crossbeam',.26,.14,7.70,
              frontX,elevation,bz,roof);
          // Dojo crest sits above the inward-facing entrance, no reflected letters.
          const crest=MeshBuilder.CreateTorus('fighting ceremonial challenge shield crest',{
            diameter:1.42,thickness:.20,tessellation:16
          },scene);
          crest.position.set(bx-side*4.02,2.93,bz);
          crest.rotation.z=Math.PI/2;crest.material=golden;crest.parent=group;
          crest.isPickable=false;crest.checkCollisions=false;
        }
        // Painted planters soften the spectator terraces while keeping the
        // training ring and the bridge-side entrance completely unobstructed.
        for(const side of [-1,1])for(const dz of [-11,0,11]){
          const px=x+side*39,pz=z+14+dz;
          cyl('fighting gallery terracotta planter',.9,.62,px,.39,pz,roof,10);
          const plant=sphere('fighting gallery flowering shrub',1.2,
            px,1.04,pz,dz===0?flowers:mint);
          plant.scaling.y=.72;
        }
        yield; // arena, terraces and buildings can appear before small props
        for(let i=0;i<10;i++){
          const a=i*Math.PI*2/10,px=x+Math.cos(a)*23.0,pz=z+10+Math.sin(a)*23.0;
          cyl('fighting bamboo target support',.48,3.8,px,1.9,pz,timber,10);
          const target=MeshBuilder.CreateTorus('fighting woven practice target outer circle',{
            diameter:2.1,thickness:.28,tessellation:16
          },scene);
          target.position.set(px,3.38,pz);
          target.rotation.y=-a;
          target.material=i%2===0?golden:flowers;
          target.parent=group;target.isPickable=false;target.checkCollisions=false;
          sphere('fighting practice target padded center',.50,px,3.38,pz,cream);
        }
        for(let j=0;j<5;j++){
          const hx=x-18+j*9;
          box('fighting accessible agility bamboo low hurdle',4.4,.30,.34,
            hx,1.25,z-31,j%2===0?golden:roof);
          for(const side of [-1,1])
            box('fighting agility hurdle carved side post',.27,2.2,.27,
              hx+side*2.16,1.1,z-31,rails);
        }
        // Raised victory circle and small award podiums are not collision props;
        // they can later support timed family competitions.
        for(const [rank,side] of [[1,0],[2,-1],[3,1]] as const){
          const height=rank===1?.92:rank===2?.60:.42;
          const cx=x+side*3.6,cz=z-39;
          box('fighting family-day award podium '+rank,2.5,height,2.1,cx,height/2+.15,cz,
            rank===1?golden:stone);
        }
        // Spectator-side trophy display and carved wooden score markers.
        // Placed outside the open fighting ring and away from arrival routes.
        for(const side of [-1,1]){
          const sx=x+side*39.5,sz=z+2;
          box('fighting ceremonial trophy cabinet base',2.5,.62,3.1,
            sx,.44,sz,timber);
          for(const dz of [-.95,.95]){
            cyl('fighting ceremonial bamboo trophy column',.17,2.7,
              sx,1.98,sz+dz,rails,8);
          }
          box('fighting ceremonial trophy cabinet lintel',2.7,.28,3.2,
            sx,3.27,sz,golden);
          const cup=cyl('fighting engraved family trophy bowl',1.15,.55,
            sx,1.36,sz,golden,12);
          cup.checkCollisions=false;
          cyl('fighting trophy turned wooden pedestal',.36,.65,
            sx,.94,sz,timber,10);
          for(const dz of [-.7,.7]){
            const handle=MeshBuilder.CreateTorus('fighting trophy curved handle',
              {diameter:.58,thickness:.10,tessellation:12},scene);
            handle.position.set(sx,1.43,sz+dz);
            handle.material=golden;handle.parent=group;
            handle.isPickable=false;handle.checkCollisions=false;
          }
        }
        // Original carved challenge monument at the rear of the arena.
        // Keep the middle open for future races and family competitions.
        const mx=x,mz=z+38;
        cyl('fighting challenge monument sandstone plinth',6.4,.42,mx,.23,mz,stone,12);
        cyl('fighting challenge monument stepped base',4.8,.55,mx,.70,mz,timber,12);
        cyl('fighting challenge monument golden pedestal',2.2,2.2,mx,2.02,mz,golden,12);
        const crest=MeshBuilder.CreateTorus('fighting sun emblem monument',{
          diameter:3.5,thickness:.28,tessellation:24
        },scene);
        crest.rotation.x=Math.PI/2;crest.position.set(mx,4.6,mz);
        crest.material=golden;crest.parent=group;crest.isPickable=false;
        for(let j=0;j<8;j++){
          const a=j*Math.PI/4;
          const ray=box('fighting carved sun emblem ray',.23,.85,.24,
            mx+Math.sin(a)*2.15,4.6+Math.cos(a)*2.15,mz,golden);
          ray.rotation.z=-a;
        }
        sphere('fighting sun emblem center',1.25,mx,4.6,mz,roof);
        yield; // training props await their static rendering batches
        break;
      }
    }
    // Batch stationary decorative meshes by shared material, not by village
    // category. This keeps all painted detail while reducing WebGL draw calls
    // on phones. No collision or gameplay meshes are merged.
    const originals=group.getChildMeshes();
    dressVisit(scene,island.id,x,z,originals);
    dressVillageGardens(scene,island.id,group,originals);
    yield;
    // Use the original pieces for ground shading first, then compact
    // each house by paint so an obstructing roof never hides its neighbors.
    for(const {parts,bounds} of homes){
      const byPaint=new Map<StandardMaterial,Mesh[]>();
      for(const part of parts){
        const paint=part.material as StandardMaterial;
        if(!byPaint.has(paint))byPaint.set(paint,[]);
        byPaint.get(paint)!.push(part);
      }
      const shell:Mesh[]=[];
      for(const [paint,pieces] of compatibleBatches(byPaint)){
        const batch=pieces.length===1?pieces[0]:Mesh.MergeMeshes(pieces,true,true);
        if(!batch){shell.push(...pieces);continue;}
        batch.material=paint;batch.parent=group;batch.isPickable=false;
        batch.freezeWorldMatrix();shell.push(batch);
      }
      keepPlayerVisible(scene,shell,bounds,0);
      yield;
    }
    homes.length=0;
    const materialBatches=new Map<StandardMaterial,Mesh[]>();
    for(const child of group.getChildMeshes()){
      if(!(child instanceof Mesh) || !(child.material instanceof StandardMaterial) ||
         child.checkCollisions || child.skeleton || child.morphTargetManager || animatedParts.has(child) || cutaways.has(child))continue;
      const meshes=materialBatches.get(child.material)??[];
      meshes.push(child);
      materialBatches.set(child.material,meshes);
    }
    for(const [sharedMaterial,meshes] of compatibleBatches(materialBatches)){
      if(meshes.length<2)continue;
      // Preserve each object's world-space transform and individual UVs,
      // including the ten-department sign atlas and curved gateway details.
      const merged=Mesh.MergeMeshes(meshes,true,true);
      if(!merged)continue;
      merged.name=island.id+' shared scenery '+sharedMaterial.name;
      merged.material=sharedMaterial;
      merged.parent=group;
      merged.isPickable=false;
      merged.checkCollisions=false;
      merged.freezeWorldMatrix();
      yield; // one material merge per frame
    }
    };
    group.setEnabled(false);
    groups.push({id:island.id,center,node:group,built:false,createDetails});
  }
  // Delay CC0 nature instancing until the first visit; at startup there are
  // no outer village models to decode, instantiate or upload to the GPU.
  const natureRequested=new Set<string>();
  // Merge the always-visible bridge railings by material, since they are
  // static and do not need individual selection/collisions. This retains the
  // archipelago silhouette without hundreds of off-screen draw calls.
  const bridgeBatches=new Map<StandardMaterial,Mesh[]>();
  for(const m of bridgeRoot.getChildMeshes()){
    if(!(m instanceof Mesh)||!(m.material instanceof StandardMaterial))continue;
    const batch=bridgeBatches.get(m.material)??[];
    batch.push(m);bridgeBatches.set(m.material,batch);
  }
  for(const [material,meshes] of bridgeBatches){
    if(meshes.length<2)continue;
    const combined=Mesh.MergeMeshes(meshes,true,true);
    if(!combined)continue;
    combined.name='shared scenic bridges '+material.name;
    combined.material=material;combined.parent=bridgeRoot;
    combined.isPickable=false;combined.checkCollisions=false;
  }
  // A dedicated elevated pedestrian bridge connects adjacent Farm and Fishing.
  // It is not parented to the Fishing culling group, so it stays visible from Farm.
  {
    const ax=0,az=205,bx=176,bz=115;
    const length=Math.hypot(bx-ax,bz-az);
    const ux=(bx-ax)/length,uz=(bz-az)/length;
    const bridgeLength=length-80;
    const cx=(ax+bx)/2,cz=(az+bz)/2;
    const heading=Math.atan2(ux,uz);
    const deck=MeshBuilder.CreateBox('Farm Fishing connecting bridge deck',{width:8.5,height:.34,depth:bridgeLength},scene);
    deck.position.set(cx,0,cz);deck.rotation.y=heading;deck.material=bridgeDeckMat;
    mapBoardwalk(deck,bridgeDeckMat);
    const trimStart=scene.meshes.length;
    for(const side of [-1,1]){
      const offset=side*4.1;
      const rail=MeshBuilder.CreateBox('Farm Fishing bridge handrail',{width:.3,height:.28,depth:bridgeLength},scene);
      rail.position.set(cx+uz*offset,1.42,cz-ux*offset);rail.rotation.y=heading;rail.material=rails;
      for(let d=-bridgeLength/2+3;d<bridgeLength/2;d+=9){
        const post=MeshBuilder.CreateBox('Farm Fishing bridge post',{width:.3,height:1.5,depth:.3},scene);
        post.position.set(cx+ux*d+uz*offset,.72,cz+uz*d-ux*offset);
        post.material=rails;
      }
    }
    batchBridgeTrim(scene.meshes.slice(trimStart),'Farm Fishing');
  }
  async function installMarketHouses(parent: TransformNode) {
    for (const house of marketHouses) {
      if (scene.isDisposed || parent.isDisposed()) return;
      try {
        const result = await SceneLoader.ImportMeshAsync('', '/models/kaykit-city/', house.file, scene);
        const root = result.meshes[0];
        if (!root || parent.isDisposed() || scene.isDisposed) {
          root?.dispose();
          return;
        }
        root.parent = parent;
        root.rotationQuaternion = null;
        root.rotation.set(0, house.angle + Math.PI, 0);
        root.position.set(house.x,.12,house.z);
        root.scaling.set(3,3,-3);
        for (const mesh of result.meshes) mesh.isPickable = false;
        // Only solid after a successful load. Keep the roof overhang walkable.
        const shell = MeshBuilder.CreateBox('Market townhouse '+house.file,
          {width:5.6,height:4.5,depth:5.6},scene);
        shell.parent=parent;
        shell.position.set(house.x,2.25,house.z);
        shell.rotation.y=house.angle;
        shell.isVisible=false;
        shell.isPickable=false;
        shell.checkCollisions=true;
      } catch(error) {
        console.warn('Optional Market house unavailable',house.file,error);
      }
    }
  }
  let warmTarget:string|null=null;
  return {
    // Called when boarding a discovered station: stage the destination while
    // the map animates, without making faraway meshes visible.
    preload(targetX:number,targetZ:number){
      const dest=groups.find(({center})=>Math.hypot(center.x-targetX,center.z-targetZ)<48);
      warmTarget=dest?.id??null;
    },
    update(playerX:number,playerZ:number) {
      // The Farm is only 150m from the starting player, so the old 168m
      // trigger accidentally created a village on the FIRST rendered frame.
      // Start staging at 132m, well before the 48m land boundary.
      const nearby=groups.map(group=>({
        group,d:Math.hypot(playerX-group.center.x,playerZ-group.center.z)
      })).sort((a,b)=>a.d-b.d);
      let processedStep=false;
      for(const {group,d} of nearby){
        const warming=group.id===warmTarget;
        if((d<132||warming)&&!group.built&&!group.pending){
          group.pending=group.createDetails();
        }
        if(group.pending&&!processedStep){
          processedStep=true;
          try{
            const step=group.pending.next();
            if(step.done){
              group.pending=undefined;
              group.built=true;
            }
          }catch(error){
            group.pending=undefined;
            console.warn('Island visual load could not complete',group.id,error);
          }
        }
        const visible=group.built&&d<183;
        if(group.node.isEnabled()!==visible)group.node.setEnabled(visible);
        if(group.built&&(d<132||warming)&&!natureRequested.has(group.id)){
          natureRequested.add(group.id);
          if(group.id==='market') void installMarketHouses(group.node);
          void installIslandNature(scene,groups,group.id)
            .catch(e=>console.warn('Island optional nature failed',group.id,e));
        }
        if(group.built&&warming)warmTarget=null;
      }
      if(Math.hypot(playerX,playerZ-205)<125&&!natureRequested.has('farm')){
        natureRequested.add('farm');
        void installIslandNature(scene,groups,'farm')
          .catch(e=>console.warn('Farm optional nature failed',e));
      }
    }
  };
}
