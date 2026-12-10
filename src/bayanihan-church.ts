import { AbstractMesh, ArcRotateCamera, Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, Vector3 } from '@babylonjs/core';
import { CHURCH, CHURCH_PRAYER, isInsideChurch, canPrayAtChurch } from './bayanihan-church-state';
import './bayanihan-church.css';

/** Original, classical miniature basilica; independent render layers and physical walls. */
export function createBayanihanChurch(scene:Scene,player:AbstractMesh,camera:ArcRotateCamera,reset:()=>void,blocked:()=>boolean) {
 const mat=(name:string,hex:string,gloss=.12,emissive=0)=>{
  const m=new StandardMaterial('basilica '+name,scene);m.diffuseColor=Color3.FromHexString(hex);m.specularColor=new Color3(gloss,gloss,gloss);m.emissiveColor=m.diffuseColor.scale(emissive);return m;
 };
 const ivory=mat('travertine','#f5e4c8'), cream=mat('cream molding','#fff3db'), stone=mat('warm stone','#d5b995'), dark=mat('carved stone','#927c64'), roof=mat('copper blue','#478a98',.42), bronze=mat('bronze','#b18b49',.45), gold=mat('gilding','#ebbf6d',.48), wood=mat('polished walnut','#775139',.24), woodLight=mat('pew trim','#a6754b'), marble=mat('marble','#e9d8b9',.3), red=mat('sanctuary carpet','#9c454e'), white=mat('altar linen','#fffae7'), green=mat('garden hedge','#497c53'), pink=mat('garden roses','#eaa19d'), glass=mat('stained glass','#fff',.1,.55);
 type Layer='fixed'|'roof'|'front'|'left'|'right'|'back';
 const layers:Record<Layer,Mesh[]>={fixed:[],roof:[],front:[],left:[],right:[],back:[]};
 let layer:Layer='fixed';
 const put=(m:Mesh,x:number,y:number,z:number,material:StandardMaterial)=>{m.position.set(x,y,z);m.material=material;m.isPickable=false;layers[layer].push(m);return m;};
 const box=(n:string,w:number,h:number,d:number,x:number,y:number,z:number,m:StandardMaterial)=>put(MeshBuilder.CreateBox('basilica '+n,{width:w,height:h,depth:d},scene),x,y,z,m);
 const cyl=(n:string,d:number,h:number,x:number,y:number,z:number,m:StandardMaterial,top=d)=>put(MeshBuilder.CreateCylinder('basilica '+n,{diameterBottom:d,diameterTop:top,height:h,tessellation:24},scene),x,y,z,m);
 const orb=(n:string,d:number,x:number,y:number,z:number,m:StandardMaterial)=>put(MeshBuilder.CreateSphere('basilica '+n,{diameter:d,segments:12},scene),x,y,z,m);
 const tube=(n:string,points:Vector3[],r:number,m:StandardMaterial)=>put(MeshBuilder.CreateTube('basilica '+n,{path:points,radius:r,tessellation:8},scene),0,0,0,m);
 const collider=(n:string,w:number,h:number,d:number,x:number,z:number)=>{const m=MeshBuilder.CreateBox('basilica '+n+' collision',{width:w,height:h,depth:d},scene);m.position.set(x,h/2,z);m.isVisible=false;m.isPickable=false;m.checkCollisions=true;};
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
 box('piazza',39,.09,8,0,.09,-63,marble);
 box('porch',25,.10,3.2,0,.12,-61.6,cream);
 for(const s of [-1,1]){
  for(let j=0;j<7;j++){
   const a=j*Math.PI/12, x=s*(12.4+5.9*Math.sin(a)),z=-64+4.3*(1-Math.cos(a));
   column(x,z,3.8,.65);collider('plaza column',.86,3.8,.86,x,z);
   box('colonnade entablature',1.75,.28,1.25,x,3.95,z,ivory).rotation.y=s*a*.6;
   box('colonnade cornice',1.85,.12,1.40,x,4.14,z,cream).rotation.y=s*a*.6;
   if(j%2===0)orb('balustrade finial',.36,x,4.41,z,stone);
  }
  for(const z of [-65.5,-68,-70.5]){
   box('flower planter',2.2,.50,1.55,s*16.2,.31,z,stone);
   for(let k=0;k<5;k++){orb('trimmed hedge',.75,s*16.2+(k-2)*.38,.77,z,green);orb('roses',.22,s*16.2+(k-2)*.38,1.14,z,pink);}
   collider('planter',2.2,.5,1.55,s*16.2,z);
  }
 }
 // Nave floor, inlaid center aisle, and an unobstructed five-unit entrance.
 box('nave marble floor',22,.08,21,0,.12,-73.5,marble);
 for(let i=0;i<10;i++)for(let j=0;j<5;j++) if((i+j)%2===0)box('inlaid floor square',1.95,.012,1.95,-8.9+i*1.98,.168,-81.8+j*3.8,stone);
 box('central prayer aisle',3.4,.015,17.5,0,.18,-72.9,red);
 for(const s of [-1,1])box('aisle gold border',.085,.018,17.5,s*1.61,.19,-72.9,gold);
 const wallH=8.0;
 for(const s of [-1,1]){
  layer=s<0?'left':'right';
  box('side nave wall',.65,wallH,21,s*10.7,wallH/2,-73.5,ivory);
  box('side wall base',.92,.48,21,s*10.7,.35,-73.5,stone);
  box('side wall cornice',.95,.42,21,s*10.7,7.8,-73.5,cream);
  collider('side wall',.65,wallH,21,s*10.7,-73.5);
 }
 layer='back';
 box('rear sanctuary wall',22,wallH,.65,0,wallH/2,-83.65,ivory);collider('rear wall',22,wallH,.65,0,-83.65);
 box('rear cornice',22,.42,.96,0,7.8,-83.65,cream);
 layer='front';
 for(const s of [-1,1]){
  box('facade pier',8.3,8.3,.95,s*6.65,4.15,-63,ivory);
  collider('facade pier',8.3,8.3,.95,s*6.65,-63);
  for(const x of [3.7,7.8,10.2])column(s*x,-62.25,7.3,1.03);
  box('side door bronze panel',2.05,3.7,.13,s*6.2,1.98,-62.47,wood);
  arch(s*6.2,-62.38,3.2,1.08,cream,.19);
  box('door surround',.18,3.2,.23,s*5.12,1.65,-62.37,cream);box('door surround',.18,3.2,.23,s*7.28,1.65,-62.37,cream);
  orb('door knob',.16,s*6.2+.33,1.7,-62.3,gold);
 }
 box('door lintel',5,3.9,.95,0,6.35,-63,ivory);
 arch(0,-62.4,3.15,2.48,cream,.23);
 for(const s of [-1,1])box('portal jamb',.29,3.2,.50,s*2.48,1.6,-62.4,cream);
 box('facade entablature',23,.56,1.45,0,7.6,-62.7,stone);box('facade cornice',23.6,.28,1.73,0,8.1,-62.7,cream);
 const textTex=new DynamicTexture('basilica carved inscription',{width:1024,height:128},scene,false);
 textTex.drawText('B A Y A N I H A N   B A S I L I C A',null,84,'bold 54px Georgia','#73583c','#f5e4c8',true);
 const inscription=mat('inscription','#ffffff',0,.2);inscription.diffuseTexture=textTex;
 const sign=put(MeshBuilder.CreatePlane('basilica inscription',{width:13.5,height:.72,sideOrientation:Mesh.DOUBLESIDE},scene),0,7.11,-62.07,inscription);sign.rotation.y=Math.PI;
 // Tall stained windows, visible from both nave and gardens.
 const tex=new DynamicTexture('basilica stained rose glass',{width:128,height:256},scene,false);
 const ctx=tex.getContext() as CanvasRenderingContext2D;
 ctx.fillStyle='#57496c';ctx.fillRect(0,0,128,256);
 const panes=['#f4c95f','#6eb9cd','#c7728b','#90caa0','#a596dc'];
 for(let y=0;y<8;y++)for(let x=0;x<4;x++){ctx.fillStyle=panes[(x*2+y*3)%panes.length];ctx.beginPath();ctx.moveTo(x*32+16,y*32+2);ctx.lineTo(x*32+30,y*32+16);ctx.lineTo(x*32+16,y*32+30);ctx.lineTo(x*32+2,y*32+16);ctx.fill();}
 ctx.fillStyle='#ffefad';ctx.fillRect(60,25,8,195);ctx.fillRect(21,81,86,8);tex.update();glass.diffuseTexture=tex;glass.backFaceCulling=false;
 for(const s of [-1,1]){
  layer=s<0?'left':'right';
  for(const z of [-67,-72,-77,-81]){
   const x=s*10.32;
   for(const face of [-1,1]){
    const xx=face===1?x:s*11.045;
    const p=put(MeshBuilder.CreatePlane('basilica stained glass',{width:1.70,height:3.15,sideOrientation:Mesh.DOUBLESIDE},scene),xx,5.12,z,glass);p.rotation.y=Math.PI/2;
    for(const dz of [-.94,.94])box('window jamb',.17,3.43,.18,xx,5.12,z+dz,cream);
    box('window sill',.29,.19,2.12,xx,3.46,z,cream);box('window crown',.23,.18,2.12,xx,6.77,z,cream);
    orb('window keystone',.26,xx,6.98,z,cream);
   }
  }
 }
 // Roof layer can be cut away as the player walks inside.
 layer='roof';
 for(const s of [-1,1]){
  const pitch=box('sloped nave roof',12.5,.30,21.5,s*5.8,9.45,-73.5,roof);pitch.rotation.z=s*-0.24;
  box('eaves',.48,.45,22.1,s*11,8.22,-73.5,cream);
 }
 // Front classical triangular pediment, sculpted with stepped stone bands.
 for(let k=0;k<12;k++)box('pediment stone course',22.5*(1-k/12),.27,1.03,0,8.43+k*.26,-62.65,ivory);
 const gable=[new Vector3(-11.4,8.45,-62.04),new Vector3(0,11.65,-62.04),new Vector3(11.4,8.45,-62.04)];
 tube('gable carved molding',gable,.18,cream);
 cross(0,12.15,-62.65,.8,gold);
 // Ribbed dome and lantern; profile is generated rather than copied from a game.
 const domeZ=-75.2,baseY=10.05,dr=5.7;
 cyl('octagonal drum',11.7,2.15,0,baseY+.93,domeZ,ivory);
 cyl('drum lower cornice',12.05,.28,0,baseY+.06,domeZ,cream);cyl('drum upper cornice',12.1,.35,0,baseY+2.02,domeZ,cream);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const x=Math.cos(a)*5.82,z=domeZ+Math.sin(a)*5.82;cyl('dome drum pilaster',.43,1.75,x,baseY+1.01,z,cream);}
 const domeBase=baseY+2.16;
 const profile=Array.from({length:25},(_,i)=>{const a=i*Math.PI/48;return new Vector3(dr*Math.cos(a),6.1*Math.sin(a),0);});
 put(MeshBuilder.CreateLathe('basilica great dome',{shape:profile,tessellation:64,sideOrientation:Mesh.DOUBLESIDE},scene),0,domeBase,domeZ,roof);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const pts=Array.from({length:23},(_,j)=>{const t=j*Math.PI/44;return new Vector3((dr+.035)*Math.cos(t)*Math.cos(a),domeBase+6.13*Math.sin(t),domeZ+(dr+.035)*Math.cos(t)*Math.sin(a));});tube('dome ribs',pts,.115,bronze);}
 cyl('lantern base',2.0,.4,0,18.33,domeZ,cream);cyl('lantern',1.4,1.45,0,19.15,domeZ,ivory);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;cyl('lantern pilaster',.22,1.2,Math.cos(a)*.72,19.15,domeZ+Math.sin(a)*.72,cream);}
 cyl('lantern cap',1.85,.65,0,20.15,domeZ,roof,.25);orb('lantern finial',.36,0,20.64,domeZ,gold);cross(0,21.48,domeZ,1.0,gold);
 // Interior: symmetrical pews, side aisles, sanctuary, altar and candlelight.
 layer='fixed';
 for(const s of [-1,1]){
  for(const z of [-67.0,-70.3,-73.6]){
   const x=s*5.0;
   box('pew seat',4.6,.22,.77,x,.64,z,woodLight);box('pew back',4.6,.68,.19,x,1.03,z+.43,wood);
   for(const xx of [x-2.18,x+2.18]){box('pew carved end',.19,1.12,1.03,xx,.62,z,wood);box('pew leg',.16,.52,.77,xx,.31,z,wood);}
   collider('pew',4.6,1.15,1.12,x,z);
  }
  for(const z of [-65.6,-72,-78.7]){column(s*8.7,z,7.3,.65);collider('nave pillar',.85,7.3,.85,s*8.7,z);}
 }
 box('sanctuary dais',11,.10,4.2,0,.15,-81.1,cream);
 box('altar table',3.5,.27,1.25,0,1.25,-80.8,marble);
 box('altar pedestal',2.15,1.03,.78,0,.65,-80.8,stone);
 box('altar linen',3.57,.065,1.30,0,1.42,-80.8,white);
 collider('altar',3.5,1.5,1.25,0,-80.8);
 box('sanctuary reredos',4.2,5.7,.35,0,3.2,-83.12,cream);
 cross(0,4.15,-82.86,2.0,wood);
 // Discreet sculptural Christ figure on the crucifix.
 const figure=mat('crucifix figure','#d8bd96',.12);
 orb('crucifix head',.42,0,4.85,-82.65,figure);
 box('crucifix body',.37,.94,.23,0,4.23,-82.65,figure);
 box('crucifix arms',1.52,.16,.19,0,4.54,-82.65,figure);
 box('crucifix legs',.24,.69,.18,0,3.57,-82.65,figure);
 const flame=mat('candle glow','#ffd57a',.1,.9);
 for(const s of [-1,1])for(const x of [s*1.2,s*3.1]){
  const z=-80.9,y=Math.abs(x)>2?.25:1.46;
  if(y<1){cyl('candle pedestal',.44,.90,x,.63,z,bronze);cyl('candle saucer',.39,.12,x,1.12,z,gold);}
  const base=y<1?1.2:y;cyl('votive candle',.16,.48,x,base+.24,z,white);const f=orb('candle flame',.19,x,base+.57,z,flame);f.scaling.y=1.7;
 }
 // Batch static geometry by material and visibility layer for mobile performance.
 const batches:Record<Layer,Mesh[]>={fixed:[],roof:[],front:[],left:[],right:[],back:[]};
 for(const k of Object.keys(layers) as Layer[]){
  const byMaterial=new Map<StandardMaterial,Mesh[]>();
  for(const m of layers[k]){const material=m.material as StandardMaterial;const group=byMaterial.get(material)||[];group.push(m);byMaterial.set(material,group);}
  for(const group of byMaterial.values()){
   const merged=group.length>1?Mesh.MergeMeshes(group,true,true):group[0];
   if(merged){merged.name='basilica '+k+' '+merged.material?.name;merged.isPickable=false;merged.receiveShadows=true;batches[k].push(merged);}else batches[k].push(...group);
  }
 }
 const show=(k:Layer,visible:boolean)=>{for(const m of batches[k])if(m.isEnabled()!==visible)m.setEnabled(visible);};
 const ui=document.createElement('div');ui.className='basilica-ui';
 ui.innerHTML='<div class="basilica-location" hidden>✦ LITTLE VATICAN · BAYANIHAN BASILICA</div><button type="button" class="basilica-pray" hidden>✝ Pray at the altar</button><div class="basilica-shade" hidden><section class="basilica-card" role="dialog" aria-modal="true" aria-labelledby="basilica-prayer-title"><button class="basilica-close" aria-label="Close prayer" type="button">×</button><div class="basilica-symbol">✝</div><small>BAYANIHAN BASILICA</small><h2 id="basilica-prayer-title">A Moment of Prayer</h2><p></p><button class="basilica-amen" type="button">Amen</button></section></div>';
 document.body.appendChild(ui);
 const location=ui.querySelector<HTMLElement>('.basilica-location')!,pray=ui.querySelector<HTMLButtonElement>('.basilica-pray')!,shade=ui.querySelector<HTMLElement>('.basilica-shade')!,amen=ui.querySelector<HTMLButtonElement>('.basilica-amen')!;
 ui.querySelector('p')!.textContent=CHURCH_PRAYER;
 const close=()=>{shade.hidden=true;reset();};
 pray.addEventListener('click',()=>{if(blocked()||!canPrayAtChurch(player.position.x,player.position.z))return;reset();player.rotation.y=Math.PI;shade.hidden=false;pray.hidden=true;amen.focus();});
 amen.addEventListener('click',close);ui.querySelector('.basilica-close')!.addEventListener('click',close);
 shade.addEventListener('click',e=>{if(e.target===shade)close();});ui.addEventListener('keydown',e=>{if(e.key==='Escape'&&!shade.hidden)close();});
 let inside=false,oldRadius=camera.radius,oldBeta=camera.beta;
 return {isPraying:()=>!shade.hidden,update(){
  const {x,z}=player.position;const now=isInsideChurch(x,z);
  if(now!==inside){
   if(now){oldRadius=camera.radius;oldBeta=camera.beta;camera.radius=7.5;camera.beta=1.24;camera.alpha=Math.PI/2;}
   else {camera.radius=oldRadius;camera.beta=oldBeta;if(!shade.hidden)close();}
   inside=now;show('roof',!inside);
  }
  // Keep the walls physically solid but cut away only a wall between the player and orbit camera.
  const p=camera.position;
  show('front',!inside||p.z<CHURCH.front-.3);show('back',!inside||p.z>CHURCH.back+.3);
  show('left',!inside||p.x>-10.3);show('right',!inside||p.x<10.3);
  location.hidden=blocked()||!shade.hidden||!(Math.abs(x)<19&&z<-50);
  pray.hidden=blocked()||!shade.hidden||!canPrayAtChurch(x,z);
 }};
}
