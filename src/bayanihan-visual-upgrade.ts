import { AbstractMesh, Color3, Mesh, Scene, ShaderMaterial, Vector4, VertexData } from '@babylonjs/core';
import { CHURCH } from './bayanihan-church-state';
import { dressBayanihanGardens } from './island-gardens';
import { dressHomeGround, lagoon } from './island-surfaces';
import { GARDEN_PLAN, TREE_PLAN, landscapeRand, overlapsHome } from './bayanihan-landscape-layout';

/** Render-only, phone-friendly art pass. No changes to collision or land ownership.
 * Textures and a few merged grass meshes replace flat surfaces/extra draw calls. */
export function enhanceBayanihanOutdoors(scene:Scene,player:AbstractMesh) {
 const random=landscapeRand(270127);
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
  if(zz<CHURCH.front+.4 && zz>CHURCH.back-.4 && Math.abs(x-CHURCH.x)<CHURCH.halfWidth+.4)continue;
  if(Math.hypot(x,zz)<15||Math.abs(zz-(-58))<3||Math.abs(zz-49)<3||overlapsHome({x,z:zz,r:.6})||GARDEN_PLAN.some(b=>Math.hypot(x-b.x,zz-b.z)<b.r+.3)||TREE_PLAN.some(t=>Math.hypot(x-t.x,zz-t.z)<.8))continue;
  if(Math.abs(Math.hypot(x,zz)-48)<3.55)continue;
  tuft(x,zz,.17+random()*.30);
 }
 const normals:number[]=[];VertexData.ComputeNormals(positions,indices,normals);
 const vertices=new VertexData();vertices.positions=positions;vertices.indices=indices;vertices.normals=normals;vertices.colors=colors;
 const bladeMesh=new Mesh('merged meadow verge blades',scene);vertices.applyToMesh(bladeMesh);
 // Anchor roots, bend tips in gusts and part the verge around a passing explorer.
 const blades=new ShaderMaterial('soft grass blade greens',scene,{
   vertexSource:`
    precision highp float;
    attribute vec3 position;
    attribute vec4 color;
    uniform mat4 worldViewProjection;
    uniform vec4 breeze;
    varying vec3 tint;
    void main() {
      vec3 p=position;
      float height=smoothstep(.028,.4,p.y);
      float wave=sin(p.z*1.7+breeze.x*2.7)+.47*sin(p.x*3.2+p.z+.83*breeze.x);
      vec2 offset=p.xz-breeze.yz;
      float nearFoot=1.-smoothstep(.04,1.12,dot(offset,offset));
      p.xz+=height*(vec2(.08,.03)*wave+.5*offset*nearFoot);
      p.y*=1.-.51*nearFoot;
      tint=color.rgb*(.76+.24*height+.04*wave)*breeze.w;
      gl_Position=worldViewProjection*vec4(p,1.);
    }`,
   fragmentSource:`
    precision mediump float;
    varying vec3 tint;
    void main(){gl_FragColor=vec4(tint,1.);}`
 },{attributes:['position','color'],uniforms:['worldViewProjection','breeze']});
 blades.backFaceCulling=false;
 const breeze=new Vector4(0,0,0,1);
 blades.setVector4('breeze',breeze);
 bladeMesh.material=blades;bladeMesh.isPickable=false;bladeMesh.checkCollisions=false;bladeMesh.freezeWorldMatrix();
 dressHomeGround(scene);
 const gardens=dressBayanihanGardens(scene);
 const waterTex=lagoon(scene);
 scene.metadata={...scene.metadata,outdoorGraphics:'v2-textured-nature',grassBladeCount:indices.length/9};
 let time=0;
 let visible=true;
 return {update(dt:number){
   const nearby=Math.hypot(player.position.x,player.position.z)<(visible?165:148);
   if(visible!==nearby){visible=nearby;for(const garden of gardens)garden.setEnabled(nearby);}
   time+=dt;
   waterTex.uOffset=time*.004;
   waterTex.vOffset=time*.002;
   breeze.set(time,player.position.x,player.position.z,Math.min(1,.41+.59*(scene.lights[0]?.intensity??1)));
 }};
}
