import { Color3, Mesh, Scene, StandardMaterial, TransformNode, VertexData } from '@babylonjs/core';
import { ISLANDS } from './outer-islands';

/**
 * Isla Familia art direction: original lightweight authored ornament.
 * One tiny collection of batched, colored meshes per village.
 * These are purely decorative: no pickable/colliding geometry, quests or homes.
 * Outer-village batches are invisible until their respective scene is nearby.
 */
type Batch = { positions:number[]; indices:number[]; colors:number[] };
type Palette = { leaf:string; light:string; flower:string; accent:string; neutral:string };
type VillageArt = {
  id:string; x:number; z:number; radius:number; palette:Palette;
  motifs:'home'|'farm'|'fishing'|'market'|'forest'|'festival'|'fighting';
};
const ART:readonly VillageArt[] = [
  {id:'bayanihan',x:0,z:0,radius:0,motifs:'home',
   palette:{leaf:'#528f68',light:'#a9ce83',flower:'#f2b1bb',accent:'#e8bb75',neutral:'#f5e5c4'}},
  {id:'farm',x:0,z:205,radius:0,motifs:'farm',
   palette:{leaf:'#629b57',light:'#bbd67b',flower:'#f5d68c',accent:'#c58a4f',neutral:'#f5deb4'}},
  {id:'fishing',x:176,z:115,radius:0,motifs:'fishing',
   palette:{leaf:'#4f9c88',light:'#99d8af',flower:'#d1e9df',accent:'#75baca',neutral:'#f5e6ca'}},
  {id:'market',x:176,z:-115,radius:0,motifs:'market',
   palette:{leaf:'#648f64',light:'#b5c87a',flower:'#f29c8a',accent:'#e2b45f',neutral:'#ffe8ba'}},
  {id:'forest',x:100,z:-205,radius:0,motifs:'forest',
   palette:{leaf:'#397a69',light:'#75b59d',flower:'#d6b5ec',accent:'#a6d9d2',neutral:'#ede0ec'}},
  {id:'festival',x:-176,z:-115,radius:0,motifs:'festival',
   palette:{leaf:'#5b946e',light:'#bdcd87',flower:'#ef9daf',accent:'#f2c779',neutral:'#f6e7cd'}},
  {id:'fighting',x:-176,z:115,radius:0,motifs:'fighting',
   palette:{leaf:'#668f65',light:'#c0b47b',flower:'#d8b2a0',accent:'#c88057',neutral:'#e9d5b5'}}
];

function hex(hexValue:string):Color3{return Color3.FromHexString(hexValue);}
function batch():Batch{return {positions:[],indices:[],colors:[]};}
function tri(batch:Batch,a:readonly number[],b:readonly number[],c:readonly number[],color:Color3){
  const n=batch.positions.length/3;
  batch.positions.push(...a,...b,...c);
  batch.indices.push(n,n+1,n+2);
  for(let i=0;i<3;i++) batch.colors.push(color.r,color.g,color.b,1);
}
function quad(batch:Batch,a:readonly number[],b:readonly number[],c:readonly number[],d:readonly number[],color:Color3){
  tri(batch,a,b,c,color);tri(batch,b,d,c,color);
}
function plant(leaves:Batch,flowers:Batch,x:number,z:number,size:number,seed:number,colors:Palette){
  const green=hex(seed%3===0?colors.light:colors.leaf);
  const petal=hex(seed%4===0?colors.accent:colors.flower);
  const h=.36+size*.45;
  for(let i=0;i<5;i++){
    const angle=i*Math.PI*2/5+seed*.23;
    const dx=Math.cos(angle),dz=Math.sin(angle);
    tri(leaves,[x-.07*dz,.11,z+.07*dx],[x+.07*dz,.11,z-.07*dx],
      [x+dx*.31*size,h*.66,z+dz*.31*size],green);
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,b=a+Math.PI/3,r=.19*size;
    tri(flowers,[x,h,z],[x+Math.cos(a)*r,h+.06,z+Math.sin(a)*r],
      [x+Math.cos(b)*r,h+.07,z+Math.sin(b)*r],petal);
  }
}
function flag(b:Batch,x:number,y:number,z:number,w:number,h:number,color:Color3){
  quad(b,[x-w/2,y,z],[x+w/2,y,z],[x-w/2,y-h,z],[x+w/2,y-h,z],color);
  tri(b,[x-w/2,y-h,z],[x+w/2,y-h,z],[x,y-h-.35,z],color);
}
function pebble(b:Batch,x:number,z:number,angle:number,r:number,color:Color3){
  const dx=Math.cos(angle),dz=Math.sin(angle);
  const nx=-dz,nz=dx;
  quad(b,[x+dx*r,yGround,z+dz*r],[x+nx*r*.47,yGround,z+nz*r*.47],
    [x-nx*r*.47,yGround,z-nz*r*.47],[x-dx*r,yGround,z-dz*r],color);
}
const yGround=.171;

export function createVillageArtDirection(scene:Scene):{update:(x:number,z:number)=>void}{
  const groups:{id:string;node:TransformNode;x:number;z:number}[]=[];
  for(const site of ART){
    // Existing cullable village details handle major buildings. These compact
    // motifs reinforce the distinct theme without adding colliders to roads.
    const root=new TransformNode('Isla Familia '+site.id+' art direction',scene);
    root.position.set(site.x,0,site.z);
    const leaves=batch(),petals=batch(),stone=batch(),fabric=batch();
    const p=site.palette;
    const muted=hex(p.neutral),accent=hex(p.accent);
    const seeds=site.motifs==='home'?48:56;
    for(let i=0;i<seeds;i++){
      const side=i%2?-1:1;
      const row=Math.floor(i/2);
      // Keep a 12m clear north/south boulevard and every island's central
      // gathering plaza. Details sit on ornamental garden strips.
      const x=side*(site.motifs==='home'?11.6:15.5)+(row%3-1)*.5;
      const z=(row%14-6.5)*2.55;
      if(site.motifs==='home'&&Math.abs(z)<16)continue;
      if(site.motifs!=='home'&&Math.abs(z)<8)continue;
      plant(leaves,petals,x,z,.74+(i%5)*.075,i,p);
      // A small broken-stone garden edge: deliberately outside public roads.
      if(i%3===0)pebble(stone,x+side*1.1,z,(i%9)*.35,.48,muted);
    }
    if(site.motifs==='fishing'){
      // A ring of shell shapes reinforces the harbour without fake buildings.
      for(let i=0;i<14;i++){
        const a=i*Math.PI*2/14,x=26*Math.cos(a),z=24*Math.sin(a);
        if(Math.abs(x)<10)continue;
        for(let j=0;j<5;j++)tri(fabric,
          [x, .19, z],[x+Math.cos(a+j*.22)*(.48+j*.07),.24,z+Math.sin(a+j*.22)*(.48+j*.07)],
          [x+Math.cos(a+(j+1)*.22)*(.48+j*.07),.24,z+Math.sin(a+(j+1)*.22)*(.48+j*.07)],accent);
      }
    }else if(site.motifs==='market'||site.motifs==='festival'){
      // Festive bunting hangs above verge-only display corners, not across
      // the main jeepney and bridge approach.
      for(const side of [-1,1])for(let j=0;j<9;j++){
        const x=side*(18+j*.8),z=-21+(j%3)*.2;
        flag(fabric,x,4.5,z,.72,.64,hex(j%3===0?p.flower:j%3===1?p.accent:p.neutral));
      }
    }else if(site.motifs==='forest'){
      // Low glimmering petals around the grove; no lights or particles.
      for(let i=0;i<22;i++){
        const a=i*2.39996,r=22+(i%4)*1.5,x=Math.cos(a)*r,z=Math.sin(a)*r;
        if(Math.abs(x)<9)continue;
        pebble(fabric,x,z,a,.52,hex(i%2?p.flower:p.accent));
      }
    }else if(site.motifs==='fighting'){
      // Clay-and-ivory geometric motifs border the spectator garden.
      for(let i=0;i<18;i++){
        const a=i*Math.PI*2/18,x=25*Math.cos(a),z=23*Math.sin(a);
        if(Math.abs(x)<10)continue;
        pebble(stone,x,z,a,.75,hex(i%2?p.accent:p.neutral));
      }
    }else if(site.motifs==='farm'){
      // Gold meadow seed-heads beside the fields.
      for(let i=0;i<24;i++){
        const x=(i%2?-1:1)*(24+(i%3)*1.1),z=-24+Math.floor(i/2)*4.1;
        plant(leaves,petals,x,z,.9,i+22,p);
      }
    }
    // Two-sided material retains visibility when the camera rotates.
    for(const [kind,data] of [['leaf',leaves],['flower',petals],['stone',stone],['fabric',fabric]] as const){
      if(!data.indices.length)continue;
      const normals:number[]=[];VertexData.ComputeNormals(data.positions,data.indices,normals);
      const geometry=new VertexData();
      geometry.positions=data.positions;geometry.indices=data.indices;
      geometry.normals=normals;geometry.colors=data.colors;
      const mesh=new Mesh('Isla '+site.id+' painterly '+kind+' batch',scene);
      geometry.applyToMesh(mesh);mesh.parent=root;
      const m=new StandardMaterial(site.id+' '+kind+' matte',scene);
      m.diffuseColor=Color3.White();m.specularColor=Color3.Black();
      m.backFaceCulling=false;mesh.material=m;
      mesh.isPickable=false;mesh.checkCollisions=false;
    }
    if(site.id!=='bayanihan')root.setEnabled(false);
    groups.push({id:site.id,node:root,x:site.x,z:site.z});
  }
  return {update(x:number,z:number){
    for(const g of groups){
      if(g.id==='bayanihan')continue;
      const visible=Math.hypot(x-g.x,z-g.z)<155;
      if(g.node.isEnabled()!==visible)g.node.setEnabled(visible);
    }
  }};
}
