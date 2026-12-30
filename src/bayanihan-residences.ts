import { Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, Texture, VertexBuffer, VertexData } from '@babylonjs/core';
import { HOME_PLOTS, plotNumber, plotEntrance, plotAccessRoute } from './bayanihan-landscape-layout';

/** The physical home parcels use the shared reservation plan; all are empty. */
export function buildResidentialPlots(scene:Scene) {
  const firstParcelMesh=scene.meshes.length;
  function material(name:string,color:string) {const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(color);m.specularColor=new Color3(.05,.05,.04);return m;}
  const lawn=material('residential soft lawn','#a8c98b'),edge=material('residential curved stone curb','#e3cfaa');
  const oak=material('lot carved wood','#986445'),trim=material('lot sea-green trim','#51827a'),walk=material('lot entrance stone','#ddc7a5');
  // Thirty buildable parcels must remain vacant, but their lawns should feel
  // cultivated rather than uniformly flat. One original procedural atlas is
  // reused by all lots; no models, downloads, or extra draw calls are added.
  const lawnTex=new DynamicTexture('Bayanihan residential botanical lawn',
    {width:512,height:512},scene,false);
  const lawnCtx=lawnTex.getContext() as CanvasRenderingContext2D;
  lawnCtx.fillStyle='#95bd77';lawnCtx.fillRect(0,0,512,512);
  let seed=2027;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<110;i++){
    const x=random()*512,y=random()*512,r=18+random()*65;
    const wash=lawnCtx.createRadialGradient(x,y,0,x,y,r);
    wash.addColorStop(0,i%2?'rgba(58,126,77,.14)':'rgba(218,233,148,.23)');
    wash.addColorStop(1,'rgba(112,163,96,0)');
    lawnCtx.fillStyle=wash;lawnCtx.fillRect(x-r,y-r,r*2,r*2);
  }
  // Paint small clover rosettes and grass strokes directly into the lawn.
  // A relatively clear center leaves plenty of visual space for future houses.
  const lawnColors=['#598f58','#6da868','#b2ce7b','#d1dea0'];
  for(let i=0;i<2600;i++){
    const x=random()*512,y=random()*512;
    lawnCtx.strokeStyle=lawnColors[i%lawnColors.length];
    lawnCtx.globalAlpha=.18+random()*.27;lawnCtx.lineWidth=.6+random()*1.3;
    lawnCtx.beginPath();lawnCtx.moveTo(x,y);
    lawnCtx.quadraticCurveTo(x+2,y-3,x+(random()-.5)*5,y-3-random()*5);
    lawnCtx.stroke();
  }
  lawnCtx.globalAlpha=1;
  for(let i=0;i<100;i++){
    const x=random()*512,y=random()*512,r=1.2+random()*1.5;
    lawnCtx.fillStyle=i%4===0?'#efe8c6':'#d0de9b';
    lawnCtx.globalAlpha=.45;
    for(let j=0;j<3;j++){
      const a=j*Math.PI*2/3;
      lawnCtx.beginPath();lawnCtx.ellipse(x+Math.cos(a)*r,
        y+Math.sin(a)*r,r*.75,r*.55,a,0,Math.PI*2);lawnCtx.fill();
    }
  }
  lawnCtx.globalAlpha=1;
  lawnTex.wrapU=Texture.WRAP_ADDRESSMODE;lawnTex.wrapV=Texture.WRAP_ADDRESSMODE;
  lawnTex.anisotropicFilteringLevel=4;lawnTex.update();
  lawn.diffuseTexture=lawnTex;lawn.diffuseColor=Color3.White();

  const tex=new DynamicTexture('all thirty plot signs',{width:1024,height:1024},scene,false);
  const ctx=tex.getContext() as CanvasRenderingContext2D;
  const tile=170,cols=6,rows=5;
  ctx.fillStyle='#5d8478';ctx.fillRect(0,0,1024,1024);
  for(const p of HOME_PLOTS) {
    const i=p.id-1,x=i%cols*tile,y=Math.floor(i/cols)*tile;
    ctx.fillStyle='#375d58';ctx.fillRect(x+3,y+3,tile-6,tile-6);
    ctx.fillStyle='#f2d9a1';ctx.fillRect(x+9,y+9,tile-18,tile-18);
    ctx.fillStyle='#fff2cd';ctx.fillRect(x+14,y+14,tile-28,tile-28);
    ctx.fillStyle='#52736a';ctx.textAlign='center';ctx.font='700 23px Arial';ctx.fillText('PLOT',x+tile/2,y+44);
    ctx.font='bold 73px Arial';ctx.fillText(plotNumber(p.id),x+tile/2,y+113);
    ctx.font='700 19px Arial';ctx.fillText('VACANT',x+tile/2,y+145);
  }
  tex.update();
  const signs=new StandardMaterial('single plot number atlas',scene);signs.diffuseTexture=tex;signs.emissiveColor=new Color3(.19,.19,.17);signs.specularColor=Color3.Black();
  const batches=new Map<StandardMaterial,Mesh[]>();
  function add(m:Mesh,mat:StandardMaterial){m.material=mat;m.isPickable=false;m.checkCollisions=false;const list=batches.get(mat)??[];list.push(m);batches.set(mat,list);return m;}
  function box(name:string,mat:StandardMaterial,x:number,y:number,z:number,w:number,h:number,d:number){
    const m=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);m.position.set(x,y,z);return add(m,mat);
  }
  function outline(w:number,d:number,r:number):[number,number][] {
    const points:[number,number][]=[];for(let corner=0;corner<4;corner++){
      const a=corner*Math.PI/2,cx=(corner===0||corner===3?1:-1)*(w/2-r),cz=(corner<2?1:-1)*(d/2-r);
      // Corner centers follow the same counterclockwise order.
      for(let k=0;k<=5;k++){const t=a+k*Math.PI/10;points.push([cx+Math.cos(t)*r,cz+Math.sin(t)*r]);}
    }return points;
  }
  function flatPlot(p:(typeof HOME_PLOTS)[number]) {
    const points=outline(p.w,p.d,.65),v=[p.x,.055,p.z],ix:number[]=[],uv=[.5,.5];
    const turn=(x:number,z:number):[number,number]=>[p.x+x*Math.cos(p.angle)+z*Math.sin(p.angle),p.z-x*Math.sin(p.angle)+z*Math.cos(p.angle)];
    for(const [x,z] of points){const [px,pz]=turn(x,z);v.push(px,.055,pz);uv.push(x/p.w+.5,z/p.d+.5);}
    for(let j=0;j<points.length;j++)ix.push(0,(j+1)%points.length+1,j+1);
    const norm:number[]=[];VertexData.ComputeNormals(v,ix,norm);const m=new Mesh('Vacant residential plot '+p.id,scene),data=new VertexData();data.positions=v;data.indices=ix;data.normals=norm;data.uvs=uv;data.applyToMesh(m);m.material=lawn;m.isPickable=false;m.checkCollisions=false;m.metadata={plotId:p.id,available:true};m.freezeWorldMatrix();
    const inner=outline(p.w-.38,p.d-.38,.46),outer=points;const positions:number[]=[],indices:number[]=[],uvs:number[]=[];
    for(let j=0;j<outer.length;j++) {
      for(const [ring,y] of [[outer,.055],[outer,.13],[inner,.13],[inner,.055]] as const){const [px,pz]=turn(ring[j][0],ring[j][1]);positions.push(px,y,pz);uvs.push(j/outer.length,y);}
    }
    for(let j=0;j<outer.length;j++)for(let k=0;k<3;k++){const a=j*4+k,b=((j+1)%outer.length)*4+k;indices.push(a,b,a+1,b,b+1,a+1);}
    const n:number[]=[];VertexData.ComputeNormals(positions,indices,n);const curb=new Mesh('rounded residential curb',scene);const d=new VertexData();d.positions=positions;d.indices=indices;d.normals=n;d.uvs=uvs;d.applyToMesh(curb);edge.backFaceCulling=false;add(curb,edge);
  }
  // A tiny two-sided wooden marker stands beside each access path, never across it.
  function marker(p:(typeof HOME_PLOTS)[number]){
    const entrance=plotEntrance(p);const x=entrance.x+3.5*Math.cos(p.angle),z=entrance.z-3.5*Math.sin(p.angle);
    box('plot marker post',oak,x,.75,z,.17,1.5,.17);
    box('plot marker base',edge,x,.13,z,.5,.26,.5);
    box('plot marker framed wood',trim,x,1.52,z,1.32,1.1,.15);
    box('plot marker carved cap',oak,x,2.12,z,1.49,.15,.25);
    const i=p.id-1,tx=(i%cols*tile+4)/1024,ty=(Math.floor(i/cols)*tile+4)/1024,w=(tile-8)/1024,h=(tile-8)/1024;
    for(const side of [-1,1]){
      const face=MeshBuilder.CreatePlane('plot number face',{width:1.2,height:1.03},scene);
      face.position.set(x,1.52,z+side*.086);face.rotation.y=side===1?Math.PI:0;
      const uv=face.getVerticesData(VertexBuffer.UVKind);
      if(uv){for(let j=0;j<uv.length;j+=2){uv[j]=tx+uv[j]*w;uv[j+1]=1-ty-h+uv[j+1]*h;}face.setVerticesData(VertexBuffer.UVKind,uv);}
      add(face,signs);
    }
  }
  for(const p of HOME_PLOTS){
    flatPlot(p);marker(p);
    const e=plotEntrance(p),access=box('plot access stone',walk,e.x,.075,e.z,2.4,.07,3);
    access.rotation.y=p.angle;
    if(p.id===1){
      // The lateral gate must turn around the house, not cut through its
      // now-solid footprint. Two small paved segments show this safe route
      // without shifting the parcel into the jeepney parking lane.
      const route=plotAccessRoute(p);
      for(let i=1;i<route.length;i++){
        const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z;
        const length=Math.hypot(dx,dz);
        const stone=box('plot 01 safe curved entry segment',walk,
          (a.x+b.x)/2,.08,(a.z+b.z)/2,1.65,.06,length+.18);
        stone.rotation.y=Math.atan2(dx,dz);
      }
    }
  }
  lawn.backFaceCulling=false;
  for(const [mat,meshes] of batches){try {const m=Mesh.MergeMeshes(meshes,true,true);if(m){m.name='residential details '+mat.name;m.material=mat;m.isPickable=false;m.checkCollisions=false;m.freezeWorldMatrix();}}catch(e){console.warn('Residential batch left unmerged',e);}}
  // Empty parcel lawns and markers are visual-only: far island exploration
  // should not keep all thirty of them active on the mobile GPU.
  // The actual saved home directory and guiding diamond are separate and
  // remain functional. Culling resumes before the player reaches the ring.
  const parcelMeshes=scene.meshes.slice(firstParcelMesh).filter((m):m is Mesh=>m instanceof Mesh && !m.isDisposed());
  let parcelsEnabled=true;
  return {update(x:number,z:number){
    if(!Number.isFinite(x)||!Number.isFinite(z))return;
    const range=parcelsEnabled?163:149;
    const visible=x*x+z*z<range*range;
    if(visible===parcelsEnabled)return;
    parcelsEnabled=visible;
    for(const mesh of parcelMeshes)if(!mesh.isDisposed())mesh.setEnabled(visible);
  }};
}
