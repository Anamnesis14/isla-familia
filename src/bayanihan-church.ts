import { compatibleBatches } from './static-batches';
import { AbstractMesh, ArcRotateCamera, Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, Vector3 } from '@babylonjs/core';
import { CHURCH, rearWallHidesAltar, CHURCH_PRAYER, SIDE_DOORS, SIDE_DOOR_WIDTH, FRONT_SIDE_DOORS, FRONT_SIDE_DOOR_WIDTH, wallSpans, isInsideChurch, canPrayAtChurch, canLightCandle } from './bayanihan-church-state';
import './bayanihan-church.css';
import { sculptSanctuary } from './bayanihan-sanctuary';

/** Original, classical miniature basilica; independent render layers and physical walls. */
export function createBayanihanChurch(scene:Scene,player:AbstractMesh,camera:ArcRotateCamera,reset:()=>void,blocked:()=>boolean) {
 const mat=(name:string,hex:string,gloss=.12,emissive=0)=>{
  const m=new StandardMaterial('basilica '+name,scene);m.diffuseColor=Color3.FromHexString(hex);m.specularColor=new Color3(gloss,gloss,gloss);m.emissiveColor=m.diffuseColor.scale(emissive);return m;
 };
 const ivory=mat('travertine','#f5e4c8'), cream=mat('cream molding','#fff3db'), stone=mat('warm stone','#d5b995'), dark=mat('carved stone','#927c64'), roof=mat('copper blue','#478a98',.42), bronze=mat('bronze','#b18b49',.45), gold=mat('gilding','#ebbf6d',.48), wood=mat('polished walnut','#775139',.24), woodLight=mat('pew trim','#a6754b'), marble=mat('marble','#e9d8b9',.3), red=mat('sanctuary carpet','#9c454e'), white=mat('altar linen','#fffae7'), green=mat('garden hedge','#497c53'), pink=mat('garden roses','#eaa19d'), glass=mat('stained glass','#fff',.1,.55);
 type Layer='fixed'|'sanctuary'|'roof'|'front'|'left'|'right'|'back';
 const layers:Record<Layer,Mesh[]>={fixed:[],sanctuary:[],roof:[],front:[],left:[],right:[],back:[]};
 const churchColliders:Mesh[]=[];
 let layer:Layer='fixed';
 const put=(m:Mesh,x:number,y:number,z:number,material:StandardMaterial)=>{m.position.set(x,y,z);m.material=material;m.isPickable=false;layers[layer].push(m);return m;};
 const box=(n:string,w:number,h:number,d:number,x:number,y:number,z:number,m:StandardMaterial)=>put(MeshBuilder.CreateBox('basilica '+n,{width:w,height:h,depth:d},scene),x,y,z,m);
 const cyl=(n:string,d:number,h:number,x:number,y:number,z:number,m:StandardMaterial,top=d)=>put(MeshBuilder.CreateCylinder('basilica '+n,{diameterBottom:d,diameterTop:top,height:h,tessellation:Math.max(d,top)<.23?8:Math.max(d,top)<.78?14:24},scene),x,y,z,m);
 const orb=(n:string,d:number,x:number,y:number,z:number,m:StandardMaterial)=>put(MeshBuilder.CreateSphere('basilica '+n,{diameter:d,segments:d<.3?2:d<.88?4:8},scene),x,y,z,m);
 const tube=(n:string,points:Vector3[],r:number,m:StandardMaterial)=>put(MeshBuilder.CreateTube('basilica '+n,{path:points,radius:r,tessellation:8},scene),0,0,0,m);
 const collider=(n:string,w:number,h:number,d:number,x:number,z:number)=>{const m=MeshBuilder.CreateBox('basilica '+n+' collision',{width:w,height:h,depth:d},scene);m.position.set(x,h/2,z);m.isVisible=false;m.isPickable=false;m.checkCollisions=true;churchColliders.push(m);};
 const column=(x:number,z:number,h:number,d:number=1.05)=>{
  box('column plinth',d*1.5,.24,d*1.5,x,.14,z,stone);cyl('column foot',d*1.24,.24,x,.38,z,cream);
  cyl('tapered shaft',d,h-.92,x,h/2-.05,z,ivory,d*.86);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const r=d*.45;cyl('fluting',d*.075,h-.95,x+Math.cos(a)*r,h/2-.05,z+Math.sin(a)*r,cream);}
  cyl('column collar',d*1.12,.22,x,h-.46,z,cream);box('capital',d*1.43,.34,d*1.4,x,h-.19,z,cream);
 };
 const arch=(x:number,z:number,base:number,r:number,m:StandardMaterial,rad=.16)=>{
  tube('rounded arch',Array.from({length:25},(_,i)=>{const a=i*Math.PI/24;return new Vector3(x+Math.cos(a)*r,base+Math.sin(a)*r,z);}),rad,m);
 };
 const cross=(x:number,y:number,z:number,s:number,m:StandardMaterial)=>{box('cross upright',.19*s,1.55*s,.17*s,x,y,z,m);box('cross arm',1.0*s,.19*s,.17*s,x,y+.2*s,z,m);};
 // Street approach, patterned piazza, and two embracing colonnades. The through-road stays unobstructed.
 // Each block uses one original 256px atlas, repeated at human-sized scale.
 // This material belongs only to the outside forecourt; the nave and altar
 // retain their existing individually detailed marble.
 const forecourt=mat('forecourt dressed limestone','#ffffff',.06);
 const forecourtTex=new DynamicTexture('basilica piazza limestone joints',
   {width:256,height:256},scene,true);
 const fc=forecourtTex.getContext() as CanvasRenderingContext2D;
 fc.fillStyle='#ad9a7e';fc.fillRect(0,0,256,256);
 const tileColors=['#ecd9b7','#e7d1af','#dfc7a2','#f0ddbd'];
 for(let row=0;row<4;row++)for(let col=-1;col<5;col++){
   const x=col*64+(row%2)*32,y=row*64;
   fc.fillStyle=tileColors[(row*3+col+8)%tileColors.length];
   fc.fillRect(x+3,y+3,58,57);
   fc.fillStyle='rgba(255,250,225,.25)';fc.fillRect(x+7,y+6,47,2);
   fc.fillStyle='rgba(100,81,66,.08)';fc.fillRect(x+7,y+54,47,2);
 }
 forecourtTex.uScale=43/4;forecourtTex.vScale=8/4;
 forecourtTex.wrapU=1;forecourtTex.wrapV=1;
 forecourtTex.update();
 forecourt.diffuseTexture=forecourtTex;forecourt.diffuseColor=Color3.White();
 box('piazza',43,.09,8,0,.09,-63,forecourt);
 box('porch',32,.10,3.2,0,.12,-61.6,cream);
 for(const s of [-1,1]){
  // Leave the entire side walk open through the colonnade. The former
  // row of piers crossed both paths directly in front of the church.
  const piers=[[15.85,-63.85],[20.15,-63.85],[21.18,-62.69],[21.64,-61.18],[21.78,-59.67]];
  for(const [j,[offset,z]] of piers.entries()){
   const x=s*offset;
   column(x,z,3.8,.65);collider('plaza column',.86,3.8,.86,x,z);
   const [nextX,nextZ]=piers[j+1]??[offset,z];
   if(j+1<piers.length){
    const length=Math.hypot(nextX-offset,nextZ-z);
    const angle=-s*Math.atan2(nextZ-z,nextX-offset);
    const mx=s*(offset+nextX)*.5,mz=(z+nextZ)*.5;
    box('colonnade entablature',length+.61,.28,1.25,mx,3.95,mz,ivory).rotation.y=angle;
    box('colonnade cornice',length+.68,.12,1.40,mx,4.14,mz,cream).rotation.y=angle;
   }
   if(j%2===0)orb('balustrade finial',.36,x,4.41,z,stone);
  }
  arch(s*18,-63.85,1.94,1.92,cream,.18);
  box('side arcade keystone',.45,.49,1.43,s*18,3.82,-63.85,stone);
  // Keep planters outside the full side-path width, including avatar clearance.
  for(const z of [-71.7,-81.3]){
   box('flower planter',2.2,.50,1.55,s*21.8,.31,z,stone);
   for(let k=0;k<5;k++){orb('trimmed hedge',.75,s*21.8+(k-2)*.38,.77,z,green);orb('roses',.22,s*21.8+(k-2)*.38,1.14,z,pink);}
   collider('planter',2.2,.5,1.55,s*21.8,z);
  }
 }
 // Continuous paved public loop around the extended chapel. The narrow
 // east passage stays clear of the freestanding bell tower at x=23.
 // The rear cross-path connects both sides and the seaside viewing area.
 const coastPavers=mat('chapel seaside walking pavers','#d9c4a2',.07);
 const coastEdge=mat('chapel path sandstone edging','#f1ddbc',.08);
 for(const side of [-1,1]){
  const x=side*18.0;
  box('chapel side pedestrian path',2.7,.075,40,x,.12,-84.5,coastPavers);
  for(const edge of [-1,1])
   box('chapel side path edge',.13,.09,40,x+edge*1.30,.17,-84.5,coastEdge);
  // Match each side portal's existing marble landing with a short threshold
  // strip. The portal openings are at -67 and -76.5; neither is obstructed.
  for(const doorwayZ of SIDE_DOORS){
   box('chapel side portal threshold',2.85,.025,3.4,side*17.0,.19,doorwayZ,marble);
   for(const trimZ of [doorwayZ-1.63,doorwayZ+1.63])
    box('chapel portal threshold trim',2.85,.014,.09,side*17.0,.209,trimZ,bronze);
  }
  // Fine stone expansion joints avoid z-fighting and give the path a readable scale.
  for(let z=-103;z<=-66;z+=2.5)
   box('chapel side paving seam',2.45,.009,.055,x,.165,z,stone);
 }
 box('chapel rear pedestrian promenade',37.2,.075,3.2,0,.12,-103.1,coastPavers);
 for(const z of [-104.65,-101.55])
  box('chapel rear promenade edging',37.2,.09,.14,0,.17,z,coastEdge);
 for(let x=-17.5;x<=17.5;x+=2.5)
  box('chapel rear paving seam',.055,.009,2.9,x,.165,-103.1,stone);
 // Two small seaside rest areas flank the unobstructed center of the promenade.
 // Place seating on the landward side so visitors can still walk along the water.
 for(const side of [-1,1]){
  const x=side*13.2;
  box('seaside rest bench seat',3.2,.24,.78,x,.58,-100.0,woodLight);
  box('seaside rest bench back',3.2,.88,.18,x,1.08,-99.62,wood);
  for(const offset of [-1.35,1.35])
   box('seaside rest bench support',.2,.49,.74,x+offset,.32,-100.0,stone);
  collider('seaside rest bench',3.3,1.3,1.12,x,-100.0);
  const lampX=side*19.5,lampZ=-103.2;
  cyl('seaside lamp stone footing',.55,.28,lampX,.23,lampZ,stone);
  cyl('seaside lamp bronze post',.14,2.7,lampX,1.62,lampZ,bronze);
  orb('seaside lamp warm lantern',.52,lampX,3.12,lampZ,white);
  cyl('seaside lamp copper cap',.62,.14,lampX,3.44,lampZ,roof,.3);
  collider('seaside lamp',.6,3.55,.6,lampX,lampZ);
 }
 // Decorative radial paving and flower urns outside the walking corridor.
 for(const side of [-1,1]){
  for(let i=0;i<6;i++){
   const x=side*(6.3+i*1.65);
   box('piazza stone inlay',1.4,.015,1.4,x,.144,-59.8,i%2?stone:cream).rotation.y=Math.PI/4;
  }
  for(const x of [side*7.5,side*12.5]){
   cyl('urn pedestal',.85,.22,x,.23,-58.8,stone);
   cyl('garden urn',.95,.85,x,.76,-58.8,bronze,.68);
   orb('urn foliage',1.12,x,1.3,-58.8,green);
   for(let i=0;i<7;i++){const a=i*Math.PI*2/7;orb('urn blossom',.26,x+.42*Math.cos(a),1.55,-58.8+.42*Math.sin(a),pink);}
   collider('urn',1.1,1.6,1.1,x,-58.8);
  }
 }
 // Nave floor, inlaid center aisle, and an unobstructed five-unit entrance.
 box('nave marble floor',30,.08,21,0,.12,-73.5,marble);
 for(let i=0;i<14;i++)for(let j=0;j<5;j++) if((i+j)%2===0)box('inlaid floor square',1.95,.012,1.95,-12.87+i*1.98,.168,-81.8+j*3.8,stone);
 box('central prayer aisle',5.2,.015,17.5,0,.18,-72.9,red);
 for(const s of [-1,1])box('aisle gold border',.085,.018,17.5,s*2.51,.19,-72.9,gold);
 const wallH=10.2;
 const sideX=CHURCH.halfWidth-.33;
 for(const s of [-1,1]){
  layer=s<0?'left':'right';
  for(const span of wallSpans(-84,CHURCH.front,SIDE_DOORS,SIDE_DOOR_WIDTH)){
   box('side nave wall',.65,wallH,span.length,s*sideX,wallH/2,span.center,ivory);
   box('side wall base',.92,.48,span.length,s*sideX,.35,span.center,stone);
   collider('side wall segment',.65,wallH,span.length,s*sideX,span.center);
  }
  box('side wall cornice',.95,.42,21,s*sideX,10,-73.5,cream);
  for(const z of SIDE_DOORS){
   box('side portal lintel',.65,wallH-5.4,SIDE_DOOR_WIDTH,s*sideX,(wallH+5.4)/2,z,ivory);
   for(const dz of [-1,1]){
    box('stone portal jamb',1.00,4.05,.29,s*sideX,2.05,z+dz*1.8,cream);
    // Open walnut leaves sit against the wall, outside the free walking aperture.
    box('open side door leaf',1.50,3.7,.17,s*(sideX+.86),1.9,z+dz*1.96,wood);
    box('bronze door relief',1.30,3.1,.08,s*(sideX+.86),1.93,z+dz*2.06,bronze);
    orb('door handle',.13,s*(sideX+1.40),1.85,z+dz*1.81,gold);
   }
   tube('side portal rounded arch',Array.from({length:25},(_,i)=>{const a=i*Math.PI/24;return new Vector3(s*sideX,3.78+Math.sin(a)*1.8,z+Math.cos(a)*1.8);}),.20,cream);
   box('side entrance landing',3.5,.085,4.5,s*16.2,.095,z,marble);
   box('side entrance garden path',3.5,.065,3.5,s*19.5,.08,z,stone);
  }
 }
 layer='back';
 // Open the rear of the original nave into a longer sanctuary chapel.
 // Two narrow piers leave clear side aisles around the sanctuary reredos.
 for(const side of [-1,1]){
  box('rear sanctuary doorway side pier',5,wallH,.65,side*6,wallH/2,-83.65,ivory);
  collider('rear sanctuary doorway pier',5,wallH,.65,side*6,-83.65);
 }
 box('rear sanctuary doorway lintel',6,wallH-5.5,.65,0,(wallH+5.5)/2,-83.65,ivory);
 // Lintel stays decorative: a floor-based collider would block the doorway.
 // Twelve extra metres of walkable church floor reach toward the new sea
 // headland. Keep a 6m central aisle and clear passage through the arch.
 box('extended basilica rear chapel marble floor',30,.11,14,0,.12,-90.5,marble);
 box('extended basilica rear chapel center aisle',5.3,.025,12.6,0,.19,-90.5,red);
 for(const side of [-1,1]){
  box('extended basilica rear chapel wall',.65,wallH,14,side*sideX,wallH/2,-90.5,ivory);
  collider('extended rear chapel side wall',.65,wallH,14,side*sideX,-90.5);
  for(const z of [-87.6,-93.4]){
   box('extended chapel timber prayer bench',6,.62,1.2,side*8.7,.53,z,wood);
   box('extended chapel bench back',6,1.1,.22,side*8.7,1.1,z+.5,woodLight);
   // Prevent players walking through rear chapel seating; preserve the 5.3m center aisle.
   collider('extended chapel prayer bench',6,1.15,1.25,side*8.7,z);
  }
 }
 box('extended basilica sea-facing apse wall',30,wallH,.65,0,wallH/2,-97.65,ivory);
 collider('extended chapel rear wall',30,wallH,.65,0,-97.65);
 box('extended chapel vaulted ceiling beam',30,.35,.65,0,10,-97.65,cream);
 // The annex roof is part of the existing roof-cutaway layer.
 layer='roof';
 for(const side of [-1,1]){
  const rearRoof=box('extended basilica long pitched chapel roof',16.5,.3,14.4,
    side*7.5,11.62,-90.5,roof);
  rearRoof.rotation.z=side*-.24;
 }
 layer='back';
 box('rear cornice',30,.42,.96,0,10,-83.65,cream);
 layer='front';
 // Three fully open front portals, including the two large flanking entrances.
 const doorIntervals=[{center:FRONT_SIDE_DOORS[0],width:FRONT_SIDE_DOOR_WIDTH},{center:0,width:CHURCH.doorHalfWidth*2},{center:FRONT_SIDE_DOORS[1],width:FRONT_SIDE_DOOR_WIDTH}];
 let cursor=-15;
 for(const d of doorIntervals){
  const edge=d.center-d.width/2,w=edge-cursor;
  box('facade pier',w,wallH,.95,cursor+w/2,wallH/2,-63,ivory);
  collider('facade pier',w,wallH,.95,cursor+w/2,-63);
  cursor=d.center+d.width/2;
  const r=d.width/2;
  box('portal lintel',d.width,wallH-5.65,.95,d.center,(wallH+5.65)/2,-63,ivory);
  arch(d.center,-62.36,3.55,r,cream,.24);
  for(const s of [-1,1]){
   box('portal jamb',.24,3.6,.50,d.center+s*r,1.8,-62.38,cream);
   box('open front door leaf',.18,3.45,1.45,d.center+s*(r+.12),1.78,-61.93,wood);
   box('door leaf gilt panel',.09,2.89,1.12,d.center+s*(r+.23),1.80,-61.93,bronze);
  }
 }
 box('facade pier',15-cursor,wallH,.95,(15+cursor)/2,wallH/2,-63,ivory);
 collider('facade pier',15-cursor,wallH,.95,(15+cursor)/2,-63);
 for(const s of [-1,1])for(const x of [3.5,5.7,11.3,14.0])column(s*x,-62.25,9.4,.86);
 box('facade entablature',31,.56,1.45,0,9.35,-62.7,stone);box('facade cornice',31.6,.28,1.73,0,10.05,-62.7,cream);
 // Original facade craftsmanship: recessed rosettes, gilded roundels and
 // layered stone quoins. These are cosmetic and never narrow the three doors.
 // Keep them in the existing independently culled front layer.
 for(const x of [-13.35,-7.05,7.05,13.35]){
  for(const y of [1.15,3.25,5.35,7.45]){
   box('facade hand-cut limestone quoin',.55,.32,.14,x,y,-62.41,
     (Math.round(y*10)%2===0)?stone:cream);
  }
 }
 for(const x of [-9.5,0,9.5]){
  const disc=put(MeshBuilder.CreateTorus('basilica sculpted rose-window stone ring',{
    diameter:1.72,thickness:.19,tessellation:24
  },scene),x,7.32,-62.32,cream);
  disc.rotation.x=Math.PI/2;
  const inner=put(MeshBuilder.CreateTorus('basilica rose-window inner bronze filigree',{
    diameter:1.24,thickness:.10,tessellation:24
  },scene),x,7.32,-62.20,bronze);
  inner.rotation.x=Math.PI/2;
  for(let petal=0;petal<8;petal++){
   const a=petal*Math.PI/4;
   orb('basilica carved facade rose petal',.21,
     x+Math.cos(a)*.49,7.32+Math.sin(a)*.49,-62.16,gold);
  }
  orb('basilica carved rose-window boss',.31,x,7.32,-62.13,stone);
 }
 // A pair of warm stone wall lanterns frames the main entrance without
 // introducing extra real-time lights or expensive shadow casters.
 for(const x of [-3.15,3.15]){
  box('basilica exterior wall lantern bronze arm',.19,.16,.68,
    x,4.05,-62.10,bronze);
  cyl('basilica exterior lantern gilded finial',.38,.26,
    x,4.60,-61.80,gold,.20);
  orb('basilica exterior lantern amber glass',.54,x,4.31,-61.80,white);
  cyl('basilica exterior lantern carved bronze base',.42,.17,
    x,4.02,-61.80,bronze,.32);
 }
 const textTex=new DynamicTexture('basilica carved inscription',{width:1024,height:128},scene,false);
 textTex.drawText('B A Y A N I H A N   B A S I L I C A',null,84,'bold 54px Georgia','#73583c','#f5e4c8',true);
 const inscription=mat('inscription','#ffffff',0,.2);inscription.diffuseTexture=textTex;
 const sign=put(MeshBuilder.CreatePlane('basilica inscription',{width:13.5,height:.72,sideOrientation:Mesh.DOUBLESIDE},scene),0,8.84,-62.07,inscription);sign.rotation.y=Math.PI;
 // Tall stained windows, visible from both nave and gardens.
 const tex=new DynamicTexture('basilica stained rose glass',{width:128,height:256},scene,true);
 const ctx=tex.getContext() as CanvasRenderingContext2D;
 ctx.fillStyle='#57496c';ctx.fillRect(0,0,128,256);
 const panes=['#f4c95f','#6eb9cd','#c7728b','#90caa0','#a596dc'];
 for(let y=0;y<8;y++)for(let x=0;x<4;x++){ctx.fillStyle=panes[(x*2+y*3)%panes.length];ctx.beginPath();ctx.moveTo(x*32+16,y*32+2);ctx.lineTo(x*32+30,y*32+16);ctx.lineTo(x*32+16,y*32+30);ctx.lineTo(x*32+2,y*32+16);ctx.fill();}
 ctx.fillStyle='#ffefad';ctx.fillRect(60,25,8,195);ctx.fillRect(21,81,86,8);tex.update();glass.diffuseTexture=tex;glass.backFaceCulling=false;
 for(const s of [-1,1]){
  layer=s<0?'left':'right';
  for(const z of [-71.6,-81]){
   const x=s*(sideX-.37);
   for(const face of [-1,1]){
    const xx=face===1?x:s*(sideX+.375);
    const p=put(MeshBuilder.CreatePlane('basilica stained glass',{width:2.20,height:4.55,sideOrientation:Mesh.DOUBLESIDE},scene),xx,6.7,z,glass);p.rotation.y=Math.PI/2;
    for(const dz of [-1.20,1.20])box('window jamb',.17,4.72,.18,xx,6.7,z+dz,cream);
    box('window sill',.29,.19,2.6,xx,4.35,z,cream);box('window crown',.23,.18,2.6,xx,9.05,z,cream);
    orb('window keystone',.26,xx,9.24,z,cream);
   }
  }
 }
 // Roof layer can be cut away as the player walks inside.
 layer='roof';
 for(const s of [-1,1]){
  const pitch=box('sloped nave roof',16.5,.30,21.5,s*7.5,11.62,-73.5,roof);pitch.rotation.z=s*-0.24;
  box('eaves',.48,.45,22.1,s*15,10.22,-73.5,cream);
 }
 // Symmetrical campaniles, inspired by classical basilica architecture.
 for(const side of [-1,1]){
  const x=side*13.1,z=-65.5;
  box('bell tower pedestal',3.8,.45,3.8,x,10.4,z,stone);
  for(const dx of [-1.42,1.42])for(const dz of [-1.42,1.42]){
   box('campanile corner pier',.65,4.3,.65,x+dx,12.75,z+dz,ivory);
   box('campanile pier capital',.88,.28,.88,x+dx,14.85,z+dz,cream);
  }
  for(const dz of [-1.45,1.45])arch(x,z+dz,13.2,1.35,cream,.18);
  cyl('bronze bell',1.4,1.25,x,12.7,z,bronze,.78);
  orb('bell clapper',.26,x,11.98,z,gold);
  box('tower cornice',3.8,.38,3.8,x,15.1,z,cream);
  cyl('tower copper cupola',3.55,1.8,x,16.1,z,roof,.65);
  orb('tower finial',.36,x,17.12,z,gold);
  cross(x,17.85,z,.65,gold);
 }
 // Freestanding bell tower beside the extended church. Positioned on the
 // expanded headland, clear of the two open side-door approaches.
 layer='fixed';
 const bellX=23,bellZ=-90;
 box('sakristan bell tower stone footing',7,.55,7,bellX,.28,bellZ,stone);
 for(const dx of [-2.4,2.4])for(const dz of [-2.4,2.4]){
  box('sakristan bell tower pillar',.9,14,.9,bellX+dx,7.3,bellZ+dz,ivory);
  collider('sakristan tower pillar',.9,14,.9,bellX+dx,bellZ+dz);
 }
 for(const y of [5.2,10.4,14.4]){
  box('sakristan bell tower floor trim',6.5,.38,6.5,bellX,y,bellZ,cream);
 }
 // A visible rope lets the sakristan ring the elevated bell from the tower floor.
 const ropeMaterial=mat('bell rope natural hemp','#c5a47a');
 const bellRope=tube('sakristan bell rope',[
  new Vector3(bellX,1.1,bellZ-1.35),
  new Vector3(bellX,7,bellZ-1.35),
  new Vector3(bellX,12.1,bellZ-1.35)
 ],.055,ropeMaterial);
 // The rope is static and safe to merge; only the bell and clapper animate.
 void bellRope;
 const towerBell=cyl('sakristan bronze swinging bell',1.7,1.9,bellX,12.45,bellZ,bronze,.95);
 const bellClapper=orb('sakristan bell clapper',.38,bellX,11.3,bellZ,gold);
 cyl('sakristan bell tower roof',7.5,2.5,bellX,16,bellZ,roof,1.1);
 cross(bellX,18.2,bellZ,.85,gold);
 // Animated parts must not be merged with static stone and metal meshes:
 // merging would bake their positions and dispose the original references.
 layers.fixed=layers.fixed.filter(mesh=>mesh!==towerBell&&mesh!==bellClapper);
 // Visible ringing motion is driven by Dubai time in the render loop.
 const clockFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dubai',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 let bellClock=0,bellActive=false;
 const animateBell=(dt:number)=>{
  bellClock+=dt;
  if(bellClock>.4){
   const parts=clockFormat.formatToParts(new Date());
   const h=Number(parts.find(p=>p.type==='hour')?.value);
   const m=Number(parts.find(p=>p.type==='minute')?.value);
   bellActive=h===17&&m>=45&&m<47;
   bellClock=0;
  }
  towerBell.rotation.z=bellActive?Math.sin(performance.now()*.007)*.32:0;
  bellClapper.position.x=bellX+(bellActive?Math.sin(performance.now()*.007+.8)*.3:0);
 };
 layer='front';
 // Front classical triangular pediment, sculpted with stepped stone bands.
 for(let k=0;k<12;k++)box('pediment stone course',30.5*(1-k/12),.27,1.03,0,10.38+k*.30,-62.65,ivory);
 const gable=[new Vector3(-15.4,10.45,-62.04),new Vector3(0,13.95,-62.04),new Vector3(15.4,10.45,-62.04)];
 tube('gable carved molding',gable,.18,cream);
 cross(0,14.6,-62.65,.8,gold);
 // Ribbed dome and lantern; profile is generated rather than copied from a game.
 const domeZ=-75.2,baseY=12.45,dr=5.7;
 cyl('octagonal drum',11.7,2.15,0,baseY+.93,domeZ,ivory);
 cyl('drum lower cornice',12.05,.28,0,baseY+.06,domeZ,cream);cyl('drum upper cornice',12.1,.35,0,baseY+2.02,domeZ,cream);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const x=Math.cos(a)*5.82,z=domeZ+Math.sin(a)*5.82;cyl('dome drum pilaster',.43,1.75,x,baseY+1.01,z,cream);}
 const domeBase=baseY+2.16;
 const profile=Array.from({length:25},(_,i)=>{const a=i*Math.PI/48;return new Vector3(dr*Math.cos(a),6.1*Math.sin(a),0);});
 put(MeshBuilder.CreateLathe('basilica great dome',{shape:profile,tessellation:64,sideOrientation:Mesh.DOUBLESIDE},scene),0,domeBase,domeZ,roof);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const pts=Array.from({length:23},(_,j)=>{const t=j*Math.PI/44;return new Vector3((dr+.035)*Math.cos(t)*Math.cos(a),domeBase+6.13*Math.sin(t),domeZ+(dr+.035)*Math.cos(t)*Math.sin(a));});tube('dome ribs',pts,.115,bronze);}
 cyl('lantern base',2.0,.4,0,20.73,domeZ,cream);cyl('lantern',1.4,1.45,0,21.55,domeZ,ivory);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;cyl('lantern pilaster',.22,1.2,Math.cos(a)*.72,21.55,domeZ+Math.sin(a)*.72,cream);}
 cyl('lantern cap',1.85,.65,0,22.55,domeZ,roof,.25);orb('lantern finial',.36,0,23.04,domeZ,gold);cross(0,23.88,domeZ,1.0,gold);
 // Interior: symmetrical pews, side aisles, sanctuary, altar and candlelight.
 layer='fixed';
 for(const s of [-1,1]){
  for(const z of [-67.0,-70.3,-73.6]){
   const x=s*6.65;
   box('pew seat',7.0,.22,.77,x,.64,z,woodLight);box('pew back',7.0,.68,.19,x,1.03,z+.43,wood);
   for(const xx of [x-3.38,x+3.38]){box('pew carved end',.19,1.12,1.03,xx,.62,z,wood);box('pew leg',.16,.52,.77,xx,.31,z,wood);}
   collider('pew',7.0,1.15,1.12,x,z);
  }
  for(const z of [-65.3,-72,-79.1]){column(s*11.75,z,8.1,.83);collider('nave pillar',.95,8.1,.95,s*11.75,z);}
 }
 // The high nave is framed by gilded transverse arches; the roof remains independently cut away.
 for(const z of [-65.3,-72,-79.1]){
  tube('nave vault rib',Array.from({length:41},(_,i)=>{const a=i*Math.PI/40;return new Vector3(11.75*Math.cos(a),8.05+2.4*Math.sin(a),z);}),.23,cream);
  tube('nave vault gold molding',Array.from({length:41},(_,i)=>{const a=i*Math.PI/40;return new Vector3(11.75*Math.cos(a),8.05+2.4*Math.sin(a),z+.21);}),.055,gold);
 }
 // Keep fine carvings separate from exterior stone and gold that share their materials.
 layer='sanctuary';
 const sanctuary=sculptSanctuary(scene,{put,box,cyl,orb,tube,collider,arch,mat,materials:{ivory,cream,stone,bronze,gold,wood,marble,white,red}});
 // Batch static geometry by material and visibility layer for mobile performance.
 const batches:Record<Layer,Mesh[]>={fixed:[],sanctuary:[],roof:[],front:[],left:[],right:[],back:[]};
 for(const k of Object.keys(layers) as Layer[]){
  const byMaterial=new Map<StandardMaterial,Mesh[]>();
  for(const m of layers[k]){
   // The crucifix has one static pivot. Bake its final world scale before
   // grouping by paint. Never bake the swinging bell, candles or other rigs.
   if(m.parent?.name==='basilica proportionate crucifix group'){
    m.computeWorldMatrix(true);
    m.setParent(null);
    m.computeWorldMatrix(true);
   }
   if(m.parent||m.name.includes('living candle flame')){
    batches[k].push(m);
    continue;
   }
   const material=m.material as StandardMaterial;
   const group=byMaterial.get(material)||[];
   group.push(m);byMaterial.set(material,group);
  }
  for(const [,group] of compatibleBatches(byMaterial)){
   // Merge only compatible geometry, preserving originals if a mobile GPU rejects a batch.
   let merged: Mesh | null = null;
   try {
    merged=group.length>1?Mesh.MergeMeshes(group,false,true):group[0];
    if(merged && group.length>1) for(const original of group) original.dispose();
   } catch(error) { console.warn('Basilica batch fallback',error); }

   if(merged){merged.name='basilica '+k+' '+merged.material?.name;merged.isPickable=false;merged.receiveShadows=true;batches[k].push(merged);}else batches[k].push(...group);
  }
 }
 const show=(k:Layer,visible:boolean)=>{for(const m of batches[k])if(m.isEnabled()!==visible)m.setEnabled(visible);};
 const ui=document.createElement('div');ui.className='basilica-ui';
 ui.innerHTML='<div class="basilica-location" hidden>✦ LITTLE VATICAN · BAYANIHAN BASILICA</div><button type="button" class="basilica-pray" hidden>✝ Pray at the altar</button><button type="button" class="basilica-light-candle" hidden>🕯 Light a candle</button><div class="basilica-shade" hidden><section class="basilica-card" role="dialog" aria-modal="true" aria-labelledby="basilica-prayer-title"><button class="basilica-close" aria-label="Close prayer" type="button">×</button><div class="basilica-symbol">✝</div><small>BAYANIHAN BASILICA</small><h2 id="basilica-prayer-title">A Moment of Prayer</h2><p></p><button class="basilica-amen" type="button">Amen</button></section></div>';
 document.body.appendChild(ui);
 const location=ui.querySelector<HTMLElement>('.basilica-location')!,pray=ui.querySelector<HTMLButtonElement>('.basilica-pray')!,shade=ui.querySelector<HTMLElement>('.basilica-shade')!,amen=ui.querySelector<HTMLButtonElement>('.basilica-amen')!;
 const lightCandle=ui.querySelector<HTMLButtonElement>('.basilica-light-candle')!;
 lightCandle.addEventListener('click',()=>{if(!blocked()&&shade.hidden&&canLightCandle(player.position.x,player.position.z)){sanctuary.lightVotive();lightCandle.textContent=sanctuary.isFull()?'All candles are lit':'🕯 Light another candle';}});
 ui.querySelector('p')!.textContent=CHURCH_PRAYER;
 const close=()=>{shade.hidden=true;reset();};
 pray.addEventListener('click',()=>{if(blocked()||!canPrayAtChurch(player.position.x,player.position.z))return;reset();player.rotation.y=Math.PI;shade.hidden=false;pray.hidden=true;amen.focus();});
 amen.addEventListener('click',close);ui.querySelector('.basilica-close')!.addEventListener('click',close);
 shade.addEventListener('click',e=>{if(e.target===shade)close();});ui.addEventListener('keydown',e=>{if(e.key==='Escape'&&!shade.hidden)close();});
 let inside=false,oldRadius=camera.radius,oldBeta=camera.beta;
 let churchVisible=true;
 let altarVisible=true;
 return {isPraying:()=>!shade.hidden,update(dt:number){
  const {x,z}=player.position;
  // The basilica's silhouette should remain visible from the entrance, but
  // there is no reason to draw its interior from another island. Two-radius
  // hysteresis stops flicker while crossing the visibility boundary.
  const d2=x*x+(z+80)*(z+80);
  const threshold=churchVisible?174:158;
  const nearby=d2<threshold*threshold;
  if(nearby!==churchVisible){
    churchVisible=nearby;
    show('fixed',nearby);
    for(const k of ['roof','front','left','right','back'] as const)show(k,false);
    if(nearby)show('roof',true);
    // Invisible physical boundaries are restored well before someone could
    // reach the piazza or side entrances. No public route is closed.
    for(const collision of churchColliders)collision.setEnabled(nearby);
  }
  // Show the sanctuary well before the forecourt, including a zoomed-in
  // approach from the street. The two radii prevent boundary flicker.
  const seeAltar=d2<(altarVisible?64:54)**2&&!rearWallHidesAltar(x,z,camera.position);
  if(seeAltar!==altarVisible){
    altarVisible=seeAltar;
    show('sanctuary',seeAltar);
  }
  if(!nearby){
    if(inside){
      camera.radius=oldRadius;camera.beta=oldBeta;
      if(!shade.hidden)close();
      inside=false;
    }
    sanctuary.update(dt,false,false);
    location.hidden=true;pray.hidden=true;lightCandle.hidden=true;
    return;
  }
  animateBell(dt);
  sanctuary.update(dt,altarVisible&&Math.abs(x)<27&&z<-49,altarVisible);const now=isInsideChurch(x,z);
  if(now!==inside){
   if(now){oldRadius=camera.radius;oldBeta=camera.beta;camera.radius=Math.min(Math.max(camera.radius,6.5),12);camera.beta=Math.min(Math.max(camera.beta,1.08),1.43); // Preserve the player's orbit heading.
   }
   else {camera.radius=oldRadius;camera.beta=oldBeta;if(!shade.hidden)close();}
   inside=now;show('roof',!inside);
  }
  // Keep the walls physically solid but cut away only a wall between the player and orbit camera.
  const p=camera.position;
  // Only cut away the roof inside the nave; exterior bell tower and chapel
  // remain visible without changing the camera's user-controlled orbit.
  show('front',!inside||p.z<CHURCH.front-.3);show('back',!inside||p.z>CHURCH.back+.3);
  show('left',!inside||p.x>-14.3);show('right',!inside||p.x<14.3);
  location.hidden=blocked()||!shade.hidden||!(Math.abs(x)<19&&z<-50);
  pray.hidden=blocked()||!shade.hidden||!canPrayAtChurch(x,z);
  lightCandle.hidden=blocked()||!shade.hidden||!canLightCandle(x,z);lightCandle.disabled=sanctuary.isFull();
 }};
}
