import { Color3, Mesh, Scene, StandardMaterial, TransformNode, VertexData } from '@babylonjs/core';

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
/** Curved botanical rosettes, built as color-batched geometry rather than
 * flat X-shaped placeholder grass. Each leaf has a raised midrib and shoulder.
 */
function plant(leaves:Batch,flowers:Batch,x:number,z:number,size:number,seed:number,colors:Palette){
  const green=hex(seed%3===0?colors.light:colors.leaf);
  const second=hex(seed%3===0?colors.leaf:colors.light);
  const petal=hex(seed%4===0?colors.accent:colors.flower);
  const h=.39+size*.47;
  for(let i=0;i<7;i++){
    const angle=i*Math.PI*2/7+seed*.23;
    const dx=Math.cos(angle),dz=Math.sin(angle),px=-dz,pz=dx;
    const tip:[number,number,number]=[x+dx*.48*size,.18+size*.32,z+dz*.48*size];
    const shoulder:[number,number,number]=[x+dx*.24*size,.25+size*.27,z+dz*.24*size];
    const width=.13*size;
    tri(leaves,[x,.15,z],[shoulder[0]+px*width,shoulder[1]-.07,shoulder[2]+pz*width],shoulder,green);
    tri(leaves,[x,.15,z],shoulder,[shoulder[0]-px*width,shoulder[1]-.07,shoulder[2]-pz*width],second);
    tri(leaves,[shoulder[0]+px*width,shoulder[1]-.07,shoulder[2]+pz*width],tip,shoulder,second);
    tri(leaves,[shoulder[0]-px*width,shoulder[1]-.07,shoulder[2]-pz*width],shoulder,tip,green);
  }
  // Link the bloom to the leaf rosette from both viewing directions.
  quad(leaves,[x-.026,.1,z],[x+.026,.1,z],[x-.026,h+.06,z],[x+.026,h+.06,z],green);
  quad(leaves,[x,.1,z-.026],[x,.1,z+.026],[x,h+.06,z-.026],[x,h+.06,z+.026],green);
  // Cup-shaped flower petals turn towards the light from any camera angle.
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7,dx=Math.cos(a),dz=Math.sin(a),px=-dz,pz=dx;
    const r=.26*size;
    const inner:[number,number,number]=[x+dx*.07,h+.01,z+dz*.07];
    const peak:[number,number,number]=[x+dx*r*.64,h+.16,z+dz*r*.64];
    tri(flowers,inner,[peak[0]+px*r*.27,peak[1]-.07,peak[2]+pz*r*.27],peak,petal);
    tri(flowers,inner,peak,[peak[0]-px*r*.27,peak[1]-.07,peak[2]-pz*r*.27],petal);
  }
  // A visible golden heart, not a flat billboard.
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,b=(i+1)*Math.PI/3;
    tri(flowers,[x,h+.11,z],[x+Math.cos(a)*.065,h+.035,z+Math.sin(a)*.065],
      [x+Math.cos(b)*.065,h+.035,z+Math.sin(b)*.065],hex(colors.accent));
  }
}

/** Tiny original 3D ornament primitives: authored directly into four batches.
 * No extra draw calls, no texture downloads, no physics obstacles.
 */
function smallBox(b:Batch,x:number,y:number,z:number,w:number,h:number,d:number,c:Color3){
  const xl=x-w/2,xr=x+w/2,yd=y,yu=y+h,zf=z-d/2,zb=z+d/2;
  quad(b,[xl,yd,zf],[xr,yd,zf],[xl,yu,zf],[xr,yu,zf],c);
  quad(b,[xr,yd,zb],[xl,yd,zb],[xr,yu,zb],[xl,yu,zb],c);
  quad(b,[xl,yd,zb],[xl,yd,zf],[xl,yu,zb],[xl,yu,zf],c);
  quad(b,[xr,yd,zf],[xr,yd,zb],[xr,yu,zf],[xr,yu,zb],c);
  quad(b,[xl,yu,zf],[xr,yu,zf],[xl,yu,zb],[xr,yu,zb],c);
}
function rounded(b:Batch,x:number,y:number,z:number,rx:number,ry:number,rz:number,c:Color3){
  const segments=8,bands=4;
  for(let j=0;j<bands;j++)for(let k=0;k<segments;k++){
    const ring=(i:number,n:number)=>{
      const lat=-Math.PI/2+Math.PI*i/bands,lon=Math.PI*2*n/segments;
      return [x+Math.cos(lat)*Math.cos(lon)*rx,
        y+Math.sin(lat)*ry,
        z+Math.cos(lat)*Math.sin(lon)*rz] as const;
    };
    const a=ring(j,k),b0=ring(j,k+1),c0=ring(j+1,k),d=ring(j+1,k+1);
    tri(b,a,b0,c0,c);tri(b,b0,d,c0,c);
  }
}
function cone(b:Batch,x:number,y:number,z:number,r:number,h:number,c:Color3){
  for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9,d=(i+1)*Math.PI*2/9;
    tri(b,[x+Math.cos(a)*r,y,z+Math.sin(a)*r],
      [x+Math.cos(d)*r,y,z+Math.sin(d)*r],[x,y+h,z],c);
  }
}
function themedOrnament(kind:VillageArt['motifs'],x:number,z:number,seed:number,
  palette:Palette,leaves:Batch,petals:Batch,stone:Batch,fabric:Batch){
  const cream=hex(palette.neutral),accent=hex(palette.accent),green=hex(palette.light),
    flower=hex(palette.flower);
  if(kind==='home'){
    // Carved garden lantern and flower urn, beside rather than on a house lot.
    smallBox(stone,x,.14,z,.38,.77,.38,cream);
    rounded(fabric,x,1.11,z,.28,.32,.28,accent);
    cone(stone,x,1.39,z,.37,.25,cream);
    rounded(petals,x+.65,.31,z+.12,.28,.23,.27,flower);
  }else if(kind==='farm'){
    // Wind-swept ripe rice sheaves with sculpted grain heads.
    for(let j=0;j<5;j++){
      const a=(j-2)*.32,xx=x+Math.sin(a)*.4,zz=z+Math.cos(a)*.2;
      smallBox(leaves,xx,.13,zz,.06,.92+(j%2)*.25,.06,green);
      rounded(petals,xx+Math.sin(a)*.18,1.05+(j%2)*.25,zz,.13,.33,.13,accent);
    }
  }else if(kind==='fishing'){
    // Iridescent fan shell and a pearl: no fake dock collision.
    for(let j=0;j<7;j++){
      const a=-.9+j*.3;
      tri(stone,[x,.18,z],[x+Math.sin(a)*.8,.19,z+.38],
        [x+Math.sin(a)*.6,.52,z+.14],j%2?cream:accent);
    }
    rounded(petals,x,.3,z,.20,.19,.19,cream);
  }else if(kind==='market'){
    // Woven produce basket, with individual bright tropical fruits.
    smallBox(stone,x,.16,z,.95,.5,.78,accent);
    for(let j=0;j<3;j++)rounded(petals,x+(j-1)*.28,.77,z+(j%2)*.15,
      .22,.23,.22,j%2?flower:green);
    smallBox(fabric,x,.34,z-.41,1.05,.08,.08,cream);
  }else if(kind==='forest'){
    // Enchanted mushrooms with rounded, sculpted pastel caps.
    for(const [dx,scale] of [[-.32,.72],[.33,1]] as const){
      smallBox(stone,x+dx,.15,z,.15,.57*scale,.15,cream);
      rounded(petals,x+dx,.72*scale+.14,z,.44*scale,.24*scale,.44*scale,flower);
      rounded(fabric,x+dx,.74*scale+.21,z-.27*scale,.08,.08,.05,accent);
    }
  }else if(kind==='festival'){
    // Ground-anchored miniature fiesta lantern with silk tassels.
    smallBox(stone,x,.14,z,.14,2.0,.14,cream);
    rounded(fabric,x,2.19,z,.38,.5,.38,flower);
    cone(fabric,x,1.63,z,.25,.27,accent);
    smallBox(petals,x,1.44,z,.045,.29,.045,accent);
  }else{
    // Training-village heraldic banner and stone dedication marker.
    smallBox(stone,x,.14,z,.43,.78,.43,cream);
    smallBox(stone,x,.92,z,.13,1.35,.13,accent);
    quad(fabric,[x,2.26,z],[x+.8,2.1,z],[x,1.4,z],[x+.68,1.54,z],flower);
    tri(fabric,[x,1.4,z],[x+.68,1.54,z],[x+.24,1.13,z],accent);
  }
  // Seed determines a tiny color variation without randomness or extra meshes.
  if(seed%3===0)rounded(leaves,x-.55,.17,z-.45,.22,.14,.22,green);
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
    // Decorative strips were authored on the north/south grid, while
    // the outer village boulevards head diagonally back to Bayanihan.
    const len=Math.hypot(site.x,site.z);
    const road=(x:number,z:number)=>{
      if(!len)return false;
      const along=(x*site.x+z*site.z)/len,across=(x*site.z-z*site.x)/len;
      if(Math.abs(across)<5.75)return true;
      if(site.id==='market')return Math.abs(Math.hypot(x,z)-22)<3.45;
      if(site.id==='farm')return Math.abs(z)<4.6;
      if(site.id==='fishing'&&(Math.abs(90*x+176*z)/Math.hypot(90,176)<5||
        (x>0&&Math.abs(z-23)<3.3)))return true;
      return Math.abs(along-7)<3.45;
    };
    const seeds=site.motifs==='home'?48:56;
    for(let i=0;i<seeds;i++){
      const side=i%2?-1:1;
      const row=Math.floor(i/2);
      // Keep a 12m clear north/south boulevard and every island's central
      // gathering plaza. Details sit on ornamental garden strips.
      const x=side*(site.motifs==='home'?11.6:15.5)+(row%3-1)*.5;
      const z=(row%14-6.5)*2.55;
      if(site.motifs==='home'&&Math.abs(z)<16)continue;
      if(site.motifs!=='home'&&(Math.abs(z)<8||road(x,z)))continue;
      plant(leaves,petals,x,z,.74+(i%5)*.075,i,p);
      // Distinct sculpted vernacular accents tucked into the existing garden
      // strips, never across the village boulevard or the central fountain.
      if(i%13===0)themedOrnament(site.motifs,x+side*.95,z,i,p,leaves,petals,stone,fabric);
      // A small broken-stone garden edge: deliberately outside public roads.
      if(i%3===0)pebble(stone,x+side*1.1,z,(i%9)*.35,.48,muted);
    }
    if(site.motifs==='fishing'){
      // A ring of shell shapes reinforces the harbour without fake buildings.
      for(let i=0;i<14;i++){
        const a=i*Math.PI*2/14,x=26*Math.cos(a),z=24*Math.sin(a);
        if(Math.abs(x)<10||road(x,z))continue;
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
        if(Math.abs(x)<9||road(x,z))continue;
        pebble(fabric,x,z,a,.52,hex(i%2?p.flower:p.accent));
      }
    }else if(site.motifs==='fighting'){
      // Clay-and-ivory geometric motifs border the spectator garden.
      for(let i=0;i<18;i++){
        const a=i*Math.PI*2/18,x=25*Math.cos(a),z=23*Math.sin(a);
        if(Math.abs(x)<10||road(x,z))continue;
        pebble(stone,x,z,a,.75,hex(i%2?p.accent:p.neutral));
      }
    }else if(site.motifs==='farm'){
      // Gold meadow seed-heads beside the fields.
      for(let i=0;i<24;i++){
        const x=(i%2?-1:1)*(24+(i%3)*1.1),z=-24+Math.floor(i/2)*4.1;
        if(!road(x,z)&&z<13)plant(leaves,petals,x,z,.9,i+22,p);
      }
    }
    // Hand-placed, low botanical accents in existing public verges. Keep
    // the farm grid, all plot beds, bridge approaches and dock routes clear.
    if(site.motifs==='farm'){
      // Calamus-like reeds in a broken ring outside the freshwater pond.
      // The known pond is centered at (33,176), 6.5m radius.
      for(let i=0;i<17;i++){
        const a=2.39996*i,x=33+Math.cos(a)*7.0,z=-29+Math.sin(a)*7.0;
        if(road(x,z)||Math.hypot(x,z)>46)continue;
        for(let j=0;j<4;j++){
          const angle=a+j*1.57,dx=Math.cos(angle),dz=Math.sin(angle),h=.65+(i+j)%4*.17;
          const tip=[x+dx*.4,h,z+dz*.4];
          tri(leaves,[x-dz*.08,.12,z+dx*.08],[x+dz*.08,.12,z-dx*.08],tip,hex(j%2?p.leaf:p.light));
          if(j===0)rounded(petals,tip[0],h+.03,tip[2],.07,.22,.07,accent);
        }
      }
    }else if(site.motifs==='fishing'){
      // Pandan and shell clusters along the existing ornamental coastal strip.
      for(let i=0;i<12;i++){
        const a=(i+1)*.41,x=39*Math.cos(a),z=39*Math.sin(a);
        if(road(x,z)||Math.abs(x)<15||Math.abs(z-23)<4)continue;
        for(let j=0;j<3;j++)plant(leaves,petals,x+(j-1)*.55,z+(j%2)*.42,.7+j*.13,i*3+j,p);
        pebble(stone,x+.15,z+.85,a,.42,muted);
      }
    }else if(site.motifs==='home'){
      // Fill in the already-landscaped avenue strips beside the plaza only.
      for(const side of [-1,1])for(let i=0;i<7;i++){
        const z=18+i*1.38,x=side*(11.8+.42*Math.sin(i*1.3));
        plant(leaves,petals,x,z,.64+(i%3)*.12,i+9,p);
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
