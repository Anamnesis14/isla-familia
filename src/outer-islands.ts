import { Color3, DynamicTexture, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3 } from '@babylonjs/core';

/** The six surrounding destinations of Isla Familia. Farm is built separately. */
export const ISLANDS = [
  { id: 'farm', name: 'FARM VILLAGE', x: 0, z: 205, theme: 'farm' },
  { id: 'fishing', name: 'FISHING VILLAGE', x: 176, z: 115, theme: 'fishing' },
  { id: 'market', name: 'MARKET VILLAGE', x: 176, z: -115, theme: 'market' },
  { id: 'forest', name: 'ENCHANTED FOREST', x: 100, z: -205, theme: 'forest' },
  { id: 'festival', name: 'FESTIVAL VILLAGE', x: -176, z: -115, theme: 'festival' },
  { id: 'fighting', name: 'FIGHTING VILLAGE', x: -176, z: 115, theme: 'fighting' }
] as const;

export type IslandId = typeof ISLANDS[number]['id'];
type Island = typeof ISLANDS[number];

const distance = (a:number,b:number) => Math.hypot(a,b);

/** A shared geometric boundary: no invisible land between the archipelago's islands. */
export function canExploreArchipelago(x:number,z:number):boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (Math.abs(x)<=88 && Math.abs(z)<=88) return true;
  for (const island of ISLANDS) {
    if (distance(x-island.x,z-island.z)<=48) return true;
    const len=distance(island.x,island.z);
    const along=(x*island.x+z*island.z)/len;
    const across=Math.abs(x*island.z-z*island.x)/len;
    // The bridge includes a little inland approach on both ends.
    if (along>=78 && along<=len-42 && across<=4.4) return true;
  }
  // Direct Farm–Fishing connection, independent of Bayanihan's radial bridges.
  const ax=0, az=205, bx=176, bz=115;
  const dx=bx-ax, dz=bz-az, length=Math.hypot(dx,dz);
  const t=((x-ax)*dx+(z-az)*dz)/(length*length);
  const cross=Math.abs((x-ax)*dz-(z-az)*dx)/length;
  if(t>=40/length && t<=1-40/length && cross<=4.2)return true;
  return false;
}

/** Lightweight painted island meshes, designed for mobile GPU culling by destination. */
export function buildOuterIslands(scene:Scene) {
  const mat=(name:string,hex:string,glow=false)=>{
    const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);
    m.specularColor=new Color3(.08,.08,.08);
    if(glow)m.emissiveColor=m.diffuseColor.scale(.35);
    return m;
  };
  const grass=mat('outer islands soft meadow','#8dbc79');
  const sand=mat('outer islands sandy coast','#ebd1a0');
  const timber=mat('outer islands honey timber','#a77b52');
  const rails=mat('outer islands brown rails','#745238');
  const stone=mat('outer islands cream stone','#ebdfc4');
  const roof=mat('outer islands terracotta','#b65a43');
  const skyBlue=mat('outer islands fishing blue','#518fa5');
  const mint=mat('outer islands mint','#6eab89');
  const leaves=mat('outer islands canopy','#53966c');
  const darkLeaves=mat('outer islands forest green','#3d715b');
  const lavender=mat('outer islands lilac','#b79bdd');
  const flowers=mat('outer islands coral','#ef9d92');
  const golden=mat('outer islands sun gold','#e5b95d');
  const soil=mat('outer islands soil','#86664a');
  const dark=mat('outer islands dark iron','#5a5962');
  const teal=mat('outer islands sea turquoise','#66bac5');
  const glow=mat('outer islands enchanted fireflies','#e5db9b',true);
  const groups:{ center:Vector3; node:TransformNode }[]=[];
  for(const island of ISLANDS.filter(i=>i.id!=='farm')) {
    const group=new TransformNode(island.id+' destination',scene);
    const center=new Vector3(island.x,0,island.z);
    groups.push({center,node:group});
    const box=(name:string,w:number,h:number,d:number,x:number,y:number,z:number,m:StandardMaterial,rot=0)=>{
      const o=MeshBuilder.CreateBox(island.id+' '+name,{width:w,height:h,depth:d},scene);
      o.position.set(x,y,z);o.rotation.y=rot;o.material=m;o.parent=group;o.isPickable=false;return o;
    };
    const cyl=(name:string,r:number,h:number,x:number,y:number,z:number,m:StandardMaterial,segments=12)=>{
      const o=MeshBuilder.CreateCylinder(island.id+' '+name,{diameter:r,height:h,tessellation:segments},scene);
      o.position.set(x,y,z);o.material=m;o.parent=group;o.isPickable=false;return o;
    };
    const sphere=(name:string,r:number,x:number,y:number,z:number,m:StandardMaterial)=>{
      const o=MeshBuilder.CreateSphere(island.id+' '+name,{diameter:r,segments:9},scene);
      o.position.set(x,y,z);o.material=m;o.parent=group;o.isPickable=false;return o;
    };
    const x=island.x,z=island.z,len=distance(x,z),dx=x/len,dz=z/len;
    const crossX=dz,crossZ=-dx,angle=Math.atan2(dx,dz);
    // The center village shoreline ends around radius 100; the next island begins at len-49.
    const start=95,end=len-48,middle=(start+end)*.5;
    box('walkable bridge deck',9.5,.34,end-start,dx*middle,-.08,dz*middle,timber,angle);
    for(const sign of [-1,1]){
      const sx=sign*4.55*crossX,sz=sign*4.55*crossZ;
      box('bridge edge',.35,.4,end-start,dx*middle+sx,.31,dz*middle+sz,rails,angle);
      box('bridge handrail',.28,.22,end-start,dx*middle+sx,1.55,dz*middle+sz,rails,angle);
      for(let d=start+3;d<end;d+=8){
        box('bridge safety upright',.25,1.35,.28,dx*d+sx,.88,dz*d+sz,rails,angle);
        cyl('bridge supporting piling',.53,3,dx*d+sx,-1.48,dz*d+sz,timber);
      }
    }
    cyl('painted sandy shoreline',108,1.6,x,-.85,z,sand,40);
    cyl('raised grassy island',97,.28,x,-.10,z,island.id==='fighting'?soil:grass,40);
    box('arrival boulevard',8,.13,73,x,.08,z,stone,angle);
    const crossZ0=z+dz*7,crossX0=x+dx*7;
    box('village crossing',64,.10,4.2,crossX0,.08,crossZ0,stone,angle);
    // Village gateway, legible from the connecting bridge.
    for(const s of [-1,1]) {
      const xx=x-dx*34+s*5.7*crossX,zz=z-dz*34+s*5.7*crossZ;
      box('entrance gateway post',.9,6,.9,xx,3,zz,timber);
    }
    box('entrance gateway lintel',12.6,1.5,.65,x-dx*34,6,z-dz*34,rails,angle);
    const signTex=new DynamicTexture(island.id+' welcome lettering',{width:1024,height:192},scene,false);
    signTex.drawText(island.name,null,125,'bold 73px Arial','#fff6db','#705138',true);
    const signMat=new StandardMaterial(island.id+' sign material',scene);
    signMat.diffuseTexture=signTex;signMat.emissiveColor=new Color3(.30,.30,.30);
    signMat.backFaceCulling=false;
    const board=MeshBuilder.CreatePlane(island.id+' village nameboard',{width:12,height:1.2},scene);
    board.position.set(x-dx*34,6,z-dz*34);
    board.rotation.y=angle;board.material=signMat;board.parent=group;board.isPickable=false;
    // A recognisable silhouette for each island; details are deliberately modular.
    switch(island.id) {
      case 'fishing': {
        // Waterfront huts and a timber pier with three tiny outriggers.
        for(const s of [-1,1]) {
          const hx=x+s*23,hz=z+13;
          box('fishermen hut',12,5,10,hx,2.5,hz,stone);
          box('fishermen bright roof',14,1.1,12,hx,5.4,hz,skyBlue);
          box('hut wide door',2.4,3.2,.2,hx,1.65,hz-5.12,timber);
          for(let k=0;k<4;k++)cyl('stilt foot',.5,2,hx+(k%2?4:-4),.2,hz+(k<2?3:-3),timber);
        }
        box('fishing pier',7,.36,33,x,0.06,z+41,timber);
        for(let k=0;k<3;k++){
          const bx=x-21+k*21,bz=z+43;
          const hull=sphere('colorful fishing banca hull',7,bx,.3,bz,k===1?flowers:skyBlue);
          hull.scaling.set(1,.25,.38);
          box('fishing outrigger',8,.12,.22,bx,.35,bz+2,timber);
          box('fishing mast',.25,5,.25,bx,2.8,bz,rails);
          const sail=box('banca little sail',3.4,3.6,.07,bx+1.7,3,bz,stone);
          sail.rotation.z=.24;
        }
        for(let i=0;i<7;i++){
          const px=x-31+i*10,pz=z-20+(i%2)*6;
          cyl('fish drying rack',.22,2.5,px,1.25,pz,timber);
          box('woven fishing rack',5,.15,1.8,px,2.2,pz,sand);
        }
        break;
      }
      case 'market': {
        // Twenty-four compact mini-stores form a sheltered shopping ring around
        // a social plaza. This is scenery for the presentation; trading comes later.
        // Leave a clear arrival gap on the southwest bridge approach.
        const centerX=x+crossX*8,centerZ=z+crossZ*8;
        const plaza=cyl('market meeting plaza stone',29,.19,centerX,.135,centerZ,stone,36);
        plaza.checkCollisions=false;
        const basin=cyl('market central fountain stone basin',7.6,.8,centerX,.66,centerZ,stone,28);
        basin.checkCollisions=false;
        cyl('market fountain turquoise water',6.5,.055,centerX,1.09,centerZ,teal,28);
        cyl('market fountain central pedestal',1.35,2.4,centerX,2.2,centerZ,stone,16);
        cyl('market fountain upper bowl',3,.38,centerX,3.55,centerZ,stone,20);
        cyl('market fountain upper water',2.6,.05,centerX,3.77,centerZ,teal,20);
        const awnings=[roof,golden,skyBlue,mint];
        // Three staggered rows on both sides of the plaza, facing inward.
        // A small gap in the ring is reserved for pedestrian access.
        for(const side of [-1,1])for(let row=0;row<3;row++)for(let i=0;i<4;i++){
          const xx=centerX+side*(22+row*7.0),zz=centerZ-25+i*16.5;
          if(Math.hypot(xx-x,zz-z)>42)continue;
          const width=6.0,depth=5.2;
          box('mini-store '+(side+2)+'-'+row+'-'+i+' counter',width,1.1,depth,xx,.62,zz,timber);
          box('mini-store '+(side+2)+'-'+row+'-'+i+' canopy',7,.38,6.1,xx,3.55,zz,awnings[(row+i+(side+1))%awnings.length]);
          for(const post of [-1,1]){
            box('market shaded store upright',.24,3.15,.24,xx+post*3.15,1.65,zz-2.4,rails);
            box('market shaded store rear upright',.24,3.15,.24,xx+post*3.15,1.65,zz+2.4,rails);
          }
          for(let k=0;k<3;k++)sphere('market produce baskets',.7,xx-2+k*2,1.55,zz-1,(i+k)%3===0?flowers:mint);
        }
        // A modest civic pavilion provides a landmark beyond the meeting court.
        box('souk pavilion',9,5,9,x+dx*29,2.5,z+dz*29,stone);
        cyl('souk golden dome',9,3,x+dx*29,6.6,z+dz*29,golden,24);
        for(const side of [-1,1])for(const dep of [-1,1]){
          const px=x+side*35,pz=z+dep*34;
          cyl('market palm trunk',.62,5.8,px,2.9,pz,timber);
          sphere('market palm crown',5,px,6.6,pz,leaves);
        }
        break;
      }
      case 'forest': {
        // Glowing mushrooms and layered canopy offer a distinct magical island.
        for(let i=0;i<23;i++){
          const a=i*2.4,r=13+(i%5)*7;
          const fx=x+Math.cos(a)*r,fz=z+Math.sin(a)*r;
          cyl('forest trunk',1.2,7,fx,3.5,fz,timber);
          sphere('forest canopy',7,fx,8,fz,i%3?darkLeaves:mint);
          if(i%3===0){
            cyl('glowing mushroom stalk',.65,2,fx+2,1,fz-2,stone);
            const cap=sphere('glowing mushroom crown',2.6,fx+2,2.3,fz-2,i%2?lavender:glow);
            cap.scaling.y=.4;
          }
        }
        cyl('ancient forest heart stump',13,2.5,x,1.25,z+19,timber,20);
        sphere('forest heart glow',5,x,4,z+19,glow);
        for(let i=0;i<13;i++){
          const a=i*Math.PI*2/13,fx=x+Math.cos(a)*19,fz=z+19+Math.sin(a)*19;
          sphere('fairy crystal',1.5,fx,.9,fz,i%2?lavender:glow);
        }
        break;
      }
      case 'festival': {
        // Barangay fiesta square, banderitas and lantern-lit performing stage.
        box('festival dancing court',31,.2,26,x,.14,z+12,sand);
        box('festival performance stage',23,1.2,11,x,.7,z+32,timber);
        box('festival stage marquee',25,.5,13,x,7.3,z+32,roof);
        for(const s of [-1,1])for(const dep of [-1,1])
          box('stage supporting post',.45,6,.45,x+s*11,4,z+32+dep*5,timber);
        for(let line=0;line<4;line++){
          const zz=z-22+line*16;
          for(let j=0;j<10;j++){
            const fx=x-31+j*7;
            const flag=box('fiesta banderita',1.8,1.5,.2,fx,6.1+(j%2)*.35,zz,(j+line)%3===0?flowers:(j+line)%3===1?golden:skyBlue);
            flag.rotation.z=.12;
          }
        }
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4,fx=x+Math.cos(a)*35,fz=z+Math.sin(a)*31;
          cyl('festival parol post',.3,5,fx,2.5,fz,timber);
          sphere('festival glowing lantern',2.2,fx,5.3,fz,golden);
        }
        break;
      }
      case 'fighting': {
        // Training island for the family-day obstacle games; no combat systems yet.
        cyl('fighting arena sand ring',40,.27,x,.19,z+11,sand,32);
        cyl('arena boundary',43,.22,x,.05,z+11,rails,32);
        for(let i=0;i<10;i++){
          const a=i*Math.PI*2/10,px=x+Math.cos(a)*22,pz=z+11+Math.sin(a)*22;
          cyl('arena training post',.65,3.4,px,1.7,pz,dark);
          sphere('arena padded training target',2.1,px,3.3,pz,flowers);
        }
        for(let s of [-1,1])for(let k=0;k<3;k++){
          const px=x+s*36,pz=z-20+k*13;
          box('spectator wooden bench',13,.65,2,px,.7,pz,timber);
          box('spectator step',13,.65,2,px,1.4,pz+2,rails);
        }
        for(let i=0;i<5;i++){
          const px=x-18+i*9;
          box('agility course hurdle',5,.4,.4,px,1.3,z-27,golden);
          for(const s of [-1,1])box('hurdle support',.3,2.4,.3,px+s*2.5,1.2,z-27,rails);
        }
        break;
      }
    }
  }
  // A dedicated elevated pedestrian bridge connects adjacent Farm and Fishing.
  // It is not parented to the Fishing culling group, so it stays visible from Farm.
  {
    const ax=0,az=205,bx=176,bz=115;
    const length=Math.hypot(bx-ax,bz-az);
    const ux=(bx-ax)/length,uz=(bz-az)/length;
    const bridgeLength=length-80;
    const cx=(ax+bx)/2,cz=(az+bz)/2;
    const heading=Math.atan2(ux,uz);
    const deck=MeshBuilder.CreateBox('Farm Fishing connecting bridge deck',{width:8.5,height:.34,depth:bridgeLength},scene);
    deck.position.set(cx,-.06,cz);deck.rotation.y=heading;deck.material=timber;
    for(const side of [-1,1]){
      const offset=side*4.1;
      const rail=MeshBuilder.CreateBox('Farm Fishing bridge handrail',{width:.3,height:.28,depth:bridgeLength},scene);
      rail.position.set(cx+uz*offset,1.42,cz-ux*offset);rail.rotation.y=heading;rail.material=rails;
      for(let d=-bridgeLength/2+3;d<bridgeLength/2;d+=9){
        const post=MeshBuilder.CreateBox('Farm Fishing bridge post',{width:.3,height:1.5,depth:.3},scene);
        post.position.set(cx+ux*d+uz*offset,.72,cz+uz*d-ux*offset);
        post.material=rails;
      }
    }
  }
  return {
    update(playerX:number,playerZ:number) {
      // Cull distant village meshes as one group to keep low-end phones responsive.
      for(const {center,node} of groups){
        const visible=Math.hypot(playerX-center.x,playerZ-center.z)<260;
        if(node.isEnabled()!==visible)node.setEnabled(visible);
      }
    }
  };
}
