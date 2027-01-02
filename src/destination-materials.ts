import { AbstractMesh, Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, Texture, TransformNode, VertexBuffer } from '@babylonjs/core';
import { landscapeRand } from './bayanihan-landscape-layout.ts';

/** Original painted materials. Shared, mipmapped 256px tiles, no post effects,
 * external assets, animated reflection or new light sources. */
type Pattern = 'capiz'|'woven'|'moss'|'sand'|'ripple'|'carving';
const images = new WeakMap<Scene,Map<Pattern,DynamicTexture>>();
const variants = new WeakMap<Scene,Map<StandardMaterial,Map<Pattern,StandardMaterial>>>();
function paint(scene:Scene,pattern:Pattern){
  let cache=images.get(scene);
  if(!cache)images.set(scene,cache=new Map());
  const prior=cache.get(pattern);if(prior)return prior;
  const size=256,texture=new DynamicTexture('Isla destination '+pattern,{width:size,height:size},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
  texture.anisotropicFilteringLevel=2;texture.wrapU=texture.wrapV=Texture.WRAP_ADDRESSMODE;
  const c=texture.getContext() as CanvasRenderingContext2D,rand=landscapeRand(1717+pattern.length*91);
  c.fillStyle='#f0e8d7';c.fillRect(0,0,size,size);
  if(pattern==='woven'){
    // Broad alternating handwoven motifs survive the phone's distance filter.
    for(let i=0;i<8;i++){
      const y=i*32;c.fillStyle=i%2?'#e8ceb1':'#fff2d5';c.fillRect(0,y,size,32);
      c.fillStyle='#a68a72';c.fillRect(0,y+3,size,2);c.fillStyle='#fffaf0';c.fillRect(0,y+7,size,2);
      for(let x=-16;x<size;x+=32){
        c.fillStyle=i%2?'#b69d86':'#d5b593';
        c.beginPath();c.moveTo(x+16,y+10);c.lineTo(x+28,y+20);c.lineTo(x+16,y+30);c.lineTo(x+4,y+20);c.closePath();c.fill();
      }
    }
  }else if(pattern==='capiz'){
    for(let y=0;y<256;y+=64)for(let x=0;x<256;x+=64){
      c.fillStyle=['#fff4d5','#e7d5be','#f7e5c6'][Math.floor(rand()*3)];c.fillRect(x+2,y+2,60,60);
      c.strokeStyle='#b8a086';c.lineWidth=2;c.strokeRect(x+3,y+3,58,58);
      c.strokeStyle='#fffaf0';c.beginPath();c.moveTo(x+6,y+56);c.lineTo(x+56,y+6);c.stroke();
    }
  }else if(pattern==='moss'||pattern==='carving'){
    for(let row=0;row<6;row++)for(let col=-1;col<5;col++){
      const x=col*64+(row%2)*32,y=row*42.667;
      c.fillStyle=['#f6edd5','#d5cbaf','#e4dfcc','#cecfaf'][Math.floor(rand()*4)];
      c.fillRect(x+1,y+1,62,40.5);c.strokeStyle='#85785f70';c.lineWidth=1.6;c.strokeRect(x+2,y+2,60,38);
      c.fillStyle='#fff9e1';c.fillRect(x+3,y+3,57,2);
      if(pattern==='carving'){
        c.strokeStyle='#aa967a';c.beginPath();c.moveTo(x+32,y+8);c.lineTo(x+46,y+21);c.lineTo(x+32,y+34);c.lineTo(x+18,y+21);c.closePath();c.stroke();
      }else{
        c.fillStyle='#74946d66';for(let k=0;k<8;k++)c.fillRect(x+rand()*61,y+34+rand()*6,4+rand()*7,3);
      }
    }
  }else if(pattern==='ripple'){
    c.fillStyle='#c7e6de';c.fillRect(0,0,256,256);
    for(let row=0;row<8;row++)for(let col=-1;col<5;col++){
      const x=col*64+(row%2)*32,y=row*32;
      c.strokeStyle=row%2?'#e6fff6b0':'#72b8b975';c.lineWidth=row%2?2:3;
      c.beginPath();c.moveTo(x,y+14);c.quadraticCurveTo(x+16,y+7,x+32,y+14);c.quadraticCurveTo(x+48,y+21,x+64,y+14);c.stroke();
      c.strokeStyle='#fffdf0a0';c.lineWidth=1;c.beginPath();c.moveTo(x+10,y+10);c.quadraticCurveTo(x+18,y+7,x+27,y+10);c.stroke();
    }
  }else{
    // Wide sand raking lines and warm speckling, not geometric raised obstacles.
    c.fillStyle='#f3e1bd';c.fillRect(0,0,size,size);
    for(let i=0;i<16;i++){
      const y=i*16;c.strokeStyle=i%2?'#d7bc93':'#fff5d9';c.lineWidth=1.4;
      c.beginPath();c.moveTo(0,y+8);c.bezierCurveTo(64,y+1,192,y+15,256,y+8);c.stroke();
    }
  }
  for(let i=0;i<420;i++){
    c.fillStyle=i%2?'#ffffff32':'#7e6b5740';c.fillRect(rand()*size,rand()*size,.6+rand()*1.5,.6+rand()*1.5);
  }
  texture.update(false);cache.set(pattern,texture);return texture;
}
function material(scene:Scene,source:StandardMaterial,pattern:Pattern){
  let bySource=variants.get(scene);if(!bySource)variants.set(scene,bySource=new Map());
  let byPattern=bySource.get(source);if(!byPattern)bySource.set(source,byPattern=new Map());
  let result=byPattern.get(pattern);
  if(!result){
    result=source.clone(source.name+' / destination '+pattern);
    result.diffuseTexture=paint(scene,pattern);
    result.specularColor=Color3.Black();
    if(pattern==='ripple'){
      result.diffuseColor=Color3.FromHexString('#79c7c5');
      result.emissiveColor=new Color3(.025,.055,.06);
      result.specularColor=new Color3(.06,.08,.08);
    }
    byPattern.set(pattern,result);
  }
  return result;
}
function project(mesh:Mesh,pattern:Pattern){
  const p=mesh.getVerticesData(VertexBuffer.PositionKind),n=mesh.getVerticesData(VertexBuffer.NormalKind);
  if(!p||!n||p.length!==n.length)return false;
  const uv:number[]=[],metres=pattern==='ripple'?5.2:pattern==='sand'?7.5:pattern==='woven'?2.7:3.6;
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2],nx=Math.abs(n[i]),ny=Math.abs(n[i+1]),nz=Math.abs(n[i+2]);
    if(ny>=nx&&ny>=nz)uv.push(x/metres,z/metres);
    else if(nx>=nz)uv.push(z/metres,y/metres);
    else uv.push(x/metres,y/metres);
  }
  mesh.makeGeometryUnique();mesh.setVerticesData(VertexBuffer.UVKind,uv);return true;
}
/** Whitelist only existing scenery surfaces. Sign UVs, imported models,
 * interactive rides, collision proxies and character materials are untouched. */
export function destinationPattern(id:string,name:string):Pattern|undefined{
  const n=name.toLowerCase();
  if(id==='farm'&&n==='farm freshwater pond')return 'ripple';
  if(id==='market'){
    if(/fountain (top )?water$/.test(n))return 'ripple';
    if(/shop \d+ back wall$/.test(n))return 'capiz';
    if(/striped hanging awning$|pitched roof panel$/.test(n))return 'woven';
  }
  if(id==='forest'){
    if(/enchanted nipa pavilion cream walls|arch carved plinth|carved amethyst runestone/.test(n))return 'moss';
    if(/moon cottage turquoise door|crescent doorway inset/.test(n))return 'carving';
  }
  if(id==='festival'){
    if(/stage proscenium wall|patterned dance court/.test(n))return 'carving';
    if(/layered stage theater drapery|festival-cloth drapery fold|kiosk.*roof panel/.test(n))return 'woven';
  }
  if(id==='fighting'){
    if(/arena sculpted sand platform/.test(n))return 'sand';
    if(/dojo training hut warm plaster|challenge monument sandstone plinth/.test(n))return 'carving';
    if(/family tournament embroidered hanging banner/.test(n))return 'woven';
  }
}
export function dressDestinationMaterials(scene:Scene,id:string,objects:readonly AbstractMesh[]){
  for(const o of objects){
    if(!(o instanceof Mesh)||!o.isVisible||o.thinInstanceCount||!(o.material instanceof StandardMaterial))continue;
    const pattern=destinationPattern(id,o.name);
    if(pattern&&project(o,pattern))o.material=material(scene,o.material,pattern);
  }
}
/** The existing enchanted lake top was part of a single untextured vertex
 * bake. Replace only the water surface, preserving exact original footprint,
 * level, stepping stones and swim logic. No mesh is collidable or pickable. */
export function enchantedLakeWater(parent:TransformNode,x:number,z:number){
  const scene=parent.getScene(),base=new StandardMaterial('Enchanted lake still water',scene);
  const disk=MeshBuilder.CreateCylinder('Enchanted lake painted water',{diameter:17.2,height:.2,tessellation:32},scene);
  disk.position.set(x,.292,z);disk.scaling.z=13.2/17.2;
  disk.parent=parent;disk.isPickable=false;disk.checkCollisions=false;
  project(disk,'ripple');disk.material=material(scene,base,'ripple');disk.freezeWorldMatrix();
  return disk;
}
