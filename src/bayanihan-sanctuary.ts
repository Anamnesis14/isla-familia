import { Color3, DynamicTexture, Mesh, MeshBuilder, PointLight, Quaternion, Scene, StandardMaterial, TransformNode, Vector3, VertexData } from '@babylonjs/core';

type Material = StandardMaterial;
type SanctuaryKit = {
 put:(m:Mesh,x:number,y:number,z:number,material:Material)=>Mesh;
 box:(n:string,w:number,h:number,d:number,x:number,y:number,z:number,m:Material)=>Mesh;
 cyl:(n:string,d:number,h:number,x:number,y:number,z:number,m:Material,top?:number)=>Mesh;
 orb:(n:string,d:number,x:number,y:number,z:number,m:Material)=>Mesh;
 tube:(n:string,p:Vector3[],r:number,m:Material)=>Mesh;
 collider:(n:string,w:number,h:number,d:number,x:number,z:number)=>void;
 arch:(x:number,z:number,base:number,r:number,m:Material,rad?:number)=>void;
 mat:(name:string,hex:string,gloss?:number,emissive?:number)=>Material;
 materials:Record<'ivory'|'cream'|'stone'|'bronze'|'gold'|'wood'|'marble'|'white'|'red',Material>;
};

/** Original polychrome sculptures. Anatomical volumes, folded robes and carved sanctuary furniture. */
export function sculptSanctuary(scene:Scene,k:SanctuaryKit){
 const {put,box,cyl,orb,tube,collider,arch,mat}=k;
 const {ivory,cream,stone,bronze,gold,wood,white,red}=k.materials;
 const marble=mat('sanctuary polished veined marble','#ffffff',.37);
 const marbleTexture=new DynamicTexture('hand-painted sanctuary marble',{width:256,height:256},scene,true);
 const mc=marbleTexture.getContext() as CanvasRenderingContext2D;
 mc.fillStyle='#f1e6d6';mc.fillRect(0,0,256,256);
 for(let i=0;i<22;i++){
  mc.beginPath();mc.strokeStyle=i%4===0?'rgba(157,128,106,.27)':'rgba(171,146,124,.13)';mc.lineWidth=i%4===0?1.35:.55;
  const offset=(i*37)%256;
  for(let j=0;j<=32;j++){const x=j*8,y=(offset+j*5.3+Math.sin(j*.43+i)*11+Math.sin(j*1.1+i)*2.6);if(j===0)mc.moveTo(x,y);else mc.lineTo(x,y);}
  mc.stroke();
 }
 marbleTexture.update();marble.diffuseTexture=marbleTexture;
 const skin=mat('polychrome flesh','#d5af8e',.16), skinShade=mat('carved facial details','#a97b61',.14);
 const hair=mat('dark carved hair','#634632',.18), eyes=mat('sculpted eyes','#554035',.08);
 const blue=mat('Marian blue mantle','#668faf',.19), blueShadow=mat('Marian mantle fold','#416d91',.19);
 const robe=mat('ivory garment','#f6ebd3',.14), brown=mat('Franciscan habit','#89634b',.1);
 const darkBrown=mat('Carmelite mantle','#72543f',.1), green=mat('Joseph green robe','#728c6e',.12);
 const burgundy=mat('Joseph red mantle','#b36659',.12), rose=mat('petals','#d88a94'), leaf=mat('lily leaves','#6b934e');
 const flame=mat('candle glow','#ffd78b',.1,.9);
 const livingFlames:Mesh[]=[];const votives:Mesh[]=[];
 const light=new PointLight('basilica warm altar candlelight',new Vector3(0,2.9,-79.7),scene);light.diffuse=Color3.FromHexString('#ffb765');light.range=7;light.intensity=.48;
 const liveFlame=(x:number,y:number,z:number)=>{const f=MeshBuilder.CreateSphere('basilica living candle flame',{diameter:1,segments:5},scene);f.position.set(x,y,z);f.scaling.set(.115,.22,.115);f.material=flame;f.isPickable=false;livingFlames.push(f);return f;};
 const vec=(x:number,y:number,z:number)=>new Vector3(x,y,z);
 const ell=(n:string,x:number,y:number,z:number,w:number,h:number,d:number,m:Material)=>{
  const mesh=put(MeshBuilder.CreateSphere('basilica '+n,{diameter:1,segments:Math.max(w,h,d)<.16?2:Math.max(w,h,d)<.46?5:10},scene),x,y,z,m);
  mesh.scaling.set(w,h,d);return mesh;
 };
 const limb=(n:string,a:Vector3,b:Vector3,w:number,d:number,m:Material)=>{
  const v=b.subtract(a),c=a.add(b).scale(.5);
  const mesh=ell(n,c.x,c.y,c.z,w,v.length()+w*.30,d,m);
  const dir=v.normalize(),axis=Vector3.Cross(Vector3.Up(),dir);
  if(axis.lengthSquared()>.00001)mesh.rotationQuaternion=Quaternion.RotationAxis(axis.normalize(),Math.acos(Math.max(-1,Math.min(1,Vector3.Dot(Vector3.Up(),dir)))));
  return mesh;
 };
 // A closed sculpted garment surface: angular pleats vary in amplitude and phase by height.
 function drape(n:string,x:number,y:number,z:number,s:number,rings:number[][],m:Material,folds=11){
  const sides=48,positions:number[]=[],indices:number[]=[],normals:number[]=[];
  for(let j=0;j<rings.length;j++){
   const [h,rx,rz,amp]=rings[j];
   for(let i=0;i<=sides;i++){
    const a=2*Math.PI*i/sides;
    const pleat=1+amp*Math.cos(folds*a+j*.34)+amp*.34*Math.sin(3*a+j*.6);
    positions.push(s*rx*Math.cos(a)*pleat,s*h,s*rz*Math.sin(a)*pleat);
    if(j&&i){const q=j*(sides+1)+i;indices.push(q,q-1,q-sides-2,q,q-sides-2,q-sides-1);}
   }
  }
  VertexData.ComputeNormals(positions,indices,normals);
  const mesh=new Mesh('basilica carved '+n,scene),data=new VertexData();data.positions=positions;data.indices=indices;data.normals=normals;data.applyToMesh(mesh);
  // Double-sided folds are important on open robe hems.
  m.backFaceCulling=false;
  return put(mesh,x,y,z,m);
 }
 const halo=(name:string,x:number,y:number,z:number,d:number)=>{
  const ring=put(MeshBuilder.CreateTorus('basilica '+name,{diameter:d,thickness:.055,tessellation:24},scene),x,y,z,gold);ring.rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;orb('halo gold bead',.055,x+Math.cos(a)*d*.50,y+Math.sin(a)*d*.50,z,gold);}
 };
 // Carved head with human proportions, rather than a featureless sphere.
 function face(name:string,x:number,y:number,z:number,s:number,beard:boolean,tilt=0){
  ell(name+' neck',x,y-.19*s,z,.19*s,.30*s,.18*s,skin);
  ell(name+' oval head',x,y,z,.35*s,.48*s,.33*s,skin).rotation.z=tilt;
  ell(name+' jaw',x,y-.12*s,z+.025*s,.29*s,.25*s,.29*s,skin);
  // Soft, human-shaped brow and chin rather than a perfectly spherical face.
  ell(name+' chin',x,y-.265*s,z+.09*s,.18*s,.075*s,.16*s,skin);
  ell(name+' forehead',x,y+.125*s,z+.095*s,.255*s,.15*s,.18*s,skin);
  ell(name+' hair crown',x,y+.14*s,z-.055*s,.37*s,.26*s,.34*s,hair);
  for(const sign of [-1,1]){
   ell(name+' ear',x+sign*.168*s,y-.015*s,z,.075*s,.14*s,.085*s,skin);
   ell(name+' hair side',x+sign*.151*s,y+.06*s,z-.062*s,.10*s,.26*s,.12*s,hair);
   ell(name+' eyelid',x+sign*.077*s,y+.014*s,z+.144*s,.073*s,.022*s,.022*s,skinShade);
   ell(name+' eye',x+sign*.077*s,y+.008*s,z+.156*s,.046*s,.014*s,.013*s,eyes);
   ell(name+' brow',x+sign*.076*s,y+.063*s,z+.137*s,.086*s,.018*s,.018*s,hair).rotation.z=sign*.09;
  }
  ell(name+' nose',x,y-.035*s,z+.174*s,.059*s,.107*s,.084*s,skin);
  // Subtle sculpted anatomy adds a human face at close mobile camera range.
  ell(name+' nose bridge',x,y+.017*s,z+.16*s,.043*s,.135*s,.055*s,skin);
  ell(name+' nose tip',x,y-.061*s,z+.211*s,.068*s,.051*s,.056*s,skin);
  for(const side of [-1,1]){
   ell(name+' nostril',x+side*.035*s,y-.091*s,z+.232*s,.018*s,.009*s,.01*s,skinShade);
   ell(name+' cheek',x+side*.113*s,y-.085*s,z+.103*s,.115*s,.09*s,.071*s,skin);
   ell(name+' lower eyelid',x+side*.077*s,y-.014*s,z+.162*s,.064*s,.012*s,.012*s,skinShade);
  }
  ell(name+' lips',x,y-.119*s,z+.15*s,.09*s,.021*s,.023*s,skinShade);
  if(beard){
   ell(name+' beard',x,y-.155*s,z+.067*s,.23*s,.23*s,.17*s,hair);
   ell(name+' moustache',x,y-.098*s,z+.168*s,.145*s,.034*s,.043*s,hair);
  }
 }
 // Carved limestone finish: restrained variation helps the figures read as
 // sculpture instead of glossy cartoon characters on mobile screens.
 skin.specularColor=Color3.FromHexString('#29231e');
 skinShade.specularColor=Color3.FromHexString('#1b1715');
 robe.specularColor=Color3.FromHexString('#25221d');
 blue.specularColor=Color3.FromHexString('#272b30');
 const sanctuaryVeil=mat('altar rose marble','#c6998c',.32);
 const plaque=mat('rich sanctuary recess','#426968',.13);
 // Layered altar dais and carved reredos, pilasters, arches and gilded detailing.
 box('sanctuary broad marble dais',26,.11,4.6,0,.16,-81.45,marble);
 box('sanctuary inner step',15.8,.12,3.55,0,.23,-81.75,cream);
 box('sanctuary carpet runner',5.2,.025,4.1,0,.29,-81.55,red);
 box('main carved reredos panel',10.0,8.6,.32,0,4.55,-83.15,cream);
 box('main reredos deep teal recess',6.9,6.7,.25,0,4.5,-82.95,plaque);
 for(const x of [-4.2,4.2]){
  box('reredos pilaster base',1.0,.4,.69,x,.7,-82.8,stone);
  cyl('reredos marble shaft',.55,7.2,x,4.55,-82.78,sanctuaryVeil,.47);
  cyl('reredos gilded collar',.73,.23,x,8.0,-82.78,gold);
  box('reredos carved capital',.86,.34,.74,x,8.25,-82.78,cream);
 }
 arch(0,-82.76,5.65,3.55,gold,.12);
 box('reredos entablature',10.3,.36,.8,0,8.85,-82.78,ivory);
 box('reredos gold cornice',10.6,.12,.84,0,9.09,-82.78,gold);
 // Scale the complete crucifix as one sculptural piece, rather than leaving
 // a disproportionately large cross above the liturgical altar.
 const crucifixStart=scene.meshes.length;
 // Crucifix in carved walnut, with rounded anatomical corpus, draped loincloth and INRI tablet.
 box('crucifix tall walnut upright',.46,6.45,.38,0,5.42,-82.38,wood);
 box('crucifix broad walnut arm',4.90,.42,.38,0,6.73,-82.38,wood);
 box('crucifix gilded vertical inlay',.058,6.2,.035,0,5.42,-82.17,gold);
 box('crucifix arm inlay',4.67,.058,.035,0,6.73,-82.17,gold);
 const z=-81.99,body=1.25;
 // Body: head inclined, ribcage, abdomen, bent knees, overlapping feet and outstretched arms.
 face('Christ',.11,6.65,z+.16,1.48,true,-.17);
 halo('Christ halo',.11,6.71,z-.07,.87);
 ell('Christ sculpted chest',0,5.92,z,.99,1.10,.51,skin).rotation.z=-.06;
 ell('Christ ribcage',0,5.62,z,.77,.63,.45,skin);
 ell('Christ abdomen',-.04,5.26,z,.62,.69,.44,skin);
 for(const s of [-1,1]){
  const shoulder=vec(s*.41,6.24,z), elbow=vec(s*1.19,6.46,z+.02), hand=vec(s*2.06,6.73,z+.035);
  limb('Christ upper arm',shoulder,elbow,.28,.30,skin);
  limb('Christ forearm',elbow,hand,.22,.23,skin);
  ell('Christ palm',hand.x,hand.y,hand.z,.31,.19,.13,skin).rotation.z=s*.25;
  for(let i=0;i<4;i++)ell('Christ extended fingers',hand.x+s*.13,hand.y+(i-1.5)*.048,hand.z,.17,.052,.060,skin);
  orb('crucifix nail head',.056,hand.x,hand.y,hand.z+.08,bronze);
 }
 drape('Christ folded loincloth',0,4.54,z,body,[[0,.29,.18,.16],[.15,.39,.24,.17],[.33,.40,.24,.19],[.53,.31,.19,.13]],robe,9);
 ell('Christ folded cloth knot',.35,5.06,z+.18,.30,.24,.19,robe);
 const foot=vec(.05,3.30,z+.13);
 for(const s of [-1,1]){
  const thigh=vec(s*.22,4.58,z),knee=vec(s*.16,3.9,z+.16);
  limb('Christ thigh',thigh,knee,.38,.34,skin);
  limb('Christ lower leg',knee,foot.add(vec(s*.055,0,0)),.26,.27,skin);
  ell('Christ foot',s*.07,3.19,z+.21,.19,.31,.24,skin);
 }
 orb('crucifix foot nail',.058,0,3.31,z+.34,bronze);
 box('INRI plaque',.94,.40,.11,0,7.73,-82.11,cream);
 const inriTexture=new DynamicTexture('INRI plaque lettering',{width:256,height:112},scene,false);
 inriTexture.drawText('INRI',null,77,'bold 68px Georgia','#694b37','#fff3db',true);
 const inri=mat('INRI lettering','#ffffff',0,.1);inri.diffuseTexture=inriTexture;
 const tablet=put(MeshBuilder.CreatePlane('basilica INRI lettering',{width:.87,height:.34,sideOrientation:Mesh.DOUBLESIDE},scene),0,7.73,-82.045,inri);tablet.rotation.y=Math.PI;
 // Retain world positions when parenting; the pivot is centered on the cross.
 const crucifixRoot=new TransformNode('basilica proportionate crucifix group',scene);
 crucifixRoot.position.set(0,5.65,-82.38);
 for(const piece of scene.meshes.slice(crucifixStart))piece.setParent(crucifixRoot);
 crucifixRoot.scaling.setAll(.73);
 // Freestanding altar table with pillars, carved gold frontal, linen and liturgical vessels.
 box('altar platform plinth',4.8,.22,2.0,0,.37,-80.15,stone);
 box('altar marble base',4.35,.17,1.72,0,.54,-80.15,marble);
 for(const x of [-1.59,-.53,.53,1.59]){
  cyl('altar carved column',.36,.95,x,1.02,-80.15,sanctuaryVeil,.29);
  cyl('altar column gilded foot',.47,.13,x,.65,-80.15,gold);
  cyl('altar column gilded cap',.47,.13,x,1.46,-80.15,gold);
 }
 box('altar central marble relief',3.75,.87,.16,0,1.03,-79.43,cream);
 box('altar central gold cross vertical',.095,.55,.055,0,1.05,-79.32,gold);
 box('altar central gold cross horizontal',.38,.095,.055,0,1.15,-79.32,gold);
 for(const x of [-1.2,1.2]){orb('altar gold medallion',.31,x,1.1,-79.32,gold);orb('altar rose medallion',.22,x,1.1,-79.20,rose);}
 box('altar marble mensa',4.65,.27,1.86,0,1.59,-80.15,marble);
 box('altar white linen',4.70,.065,1.91,0,1.76,-80.15,white);
 for(const x of [-2.2,2.2]){box('altar linen drop',.22,.74,1.92,x,1.39,-80.15,white);box('altar embroidered linen trim',.23,.085,1.94,x,1.07,-80.15,gold);}
 collider('altar',4.65,1.9,1.9,0,-80.15);
 // A dignified altar frontal: carved marble panels, Eucharistic emblem,
 // and fine gilded edging rather than a plain solid block.
 const panelStone=mat('altar warm alabaster relief','#e6d7bf',.25);
 for(const side of [-1,1]){
  box('altar carved frontal recessed panel',1.15,.56,.028,side*1.16,1.04,-79.327,panelStone);
  box('altar frontal fine gilt upper border',1.18,.045,.038,side*1.16,1.34,-79.302,gold);
  box('altar frontal fine gilt lower border',1.18,.045,.038,side*1.16,.75,-79.302,gold);
 }
 const host=put(MeshBuilder.CreateTorus('altar Eucharistic sunburst center',{
  diameter:.49,thickness:.065,tessellation:24
 },scene),0,1.04,-79.278,gold);
 host.rotation.x=Math.PI/2;
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  const ray=box('altar Eucharistic carved ray',.032,.16,.03,
    Math.sin(a)*.36,1.04+Math.cos(a)*.36,-79.27,gold);
  ray.rotation.z=-a;
 }
 // Gold tabernacle sits behind the freestanding altar, under the crucifix.
 box('tabernacle plinth',2.1,.21,.93,0,1.19,-82.15,marble);
 box('tabernacle gilded body',1.5,1.02,.78,0,1.82,-82.15,bronze);
 box('tabernacle ornate door',.87,.78,.065,0,1.81,-81.72,gold);
 box('tabernacle door cross upright',.09,.53,.045,0,1.8,-81.67,wood);box('tabernacle door cross arm',.40,.09,.045,0,1.94,-81.67,wood);
 cyl('tabernacle domed crown',1.6,.38,0,2.5,-82.15,gold,.5);
 // Chalice, paten, missal and six tall lit candles, traditionally arranged.
 cyl('chalice foot',.37,.08,.75,1.82,-80.05,gold);cyl('chalice stem',.10,.34,.75,2.01,-80.05,gold);
 cyl('chalice cup',.19,.30,.75,2.30,-80.05,gold,.42);cyl('paten',.48,.035,.09,1.83,-80.04,gold);
 box('missal burgundy cover',.72,.08,.49,-.84,1.84,-79.98,red);
 for(const s of [-1,1])box('open missal ivory page',.35,.05,.45,-.84+s*.17,1.91,-79.98,robe).rotation.z=-s*.12;
 function candle(x:number,z:number,y:number,tall:number){
  cyl('candleholder foot',.32,.08,x,y+.04,z,bronze);cyl('candleholder stem',.12,.27,x,y+.18,z,gold);
  cyl('candleholder saucer',.32,.07,x,y+.33,z,gold);
  cyl('natural ivory beeswax candle',.13,tall,x,y+.37+tall*.5,z,white);
  liveFlame(x,y+.43+tall,z);
 }
 for(const s of [-1,1])for(const x of [s*1.29,s*1.76,s*3.05]){
  if(Math.abs(x)>2){cyl('floor candlestick marble plinth',.50,1.12,x,.80,-80.52,marble);candle(x,-80.52,1.38,.75);}
  else candle(x,-80.67,1.81,.49);
 }
 function flower(x:number,y:number,z:number,m:Material){
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ell('sculpted flower petal',x+Math.cos(a)*.098,y+Math.sin(a)*.098,z,.16,.13,.10,m);}
  orb('flower center',.084,x,y,z+.06,gold);
 }
 // Four identifiable saints, placed in sculpted niches on both sides of the sanctuary.
 function statue(which:'Mary'|'Joseph'|'Francis'|'Therese',x:number,z:number,s:number){
  const base=.63, y=base, main=which==='Mary'?robe:which==='Joseph'?green:which==='Francis'?brown:darkBrown;
  box(which+' statue marble pedestal',1.87,.25,1.62,x,.26,z,stone);
  box(which+' statue plinth',1.58,.28,1.43,x,.48,z,marble);
  drape(which+' full length flowing garment',x,y,z,s,[[0,.48,.33,.16],[.19,.53,.36,.18],[.48,.49,.35,.19],[.78,.35,.27,.16],[1.18,.31,.22,.15],[1.42,.34,.22,.09],[1.65,.28,.18,.06],[1.79,.16,.15,.02]],main);
  ell(which+' shoulders',x,y+1.56*s,z,.70*s,.46*s,.44*s,main);
  const headY=y+2.0*s;
  face(which,x,headY,z+.025*s,s,which==='Joseph'||which==='Francis');
  halo(which+' saint halo',x,headY+.055*s,z-.19*s,.78*s);
  // Sculpted mantle, layered over the tunic, with repeated deep folds.
  const cloak=which==='Mary'?blue:which==='Joseph'?burgundy:which==='Therese'?robe:brown;
  if(which==='Mary'||which==='Therese'){
   ell(which+' veil crown',x,headY+.13*s,z-.05*s,.45*s,.35*s,.39*s,cloak);
   for(const a of [-1,1]){
    limb(which+' long veil',vec(x+a*.19*s,headY+.1*s,z-.04*s),vec(x+a*.27*s,y+1.24*s,z-.06*s),.18*s,.24*s,cloak);
    drape(which+' mantle pleats',x+a*.23*s,y,z-.10*s,s,[[0,.26,.25,.18],[.30,.30,.23,.22],[.75,.20,.18,.18],[1.18,.16,.18,.14],[1.62,.14,.13,.08]],cloak);
   }
  }else{
   drape(which+' shoulder cloak',x,y+.80*s,z-.09*s,s,[[0,.40,.27,.14],[.26,.40,.27,.17],[.55,.38,.24,.13],[.80,.36,.22,.1],[1.0,.20,.15,.04]],cloak);
  }
  const shoulderY=y+1.58*s;
  for(const a of [-1,1]){
   const shoulder=vec(x+a*.31*s,shoulderY,z),elbow=vec(x+a*.43*s,y+1.25*s,z+.11*s);
   const hand=which==='Mary'?vec(x+a*.065*s,y+1.53*s,z+.34*s):vec(x+a*.25*s,y+1.39*s,z+.36*s);
   limb(which+' draped upper sleeve',shoulder,elbow,.24*s,.26*s,cloak);
   limb(which+' draped fore sleeve',elbow,hand,.20*s,.23*s,cloak);
   ell(which+' hand',hand.x,hand.y,hand.z,.14*s,.22*s,.11*s,skin).rotation.z=-a*.24;
   for(let i=0;i<3;i++)ell(which+' carved fingers',hand.x+(i-1)*.031*s,hand.y+.075*s,hand.z+.035*s,.034*s,.13*s,.047*s,skin);
  }
  if(which==='Mary'){
   // The Virgin's palms meet in a natural prayer pose. Slender wrists and
   // sculpted fingers make the gesture legible from a third-person camera.
   for(const a of [-1,1]){
    const wrist=vec(x+a*.12*s,y+1.43*s,z+.37*s);
    const palm=vec(x+a*.035*s,y+1.62*s,z+.40*s);
    limb('Mary folded prayer wrist',wrist,palm,.075*s,.08*s,skin);
    ell('Mary joined prayer palm',palm.x,palm.y,palm.z,.065*s,.17*s,.055*s,skin).rotation.z=a*.16;
   }
   // Traditional blue-and-ivory Marian iconography, prayerful hands and rosary.
   for(let i=0;i<15;i++){const a=i*2*Math.PI/15;orb('Mary rosary bead',.049*s,x+.16*s*Math.sin(a),y+1.18*s+.26*s*Math.cos(a),z+.36*s,gold);}
   box('Mary rosary crucifix upright',.032*s,.18*s,.035*s,x,y+.86*s,z+.36*s,gold);box('Mary rosary crucifix arm',.12*s,.032*s,.035*s,x,y+.91*s,z+.36*s,gold);
   for(let j=0;j<3;j++)tube('Mary veil fine gold border',[vec(x-.19*s,y+(1.75-j*.49)*s,z+.16*s),vec(x-.26*s,y+(1.52-j*.49)*s,z+.23*s)],.018*s,gold);
  }else if(which==='Joseph'){
   const staffX=x+.29*s;
   tube('Joseph lily staff',[vec(staffX,y+.30*s,z+.35*s),vec(staffX,y+2.25*s,z+.35*s)],.029*s,leaf);
   for(let j=0;j<3;j++)flower(staffX+(j-1)*.11*s,y+(2.08+j*.12)*s,z+.38*s,white);
  }else if(which==='Francis'){
   tube('Francis knotted cord',[vec(x-.35*s,y+1.04*s,z+.15*s),vec(x,y+1.02*s,z+.32*s),vec(x+.34*s,y+1.04*s,z+.15*s)],.035*s,robe);
   for(const a of [-1,1])tube('Francis rope tassel',[vec(x+.2*s,y+1.04*s,z+.28*s),vec(x+(a*.06+.2)*s,y+.46*s,z+.30*s)],.029*s,robe);
   box('Francis small wooden cross upright',.08*s,.56*s,.08*s,x-.22*s,y+1.54*s,z+.44*s,wood);
   box('Francis small cross arm',.33*s,.08*s,.08*s,x-.22*s,y+1.66*s,z+.44*s,wood);
  }else{
   box('Therese crucifix upright',.07*s,.63*s,.07*s,x-.20*s,y+1.55*s,z+.45*s,wood);
   box('Therese crucifix arms',.36*s,.07*s,.07*s,x-.20*s,y+1.69*s,z+.45*s,wood);
   for(let i=0;i<5;i++){const a=i*Math.PI*2/5;flower(x+.15*s+Math.cos(a)*.17*s,y+1.36*s+Math.sin(a)*.17*s,z+.49*s,rose);}
  }
  collider(which+' statue pedestal',1.87,1.0,1.62,x,z);
 }
 for(const [name,x,z,scale] of [['Mary',-6.65,-81.85,2.05],['Joseph',6.65,-81.85,2.05],['Francis',-11.0,-81.85,1.78],['Therese',11.0,-81.85,1.78]] as const){
  box(name+' shrine dark recess',3.55,5.85,.16,x,3.15,-83.34,plaque);
  for(const side of [-1,1]){box(name+' carved niche pillar',.31,4.8,.39,x+side*1.82,2.66,-83.12,cream);box(name+' niche gilded base',.55,.21,.63,x+side*1.82,.37,-83.12,gold);}
  arch(x,-83.08,4.35,1.82,cream,.18);arch(x,-82.99,4.35,1.64,gold,.075);
  statue(name,x,z,scale);
 }
 // Side sanctuary ambo and votive table stay clear of main aisle and doors.
 box('ambo marble plinth',1.45,.20,1.13,-4.25,.27,-78.95,stone);
 box('ambo marble stem',.75,1.22,.64,-4.25,.94,-78.95,sanctuaryVeil);
 box('ambo reading surface',1.32,.20,.9,-4.25,1.65,-78.95,marble).rotation.x=.17;
 collider('ambo',1.40,1.65,1.10,-4.25,-78.95);
 for(const s of [-1,1]){
  cyl('sanctuary flower urn',.68,.86,s*4.85,.72,-80.95,marble,.84);
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7,x=s*4.85+Math.cos(a)*.29,z=-80.95+Math.sin(a)*.29;
   tube('altar flower stem',[vec(s*4.85,.96,-80.95),vec(x,1.48+(i%3)*.10,z)],.022,leaf);
   flower(x,1.48+(i%3)*.10,z,i%2===0?white:rose);
  }
 }
 // A votive stand keeps the flame interactive, independent of batched architecture.
 const standX=8.15,standZ=-78.7;
 box('votive stand carved plinth',2.30,.22,1.18,standX,.25,standZ,wood);
 box('votive stand pedestal',.38,.86,.78,standX,.74,standZ,bronze);
 box('votive stand brass tray',2.2,.15,1.12,standX,1.24,standZ,bronze);
 collider('votive stand',2.25,1.35,1.18,standX,standZ);
 for(let row=0;row<2;row++)for(let i=0;i<6;i++){
  const x=standX+(i-2.5)*.32,z=standZ+(row-.5)*.43;
  cyl('votive glass cup',.23,.16,x,1.40,z,marble);
  cyl('votive wax',.16,.13,x,1.48,z,white);
  const f=liveFlame(x,1.70,z);f.scaling.set(.08,.15,.08);votives.push(f);f.setEnabled(i<2&&row===0);
 }
 let clock=0, lit=2, flamesVisible=true;
 const votiveLight=new PointLight('basilica votive candlelight',new Vector3(standX,1.95,standZ),scene);
 votiveLight.diffuse=Color3.FromHexString('#ffc17d');votiveLight.range=4;votiveLight.intensity=.28;
 return {lightVotive(){if(lit>=votives.length)return false;votives[lit++].setEnabled(true);return true;},isFull:()=>lit>=votives.length,
  update(dt:number,near:boolean,visible=true){
   if(flamesVisible!==visible){
    flamesVisible=visible;
    for(const f of livingFlames)f.isVisible=visible;
   }
   light.setEnabled(near);votiveLight.setEnabled(near);if(!near)return;clock+=dt;for(let i=0;i<livingFlames.length;i++){const f=livingFlames[i];if(!f.isEnabled())continue;
   const pulse=1+.10*Math.sin(clock*9+i*1.9)+.05*Math.sin(clock*17+i*2.7);
   const base=votives.includes(f)?.15:.22;f.scaling.y=base*pulse;f.rotation.z=.14*Math.sin(clock*5+i);
  }light.intensity=.45+.035*Math.sin(clock*7)+.022*Math.sin(clock*13);votiveLight.intensity=.18+lit*.04+.024*Math.sin(clock*6);
  }};

}
