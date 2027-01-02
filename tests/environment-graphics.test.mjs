import test from 'node:test';
import assert from 'node:assert/strict';
import { NullEngine, Scene, StandardMaterial, Color3, VertexBuffer } from '@babylonjs/core';
import { waterline, paintShoreFoam } from '../src/coastal-foam.ts';
import { buildOrganicIsland, villageCoastRadius } from '../src/organic-islands.ts';
import { SEA_LEVEL } from '../src/fishing-harbor.ts';

test('waterline is found between the actual visible shore rings',()=>{
 const rings=[0,-2].map((y,r)=>Array.from({length:64},(_,i)=>({
  x:Math.sin(i*Math.PI/32)*(40+4*r),z:Math.cos(i*Math.PI/32)*(40+4*r),y
 })));
 const points=waterline(rings,-1.55);
 assert.equal(points.length,64);
 for(const p of points)assert.ok(Math.abs(Math.hypot(p.x,p.z)-43.1)<1e-8);
});
test('target coasts preserve the walkable plateau and share a noninteractive surf paint',()=>{
 const engine=new NullEngine(),scene=new Scene(engine);
 try{
  const grass=new StandardMaterial('grass',scene),sand=new StandardMaterial('sand',scene);
  grass.diffuseColor=Color3.Green();sand.diffuseColor=Color3.White();
  for(const opt of [{name:'Farm Island',x:0,z:205,phase:.62},{name:'fishing painted',x:176,z:115,phase:1.47}]){
   buildOrganicIsland(scene,{...opt,grass,sand});
   const coast=scene.getMeshByName(opt.name+' sandy coast');
   const plateau=scene.getMeshByName(opt.name+' grass plateau');
   const foam=scene.getMeshByName(opt.name+' broken shoreline foam');
   assert.ok(coast&&plateau&&foam);
   // All 64 walk ring vertices remain at the original 48m navigation boundary.
   const p=plateau.getVerticesData(VertexBuffer.PositionKind);
   for(let i=0;i<64;i++){
    const j=(1+3*64+i)*3;
    assert.ok(Math.abs(Math.hypot(p[j]-opt.x,p[j+2]-opt.z)-48)<.0001);
    assert.ok(Math.abs(p[j+1]-.095)<.0001);
   }
   const pos=foam.getVerticesData(VertexBuffer.PositionKind);
   assert.ok(foam.getTotalVertices()>0&&foam.getTotalVertices()<1200);
   assert.ok(foam.hasVertexAlpha&&!foam.checkCollisions&&!foam.isPickable);
   for(let i=0;i<pos.length;i+=3){
    assert.ok(pos[i+1]>SEA_LEVEL&&pos[i+1]<SEA_LEVEL+.05);
    const radius=Math.hypot(pos[i]-opt.x,pos[i+2]-opt.z);
    assert.ok(radius>55);
   }
  }
  assert.equal(scene.materials.filter(m=>m.name==='Original coastal surf paint').length,1);
 }finally{engine.dispose();}
});
