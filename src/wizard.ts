import { Color3, Quaternion, Mesh, StandardMaterial, TransformNode, Vector3, VertexData } from '@babylonjs/core';
import type { AbstractMesh } from '@babylonjs/core';
import type { Attachment, CharacterLook } from './character-look';

// A continuous stack of elliptical sections. Each animated part shares one
// vertex-colour material, including its embroidery, straps and metalwork.
type Ring=[number,number,number,number?,number?];
class Part {
  p:number[]=[]; c:number[]=[]; indices:number[]=[];
  shape(hex:string,rings:Ring[],n=20,angle=0,x=0,y=0,z=0,wave=0){
    const tint=Color3.FromHexString(hex);
    const cos=Math.cos(angle),sin=Math.sin(angle);
    for(let i=0;i<rings.length;i++){
      const [h,a,b,u=0,v=0]=rings[i];
      for(let j=0;j<n;j++){
        const t=j*2*Math.PI/n,dx=u+a*Math.cos(t),dy=h+wave*Math.sin(2*t+.6);
        const k=this.p.length/3;
        this.p.push(x+dx*cos-dy*sin,y+dy*cos+dx*sin,z+v+b*Math.sin(t));
        this.c.push(tint.r,tint.g,tint.b,1);
        if(i){const q=j===n-1?k+1-n:k+1;this.indices.push(k-n,k,q,q,q-n,k-n);}
      }
    }
  }
  oval(color:string,x:number,y:number,z:number,a:number,b:number,d:number,angle=0,n=12){
    const rings:Ring[]=[];
    for(let i=0;i<=8;i++){
      const t=Math.PI*i/8;
      rings.push([-b*Math.cos(t),a*Math.sin(t),d*Math.sin(t)]);
    }
    this.shape(color,rings,n,angle,x,y,z);
  }
  finish(name:string,parent:TransformNode,mat:StandardMaterial){
    const mesh=new Mesh(name,parent.getScene()),data=new VertexData(),normals:number[]=[];
    VertexData.ComputeNormals(this.p,this.indices,normals);
    data.positions=this.p;data.indices=this.indices;data.colors=this.c;data.normals=normals;
    data.applyToMesh(mesh);mesh.parent=parent;mesh.material=mat;mesh.isPickable=false;
    return mesh;
  }
}
export function buildHero(pivot:TransformNode,rig:AbstractMesh|null,look:CharacterLook,female:boolean):Attachment{
  const [,role,variant]=look.archetype.split('-');
  const royal=role==='king'||role==='prince',heavy=role==='sword';
  const trim=variant==='2'?'#d8fcff':variant==='1'?'#ffb875':'#ffd47e';
  const scene=pivot.getScene(),root=new TransformNode('Starweaver',scene);
  root.parent=pivot;root.position.y=-1.01;
  const mat=new StandardMaterial('Embroidered silk',scene);
  mat.specularColor=new Color3(.08,.07,.06);mat.backFaceCulling=false;
  mat.emissiveColor=new Color3(.018,.015,.02);
  const silk=look.top,ink='#302046',gold=trim,cream='#fff2cd',leather='#743d37',gem=variant==='1'?'#f5535c':variant==='2'?'#a7a0ff':'#57f7ee';
  const dark=Color3.FromHexString(silk).scale(.66).toHexString();
  const head=new Part(),body=new Part(),eyes=new Part();
  const hair=look.hair,shine=Color3.Lerp(Color3.FromHexString(hair),Color3.White(),.19).toHexString();
  const cut=look.cut??({wizard:'swept',archer:'tail',sword:'spikes',ninja:'tail',prince:'swept',king:'waves',brawler:'spikes'}[role]||'swept');
  const face=look.face??'round';
  head.oval(look.skin,0,0,.035,.488,.443,.446,0,32);
  head.oval(look.hair,0,.09,-.087,.515,.458,.442,0,28);
  for(const s of [-1,1]){
    head.oval(look.skin,s*.466,-.055,.02,.085,.109,.085);
    head.oval(gold,s*.498,-.145,.062,.036,.045,.036);
    head.oval(look.hair,s*.421,.065,.19,.091,.215,.108,s*.18);
    if(female){
      head.shape(hair,[[-.345,0,0,s*.384,.134],[-.21,.075,.082,s*.449,.109],[.015,.113,.125,s*.455,.128],[.21,.085,.088,s*.426,.17]]);
      head.oval(gold,s*.497,-.177,.182,.043,.043,.029);
    }
    if(female || cut==="waves"){
      head.oval(look.hair,s*.453,-.16,-.19,.145,.31,.148,-s*.24);
      head.oval(gold,s*.427,-.038,-.19,.152,.049,.155);
    }
    const x=s*.178;
    eyes.oval('#fff7ea',x,-.03,.421,.098,.11,.042);
    eyes.oval('#291935',x,-.035,.442,.076,.102,.033);
    eyes.oval(look.eyes,x,-.046,.461,.059,.082,.024);
    eyes.oval('#251930',x,-.024,.474,.042,.058,.016);
    eyes.oval('#ffffff',x-.019,.011,.49,.021,.024,.011);
    eyes.oval(cream,x+.023,-.081,.482,.011,.011,.007);
    head.oval(look.hair,x,.107,.432,.076,.018,.017,s*(look.expression==='brave'?.32:-.1));
    head.oval('#e68b7e',s*.264,-.141,.382,.057,.023,.014);
    head.oval('#713540',s*.027,-.174,.444,.034,.012,.011,s*(look.expression==='brave'?0:look.expression==='shy'?-.22:.31));
    if(look.expression==='bright')head.oval('#b75053',0,-.19,.445,.041,.021,.009);
    if(look.expression==='shy')head.oval('#ff787a',s*.28,-.137,.381,.073,.03,.024);
  }
  // Pointed, swept locks share curved roots under the crown and taper at the tips.
  const spikes=cut==='spikes',underHat=role==='wizard'||royal;
  for(let i=-3;i<=3;i++){
    const x=i*.126, edge=Math.abs(i)/3;
    const z=.406-.193*edge*edge;
    const tip=(cut==='swept'?.101+.082*Math.sin(i*1.5):spikes?.16:.098)-.136*edge**4;
    head.shape(hair,[[tip,0,0,.061,.044],[tip+.077,.08,.053,.041,.041],[.287,.129,.092],[.381,.116,.086,-.041,-.049],[.458,.041,.023,-.089,-.166]],14,0,x,0,z);
    if(i%2===0)head.oval(shine,x+.016,.265,z+.09,.041,.018,.011,.38);
  }
  if(!underHat){
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const h=.025+i*.109;
      head.shape(hair,[[h-.04,0,0,side*(.58-.048*i)],[h,.075,.125,side*(.497-.045*i)],[h+.095,.135,.191,side*(.386-.04*i)],[h+.136,.035,.064,side*.26]],12);
    }
    for(let i=-2;i<=2;i++){
      const h=(spikes?.713:.608)-Math.abs(i)*.052+(i===1?.056:0);
      head.shape(hair,[[.32,.16,.23],[.46,.154,.195,.024],[h-.07,.082,.103,.08],[h,0,0,i<0?-.089:.205]],14,0,i*.133,0,.003);
    }
  }
  if(cut==='tail'){
    head.oval(gold,0,.264,-.45,.138,.122,.133);
    head.shape(hair,[[-.38,0,0,.191,-.605],[-.18,.142,.143,.083,-.632],[.189,.192,.194,0,-.591],[.321,.115,.103,0,-.534],[.364,0,0,0,-.505]]);
  }
  if(role==='wizard'){
  // Gold rolled edge, curved brim, ribbon and a soft folded tip.
  head.shape(gold,[[.245,0,0],[.268,.704,.628],[.298,.711,.629],[.31,0,0]],40,0,0,0,0,.029);
  head.shape(silk,[[.284,.704,.624],[.327,.681,.604],[.366,.51,.461],[.382,.39,.36]],40,0,0,0,0,.029);
  head.shape(silk,[[.323,.47,.437],[.487,.395,.38],[.642,.296,.28,.018],[.804,.212,.193,.085],[.945,.134,.12,.201],[.967,.089,.09,.335],[.884,.047,.045,.448],[.838,0,0,.472]],32);
  head.shape(ink,[[.356,.476,.442],[.48,.414,.399]],32);
  head.shape(gold,[[.47,.426,.404],[.494,.414,.395]],32);
  head.oval(gold,.47,.834,0,.055,.067,.055);
  }
  function jewel(p:Part,x:number,y:number,z:number,r:number){
    p.oval(gold,x,y,z,r,r*1.2,r*.45,0,6);
    p.oval(gem,x,y,z+r*.33,r*.68,r*.87,r*.39,0,6);
    p.oval(cream,x-r*.15,y+r*.23,z+r*.71,r*.13,r*.18,r*.08);
  }
  if(role==='wizard')jewel(head,0,.424,.431,.093);
  if(royal){
    const high=role==='king';
    head.shape(gold,[[.306,.522,.512],[.368,.53,.511],[.424,.502,.484]],32);
    head.shape(silk,[[.34,.535,.516],[.388,.521,.51]],32);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5, h=(high?.67:.54)+(i%2?-.079:0);
      head.shape(gold,[[.40,.154,.142],[.493,.083,.08],[h,0,0]],10,0,.38*Math.sin(a),0,.375*Math.cos(a));
      head.oval(gold,.38*Math.sin(a),h,.375*Math.cos(a),.031,.038,.031);
    }
    jewel(head,0,.41,.513,high?.096:.067);
  }
  if(role==='archer'){
    for(let i=0;i<3;i++)head.oval(i===1?gold:silk,-.435-i*.044,.321+i*.052,.139,.074,.245,.036,.45+i*.21);
    jewel(head,-.45,.182,.256,.065);
  }
  if(role==='ninja'||role==='brawler'||heavy){
    head.shape(heavy?cream:silk,[[.175,.548,.509],[.288,.563,.519]],32);
    head.shape(heavy?gold:dark,[[.269,.569,.522],[.302,.563,.522]],32);
    if(heavy)for(const s of [-1,1]){
      head.oval('#92a5be',s*.494,.109,.113,.106,.212,.176);
      for(let i=0;i<3;i++)head.oval(cream,s*(.54+i*.045),.189+i*.061,.163,.063,.164,.037,-s*.67);
    }
    if(role==='ninja')head.shape(ink,[[-.42,.213,.23],[-.268,.442,.418],[-.146,.477,.473]],32,0,0,0,.025);
    jewel(head,0,.235,.52,.06);
  }
  const skull=head.finish('Wizard • fitted hat and head',root,mat);
  skull.scaling.set(face==='oval'?1:face==='soft'?1.16:1.095,face==='oval'?1.105:1.02,1.065);
  skull.position.y=1.625;
  const gaze=eyes.finish('Wizard • eyes',skull,mat);
  if(role==='wizard'){
  // Layered bell-shaped travelling robe, waist sash and capelet.
  body.shape(silk,[[.425,0,0],[.43,.406,.328],[.49,.409,.33],[.72,.33,.27],[.814,.283,.247],[1.04,.35,.287],[1.18,.308,.227],[1.275,.155,.14],[1.29,0,0]],28);
  body.shape(gold,[[.455,.416,.338],[.484,.417,.34]],28);
  body.shape(dark,[[.505,.41,.33],[.554,.396,.322]],28);
  body.shape(leather,[[.746,.333,.284],[.858,.314,.272]],24);
  jewel(body,0,.8,.291,.066);
  body.shape(dark,[[1.011,.438,.327],[1.126,.397,.309],[1.265,.217,.214]],28);
  body.shape(gold,[[1.01,.445,.337],[1.038,.438,.335]],28);
  body.oval(cream,0,1.219,0,.335,.102,.277);
  jewel(body,0,1.13,.313,.073);
  for(const s of [-1,1])body.oval(gold,s*.158,.61,.282,.016,.096,.014,s*.32);
  // Shaft and loops share the torso transform. Positive Z faces the player camera.
  const angle=-.57;
  function staffPart(color:string,lo:number,hi:number,r:number,depth=r){
    body.shape(color,[[lo,0,0],[lo,r,depth],[hi,r,depth],[hi,0,0]],12,angle,0,.91,-.394);
  }
  staffPart(leather,-.81,.826,.043);
  for(const t of [-.77,-.42,.4,.72,.798])staffPart(gold,t-.025,t+.025,.054);
  for(const t of [-.204,.234]){
    staffPart(leather,t-.064,t+.064,.079,.126);
    staffPart(gold,t-.014,t+.014,.083,.13);
    body.oval(leather,.54*t,.91+.842*t,-.293,.101,.085,.14,angle);
  }
  body.oval(gold,.497,1.685,-.394,.131,.163,.12,angle,8);
  body.oval(gem,.51,1.704,-.394,.096,.134,.142,angle,8);
  body.oval(cream,.531,1.75,-.515,.024,.029,.016);
  }else{
    const tunic=role==='archer'?cream:heavy?'#9aafc9':role==='ninja'?ink:silk;
    const length=royal?.406:.556;
    body.shape(tunic,[[length,0,0],[length+.01,.386,.319],[.769,.298,.261],[1.039,.341,.292],[1.178,.314,.255],[1.264,.174,.151],[1.26,0,0]],28);
    body.shape(royal?gold:dark,[[length+.021,.389,.322],[length+.064,.376,.32]],28);
    body.shape(leather,[[.746,.321,.28],[.845,.319,.282]],24);
    jewel(body,0,.796,.3,.061);
    body.oval(royal?cream:silk,0,1.191,0,.368,.126,.317);
    body.oval(royal?gold:dark,0,1.125,0,.357,.067,.314);
    if(female && royal){
      body.shape(silk,[[.33,0,0],[.343,.462,.371],[.473,.392,.328],[.738,.318,.284]],30);
      body.shape(gold,[[.359,.461,.372],[.395,.441,.362]],30);
      for(let i=-2;i<3;i++)body.oval(cream,i*.127,.458,.333-i*i*.017,.014,.067,.012,-i*.135);
    }
    if(royal||heavy){
      body.shape(dark,[[.27,0,0],[.29,royal?.484:.37,.105],[.58,.404,.133],[1.099,.389,.15],[1.217,.221,.092]],24,0,0,0,-.253);
      body.shape(gold,[[.29,royal?.49:.375,.111],[.322,royal?.485:.379,.115]],24,0,0,0,-.253);
      for(const side of [-1,1]){
        body.oval(gold,.135*side,.996,.265,.023,.159,.026,-side*.36);
        body.oval(heavy?'#dce7f4':gold,side*.353,1.086,0,.16,.106,.211);
        if(role==='king')for(let j=0;j<6;j++)body.oval(cream,side*(.04+j*.062),1.109+j*.014,.301-j*.026,.073,.076,.068);
      }
      jewel(body,0,1.117,.331,.079);
    }
    if(role==='archer'||role==='ninja'||role==='brawler'){
      body.oval(role==='brawler'?cream:leather,0,.98,.291,.046,.313,.023,.756);
      for(const s of [-1,1])body.oval(silk,s*.184,.766,-.302,.101,.481,.045,-s*.42);
      if(role==='archer'){
        body.shape(leather,[[-.456,.115,.115],[.476,.125,.128]],14,-.45,.045,.932,-.373);
        for(let i=-1;i<=1;i++){
          body.oval(gold,.373+i*.09,1.486,-.384,.018,.286,.019,-.45);
          body.oval(silk,.462+i*.09,1.668,-.384,.054,.129,.035,-.45);
        }
        body.shape(leather,[[-.82,.014,.014,0],[-.54,.042,.042,.228],[0,.048,.052,.326],[.54,.042,.042,.228],[.82,.014,.014,0]],12,.585,0,.945,-.507);
        body.oval(cream,0,.945,-.508,.008,.82,.01,.585);
      }
    }
    if(heavy||role==='ninja'){
      for(const s of heavy?[1]:[-1,1]){
        const a=-s*.73;
        const blade=(color:string,y:number,w:number,h:number)=>body.oval(color,s*.667*y,.949+.745*y,-.446-s*.046,w,h,.058,a,10);
        blade(ink,-.14,.08,.792);blade(gold,.497,.218,.038);
        blade(leather,.69,.052,.21);blade(gold,.897,.067,.053);
      }
    }
    if(role==='archer'){
      body.oval(silk,0,1.169,.184,.374,.119,.194);
      body.oval(dark,0,1.111,.224,.343,.069,.152);
      body.oval(silk,-.365,.947,-.271,.095,.464,.055,-.564);
    }
    if(variant==='1')body.oval(cream,.011,.952,.309,.041,.252,.02,-.72);
    if(variant==='2')for(const s of [-1,1])body.oval(gold,s*.196,.944,.246,.034,.181,.038,-s*.32);
  }
  if(variant==='1')body.oval(gold,.247,.775,.189,.102,.109,.071);
  if(variant==='2')for(const s of [-1,1])body.oval(cream,s*.312,1.078,.164,.107,.078,.104);
  const torso=body.finish('Wizard • robe and harness',root,mat);
  const nodes=new Map((rig?.getChildTransformNodes()??[]).map(n=>[n.name,n]));
  const joints:{mesh:Mesh;start:TransformNode;end:TransformNode}[]=[];
  for(const s of [-1,1]){
    const side=s<0?'Right':'Left';
    for(const arm of [true,false]){
      const part=new Part();
      if(arm){
        if(role==='brawler'){
          part.oval(dark,0,-.42,.023,.176,.208,.187);
          for(let k=0;k<3;k++)part.oval(cream,0,-.25-k*.044,0,.151,.032,.151);
        }
        part.oval(leather,0,-.468,0,.102,.124,.104);
        part.shape(heavy?'#849cb8':role==='archer'?cream:silk,[[-.418,.147,.143],[-.36,.144,.143],[-.117,.115,.119],[0,.123,.118],[.073,0,0]]);
        part.shape(gold,[[-.414,.15,.147],[-.378,.149,.147]]);
        part.shape(dark,[[-.367,.146,.146],[-.326,.14,.143]]);
      }else{
        part.oval(look.bottom,0,-.18,0,.126,.228,.132);
        part.oval(leather,0,-.427,.044,.149,.128,.195);
        part.oval(ink,0,-.513,.052,.154,.052,.202);
        part.shape(leather,[[-.416,.14,.147],[-.273,.143,.153]]);
        part.shape(gold,[[-.324,.15,.159],[-.289,.149,.155]]);
      }
      const mesh=part.finish(side+(arm?' sleeve':' boot'),root,mat);
      mesh.position.set(s*(arm?.37:.172),arm?1.092:.56,0);
      if(!rig&&arm)mesh.rotation.z=s*.24;
      const start=nodes.get(side+(arm?'Arm':'UpLeg')),end=nodes.get(side+(arm?'Hand':'Foot'));
      if(start&&end)joints.push({mesh,start,end});
    }
  }
  // Retarget the animated limb directions, keeping short chibi proportions.
  const down=new Vector3(0,-1,0);
  const follow=scene.onBeforeRenderObservable.add(()=>{
    const inverse=pivot.computeWorldMatrix(true).clone().invert();
    for(const {mesh,start,end} of joints){
      start.computeWorldMatrix(true);end.computeWorldMatrix(true);
      const dir=Vector3.TransformNormal(end.getAbsolutePosition().subtract(start.getAbsolutePosition()),inverse).normalize();
      if(mesh.name.endsWith("sleeve")){
        const side=Math.sign(mesh.position.x);
        dir.x=side*Math.max(.21,Math.abs(dir.x));
        dir.normalize();
      }
      mesh.rotationQuaternion=Quaternion.FromUnitVectorsToRef(down,dir,mesh.rotationQuaternion??Quaternion.Identity());
    }
  });
  root.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(follow));
  return {root,kind:look.accessory,animate(t,moving){
    skull.rotation.z=Math.sin(t*1.68)*.026;
    skull.rotation.y=Math.sin(t*1.15)*.053;
    skull.position.y=1.625+Math.sin(t*2.9)*.009;
    gaze.scaling.y=(t%3.73)<.115?.074:(look.expression==='calm'?.72:1)*(look.eyeShape==='keen'?.71:look.eyeShape==='wide'?1.18:1);
    torso.rotation.y=moving?.055*Math.sin(t*6):.029*Math.sin(t*(role==='brawler'?4:royal?1:2));
    if(!moving){
      if(role==='archer')skull.rotation.y+=.16*Math.sin(t*1.2);
      if(role==='ninja')skull.rotation.x=.089+.041*Math.sin(t*2);
      if(role==='sword')torso.rotation.z=.023*Math.sin(t*2.34);
      if(role==='king')skull.rotation.x=-.07;
      if(role==='prince')skull.rotation.z+=.059*Math.cos(t*1.47);
    }else skull.rotation.x=0;
    if(role==='brawler'&&!moving)skull.position.y+=.031*Math.sin(t*4);
  }};
}
