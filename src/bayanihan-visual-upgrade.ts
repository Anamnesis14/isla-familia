import { AbstractMesh, Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, Texture, Vector3, VertexBuffer, VertexData } from '@babylonjs/core';
import { GARDEN_PLAN, TREE_PLAN, landscapeRand, overlapsHome } from './bayanihan-landscape-layout';

/** Render-only, phone-friendly art pass. No changes to collision or land ownership.
 * Textures and a few merged grass meshes replace flat surfaces/extra draw calls. */
export function enhanceBayanihanOutdoors(scene:Scene,player:AbstractMesh) {
 const random=landscapeRand(270127);
 function paintTexture(name:string,size:number,paint:(ctx:CanvasRenderingContext2D)=>void) {
  const t=new DynamicTexture(name,{width:size,height:size},scene,true);
  const ctx=t.getContext() as CanvasRenderingContext2D;paint(ctx);t.update();t.anisotropicFilteringLevel=4;return t;
 }
 function material(name:string,tex:Texture) {
  const m=new StandardMaterial(name,scene);m.diffuseTexture=tex;m.diffuseColor=Color3.White();m.specularColor=new Color3(.035,.045,.03);return m;
 }
 // Broad color variation breaks the monotonous grass tile, but all land heights stay unchanged.
 const grassTex=paintTexture('hand painted meadow atlas',1024,ctx=>{
  ctx.fillStyle='#8cb968';ctx.fillRect(0,0,1024,1024);
  for(let i=0;i<150;i++){
   const x=random()*1024,y=random()*1024,r=35+random()*170;
   const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%3===0?'rgba(210,216,132,.38)':i%3===1?'rgba(70,142,89,.29)':'rgba(165,202,117,.48)');g.addColorStop(1,'rgba(113,170,100,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  // Nine batched brush passes preserve the layered watercolor grass texture.
  // Previously 42,000 separate ctx.stroke() calls blocked the first render.
  // Batching thousands of tiny curves per color has much less Canvas overhead.
  for(const [shade,color] of ['#c9da9a','#588f57','#aad17d'].entries()){
    for(let layer=0;layer<3;layer++){
      ctx.strokeStyle=color;ctx.globalAlpha=.16+layer*.10;
      ctx.lineWidth=.8+layer*.18;ctx.beginPath();
      for(let i=0;i<1600;i++){
        const x=random()*1024,y=random()*1024;
        ctx.moveTo(x,y);
        ctx.quadraticCurveTo(x+.8,y-1.3,x+random()*2-1,y-1-random()*2.8);
      }
      ctx.stroke();
    }
  }
  ctx.globalAlpha=1;
 });
 const meadow=material('Bayanihan painted grass v2',grassTex);
 const ground=scene.getMeshByName('island terrain');if(ground)ground.material=meadow;
 // Consistent world-scale stone blocks: no stretched cobbles on long roads.
 const pavingTex=paintTexture('warm irregular cobblestone atlas',512,ctx=>{
  ctx.fillStyle='#baa994';ctx.fillRect(0,0,512,512);
  const palette=['#d7c5a5','#e3d0b2','#ccbb9e','#c6b49a','#e5d5b9'];
  for(let row=0;row<8;row++)for(let col=-1;col<9;col++){
   const x=col*64+(row%2)*32,y=row*64,w=60,h=60;
   ctx.fillStyle='#9c8f78';ctx.beginPath();ctx.roundRect(x+2,y+4,w,h,9);ctx.fill();
   ctx.fillStyle=palette[Math.floor(random()*palette.length)];ctx.beginPath();ctx.roundRect(x+1,y+1,w,h,9);ctx.fill();
   ctx.strokeStyle='#f5e8ca';ctx.globalAlpha=.5;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+8,y+7);ctx.lineTo(x+53,y+7);ctx.stroke();ctx.globalAlpha=1;
  }
  for(let i=0;i<4000;i++){ctx.globalAlpha=.08+random()*.10;ctx.fillStyle=i%2?'#fff2d2':'#8f826d';ctx.fillRect(random()*512,random()*512,.8+random()*2,.8+random()*2);}
  ctx.globalAlpha=1;
 });
 pavingTex.wrapU=Texture.WRAP_ADDRESSMODE;pavingTex.wrapV=Texture.WRAP_ADDRESSMODE;
 const paving=material('Bayanihan warm paving v2',pavingTex);
 for(const mesh of scene.meshes){
  if(!(mesh instanceof Mesh)||!['north south road','outer road','residential sidewalk','residential lane'].includes(mesh.name))continue;
  const pos=mesh.getVerticesData(VertexBuffer.PositionKind);if(!pos)continue;
  const world=mesh.computeWorldMatrix(true);const uv:number[]=[];
  for(let i=0;i<pos.length;i+=3){const p=Vector3.TransformCoordinates(new Vector3(pos[i],pos[i+1],pos[i+2]),world);uv.push(p.x/8,p.z/8);}
  mesh.setVerticesData(VertexBuffer.UVKind,uv);mesh.material=paving;
 }
 // Non-colliding curved grass blades in existing verges only, never on home plots or routes.
 const positions:number[]=[],indices:number[]=[],colors:number[]=[];
 const shades=['#548e56','#6da957','#98c86b','#bad687'].map(hex=>Color3.FromHexString(hex));
 function tuft(x:number,z:number,h:number) {
  for(let blade=0;blade<4;blade++){
   const a=random()*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a),w=.046+random()*.05,lean=.12+random()*.19;
   const b=positions.length/3,c=shades[Math.floor(random()*shades.length)];
   positions.push(x-dz*w,.028,z+dx*w,x+dz*w,.028,z-dx*w,x+dx*lean*.5-dz*w*.7,h*.58,z+dz*lean*.5+dx*w*.7,x+dx*lean*.5+dz*w*.7,h*.58,z+dz*lean*.5-dx*w*.7,x+dx*lean,h,z+dz*lean);
   for(let i=0;i<5;i++){const f=i<2?.75:i===4?1.1:1;colors.push(Math.min(1,c.r*f),Math.min(1,c.g*f),Math.min(1,c.b*f),1);}
   indices.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4);
  }
 }
 for(const side of [-1,1])for(let z=-78;z<49;z+=.52){
  const x=side*(5.55+random()*1.15),zz=z+(random()-.5)*.28;
  if(Math.hypot(x,zz)<15||Math.abs(zz-(-58))<3||Math.abs(zz-49)<3||overlapsHome({x,z:zz,r:.6})||GARDEN_PLAN.some(b=>Math.hypot(x-b.x,zz-b.z)<b.r+.3)||TREE_PLAN.some(t=>Math.hypot(x-t.x,zz-t.z)<.8))continue;
  tuft(x,zz,.17+random()*.30);
 }
 const normals:number[]=[];VertexData.ComputeNormals(positions,indices,normals);
 const vertices=new VertexData();vertices.positions=positions;vertices.indices=indices;vertices.normals=normals;vertices.colors=colors;
 const bladeMesh=new Mesh('merged meadow verge blades',scene);vertices.applyToMesh(bladeMesh);
 const blades=new StandardMaterial('soft grass blade greens',scene);blades.diffuseColor=Color3.White();blades.specularColor=Color3.Black();blades.backFaceCulling=false;
 bladeMesh.material=blades;bladeMesh.isPickable=false;bladeMesh.checkCollisions=false;bladeMesh.freezeWorldMatrix();
 // Low-cost ocean highlights and dappled wave streaks without a reflection pass.
 const waterTex=paintTexture('painted sea ripples',512,ctx=>{
  ctx.fillStyle='#71c4cd';ctx.fillRect(0,0,512,512);
  for(let i=0;i<180;i++){const x=random()*512,y=random()*512,r=12+random()*47;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(185,239,227,.20)');g.addColorStop(1,'rgba(185,239,227,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
  for(let i=0;i<140;i++){const x=random()*512,y=random()*512,w=5+random()*21;ctx.strokeStyle='rgba(227,255,242,.43)';ctx.lineWidth=1+random();ctx.beginPath();ctx.moveTo(x-w,y);ctx.quadraticCurveTo(x,y-2,x+w,y);ctx.stroke();}
 });
 waterTex.uScale=waterTex.vScale=26;waterTex.wrapU=waterTex.wrapV=Texture.WRAP_ADDRESSMODE;
 const sea=scene.getMeshByName('turquoise surrounding sea');
 if(sea){const mat=material('turquoise hand-painted water',waterTex);mat.specularColor=new Color3(.11,.31,.32);mat.specularPower=40;sea.material=mat;}
 // Player contact shadow moves with the collider and works even on battery quality.
 const shadowTex=paintTexture('player soft contact',64,ctx=>{const g=ctx.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'rgba(33,58,34,.46)');g.addColorStop(.42,'rgba(33,58,34,.23)');g.addColorStop(1,'rgba(33,58,34,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);});
 shadowTex.hasAlpha=true;
 const shadowMat=material('player contact shadow',shadowTex);shadowMat.disableLighting=true;shadowMat.useAlphaFromDiffuseTexture=true;shadowMat.disableDepthWrite=true;
 const shadow=MeshBuilder.CreateGround('player moving soft shadow',{width:1.65,height:1.28},scene);shadow.material=shadowMat;shadow.isPickable=false;shadow.checkCollisions=false;
 scene.metadata={...scene.metadata,outdoorGraphics:'v2-textured-nature',grassBladeCount:indices.length/9};
 let time=0;
 return {update(dt:number){time=(time+dt)%200;waterTex.uOffset=time*.004;waterTex.vOffset=time*.002;shadow.position.set(player.position.x,.18,player.position.z);}};
}
