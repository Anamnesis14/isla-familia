import { roundedPath } from './paint-path';
import { Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, Texture, Vector3, VertexBuffer, VertexData } from '@babylonjs/core';
import { installTexturedNature, type NatureFallback } from './bayanihan-nature';
import { TREE_PLAN, GARDEN_PLAN, BENCH_PLAN, landscapeRand, overlapsHome } from './bayanihan-landscape-layout';

type Shape = [number,number,number];
/** Original painted miniature-garden geometry, merged into small material batches. */
export function createBayanihanLandscape(scene:Scene):{update:(dt:number)=>void} {
  const rng=landscapeRand(2027);
  const colors:Record<string,string>={bark:'#8b6244',darkBark:'#6a4939',leaf:'#559b68',lightLeaf:'#82bc72',goldLeaf:'#a8ca74',deepLeaf:'#428760',pink:'#ed9d9f',pinkDeep:'#d96e8c',cream:'#fff0c6',yellow:'#f9c865',purple:'#ae91cc',petal:'#ffe4bf',soil:'#9b7654',hedge:'#6eaa6c',rim:'#ceb994',paving:'#ead9b1',plazaTiles:'#ead9b1',gravel:'#d4bf98',wood:'#aa754b',teal:'#538d8e',stone:'#e1d8bd',stoneShade:'#bcb5a4',water:'#6accd4',foam:'#e4ffff',fruit:'#f5be58',grass:'#7caf68'};
  const mats=new Map<string,StandardMaterial>();
  const batches=new Map<StandardMaterial,Mesh[]>();
  const natureFallbacks:NatureFallback[]=[];
  let activeFallback:Mesh[]|null=null;
  function mat(key:string) {
    let m=mats.get(key);if(!m){m=new StandardMaterial('garden '+key,scene);m.diffuseColor=Color3.FromHexString(colors[key]);m.specularColor=key==='water'?new Color3(.5,.76,.8):new Color3(.07,.07,.05);m.specularPower=key==='water'?64:20;mats.set(key,m);}return m;
  }
  function batch(mesh:Mesh,key:string) {
    mesh.material=mat(key);mesh.isPickable=false;mesh.checkCollisions=false;
    if(activeFallback){activeFallback.push(mesh);return mesh;}
    const list=batches.get(mat(key))??[];list.push(mesh);batches.set(mat(key),list);return mesh;
  }
  function ball(key:string,p:Shape,s:Shape,turn=0) {
    const m=MeshBuilder.CreateIcoSphere('rounded sculpted foliage',{radius:1,subdivisions:Math.max(...s)<.7?1:2,flat:false},scene);
    m.position.set(...p);m.scaling.set(...s);m.rotation.y=turn;return batch(m,key);
  }
  function block(key:string,p:Shape,s:Shape,angle=0) {
    const m=MeshBuilder.CreateBox('garden crafted detail',{width:s[0],height:s[1],depth:s[2]},scene);m.position.set(...p);m.rotation.y=angle;return batch(m,key);
  }
  function tube(key:string,points:Vector3[],radius:number) {return batch(MeshBuilder.CreateTube('garden sculpted branch',{path:points,radius,tessellation:7,cap:Mesh.CAP_ALL},scene),key);}
  function lathe(key:string,name:string,profile:readonly [number,number][]) {
    return batch(MeshBuilder.CreateLathe(name,{shape:profile.map(([r,y])=>new Vector3(r,y,0)),tessellation:48,sideOrientation:Mesh.DOUBLESIDE},scene),key);
  }
  // Give long rings a smooth outline without using the same high segment
  // count on the tiny cross section. Keep the original radius and thickness.
  function fineRing(name:string,r:number,width:number,tessellation:number){
    const shape=Array.from({length:7},(_,j)=>{
      const a=Math.PI*j/3;
      return new Vector3(r+Math.cos(a)*width*.5,Math.sin(a)*width*.5,0);
    });
    return MeshBuilder.CreateLathe(name,{shape,tessellation,closed:false},scene);
  }
  const shadowTex=new DynamicTexture('garden feathered tree shade',{width:64,height:64},scene,false);
  const ctx=shadowTex.getContext() as CanvasRenderingContext2D;const shade=ctx.createRadialGradient(32,32,1,32,32,31);
  shade.addColorStop(0,'rgba(36,63,39,.42)');shade.addColorStop(.55,'rgba(36,63,39,.23)');shade.addColorStop(1,'rgba(36,63,39,0)');ctx.fillStyle=shade;ctx.fillRect(0,0,64,64);shadowTex.hasAlpha=true;shadowTex.update();
  const shadowMaterial=new StandardMaterial('soft garden shadows',scene);shadowMaterial.diffuseTexture=shadowTex;shadowMaterial.useAlphaFromDiffuseTexture=true;shadowMaterial.disableLighting=true;shadowMaterial.emissiveColor=new Color3(.32,.4,.26);shadowMaterial.disableDepthWrite=true;
  const shades:Mesh[]=[];
  function shadow(x:number,z:number,r:number) {
    const g=MeshBuilder.CreateGround('soft shade',{width:r*2,height:r*2},scene);g.position.set(x,.155,z);g.material=shadowMaterial;g.isPickable=false;shades.push(g);
  }
  function trunkCollider(x:number,z:number,r:number,h:number) {
    const m=MeshBuilder.CreateCylinder('landscape tree collision',{diameter:r*2,height:h,tessellation:8},scene);m.position.set(x,h/2,z);m.isVisible=false;m.isPickable=false;m.checkCollisions=true;
  }
  // Sculpted tapered trunks, branching crowns, mango highlights and pink flowering trees.
  for(const tree of TREE_PLAN) {
    activeFallback=null;
    if(overlapsHome(tree))continue;
    if(tree.kind==='mango'){activeFallback=[];natureFallbacks.push({tree,visuals:activeFallback});}
    const {x,z,scale:s,kind}=tree;const lean=(rng()-.5)*.7;shadow(x,z,3.5*s);
    if(kind==='palm') {
      const h=6.3*s;const curve=[new Vector3(x,.03,z),new Vector3(x+lean*.4,h*.36,z),new Vector3(x+lean,h*.78,z),new Vector3(x+lean*1.5,h,z)];
      tube('bark',curve,.25*s);trunkCollider(x,z,.36*s,h*.76);
      for(let k=1;k<9;k++){const y=h*k/9;const r=.27*s;const ring=fineRing('palm bark growth ring',r,.045*s,12);ring.position.set(x+lean*y/h*1.3,y,z);batch(ring,'darkBark');}
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+rng()*.18,len=(2.65+rng()*.45)*s,positions:number[]=[],indices:number[]=[],uvs:number[]=[];
        for(let j=0;j<=10;j++) {const t=j/10, w=Math.sin(Math.PI*t)*.54*s;const xx=x+lean*1.5+Math.cos(a)*len*t,zz=z+Math.sin(a)*len*t,yy=h+Math.sin(t*Math.PI)*.85*s-t*t*.95*s;
          for(const side of [-1,0,1]){positions.push(xx-Math.sin(a)*w*side,yy-Math.abs(side)*.13*s,zz+Math.cos(a)*w*side);uvs.push((side+1)/2,t);}
        }
        for(let j=0;j<10;j++)for(let k=0;k<2;k++){const p=j*3+k;indices.push(p,p+1,p+3,p+1,p+4,p+3);}
        const normals:number[]=[];VertexData.ComputeNormals(positions,indices,normals);
        const leaf=new Mesh('arched palm frond',scene);const data=new VertexData();data.positions=positions;data.indices=indices;data.normals=normals;data.uvs=uvs;data.applyToMesh(leaf);const m=batch(leaf,i%3?'leaf':'lightLeaf');(m.material as StandardMaterial).backFaceCulling=false;
      }
      for(let i=0;i<4;i++)ball('goldLeaf',[x+lean*1.5+Math.cos(i*Math.PI/2)*.34*s,h-.25*s,z+Math.sin(i*Math.PI/2)*.34*s],[.28*s,.42*s,.28*s]);
    } else {
      const h=(4.0+rng()*.35)*s;const top=new Vector3(x+lean,h,z);tube('bark',[new Vector3(x,0,z),new Vector3(x+lean*.3,h*.5,z),top],.38*s);trunkCollider(x,z,.46*s,h);
      for(let i=0;i<5;i++) {
        const a=i*Math.PI*2/5+rng()*.3;const dx=Math.cos(a)*1.25*s,dz=Math.sin(a)*1.25*s;
        tube('bark',[new Vector3(x+lean*.45,h*.55,z),new Vector3(x+lean+dx,h+.45*s,z+dz)],.16*s);
        const col=kind==='flower'?(i%2?'pink':'pinkDeep'):(i%3?'leaf':'deepLeaf');
        ball(col,[x+lean+dx,h+1.28*s+rng()*.45*s,z+dz],[1.7*s,1.45*s,1.74*s],a);
      }
      ball(kind==='flower'?'pink':'lightLeaf',[x+lean,h+2.18*s,z],[1.75*s,1.65*s,1.65*s],rng()*3);
      for(let j=0;j<7;j++){
        const a=j*2.399;const rad=(.65+rng()*1.5)*s;
        ball(kind==='flower'?(j%2?'cream':'petal'):(j%2?'goldLeaf':'lightLeaf'),[x+lean+Math.cos(a)*rad,h+1.95*s+rng()*.75*s,z+Math.sin(a)*rad],[.54*s,.48*s,.56*s],a);
      }
      // Offset miniature crown clusters break up the silhouette of each tree.
      // These share the existing material batches, avoiding extra draw calls.
      for(let j=0;j<4;j++){
        const a=j*2.39996+.35,rad=(1.15+(j%2)*.4)*s;
        const col=kind==='flower'?(j%2?'pinkDeep':'petal'):(j%2?'goldLeaf':'deepLeaf');
        ball(col,[x+lean+Math.cos(a)*rad,h+2.65*s+(j%2)*.28*s,z+Math.sin(a)*rad],
          [.72*s,.54*s,.67*s],a);
      }
      if(kind==='mango')for(let i=0;i<4;i++){const a=i*1.62;ball('fruit',[x+lean+Math.cos(a)*1.83*s,h+.65*s,z+Math.sin(a)*1.83*s],[.16*s,.26*s,.16*s]);}
    }
  }
    activeFallback=null;
  // One authored petal shape, but accumulate identical material petals directly
  // into geometry buffers. Previous code made one Babylon Mesh per blossom then
  // merged 256+ tiny meshes during startup; that was expensive on mobile CPUs.
  // Petal profiles, shading, position and color distribution are unchanged.
  type PetalGeometry={positions:number[];indices:number[];uvs:number[]};
  const flowersByColor=new Map<string,PetalGeometry>();
  function bloom(key:string,x:number,y:number,z:number) {
    let geom=flowersByColor.get(key);
    if(!geom){geom={positions:[],indices:[],uvs:[]};flowersByColor.set(key,geom);}
    const {positions,indices,uvs}=geom;
    for(let k=0;k<5;k++){
      const a=k*Math.PI*2/5,base=positions.length/3;
      positions.push(x+Math.cos(a)*.116,y+.03,z+Math.sin(a)*.116);uvs.push(.5,.5);
      for(let j=0;j<8;j++){
        const t=j*Math.PI/4,f=.115+.117*Math.cos(t),v=.084*Math.sin(t);
        positions.push(x+Math.cos(a)*f-Math.sin(a)*v,y+.018+.05*Math.cos(t),
          z+Math.sin(a)*f+Math.cos(a)*v);
        uvs.push(.5+.5*Math.cos(t),.5+.5*Math.sin(t));
      }
      for(let j=0;j<8;j++)indices.push(base,base+1+(j+1)%8,base+1+j);
    }
  }
  // Elliptic flower beds, petal clusters, tufted grass and curved sandstone edging.
  for(const bed of GARDEN_PLAN) {
    if(overlapsHome(bed))continue;
    const {x,z,r}=bed;
    const base=MeshBuilder.CreateCylinder('raised oval garden bed',{diameter:r*2,height:.18,tessellation:24},scene);base.scaling.z=.7;base.position.set(x,.13,z);batch(base,'soil');
    const rim=fineRing('garden sandstone border',r,.16,24);rim.scaling.z=.7;rim.position.set(x,.2,z);batch(rim,'rim');
    for(let i=0;i<8;i++){
      const a=i*2.399;const rr=r*(.24+.5*rng());const xx=x+Math.cos(a)*rr,zz=z+Math.sin(a)*rr*.66;
      const h=.32+rng()*.3;ball(i%2?'hedge':'leaf',[xx,.29,zz],[.45,.32,.4],a);
      for(let j=0;j<2;j++){const fx=xx+(j-.5)*.33,fz=zz+(rng()-.5)*.22;const fy=h+.3;const key=['pink','cream','yellow','purple'][(i+j)%4];tube('deepLeaf',[new Vector3(fx,.28,fz),new Vector3(fx+.03,fy,fz)],.035);
        bloom(key,fx,fy,fz);ball('yellow',[fx,fy+.06,fz],[.073,.065,.073]);}
    }
  }
  // Four lightweight color batches replace hundreds of short-lived mesh
  // allocations and normal calculations while retaining all flower petals.
  for(const [key,{positions,indices,uvs}] of flowersByColor){
    const normals:number[]=[];VertexData.ComputeNormals(positions,indices,normals);
    const petals=new Mesh('hand-sculpted '+key+' flower petal color batch',scene);
    const data=new VertexData();
    data.positions=positions;data.indices=indices;data.normals=normals;data.uvs=uvs;
    data.applyToMesh(petals);
    const m=batch(petals,key);
    (m.material as StandardMaterial).backFaceCulling=false;
  }
  // Slatted wooden benches, placed outside the central arrival area.
  for(const b of BENCH_PLAN) {
    if(overlapsHome(b))continue;
    const local=(x:number,y:number,z:number):Shape=>[b.x+x*Math.cos(b.angle)+z*Math.sin(b.angle),y,b.z-x*Math.sin(b.angle)+z*Math.cos(b.angle)];
    for(const x of [-1.23,1.23]){block('stoneShade',local(x,.42,0),[.28,.75,.8],b.angle);block('teal',local(x,.9,-.38),[.13,1.4,.13],b.angle);}
    for(let i=0;i<4;i++) block('wood',local(0,.88,-.38+i*.24),[3.1,.13,.22],b.angle);
    for(let i=0;i<3;i++)block('wood',local(0,1.16+i*.25,-.47),[3.1,.17,.13],b.angle);
    shadow(b.x,b.z,2);
  }
  // Rounded plaza paving and low radial inlays; every route remains flush and walkable.
  // Give the landmark plaza its own original miniature-flagstone finish.
  // World-space UVs keep the pattern at true paving scale instead of
  // stretching it across a single cylinder cap or surrounding footpaths.
  const plaza=MeshBuilder.CreateCylinder('round plaza foundation',{diameter:28,height:.06,tessellation:64},scene);
  plaza.position.y=.12;
  const plazaUV:number[]=[];
  const plazaVerts=plaza.getVerticesData(VertexBuffer.PositionKind);
  if(plazaVerts)for(let i=0;i<plazaVerts.length;i+=3)
    plazaUV.push(plazaVerts[i]/7+.5,plazaVerts[i+2]/7+.5);
  if(plazaUV.length)plaza.setVerticesData(VertexBuffer.UVKind,plazaUV);
  const flagstones=new DynamicTexture('Bayanihan plaza hand-painted limestone slabs',
    {width:512,height:512},scene,false);
  const pavingCtx=flagstones.getContext() as CanvasRenderingContext2D;
  pavingCtx.fillStyle='#bea98a';pavingCtx.fillRect(0,0,512,512);
  const flagstoneColors=['#e8d6b5','#eadaba','#dfc9a7','#f1dfc0','#d9c4a3'];
  for(let row=0;row<8;row++)for(let col=-1;col<9;col++){
    const shift=(row%2)*32;
    const x=col*64+shift,y=row*64;
    pavingCtx.fillStyle=flagstoneColors[(row*13+col*7+40)%flagstoneColors.length];
    pavingCtx.beginPath();roundedPath(pavingCtx,x+3,y+3,58,58,4);pavingCtx.fill();
    pavingCtx.strokeStyle='rgba(122,93,67,.15)';pavingCtx.lineWidth=1;
    pavingCtx.strokeRect(x+6,y+6,52,52);
    pavingCtx.fillStyle='rgba(255,251,224,.20)';pavingCtx.fillRect(x+9,y+8,42,2);
  }
  // Soft mineral grain in the texture rather than 3D pebbles or extra draw calls.
  for(let i=0;i<900;i++){
    const px=rng()*512,py=rng()*512;
    pavingCtx.fillStyle=i%2?'rgba(103,82,61,.10)':'rgba(255,248,215,.28)';
    pavingCtx.fillRect(px,py,1+(i%3),1+(i%2));
  }
  flagstones.wrapU=Texture.WRAP_ADDRESSMODE;flagstones.wrapV=Texture.WRAP_ADDRESSMODE;
  flagstones.anisotropicFilteringLevel=4;flagstones.update();
  const plazaMat=mat('plazaTiles');plazaMat.diffuseTexture=flagstones;
  plazaMat.diffuseColor=Color3.White();plazaMat.specularColor=new Color3(.05,.05,.04);
  batch(plaza,'plazaTiles');
  for(const r of [5.35,8.5,13.2]) {const ring=fineRing('plaza circular stone inlay',r,.14,64);ring.position.y=.16;ring.scaling.y=.22;batch(ring,'gravel');}
  for(let i=0;i<16;i++){const a=i*2*Math.PI/16;const r=11.4;block('gravel',[Math.cos(a)*r,.157,Math.sin(a)*r],[.9,.035,.24],-a);}
  // Gentle curved ribbons from the central avenue to the village stalls, clear of housing.
  function ribbon(side:number) {
    const path:[Vector3[],Vector3[]]=[[],[]];
    for(let i=0;i<=32;i++){const t=i/32;const x=side*(4.2+6.5*t),z=77-3.3*Math.sin(t*Math.PI/2);path[0].push(new Vector3(x,.13,z-1.35));path[1].push(new Vector3(x,.13,z+1.35));}
    const m=MeshBuilder.CreateRibbon('curved village entrance paving',{pathArray:path,sideOrientation:Mesh.DOUBLESIDE},scene);batch(m,'paving');
  } ribbon(-1);ribbon(1);
  // New artisan fountain: rounded stacked stone profiles and visible turquoise water.
  lathe('stone','fountain sculpted basin',[[0,.12],[4.45,.12],[4.58,.28],[4.58,.51],[4.34,.69],[4.12,.73],[3.94,.57],[3.87,.38],[3.83,.15],[0,.15]]);
  lathe('stoneShade','fountain basin carved plinth',[[0,.09],[4.63,.09],[4.7,.2],[4.56,.32],[0,.32]]);
  lathe('water','fountain turquoise pool',[[0,.47],[3.92,.47],[3.92,.49],[0,.49]]);
  lathe('stone','fountain ornamental pedestal',[[0,.49],[1.35,.49],[1.47,.68],[1.21,.88],[.72,1.1],[.54,2.03],[.82,2.33],[1,2.52],[0,2.52]]);
  lathe('stone','fountain lower bowl',[[0,2.42],[.9,2.42],[1.5,2.61],[2.12,2.9],[2.17,3.04],[2.03,3.13],[1.9,2.96],[1.3,2.7],[0,2.7]]);
  lathe('water','fountain lower turquoise tier',[[0,2.91],[1.93,2.91],[1.93,2.94],[0,2.94]]);
  lathe('stone','fountain upper stem',[[0,2.72],[.65,2.72],[.49,3.15],[.38,3.67],[.6,3.94],[0,3.94]]);
  lathe('stone','fountain upper bowl',[[0,3.86],[.63,3.86],[1.1,4.06],[1.18,4.22],[1.1,4.33],[.97,4.18],[.55,4.0],[0,4.0]]);
  lathe('water','fountain upper turquoise tier',[[0,4.16],[1.05,4.16],[1.05,4.2],[0,4.2]]);
  ball('stone',[0,4.44,0],[.22,.3,.22]);
  const droplets: {mesh:Mesh;angle:number;offset:number}[]=[];
  const aqua=new StandardMaterial('water sparkle',scene);aqua.diffuseColor=new Color3(.71,.94,.97);aqua.emissiveColor=new Color3(.11,.22,.24);aqua.alpha=.83;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;const points=Array.from({length:18},(_,j)=>{const t=j/17,r=.25+3.55*t;return new Vector3(Math.cos(a)*r,4.49+1.7*t-5.7*t*t,Math.sin(a)*r);});
    tube('foam',points,.048);
    const drop=MeshBuilder.CreateSphere('animated fountain water bead',{diameter:.19,segments:6},scene);drop.material=aqua;drop.isPickable=false;droplets.push({mesh:drop,angle:a,offset:i/8});
  }
  const ripples:Mesh[]=[];
  for(let i=0;i<3;i++){const ring=fineRing('animated fountain ripple',1,.035,32);ring.material=aqua;ring.position.y=.51;ring.isPickable=false;ripples.push(ring);}
  // Consolidate each mango fallback by material, but keep its own visibility
  // so a successfully loaded model can replace just that tree.
  for(const item of natureFallbacks){
    const byMaterial=new Map<StandardMaterial,Mesh[]>();
    for(const m of item.visuals){const key=m.material as StandardMaterial;const list=byMaterial.get(key)??[];list.push(m);byMaterial.set(key,list);}
    item.visuals=[];
    for(const [m,list] of byMaterial){try{const g=Mesh.MergeMeshes(list,true,true);if(g){g.material=m;g.isPickable=false;g.checkCollisions=false;g.freezeWorldMatrix();item.visuals.push(g);}else item.visuals.push(...list);}catch{item.visuals.push(...list);}}
  }
  void installTexturedNature(scene,natureFallbacks);
  let merged=0;
  for(const [m,meshes] of batches) {
    // A driver-specific merge problem must not stop village startup.
    try {
      const group=Mesh.MergeMeshes(meshes,true,true);
      if(group){group.name='Bayanihan garden batch '+m.name;group.material=m;group.isPickable=false;group.checkCollisions=false;group.freezeWorldMatrix();merged++;}
    } catch(error) { console.warn('Garden batch retained as individual geometry',m.name,error); }
  }
  const allShades=Mesh.MergeMeshes(shades,true,true);if(allShades){allShades.material=shadowMaterial;allShades.isPickable=false;allShades.freezeWorldMatrix();}
  scene.metadata={...scene.metadata,landscapeVersion:1,landscapeBatches:merged};
  let elapsed=0;
  return {update(dt){elapsed=(elapsed+Math.max(0,dt))%120;
    for(const {mesh,angle,offset} of droplets){const t=(elapsed*.85+offset)%1,r=.25+3.55*t;mesh.position.set(Math.cos(angle)*r,4.49+1.7*t-5.7*t*t,Math.sin(angle)*r);}
    for(let i=0;i<ripples.length;i++){const s=.3+3.25*((elapsed*.43+i/3)%1);ripples[i].scaling.set(s,1,s);}
  }};
}
