import { dressDestinationMaterials } from './destination-materials';
import { dressVillageCraft } from './village-surface-finishes';
import { roundedPath } from './paint-path';
import { AbstractMesh, Color3, DynamicTexture, Mesh, Scene, StandardMaterial, Texture, Vector3, VertexBuffer } from '@babylonjs/core';
import { BENCH_PLAN, GARDEN_PLAN, TREE_PLAN, landscapeRand } from './bayanihan-landscape-layout';

type Paint = CanvasRenderingContext2D;
type Surface = 'meadow'|'pavers'|'deck'|'lagoon';
const tau = Math.PI * 2;
const palettes:Record<string,[string,string]> = {
  bayanihan:['#ffffff','#fff7e9'], farm:['#fffaac','#ffe2b0'],
  fishing:['#a2fbe3','#fff4d3'], market:['#edffbf','#ffd5b6'],
  forest:['#70cecd','#cddce8'], festival:['#d5ffba','#ffdacb'], fighting:['#f6db98','#e6c197']
};

// All districts use the same four mipmapped tile images. UVs are in metres,
// even on the long rotated decks, so individual planks never stretch.
const tiles = new WeakMap<Scene,Map<Surface,DynamicTexture>>();
function tile(scene:Scene,kind:Surface) {
  let cache=tiles.get(scene);
  if(!cache)tiles.set(scene,cache=new Map());
  const old=cache.get(kind);
  if(old)return old;
  const ocean=kind==='lagoon'?scene.getMaterialByName('painted turquoise sea'):null;
  const t=ocean instanceof StandardMaterial && ocean.diffuseTexture instanceof DynamicTexture
    ?ocean.diffuseTexture:new DynamicTexture('Island '+kind,{width:512,height:512},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
  const c=t.getContext() as Paint, rand=landscapeRand(7864);
  t.anisotropicFilteringLevel=4;
  t.wrapU=t.wrapV=Texture.WRAP_ADDRESSMODE;
  function fill(color:string){c.fillStyle=color;c.fillRect(0,0,512,512);}
  function wash(x:number,y:number,r:number,color:string){
    for(const u of [x-512,x,x+512])for(const v of [y-512,y,y+512]){
      if(u+r<0||v+r<0||u-r>512||v-r>512)continue;
      const g=c.createRadialGradient(u,v,0,u,v,r);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
      c.fillStyle=g;c.fillRect(u-r,v-r,2*r,2*r);
    }
  }
  if(kind==='meadow'){
    fill('#93bc70');
    for(let i=0;i<118;i++)wash(rand()*512,rand()*512,12+rand()*87,
      ['#397d5c66','#e0dc956b','#568b5d54','#c2d88a80'][i%4]);
    for(const color of ['#287c5d58','#c0e66b80','#feefa060','#3a946058']){
      c.strokeStyle=color;c.lineWidth=1.7;c.lineCap='round';c.beginPath();
      for(let j=0;j<840;j++){
        const x=rand()*512,y=rand()*512;
        c.moveTo(x-1.6,y-2.2);c.lineTo(x,y);c.lineTo(x+rand()*3.3,y-rand()*4.5);
      }
      c.stroke();
    }
    // Nine batched brush passes preserve the layered watercolor grass texture.
    // Previously 42,000 separate c.stroke() calls blocked the first render.
    // Batching thousands of tiny curves per color has much less Canvas overhead.
    for(const [shade,color] of ['#c9da9a','#588f57','#aad17d'].entries()){
      for(let layer=0;layer<3;layer++){
        c.strokeStyle=color;c.globalAlpha=.05+layer*.045;
        c.lineWidth=.58+layer*.09+shade*.04;c.beginPath();
        for(let i=0;i<1600;i++){
          const x=rand()*512,y=rand()*512;
          c.moveTo(x,y);
          c.quadraticCurveTo(x+.8,y-1.3,x+rand()*2-1,y-1-rand()*2.8);
        }
        c.stroke();
      }
    }
    c.globalAlpha=1;
    // Painted clusters of clover and pale wildflowers; no additional mesh or shader.
    for(let i=0;i<560;i++){
      const x=rand()*512,y=rand()*512,r=.7+rand()*1.4;
      c.fillStyle=i%5===0?'#fff0bb9a':'#548f5984';
      for(let k=0;k<3;k++){const a=k*tau/3;c.beginPath();c.arc(x+Math.cos(a)*r,y+Math.sin(a)*r,r*.72,0,tau);c.fill();}
    }
  }else if(kind==='pavers'){
    fill('#b2947b');
    const colors=['#edcda2','#deb68b','#f0d6ac','#e6bf99','#e8c89b','#e7c29a'];
    for(let row=0;row<12;row++)for(let col=0;col<8;col++){
      const x=col*64+(row%2)*32,y=row*512/12;
      const color=colors[Math.floor(rand()*colors.length)];
      for(const u of [x,x-512]){
        if(u< -63)continue;
        c.fillStyle=color;c.beginPath();roundedPath(c,u+1,y+1,62,40,[5,4,6,5]);c.fill();
        c.strokeStyle='#fff1cd95';c.lineWidth=1.6;c.beginPath();
        c.moveTo(u+3,y+12);c.quadraticCurveTo(u+3,y+3,u+9,y+3);c.lineTo(u+57,y+3);c.stroke();
        c.strokeStyle='#995e4633';c.beginPath();c.moveTo(u+7,y+39);c.lineTo(u+57,y+39);c.stroke();
      }
    }
    for(let i=0;i<2200;i++){
      c.fillStyle=i%2?'#fff3d531':'#814d311c';c.fillRect(rand()*512,rand()*512,rand()*5,rand()*2);
    }
  }else if(kind==='deck'){
    fill('#633d35');
    for(let row=0;row<10;row++){
      const y=row*51.2;
      c.fillStyle=['#bd7448','#c98553','#b8704d','#d2925e','#ce8b58'][row%5];
      c.fillRect(1,y+1,510,48);
      c.fillStyle='#ffd593ae';c.fillRect(3,y+2,506,2.5);
      c.fillStyle='#7b452fb0';c.fillRect(3,y+45,506,3);
      for(let k=0;k<23;k++){
        const x=rand()*512,v=y+5+rand()*37;
        c.strokeStyle=k%3?'#6c352735':'#ffda9452';c.lineWidth=.7+rand()*1.6;
        c.beginPath();c.moveTo(x,v);c.bezierCurveTo(x+54,v-5,x+65,v+4,x+130,v+rand()*5);c.stroke();
      }
      for(const x of [11,501])for(const v of [y+11,y+38]){
        c.fillStyle='#634236';c.beginPath();c.arc(x,v,3.1,0,tau);c.fill();
        c.fillStyle='#e2b275';c.fillRect(x-1,v-2,2,1.7);
      }
    }
  }else{
    fill('#329fad');
    for(let i=0;i<60;i++)wash(rand()*512,rand()*512,24+rand()*99,i%2?'#73dcca9e':'#16769b70');
    // Short, broken reflections with two ends tapering into the swell.
    for(let i=0;i<285;i++){
      const x=rand()*512,y=rand()*512,w=5+rand()**2*50;
      c.fillStyle=i%5===0?'#fffde09a':i%4?'#a2f0dc75':'#167d9b58';
      for(const u of [x,x-512]){
        c.beginPath();c.moveTo(u,y);
        c.quadraticCurveTo(u+w*.57,y-3,u+w,y+1);
        c.quadraticCurveTo(u+w*.42,y+rand()*5,u,y);c.fill();
      }
    }
  }
  t.update(false);cache.set(kind,t);return t;
}

function surface(scene:Scene,name:string,kind:Surface,tint:string) {
  const m=new StandardMaterial(name,scene);
  m.diffuseTexture=tile(scene,kind);
  m.diffuseColor=Color3.FromHexString(tint);
  m.specularColor=Color3.Black();
  m.backFaceCulling=false;
  return m;
}

export function mapBoardwalk(mesh:Mesh,deck:StandardMaterial){
  const vertices=mesh.getVerticesData(VertexBuffer.PositionKind);if(!vertices)return;
  const uv:number[]=[];
  for(let i=0;i<vertices.length;i+=3)uv.push(.5+vertices[i]/4.8,vertices[i+2]/5.8);
  mesh.setVerticesData(VertexBuffer.UVKind,uv);mesh.material=deck;
}

export function narraDeck(scene:Scene){
  const name='Seasoned narra deck';
  const existing=scene.getMaterialByName(name);
  return existing instanceof StandardMaterial?existing:surface(scene,name,'deck','#fffaf5');
}

function planar(mesh:Mesh,span:number,cx:number,cz:number,metres:number,replaceUV=true) {
  const pos=mesh.getVerticesData(VertexBuffer.PositionKind);
  if(!pos)return;
  const world=mesh.computeWorldMatrix(true),uv:number[]=[],shade:number[]=[];
  const p=new Vector3();
  for(let i=0;i<pos.length;i+=3){
    Vector3.TransformCoordinatesFromFloatsToRef(pos[i],pos[i+1],pos[i+2],world,p);
    uv.push(p.x/metres,p.z/metres);
    shade.push(.5+(p.x-cx)/span,.5+(p.z-cz)/span);
  }
  if(replaceUV)mesh.setVerticesData(VertexBuffer.UVKind,uv);
  mesh.setVerticesData(VertexBuffer.UV2Kind,shade);
}

/** One stationary map per island. Draw into the common ground plane so shadows
 * cross paving seams. No per-frame shadow rendering or extra ground geometry. */
function groundShade(scene:Scene,id:string,x:number,z:number,span:number){
  const size=id==='bayanihan'?1536:id==='festival'?768:512;
  const tex=new DynamicTexture(id+' dappled daylight',{width:size,height:size},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
  tex.coordinatesIndex=1;
  tex.wrapU=tex.wrapV=Texture.CLAMP_ADDRESSMODE;
  const c=tex.getContext() as Paint;
  c.fillStyle='#ffffff';c.fillRect(0,0,size,size);
  const random=landscapeRand(41);
  c.scale(size/span,size/span);c.translate(span/2-x,span/2-z);
  // Reuse a single 64px feathered stamp for all dappled light. Avoid constructing
  // a new radial gradient for every leaf shadow during island streaming.
  const stamp=document.createElement('canvas');stamp.width=stamp.height=64;
  const sc=stamp.getContext('2d')!;
  const gradient=sc.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'#35435b');gradient.addColorStop(.46,'#465370b5');gradient.addColorStop(1,'#46537000');
  sc.fillStyle=gradient;sc.fillRect(0,0,64,64);
  function shade(x:number,z:number,w:number,d:number,strength=.32,rot=0) {
    c.save();c.translate(x,z);c.rotate(rot);c.scale(w,d);
    c.globalAlpha=strength;c.drawImage(stamp,-1,-1,2,2);c.restore();
  }
  function cast(x:number,z:number,w:number,d:number,h:number,rot=0,level=.3) {
    shade(x,z,w*.88+.45,d*.88+.45,.53,-rot);
    shade(x-h*.74,z+h*.43,w*.85+.25,d*.85+.25,level*1.45,-rot);
    shade(x-h*.37,z+h*.215,w*.67+.2,d*.67+.2,level*.75,-rot);
  }
  function tree(x:number,z:number,h:number,r:number) {
    const u=x-h*.74,v=z+h*.43;
    shade(x,z,r*.97,r*.8,.5);shade(u,v,r*1.55,r*1.25,.49);
    c.strokeStyle='#33427272';c.lineWidth=.32;
    c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.stroke();
    for(let k=0;k<18;k++){
      const a=random()*tau,l=Math.sqrt(random())*r;
      shade(u+l*Math.cos(a),v+l*Math.sin(a),r*(.18+.35*random()),r*.35,.18);
    }
  }
  // Broad, broken bands of open sky and shade help the fields read at a distance.
  for(let i=0;i<92;i++)shade(x+(random()-.5)*span,z+(random()-.5)*span,
      4+random()*18,5+random()*13,.04+random()*.14,random()*tau);
  return {tex,c,shade,cast,tree,finish(){tex.update(false);}};
}

type Shade=ReturnType<typeof groundShade>;
function shadeMaterial(m:StandardMaterial,g:Shade){
  m.lightmapTexture=g.tex;m.useLightmapAsShadowmap=true;
}

function avenueInlay(g:Shade){
  const {c}=g;
  // A narrow woven edge and diamond repeats pick up the color of the gate.
  for(const side of [-1,1]){
    for(const [a,b] of [[-59,-51.2],[-44.6,-13.6],[13.6,44.6],[51.2,96]]){
      c.fillStyle='#b47554';c.fillRect(side*3.53-.16,a,.32,b-a);
      c.fillStyle='#fff6db';c.fillRect(side*3.26-.04,a,.08,b-a);
      for(let j=a+.8;j<b-.2;j+=1.3){
        c.save();c.translate(side*3.53,j);c.rotate(Math.PI/4);
        c.fillStyle='#489895';c.fillRect(-.115,-.115,.23,.23);c.restore();
      }
    }
  }
  for(const r of [5.28,5.65,8.5,12.76,13.21,45.35,50.65]){
    c.beginPath();c.arc(0,0,r,0,tau);
    c.lineWidth=r===12.76?.32:.17;c.strokeStyle=r===12.76?'#47a2a3':'#b76c4b';c.stroke();
  }
  for(let i=0;i<24;i++){
    const a=tau*i/24;
    c.save();c.rotate(a);c.translate(0,11.82);
    c.fillStyle=i%2?'#de9b60':'#62a7a0';
    c.beginPath();c.moveTo(0,-1);c.lineTo(.42,0);c.lineTo(0,.65);c.lineTo(-.42,0);c.fill();c.restore();
  }
}

export function dressHomeGround(scene:Scene){
  const span=224,g=groundShade(scene,'bayanihan',0,0,span);
  const meadow=surface(scene,'Bayanihan garden lawn','meadow','#fffbf1');
  const street=surface(scene,'Bayanihan honey limestone','pavers','#fffcf2');
  const deck=narraDeck(scene);
  const plaza=surface(scene,'Bayanihan sun court','pavers','#fffbf9');
  shadeMaterial(meadow,g);shadeMaterial(street,g);shadeMaterial(plaza,g);
  avenueInlay(g);
  for(const t of TREE_PLAN)g.tree(t.x,t.z,5*t.scale,3.95*t.scale);
  for(const b of GARDEN_PLAN)g.shade(b.x,b.z,b.r*1.65,b.r*1.43,.58);
  for(const b of BENCH_PLAN)g.cast(b.x,b.z,3.3,1.1,.55);
  for(const side of [-1,1]){
    g.cast(side*5.5,49,2.8,2.8,.45);g.cast(side*5.5,49,1.4,1.6,4);
    for(const z of [-52,-38,-24,24,38,52]){
      const x=7.8*side;
      g.shade(x,z,1.2,1.2,.51);g.cast(x,z,.7,.7,3.6);
      g.c.strokeStyle='#27385966';g.c.lineWidth=.135;
      g.c.beginPath();g.c.moveTo(x,z);g.c.lineTo(x-2.68,z+1.55);g.c.stroke();
    }
    for(const z of [-45,-31,31,45])g.shade(side*9.4,z,1.9,3.5,.45);
    g.shade(9.25*side,-58,11,5,.3);
  }
  g.cast(0,49,12,1.75,6.35,0,.34);
  g.cast(13,67,11,7,3.75);g.cast(-12,67,11,8,4.3);g.cast(-21,68,4,3,2.7);
  g.cast(22,63.8,3.1,7,1.6);g.shade(0,0,7.9,7.9,.75);g.shade(-1.9,1.12,6.6,5.6,.34);
  g.finish();
  dressVillageCraft(scene,'bayanihan',scene.meshes);
  for(const mesh of scene.meshes){
    if(!(mesh instanceof Mesh))continue;
    const n=mesh.name;
    if(n==='island terrain'){mesh.material=meadow;planar(mesh,span,0,0,14);}
    if(n.startsWith('Bayanihan single mesh circular')||n==='residential sidewalk'||n==='Bayanihan garden batch garden paving'){
      mesh.material=street;planar(mesh,span,0,0,6.75);
    }
    if(n==='Bayanihan garden batch garden plazaTiles'){mesh.material=plaza;planar(mesh,span,0,0,5.8);}
    if(n==='Bayanihan Farm pedestrian bridge'){
      mapBoardwalk(mesh,deck);
    }
  }
}


// Each visit uses its district's existing geometry and coordinate frame. Capture
// roofs, tree crowns and shop counters before the original material merge.

function districtInlay(g:Shade,id:string,x:number,z:number){
  const c=g.c;
  c.save();c.translate(x,z);
  const ring=(r:number,color:string,w:number)=>{
    c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  };
  const petal=(u:number,v:number,a:number,r:number,color:string)=>{
    c.save();c.translate(u,v);c.rotate(a);c.fillStyle=color;
    c.beginPath();c.moveTo(0,-r);c.quadraticCurveTo(r*.75,0,0,r);
    c.quadraticCurveTo(-r*.75,0,0,-r);c.fill();c.restore();
  };
  if(id==='market'){
    // Color rings baked directly into existing stone promenade.
    ring(5.15,'#b6a175',.34);ring(9.1,'#86ada4',.34);
    ring(11.55,'#cf9e78',.36);ring(14.2,'#a68d67',.17);
    for(let i=0;i<24;i++){
      const a=i*tau/24;
      petal(Math.sin(a)*10.3,Math.cos(a)*10.3,-a,.86,i%2?'#83aaa1':'#d39b70');
    }
  }else if(id==='forest'){
    const len=Math.hypot(x,z),dx=x/len,dz=z/len,rx=dz,rz=-dx;
    const hX=18*rx+17*dx,hZ=18*rz+17*dz;
    c.translate(hX,hZ);
    ring(7.0,'#92b7ba',.35);ring(9.65,'#c7b4d7',.27);
    for(let i=0;i<16;i++){
      const a=i*tau/16;
      petal(Math.sin(a)*9,Math.cos(a)*9,-a,.7,i%2?'#a5cbc6':'#d6bde3');
    }
  }else if(id==='festival'){
    // The village approach is an existing paved mesh: painted diamonds
    // guide arrivals without additional coincident floor geometry.
    const a=Math.atan2(x,z);c.rotate(-a);
    for(const side of [-1,1])for(let d=-39;d<-6;d+=2.8){
      petal(side*3.0,d,0,.78,(Math.round(d)%2?'#ebbd8f':'#b6b7a4'));
    }
  }else if(id==='fighting'){
    c.translate(0,10);
    // Arena edge design lives on terrain outside the existing sand court,
    // while the new sand texture supplies the interior.
    ring(22.2,'#9b724a',.57);ring(23.4,'#bd9560',.23);
    for(let i=0;i<16;i++){const a=i*tau/16;petal(Math.sin(a)*24.2,Math.cos(a)*24.2,-a,1.05,'#b69265');}
  }
  c.restore();
}

export function dressVisit(scene:Scene,id:string,x:number,z:number,originals:readonly AbstractMesh[]){
  dressVillageCraft(scene,id,originals);
  dressDestinationMaterials(scene,id,originals);
  const span=id==='festival'?216:126,g=groundShade(scene,id,x,z,span);
  districtInlay(g,id,x,z);
  const palette=palettes[id];
  const grass=surface(scene,id+' grass wash','meadow',palette[0]);
  const street=surface(scene,id+' promenade','pavers',palette[1]);
  shadeMaterial(grass,g);shadeMaterial(street,g);
  const meadow=scene.getMeshByName((id==='farm'?'Farm Island':id+' painted')+' grass plateau');
  if(meadow instanceof Mesh){meadow.material=grass;planar(meadow,span,x,z,14);}
  for(const mesh of originals){
    if(!(mesh instanceof Mesh)||!mesh.isVisible||mesh.thinInstanceCount)continue;
    const n=mesh.name;
    if(/arrival boulevard|village crossing|bridge-to-|cobblestone walk|pedestrian circular walkway|bridge-to-plaza avenue|meeting plaza foundation|arrival path|bridge-to-plaza terracotta|village (main|cross) path|orchard sandstone flagstone|approach paving|ride accessible paved connector/i.test(n)){
      mesh.material=street;planar(mesh,span,x,z,6.65);continue;
    }
    mesh.computeWorldMatrix(true);
    const box=mesh.getBoundingInfo().boundingBox;
    const h=box.centerWorld.y,w=box.extendSizeWorld.x*2,d=box.extendSizeWorld.z*2;
    const u=box.centerWorld.x,v=box.centerWorld.z;
    if(!Number.isFinite(h+w+d+u+v)||w<.25||d<.25||Math.max(w,d)>32)continue;
    const target=id==='farm'||id==='fishing';
    if(target&&/^(Farm red barn|Farm cottage|fishermen hut|fishing sea cottage pastel wall)$/.test(n)){
      g.cast(u,v,w,d,box.maximumWorld.y,0,.34);continue;
    }
    if(mesh.checkCollisions)continue;
    if(/forest canopy|fruit tree crown|balete silver-mint/.test(n))g.tree(u,v,h,w*.58);
    else if(h<2.5&&h>.21&&w*d>.45&&/planter|shrub|mound|boulder|basin|post|trunk|counter|crate|platform|pedestal|barrel|rock|bench|wall|stand/.test(n)){
      g.shade(u,v,w*.84+.5,d*.84+.5,.45,-mesh.rotation.y);
    }else if(h>2.4&&w*d>4&&/roof|lintel|awning/.test(n)){
      g.cast(u,v,w,d,h,0,.18);
    }
  }
  g.finish();
}

export function lagoon(scene:Scene){
  const ocean=scene.getMeshByName('turquoise surrounding sea');
  const m=ocean?.material instanceof StandardMaterial?ocean.material:new StandardMaterial('Island lagoon',scene);
  const water=tile(scene,'lagoon');
  m.diffuseTexture=water;m.diffuseColor=Color3.FromHexString('#f5fffc');
  water.uScale=39;water.vScale=61;
  m.specularColor.set(.09,.16,.17);m.specularPower=62;
  if(ocean)ocean.material=m;
  const pool=scene.getMeshByName('Bayanihan garden batch garden water');
  // Use the same ripples at fountain scale.
  if(pool instanceof Mesh){
    const f=new StandardMaterial('Sunlit fountain pool',scene);
    f.diffuseTexture=water;f.diffuseColor=Color3.FromHexString('#89f0ff');
    f.emissiveColor.set(.04,.17,.19);f.specularColor.set(.14,.25,.27);
    pool.material=f;planar(pool,20,0,0,260);
  }
  return water;
}
