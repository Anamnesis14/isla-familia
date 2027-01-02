import { AbstractMesh, DynamicTexture, Mesh, Scene, StandardMaterial, Texture, VertexBuffer } from '@babylonjs/core';
import { landscapeRand } from './bayanihan-landscape-layout';

type Finish='plaster'|'boards'|'thatch'|'soil'|'wood';
const finishes=new WeakMap<Scene,Map<Finish,DynamicTexture>>();
const paints=new WeakMap<Scene,Map<StandardMaterial,Map<Finish,StandardMaterial>>>();

/** Original painted, repeating 256px finishes. No downloads or additional surface meshes. */
function finish(scene:Scene,kind:Finish){
  let cache=finishes.get(scene);if(!cache)finishes.set(scene,cache=new Map());
  const existing=cache.get(kind);if(existing)return existing;
  const size=256,tex=new DynamicTexture('Village craft '+kind,{width:size,height:size},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
  tex.anisotropicFilteringLevel=2;tex.wrapU=tex.wrapV=Texture.WRAP_ADDRESSMODE;
  const c=tex.getContext() as CanvasRenderingContext2D,r=landscapeRand(847+kind.length*81);
  c.fillStyle=kind==='soil'?'#c7b39b':'#f1e9d9';c.fillRect(0,0,size,size);
  if(kind==='boards'||kind==='wood'||kind==='thatch'){
    const count=kind==='thatch'?16:kind==='boards'?8:5;
    const h=size/count;
    for(let row=0;row<count;row++){
      const y=row*h;
      c.fillStyle=['#f6efdf','#e2d3bf','#f9f0dc','#e9dac4'][row%4];c.fillRect(0,y,size,h);
      c.fillStyle='#70563b55';c.fillRect(0,y+h-2,size,2);
      c.fillStyle='#fffdf3a8';c.fillRect(0,y+1,size,1.5);
      c.strokeStyle='#74553b32';c.lineWidth=kind==='thatch'?.85:1;c.beginPath();
      for(let i=0;i<(kind==='thatch'?78:24);i++){
        const x=r()*size,v=y+4+r()*Math.max(2,h-8);
        if(kind==='thatch'){c.moveTo(x,y+2);c.lineTo(x+2,y+h-2);}
        else for(const u of [x-size,x]){c.moveTo(u,v);c.quadraticCurveTo(u+22,v-2,u+53,v+r()*2);}
      }
      c.stroke();
      if(kind==='boards'){
        const x=row%2?64:192;
        c.fillStyle='#76634c67';c.fillRect(x,y+3,1.5,h-6);
        for(const xx of [x-5,x+5]){c.beginPath();c.arc(xx,y+h/2,1.2,0,Math.PI*2);c.fill();}
      }
    }
  }else if(kind==='soil'){
    // Low-contrast raised soil ridges, visible between existing 3D crops.
    for(let i=0;i<8;i++){
      const y=i*32;
      const g=c.createLinearGradient(0,y,0,y+32);
      g.addColorStop(0,'#8b7461');g.addColorStop(.22,'#b6a087');
      g.addColorStop(.48,'#e2cbb0');g.addColorStop(.70,'#c6ad91');g.addColorStop(1,'#8b7461');
      c.fillStyle=g;c.fillRect(0,y,size,32);
    }
  }else{
    // Broad irregular limewash marks with subtle trowelled edges.
    for(let i=0;i<32;i++){
      const x=r()*size,y=r()*size,w=10+r()*28;
      for(const u of [x-size,x,x+size])for(const v of [y-size,y,y+size]){
        if(u+w<0||v+w<0||u-w>size||v-w>size)continue;
        const g=c.createRadialGradient(u,v,0,u,v,w);
        g.addColorStop(0,i%2?'#c4a27c42':'#fffff780');g.addColorStop(1,'#fffff700');
        c.fillStyle=g;c.fillRect(u-w,v-w,2*w,2*w);
      }
    }
  }
  for(let pass=0;pass<2;pass++){
    c.fillStyle=pass?'#fff8e84a':'#755b4140';
    for(let i=0;i<420;i++)c.fillRect(r()*size,r()*size,.4+r()*2,.4+r()*1.4);
  }
  tex.update(false);cache.set(kind,tex);return tex;
}

function variant(scene:Scene,source:StandardMaterial,kind:Finish){
  let byPaint=paints.get(scene);if(!byPaint)paints.set(scene,byPaint=new Map());
  let variants=byPaint.get(source);if(!variants)byPaint.set(source,variants=new Map());
  let m=variants.get(kind);
  if(!m){
    m=source.clone(source.name+' • '+kind);
    m.diffuseTexture=finish(scene,kind);
    m.specularColor.scaleInPlace(.35);
    variants.set(kind,m);
  }
  return m;
}

// Project in the local face axes rather than stretching a tile over an entire
// wall. This keeps board height, thatch and soil furrows consistent in metres,
// including rotated roof panels. Existing authored/GLB textures are untouched.
function tileUV(mesh:Mesh,kind:Finish){
  const p=mesh.getVerticesData(VertexBuffer.PositionKind),n=mesh.getVerticesData(VertexBuffer.NormalKind);
  if(!p||!n||p.length!==n.length)return false;
  const scale=kind==='boards'?2.7:kind==='thatch'?3.6:kind==='soil'?4:kind==='wood'?2:3.8;
  const uv:number[]=[];
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2],nx=Math.abs(n[i]),ny=Math.abs(n[i+1]),nz=Math.abs(n[i+2]);
    if(ny>=nx&&ny>=nz)uv.push((kind==='thatch'?z:x)/scale,(kind==='thatch'?x:z)/scale);
    else if(nx>=nz)uv.push(z/scale,y/scale);
    else uv.push(x/scale,y/scale);
  }
  mesh.makeGeometryUnique();mesh.setVerticesData(VertexBuffer.UVKind,uv);return true;
}

function identify(id:string,name:string):Finish|undefined{
  const n=name.toLowerCase();
  if(id==='farm'){
    if(n==='farm red barn'||n==='farm cottage')return n.includes('barn')?'boards':'plaster';
    if(n==='farm cultivated field')return 'soil';
    if(/farm .* (doorway|door|shutter|porch decking|timber eave|barn front corner trim)$/.test(n))return 'wood';
  }else if(id==='fishing'){
    if(n==='fishermen hut'||n==='fishing sea cottage pastel wall')return 'boards';
    if(/fishing (steep nipa palm roof panel|sea cottage pitched nipa roof)/.test(n))return 'thatch';
    if(/fishing .* (veranda|raised floor|shutter|door panel|timber stair|balcony post)$/.test(n))return 'wood';
    if(n==='fishing carved oyster-shell nipa gable')return 'plaster';
  }else if(id==='bayanihan'){
    if(n==='bayanihan garden batch garden soil')return 'soil';
    if(/sari-sari outdoor display shelf|sari-sari awning timber bracket|jeepney stop roof fascia/.test(n))return 'wood';
  }
}
export function dressVillageCraft(scene:Scene,id:string,meshes:readonly AbstractMesh[]){
  if(!['bayanihan','farm','fishing'].includes(id))return;
  const farmWood=new Set<StandardMaterial>();
  if(id==='farm'){
    for(const mesh of meshes){
      if(mesh instanceof Mesh && mesh.material instanceof StandardMaterial &&
         !mesh.material.diffuseTexture && identify(id,mesh.name)==='wood')farmWood.add(mesh.material);
    }
    // Farm owns these source paints; assign grain once to the shared material
    // instead of splitting doors, slats and deck trim into extra draw calls.
    // The existing shared bridge deck has its own painted material.
    for(const mesh of meshes){
      if(mesh instanceof Mesh && mesh.material instanceof StandardMaterial &&
         farmWood.has(mesh.material) && !mesh.thinInstanceCount)tileUV(mesh,'wood');
    }
    for(const paint of farmWood){paint.diffuseTexture=finish(scene,'wood');paint.specularColor.scaleInPlace(.35);}
  }
  for(const mesh of meshes){
    if(!(mesh instanceof Mesh)||!mesh.isVisible||mesh.thinInstanceCount||
      !(mesh.material instanceof StandardMaterial)||mesh.material.diffuseTexture)continue;
    const kind=identify(id,mesh.name);
    if(kind&&tileUV(mesh,kind))mesh.material=variant(scene,mesh.material,kind);
  }
}
