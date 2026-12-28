import { Curve3, Color3, Quaternion, Mesh, StandardMaterial, TransformNode, Vector3, VertexData } from '@babylonjs/core';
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
  // A tapered sweep for hair locks, piping and curved blades.
  sweep(color:string,points:number[][],depth=.7,n=8){
    const tint=Color3.FromHexString(color);
    // Two corner-cutting passes keep the tapered silhouettes smooth in profile.
    if(points.length>4){
      for(let pass=0;pass<2;pass++){
        const smooth=[points[0]];
        for(let i=1;i<points.length;i++){
          const a=points[i-1],b=points[i];
          for(const t of [.25,.75])smooth.push(a.map((v,k)=>v+(b[k]-v)*t));
        }
        points=[...smooth,points[points.length-1]];
      }
    }
    points.forEach(([x,y,z,r],i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(i+1,points.length-1)];
      const theta=Math.atan2(b[1]-a[1],b[0]-a[0]);
      for(let j=0;j<n;j++){
        const t=j*2*Math.PI/n,k=this.p.length/3,u=r*Math.cos(t);
        this.p.push(x-u*Math.sin(theta),y+u*Math.cos(theta),z+r*depth*Math.sin(t));
        const v=.74+.26*Math.sin(t)**2;
        this.c.push(tint.r*v,tint.g*v,tint.b*v,1);
        if(i){const q=j===n-1?k+1-n:k+1;this.indices.push(k-n,q,k,q,k-n,q-n);}
      }
    });
  }
  lock(color:string,path:Vector3[],width:number){
    const tint=Color3.FromHexString(color);
    for(let i=0;i<path.length;i++){
      const t=i/(path.length-1),p=path[i];
      const tangent=path[Math.min(path.length-1,i+1)].subtract(path[Math.max(0,i-1)]).normalize();
      const axis=Vector3.Cross(tangent,new Vector3(0,0,1)).normalize();
      const r=width*(1-t**3);
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5,u=r*Math.cos(a),v=r*Math.sin(a),k=this.p.length/3;
        this.p.push(p.x+axis.x*u,p.y+axis.y*u,p.z+v);
        const light=.59+.47*Math.abs(Math.sin(a))+.15*Math.sin(11*t);
        this.c.push(tint.r*light,tint.g*light,tint.b*light,1);
        if(i){const q=j===9?k-9:k+1;this.indices.push(k-10,k,q,q,q-10,k-10);}
      }
    }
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
  const silk=look.top,ink='#242446',gold=trim,cream='#fff2cd',leather='#743d37',gem=role==='king'||heavy?'#e7324b':variant==='1'?'#f5535c':variant==='2'?'#a7a0ff':'#57f7ee';
  const dark=Color3.FromHexString(silk).scale(.66).toHexString();
  const steel='#cdd5e0',ninja=role==='ninja',boxing=role==='brawler',archer=role==='archer';
  const accent=boxing?(female?'#f9ac37':'#8c2629'):silk;
  const head=new Part(),body=new Part(),eyes=new Part();
  const hair=look.hair==='#354267'?'#292448':look.hair,shine=Color3.Lerp(Color3.FromHexString(hair),Color3.White(),.19).toHexString();
  const cut=look.cut??({wizard:'swept',archer:'tail',sword:'spikes',ninja:'tail',prince:'swept',king:'waves',brawler:'spikes'}[role]||'swept');
  const face=look.face??'round';
  head.oval(look.skin,0,0,.035,.488,.443,.446,0,32);
  head.oval(hair,0,.09,-.087,.515,.458,.442,0,28);
  head.oval(look.skin,0,-.112,.453,.035,.033,.034);
  for(const s of [-1,1]){
    head.oval(look.skin,s*.466,-.055,.02,.085,.109,.085);
    head.oval(gold,s*.498,-.145,.062,.036,.045,.036);
    head.oval(hair,s*.421,.065,.19,.091,.215,.108,s*.18);
    if(female){
      head.shape(hair,[[-.345,0,0,s*.384,.134],[-.21,.075,.082,s*.449,.109],[.015,.113,.125,s*.455,.128],[.21,.085,.088,s*.426,.17]]);
      head.oval(gold,s*.497,-.177,.182,.043,.043,.029);
    }
    if(cut==='waves'){
      head.oval(hair,s*.453,-.16,-.19,.145,.31,.148,-s*.24);
      head.oval(gold,s*.427,-.038,-.19,.152,.049,.155);
    }
    const x=s*.173;
    for(let k=0;k<4;k++)head.oval('#b96242',s*(.104+k*.041),-.116-.009*(k%2),.464-k*.016,.007,.007,.007,0,6);
    eyes.oval('#fff7ea',x,-.03,.423,.119,.111,.048);
    eyes.sweep('#291935',[[x-s*.111,-.004,.466,.003],[x-s*.081,.052,.465,.013],[x,.078,.457,.019],[x+s*.085,.06,.439,.02],[x+s*.13,.081,.402,.001]]);
    eyes.oval('#291935',x,-.035,.442,.076,.102,.033);
    eyes.oval(look.eyes,x,-.046,.461,.059,.082,.024);
    eyes.oval('#251930',x,-.019,.481,.039,.056,.018);
    eyes.oval('#ffffff',x-.019,.011,.5,.021,.024,.011);
    eyes.oval(cream,x+.023,-.081,.482,.011,.011,.007);
    head.oval(hair,x,.107,.432,.076,.018,.017,s*(look.expression==='brave'?.32:-.1));
    head.oval('#e68b7e',s*.264,-.141,.382,.057,.023,.014);
    head.oval('#713540',s*.027,-.174,.444,.034,.012,.011,s*(look.expression==='brave'?0:look.expression==='shy'?-.22:.31));
    if(look.expression==='bright')head.oval('#b75053',0,-.19,.445,.041,.021,.009);
    if(look.expression==='shy')head.oval('#ff787a',s*.28,-.137,.381,.073,.03,.024);
  }
  // Pointed, swept locks share curved roots under the crown and taper at the tips.
  const spikes=cut==='spikes',underHat=role==='wizard'||royal;
  // Curved bangs and temple locks frame the eyes without covering the brows.
  for(let i=-3;i<=3;i++){
    const x=i*.128,e=Math.abs(i)/3,z=.431-.194*e*e;
    const sign=i<=0?-1:1;
    const tip=(i===0?.002:.107+.06*Math.cos(i*2.31))-.145*e**5+(spikes?.035:0);
    head.sweep(hair,[[x*.42-.103,.449,.075,.055],[x*.73-.052,.396,z-.122,.138],[x,.302,z-.018,.133],[x+sign*.035,.214-e*.069,z+.015,.091],[x+sign*.078,tip+.062,z+.043,.051],[x+sign*.051,tip,z+.038,0]],.72,12);
    head.sweep(shine,[[x-.04,.359,z+.046,0],[x,.31,z+.083,.017],[x+.027,.268,z+.088,0]]);
  }
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const h=.066+i*.107;
      head.sweep(hair,[[side*.18,h+.071,-.06,.065],[side*.338,h+.032,-.024,.157],[side*.473,h-.021,.03,.094],[side*.566,h-.043,.068,.054],[side*(.635-i*.025),h+.022,.055,0]],1.28);
    }
  }
  if(!underHat){
    for(let i=-2;i<=2;i++){
      const x=i*.123,h=(spikes?.704:.643)-Math.abs(i)*.041;
      head.sweep(hair,[[x,.282,-.1,.14],[x+.061,.441,.021,.145],[x+.011,h-.108,.092,.099],[x-.114,h-.067,.118,.048],[x-.153,h,.094,0]],1.33);
    }
    head.sweep(hair,[[0,.46,0,.053],[-.131,.654,.08,.044],[-.061,.737,.074,.036],[.045,.761,.058,.026],[.16,.704,.046,0]]);
  }
  // Keep the hair inside the fitted hatband, including at the temples.
  if(role==='wizard'||royal){
    const edge=royal?.303:.228;
    for(let i=0;i<head.p.length;i+=3){
      if(head.p[i+1]<=edge)continue;
      const factor=Math.min(1,(royal?.465:.435)/Math.max(.001,Math.hypot(head.p[i],head.p[i+2])));
      head.p[i]*=factor;head.p[i+2]*=factor;
      head.p[i+1]=edge+(head.p[i+1]-edge)*.48;
    }
  }
  const flowing=(female && (!look.cut || look.cut==='waves')) || look.cut==='tail';
  if(flowing){
    // Wavy ponytail and loose cheek curls, sampled on the same head mesh.
    const bow=boxing?'#ef8027':heavy||role==='king'?'#aa1f34':role==='prince'?'#203a88':'#188989';
    for(const side of [-1,1]){
      head.sweep(hair,[[side*.414,.12,.21,.071],[side*.444,-.096,.237,.059],[side*.376,-.213,.249,.042],[side*.462,-.328,.233,.036],[side*.446,-.428,.241,.023],[side*.387,-.448,.246,0]],.86);
    }
    for(let k=0;k<3;k++){
      const path=Curve3.CreateCatmullRomSpline([
        new Vector3(-.27,.29,-.29),new Vector3(-.54,.38-k*.064,-.35),
        new Vector3(-.71-k*.061,.045,-.49),new Vector3(-.58-k*.072,-.31,-.53),
        new Vector3(-.76-k*.058,-.64,-.49),new Vector3(-.63-k*.052,-.93+k*.08,-.42),
        new Vector3(-.81-k*.054,-1.04+k*.09,-.37)
      ],4).getPoints();
      head.lock(k===1?shine:hair,path,.155-k*.015);
    }
    if(role==='wizard'){
      for(const s of [-1,1])head.oval(bow,-.55+s*.103,.101,-.169,.14,.085,.077,s*.48);
      head.oval(bow,-.55,.101,-.093,.068,.07,.049);
    }
    for(let i=0;i<4;i++){
      const shift=i*.074;
      head.sweep(hair,[[-.19,.214,-.31,.124],[-.42-shift,role==="wizard"?.13:.372,-.377,.155],[-.58-shift,.138,-.422,.177],[-.468-shift,-.164,-.463,.173],[-.548-shift,-.405,-.407,.146],[-.451-shift,-.64+shift,-.381,.104],[-.562-shift,-.776+shift,-.336,.056],[-.66-shift,-.702+shift,-.303,0]],1.27,12);
    }
    if(role!=="wizard")for(const side of [-1,1])head.oval(bow,-.395+side*.127,.443,-.084,.151,.092,.088,side*.49);
    if(role!=="wizard")head.oval(dark,-.395,.441,-.007,.081,.078,.071);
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
  if(female && (royal||archer)){
    for(let k=0;k<5;k++){const a=k*1.257;head.oval(cream,-.377+.056*Math.sin(a),.335+.056*Math.cos(a),.356,.034,.054,.026,-a);}
    head.oval(gold,-.377,.335,.392,.036,.034,.021);
  }
  const skull=head.finish('Wizard • fitted hat and head',root,mat);
  skull.scaling.set(face==='oval'?1:face==='soft'?1.16:1.095,face==='oval'?1.105:1.02,1.065);
  skull.scaling.scaleInPlace(.755);
  skull.position.y=1.563;
  const gaze=eyes.finish('Wizard • eyes',skull,mat);
  body.oval(look.skin,0,1.23,0,.165,.161,.155);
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
  for(const side of [-1,1]){
    body.oval(cream,side*.065,.96,.278,.075,.182,.024,.16*side);
    body.oval(gold,side*.154,.985,.267,.016,.154,.036,-side*.3);
  }
  if(female){
    body.shape(silk,[[.239,0,0],[.253,.461,.351],[.464,.38,.304]],32);
    body.shape(gold,[[.265,.465,.354],[.288,.458,.349]],32);
  }
  }else{
    const tunic=archer||role==='prince'||(female&&royal)?cream:heavy?steel:ninja?ink:boxing&&female&&silk==='#e49b21'?'#b24929':silk;
    const length=royal?.406:.556;
    body.shape(tunic,[[length,0,0],[length+.01,.386,.319],[.769,.298,.261],[1.039,.341,.292],[1.178,.314,.255],[1.264,.174,.151],[1.26,0,0]],28);
    body.shape(royal?gold:dark,[[length+.021,.389,.322],[length+.064,.376,.32]],28);
    body.shape(leather,[[.746,.321,.28],[.845,.319,.282]],24);
    jewel(body,0,.796,.3,.061);
    body.oval(royal?cream:accent,0,1.191,0,.368,.126,.317);
    body.oval(royal?gold:accent,0,1.125,0,.357,.067,.314);
    if(royal||heavy){
      body.shape(heavy?accent:dark,[[.27,0,0],[.29,royal?.535:.47,.105],[.58,.404,.133],[1.099,.389,.15],[1.217,.221,.092]],24,0,0,0,-.253);
      body.shape(gold,[[.29,royal?.54:.476,.111],[.322,royal?.535:.47,.115]],24,0,0,0,-.253);
      for(const side of [-1,1]){
        body.oval(gold,.135*side,.996,.265,.023,.159,.026,-side*.36);
        body.oval(heavy?'#dce7f4':gold,side*.353,1.086,0,.16,.106,.211);
        if(role==='king')for(let j=0;j<6;j++)body.oval(cream,side*(.04+j*.062),1.109+j*.014,.301-j*.026,.073,.076,.068);
      }
      jewel(body,0,1.117,.331,.079);
    }
    if(role==='archer'||role==='ninja'||role==='brawler'){
      body.oval(role==='brawler'?cream:leather,0,.98,.291,.046,.313,.023,.756);
      if(ninja)for(const s of [-1,1])body.sweep(accent,[[0,1.21,-.22,.112],[s*.394,1.088,-.284,.106],[s*.682,1.001,-.263,.109],[s*.866,1.043,-.19,.085],[s*1.074,.894,-.122,0]],.36);
      if(role==='archer'){
        body.shape(leather,[[-.456,.115,.115],[.476,.125,.128]],14,-.45,.045,.932,-.373);
        for(let i=-1;i<=1;i++){
          body.oval(gold,.373+i*.09,1.486,-.384,.018,.286,.019,-.45);
          body.oval(silk,.462+i*.09,1.668,-.384,.054,.129,.035,-.45);
        }
      }
    }
    if(ninja){
      for(const s of [-1,1]){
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
  function sun(p:Part,x:number,y:number,z:number,r:number){
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4;
      p.oval(gold,x+Math.sin(a)*r*.73,y+Math.cos(a)*r*.73,z,.158*r,.457*r,.11*r,-a,6);
    }
    p.oval('#f7ac36',x,y,z+.01,r*.51,r*.51,r*.26);
  }
  if(heavy||royal) sun(body,0,.991,.304,.092);
  if(ninja||boxing){
    body.shape(accent,[[.73,.352,.311],[.789,.363,.311],[.866,.352,.31]],24);
    body.oval(accent,.163,.791,.289,.083,.071,.069);
    body.sweep(accent,[[.169,.786,.303,.067],[.301,.697,.233,.08],[.431,.52,.112,.067],[.593,.45,.049,.008]]);
  }
  if(archer||ninja||role==='wizard'){
    body.oval(leather,.273,.711,.203,.117,.129,.089,.13);
    body.oval('#ab6840',.273,.77,.263,.114,.053,.041);
    body.oval(gold,.272,.75,.309,.023,.025,.01);
  }
  // Embroidered border with a raised gold hem, fluted over-skirt and petals.
  if(female&&(royal||archer||heavy)){
    const hem=royal?.183:.417,r=royal?.598:.428;
    const cloth=silk;
    body.shape(cloth,[[hem,0,0],[hem+.01,r,.41],[hem+.12,r*.945,.39],[.61,.388,.362],[.725,.336,.309],[.76,.314,.288]],48,0,0,0,0,.018);
    body.shape(gold,[[hem+.018,r+.008,.42],[hem+.037,r+.004,.418]],48,0,0,0,0,.018);
    for(let i=0;i<14;i++){
      const a=2*Math.PI*i/14;
      body.oval(cream,(r-.014)*Math.cos(a),hem+.084+.018*Math.sin(2*a+.6),.404*Math.sin(a),.023,.046,.017,.22,6);
    }
  }
  if(royal&&role==='king'){
    for(let i=-3;i<=3;i++)body.oval(gold,.076*i,1.032+.01*i*i,.316-.009*i*i,.043,.042,.018);
  }
  if(royal||role==='wizard'||heavy){
    const base=royal&&female?.292:role==='wizard'?.547:.631;
    for(let i=-3;i<=3;i++){
      const t=i*.32,w=royal&&female?.568:.37,z=royal&&female?.402:role==='wizard'?.329:.316;
      body.sweep(gold,[[w*Math.sin(t-.13),base+.028,z*Math.cos(t-.13),.009],[w*Math.sin(t),base-.012,z*Math.cos(t),.012],[w*Math.sin(t+.13),base+.028,z*Math.cos(t+.13),.009]],.9,5);
    }
  }
  if(role==='prince'&&!female){
    body.sweep(silk,[[.25,1.16,.24,.088],[.383,1.108,.19,.097],[.445,.899,-.132,.121],[.508,.506,-.264,.148],[.63,.287,-.265,.054]]);
    sun(body,.256,1.14,.274,.069);
  }
  // Pleated back panels wrap around the hips. Vertex colors bake in the
  // deep folds, fine gold piping and woven diamond border without textures.
  function mantle(y0:number,y1:number,width:number,depth:number,base:string,span:number){
    const dye=Color3.FromHexString(base),thread=Color3.FromHexString(gold);
    const rows=[0,.028,.045,.1,.162,.18,.35,.62,.82,1],n=64;
    for(let i=0;i<rows.length;i++){
      const v=rows[i];
      for(let j=0;j<=n;j++){
        const u=2*j/n-1,angle=u*span,fold=Math.cos(8*Math.PI*u);
        const radius=1+.065*fold*(1-v);
        const x=Math.sin(angle)*(width*(1-v)+.301*v)*radius;
        const z=-Math.cos(angle)*(depth*(1-v)+.245*v)*radius-.082;
        const y=y0+(y1-y0)*v+(.014*fold+.077*u*u)*(1-v);
        const k=body.p.length/3;
        body.p.push(x,y,z);
        const border=i===1||i===5||j===1||j===n-1;
        const motif=i>=2&&i<=4 && (i===3?j%4===0:j%4===2);
        const color=border||motif?thread:dye;
        const light=.84+.15*fold+.075*v;
        body.c.push(color.r*light,color.g*light,color.b*light,1);
        if(i&&j)body.indices.push(k-n-2,k-1,k,k,k-n-1,k-n-2);
      }
    }
  }
  if(royal||heavy||archer||role==='wizard'){
    mantle(royal?.091:heavy?.238:archer?.43:.28,1.205,royal?.69:archer?.48:.55,
      royal?.47:.364,silk,royal?1.96:role==='wizard'?2.19:1.76);
  }
  if(ninja||boxing){
    const sash=ninja?silk:accent;
    body.shape(sash,[[.72,.349,.302],[.785,.334,.301],[.838,.33,.294]],32,0,0,0,0,.024);
    for(const s of [-1,1]){
      body.oval(sash,-.175+s*.052,.764,.27,.065,.081,.061,-s*.66);
      body.sweep(sash,[[-.17,.764,.272,.055],[-.266,.649,.29,.063],[-.357,.534,.278,.068],[-.424,.394+s*.06,.236,.049],[-.47,.321+s*.07,.21,.002]],.24);
    }
  }
  if(role==='wizard'){
    sun(head,-.213,.578,.235,.077);
    head.sweep(gold,[[.469,.842,0,.01],[.469,.741,0,.009]]);
    sun(head,.469,.705,0,.058);
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        const x=s*(.158+i*.062),y=.967+.024*Math.sin(i*3);
        body.oval(gold,x,y,.288-.41*x*x,.013,.017,.011,0,6);
      }
    }
  }
  if(archer||royal){
    for(const side of [-1,1]){
      const x=side*.22,y=1.159,z=archer?.359:.276;
      for(let j=0;j<5;j++){
        const a=j*2*Math.PI/5;
        body.oval(cream,x+.034*Math.cos(a),y+.034*Math.sin(a),z,.033,.018,.013,a,7);
      }
      body.oval(gold,x,y,z+.012,.021,.021,.013,0,8);
    }
  }
  const torso=body.finish('Wizard • robe and harness',root,mat);
  const nodes=new Map((rig?.getChildTransformNodes()??[]).map(n=>[n.name,n]));
  const arms:Mesh[]=[];
  let grip:Mesh|undefined,weapon:Mesh|undefined;
  const joints:{mesh:Mesh;start:TransformNode;end:TransformNode}[]=[];
  for(const s of [-1,1]){
    const side=s<0?'Right':'Left';
    for(const arm of [true,false]){
      const part=new Part();
      if(arm){
        const cuff=heavy?steel:ninja?ink:royal||archer?cream:silk;
        const leatherGlove=heavy||ninja||archer;
        part.oval(leatherGlove?leather:look.skin,0,-.495,.021,.084,.099,.092);
        part.oval(leatherGlove?leather:look.skin,-s*.066,-.494,.086,.043,.059,.044,s*.3);
        part.shape(cuff,[[-.421,.107,.106],[-.356,.105,.102],[-.235,.112,.114],[-.195,.135,.133],[-.088,.14,.138],[.017,.129,.128],[.084,0,0]]);
        if(archer||ninja||heavy){
          part.shape(heavy?steel:leather,[[-.454,.118,.121],[-.265,.124,.126]]);
          part.shape(gold,[[-.28,.128,.131],[-.259,.128,.131]]);
        }
        if(royal&&female)part.oval(cream,0,-.03,.013,.176,.184,.181);
        if(role==='wizard'){
          const bell=female?.204:.156;
          part.shape(silk,[[-.418,bell,bell],[-.311,bell*.86,bell*.86],[-.174,.118,.121]],20);
          part.shape(gold,[[-.42,bell+.005,bell+.005],[-.401,bell+.003,bell+.003]],20);
          part.shape(cream,[[-.389,bell,bell],[-.366,bell*.97,bell*.97]],20);
        }
        if(heavy){
          for(let i=0;i<2;i++)part.shape('#9daabd',[[-.175+.096*i,.17,.179],[-.096+.096*i,.15,.156],[.007+.096*i,0,0]]);
          sun(part,0,-.052,.171,.056);
        }
        if(boxing){
          part.oval('#882732',0,-.483,.053,.153,.173,.176);
          for(let i=-1;i<=1;i++)part.oval('#b64938',i*.072,-.517,.171,.05,.087,.059);
          for(let k=0;k<3;k++)part.oval(cream,0,-.214-k*.038,0,.122,.033,.129);
          part.shape('#67271e',[[-.41,.146,.149],[-.308,.141,.14]]);
          sun(part,0,-.351,.154,.055);
        }
        part.shape(gold,[[-.419,.126,.132],[-.397,.126,.132]]);
        if(royal&&female)for(let i=0;i<5;i++){
          const a=i*Math.PI*2/5;
          part.oval(cream,.044*Math.sin(a),-.031+.044*Math.cos(a),.192,.022,.041,.014,-a,6);
        }
      }else{
        part.oval(look.bottom,0,-.18,0,.126,.228,.132);
        part.oval(leather,0,-.427,.044,.149,.128,.195);
        part.oval(ink,0,-.513,.052,.154,.052,.202);
        part.shape(leather,[[-.416,.14,.147],[-.273,.143,.153]]);
        if(heavy){
          part.shape(steel,[[-.389,.155,.171],[-.22,.158,.16],[-.167,.14,.14]],16);
          sun(part,0,-.259,.17,.078);
        }
        part.shape(gold,[[-.324,.15,.159],[-.289,.149,.155]]);
      }
      const mesh=part.finish(side+(arm?' sleeve':' boot'),root,mat);
      mesh.position.set(s*(arm?.37:.172),arm?1.092:.56,0);
      if(arm){
        arms.push(mesh);
        const carry=s===(female&&!royal?-1:1)&&(archer||heavy||role==='wizard'||role==='king'||(female&&royal));
        mesh.rotation.z=s*(carry?.81:.28);
        if(carry)grip=mesh;
        if(boxing){mesh.rotation.x=-1.42;mesh.rotation.z=s*.47;}
      }
      const start=nodes.get(side+(arm?'Arm':'UpLeg')),end=nodes.get(side+(arm?'Hand':'Foot'));
      if(start&&end)joints.push({mesh,start,end});
    }
  }
  if(grip){
    const p=new Part(),side=female?-1:1;
    const rod=(hex:string,lo:number,hi:number,r:number)=>p.shape(hex,[[lo,0,0],[lo,r,r],[hi,r,r],[hi,0,0]],10);
    if(archer){
      for(const dir of [-1,1]){
        p.sweep(leather,[[0,0,0,.039],[0,.141*dir,0,.039],[side*.083,.362*dir,0,.054],[side*.064,.499*dir,0,.042],[-side*.083,.714*dir,0,.022],[-side*.053,.812*dir,0,.006]],.8);
        p.oval(gold,side*.076,.398*dir,.032,.022,.069,.017);
      }
      p.sweep(cream,[[-side*.082,-.72,0,.006],[-side*.082,.72,0,.006]]);
    }else if(heavy){
      rod(leather,-.128,.167,.038);
      p.oval(gold,0,.159,0,.058,.061,.048);
      p.shape(steel,[[-.812,0,0,.113],[-.677,.07,.026,.035],[-.517,.071,.029],[-.153,.061,.025]],6);
      p.oval(gold,0,-.145,0,.164,.043,.047);
      jewel(p,0,-.146,.045,.049);
    }else if(role==='prince'&&female){
      for(let i=-5;i<=5;i++){
        const a=i*.205;
        p.oval(cream,.141*Math.sin(a),.141*Math.cos(a),.004*i,.041,.157,.013,-a,8);
        p.oval(gold,.139*Math.sin(a),.139*Math.cos(a),.015+.004*i,.006,.155,.008,-a,6);
      }
    }else if(role==='king'&&female){
      p.oval(gold,0,.148,0,.134,.134,.134,0,18);
      p.oval(silk,0,.153,0,.142,.025,.143);
      jewel(p,0,.289,0,.037);
    }else{
      rod(role==='king'?gold:leather,-.749,.569,.034);
      for(const h of [-.712,-.104,.108,.517])rod(gold,h-.023,h+.023,.047);
      if(female){
        const arc=Array.from({length:17},(_,i)=>{
          const a=.77+i*.298;
          return [.158*Math.cos(a),.685+.158*Math.sin(a),0,.042*Math.sin(i*Math.PI/16)];
        });
        p.sweep(gold,arc);
      }else sun(p,0,.684,0,.158);
      jewel(p,0,.684,.027,.085);
    }
    weapon=p.finish('Hand equipment',root,mat);
    weapon.scaling.y=heavy||archer?.87:.93;
  }
  // Retarget the animated limb directions, keeping short chibi proportions.
  const down=new Vector3(0,-1,0);
  let walking=false;
  const follow=scene.onBeforeRenderObservable.add(()=>{
    const inverse=pivot.computeWorldMatrix(true).clone().invert();
    for(const {mesh,start,end} of joints){
      start.computeWorldMatrix(true);end.computeWorldMatrix(true);
      const dir=Vector3.TransformNormal(end.getAbsolutePosition().subtract(start.getAbsolutePosition()),inverse).normalize();
      if(mesh.name.endsWith("sleeve")){
        const side=Math.sign(mesh.position.x);
        dir.x=side*Math.max(mesh===grip?1.04:.31,Math.abs(dir.x));
        if(mesh===grip)dir.z*=.48;
        if(boxing&&!walking&&dir.y<-.55)dir.set(.28*side,.045,1);
        dir.normalize();
      }
      mesh.rotationQuaternion=Quaternion.FromUnitVectorsToRef(down,dir,mesh.rotationQuaternion??Quaternion.Identity());
    }
    if(weapon&&grip){
      const matrix=grip.computeWorldMatrix(true);
      const pos=Vector3.TransformCoordinates(new Vector3(0,-.492,.041),matrix);
      Vector3.TransformCoordinatesToRef(pos,root.computeWorldMatrix(true).clone().invert(),weapon.position);
      weapon.rotation.z=Math.sign(grip.position.x)*(heavy?.14:-.086);
      if(weapon.position.y<.73)weapon.rotation.x=Math.acos(Math.max(0,weapon.position.y/.73));else weapon.rotation.x=0;
    }
  });
  root.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(follow));
  return {root,kind:look.accessory,animate(t,moving){
    walking=moving;
    if(!rig&&boxing)for(const arm of arms)arm.rotation.x=-1.88+.11*Math.sin(t*4+arm.position.x*4);
    skull.rotation.z=Math.sin(t*1.68)*.026;
    skull.rotation.y=Math.sin(t*1.15)*.053;
    skull.position.y=1.563+Math.sin(t*2.9)*.009;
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
