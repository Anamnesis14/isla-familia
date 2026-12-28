import {Part} from './sculpt';
import { dressHero } from './hero-weave';
import { Curve3, Color3, Quaternion, Mesh, StandardMaterial, TransformNode, Vector3 } from '@babylonjs/core';
import type { AbstractMesh } from '@babylonjs/core';
import type { Attachment, CharacterLook } from './character-look';

export function buildHero(pivot:TransformNode,rig:AbstractMesh|null,look:CharacterLook,female:boolean):Attachment{
  const [,role,variant]=look.archetype.split('-');
  const royal=role==='king'||role==='prince',heavy=role==='sword',plain=role==='explorer';
  const trim=variant==='2'?'#d8fcff':variant==='1'?'#ffb875':'#ffd47e';
  const scene=pivot.getScene(),root=new TransformNode('Starweaver',scene);
  root.parent=pivot;root.position.y=-1.01;
  const mat=new StandardMaterial('Embroidered silk',scene);
  mat.specularColor=new Color3(.08,.07,.06);mat.backFaceCulling=false;
  mat.emissiveColor=new Color3(.018,.015,.02);
  const silk=look.top,ink='#242446',gold=plain?'#2f8a8e':trim,cream='#fff2cd',leather='#743d37',gem=role==='king'||heavy?'#e7324b':variant==='1'?'#f5535c':variant==='2'?'#a7a0ff':'#57f7ee';
  const dark=Color3.FromHexString(silk).scale(.66).toHexString();
  const steel='#cdd5e0',ninja=role==='ninja',boxing=role==='brawler',archer=role==='archer';
  const accent=boxing?(female?'#f9ac37':'#8c2629'):silk;
  const head=new Part(),body=new Part(),eyes=new Part();
  const hair=look.hair==='#354267'?'#292448':look.hair,shine=Color3.Lerp(Color3.FromHexString(hair),Color3.White(),.19).toHexString();
  const cut=look.cut??(female?'tail':'swept');
  const face=look.face??'round';
  // Rounded cheeks narrow toward the jaw. Bake a soft peach gradient
  // into the skin around the temples and under the fringe.
  head.shape(look.skin,[[-.411,0,0,0,.112],[-.389,.157,.173,0,.117],
    [-.342,.277,.268,0,.098],[-.265,.386,.351,0,.07],
    [-.165,.461,.401,0,.058],[-.035,.485,.432,0,.043],
    [.132,.478,.419,0,.03],[.269,.432,.375,0,.019],[.371,.311,.276],[.423,0,0]],36);
  for(let i=0;i<head.p.length/3;i++){
    const [x,y,z]=head.p.slice(i*3,i*3+3);
    const glow=Math.exp(-(((Math.abs(x)-.288)/.147)**2+((y+.158)/.081)**2));
    const k=.84+.16*Math.max(0,z/.462);
    head.c[4*i]*=k*(1+.09*glow);
    head.c[4*i+1]*=k*(1-.18*glow);
    head.c[4*i+2]*=k*(1-.13*glow);
  }
  head.oval(hair,0,.09,-.087,.515,.458,.442,0,28);
  head.oval(look.skin,0,-.124,.458,.029,.026,.029);
  for(const s of [-1,1]){
    head.oval(look.skin,s*.466,-.055,.02,.085,.109,.085);
    head.oval('#b76d50',s*.486,-.067,.092,.045,.057,.022);
    if(female&&royal)head.oval(cream,s*.5,-.174,.108,.031,.04,.03);
    head.oval(hair,s*.421,.065,.19,.091,.215,.108,s*.18);
    if(female){
      head.shape(hair,[[-.345,0,0,s*.384,.134],[-.21,.075,.082,s*.449,.109],[.015,.113,.125,s*.455,.128],[.21,.085,.088,s*.426,.17]]);

    }
    if(cut==='waves'){
      head.oval(hair,s*.453,-.16,-.19,.145,.31,.148,-s*.24);
      head.oval(gold,s*.427,-.038,-.19,.152,.049,.155);
    }
    const x=s*.179;
    for(let k=0;k<5;k++){
      const fx=.106+k*.043;
      head.oval('#bd684a',s*fx,-.151-.017*(k%2),.058+.409*Math.sqrt(1-(fx/.461)**2),.006,.006,.005,0,6);
    }
    // The lids, iris and reflected points shrink as one during a blink.
    eyes.oval('#fff7ea',x,-.044,.423,.135,.105,.05);
    eyes.oval('#201532',x,-.044,.451,.078,.099,.033);
    eyes.oval(look.eyes,x,-.057,.47,.068,.085,.023);
    eyes.oval('#21172f',x,-.027,.486,.05,.068,.015);
    eyes.oval('#ffffff',x-.023,.012,.503,.019,.021,.008);
    eyes.oval('#c5ebff',x+.026,-.089,.494,.009,.009,.005);
    eyes.sweep('#241529',[[x-s*.128,-.03,.461,.004],[x-s*.085,.05,.47,.014],[x,.084,.459,.02],[x+s*.101,.046,.446,.024],[x+s*.138,-.021,.402,.01]]);
    if(female)eyes.sweep('#241529',[[x+s*.088,.036,.452,.015],[x+s*.153,.056,.412,.004]]);
    head.sweep(hair,[[s*.081,.125,.46,.012],[s*.146,.161,.454,.023],[s*.219,.161,.425,.019],[s*.297,.128,.377,.006]]);
    if(look.expression==='shy')head.oval('#f88c80',s*.275,-.166,.389,.047,.014,.009);
  }
  // The base Explorer has freckles across both cheeks and the nose bridge.
  if(plain){
    for(const s of [-1,1])for(let k=0;k<3;k++){
      const fx=.238+k*.032;
      head.oval('#b96a4e',s*fx,-.118-(k%2)*.022,.058+.405*Math.sqrt(1-(fx/.47)**2),.0065,.0065,.005,0,6);
    }
    head.oval('#b96a4e',.019,-.137,.462,.007,.006,.006,0,6);
    head.oval('#b96a4e',-.024,-.152,.462,.006,.006,.005,0,6);
  }
  // The long fringe sweeps away from the brow.
  head.sweep(hair,[[-.113,.341,.224,.09],[-.034,.338,.4,.115],[.062,.297,.454,.101],[.071,.165,.482,.073],[.045,.047,.507,.043],[-.028,.006,.503,0]],.63,12);
  const smile=look.expression==='brave'?.008:look.expression==='shy'?.014:.028;
  head.sweep('#783528',[[-.102,-.229+smile,.433,.007],[-.078,-.224,.437,.009],[0,-.232,.441,.01],[.078,-.224,.437,.009],[.102,-.229+smile,.433,.007]]);
  if(look.expression==='bright')head.oval('#a63b45',0,-.236,.437,.061,.021,.012);
  const spikes=cut==='spikes',underHat=role==='wizard'||royal;
  // Curved bangs and temple locks frame the eyes without covering the brows.
  for(let i=-3;i<=3;i++){
    const x=i*.128,e=Math.abs(i)/3,z=.431-.194*e*e;
    const sign=i<=0?-1:1;
    const tip=(i===0?.002:.107+.06*Math.cos(i*2.31))-.145*e**5+(spikes?.035:0);
    head.sweep(hair,[[x*.42-.137,.449,.075,.055],[x*.73-.052,.396,z-.122,.138],[x,.302,z-.018,.133],[x+sign*.035,.214-e*.069,z+.015,.091],[x+sign*.105,tip+.062,z+.043,.051],[x+sign*.051,tip,z+.038,0]],.72,12);
    const k=.032*sign;
    head.sweep(shine,[[x-k,.36,z+.057,0],[x,.293,z+.084,.01],[x+k,.241,z+.087,0]]);
  }
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const h=.066+i*.107;
      head.sweep(hair,[[side*.18,h+.071,-.06,.065],[side*.338,h+.032,-.024,.157],[side*.473,h-.021,.03,.094],[side*.566,h-.043,.068,.054],[side*(.635-i*.025),h+.022,.055,0]],1.28);
    }
  }
  if(!underHat){
    for(const s of [-1,1]){
      head.sweep(hair,[[s*.067,.353,.126,.06],[s*.286,.478,.166,.139],[s*.49,.354,.113,.102],[s*.611,.355,.069,.043],[s*.695,.453,.035,0]],1.12,10);
      head.sweep(hair,[[s*.272,.243,.262,.105],[s*.396,.19,.221,.116],[s*.526,.064,.189,.082],[s*.668,.084,.172,.044],[s*.715,.164,.139,0]],.96,9);
    }
    for(let i=-2;i<=2;i++){
      const x=i*.123,h=(spikes?.704:.643)-Math.abs(i)*.041;
      head.sweep(hair,[[x,.282,-.1,.14],[x+.061,.441,.021,.145],[x+.011,h-.108,.092,.099],[x-.114,h-.067,.118,.048],[x-.153,h,.094,0]],1.33);
    }
    head.sweep(hair,[[0,.46,0,.053],[-.131,.654,.08,.044],[-.061,.737,.074,.036],[.045,.761,.058,.026],[.16,.704,.046,0]]);
  }
  // Sweep layered locks around the nape so the follow camera sees the
  // same broken silhouette as the fringe in the portrait.
  for(let i=-4;i<=4;i++){
    const a=i*.317,s=Math.sin(a),c=Math.cos(a);
    const strand=(r:number,y:number,drift:number,width:number)=>[r*s+drift*c,y,-.082-r*c+drift*s,width];
    const end=-.322+.059*Math.sin(i*3.73)+.064*s*s;
    head.sweep(hair,[strand(.276,.359,-.128,.071),strand(.434,.157,-.089,.121),
      strand(.49,.002,.011,.099),strand(.431,-.15,.079,.084),
      strand(.34,end+.035,.102,.046),strand(.322,end,.042,0)],1.02,8);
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
        new Vector3(-.84-k*.058,-.64,-.49),new Vector3(-.63-k*.052,-.93+k*.08,-.42),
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
  if(role==='wizard'){
    sun(head,-.2,.573,.3,.091);
    head.sweep(gold,[[.469,.842,0,.01],[.469,.741,0,.009]]);
    sun(head,.469,.705,0,.058);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      head.oval(gold,.433*Math.cos(a),.408,.422*Math.sin(a),.022,.023,.021,0,6);
    }
    for(let i=-4;i<=4;i++){
      const a=i*.293;
      const z=.427*Math.cos(a);
      head.oval(gold,.433*Math.sin(a),.402,z,.017,.025,.017,.56,6);
    }
  }
  const skull=head.finish('Wizard • fitted hat and head',root,mat);
  skull.scaling.set(face==='oval'?1:face==='soft'?1.16:1.095,face==='oval'?1.105:1.02,1.065);
  skull.scaling.scaleInPlace(.665);
  skull.position.y=1.66;
  const gaze=eyes.finish('Wizard • eyes',skull,mat);
  body.oval(look.skin,0,1.342,0,.11,.155,.112);
  if(plain){
    body.shape(gold,[[1.292,.124,.116],[1.31,.134,.124],[1.332,.106,.101]],24);
  }
  if(royal||role==='wizard'||boxing){
    const collar=role==='wizard'?silk:royal?cream:dark;
    body.shape(collar,[[1.271,.205,.161],[1.32,.14,.126],[1.362,.13,.126]],20);
    body.shape(gold,[[1.346,.138,.132],[1.362,.134,.13]],20);
  }
  function sun(p:Part,x:number,y:number,z:number,r:number){
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4;
      p.oval(gold,x+Math.sin(a)*r*.73,y+Math.cos(a)*r*.73,z,.158*r,.457*r,.11*r,-a,6);
    }
    p.oval('#f7ac36',x,y,z+.01,r*.51,r*.51,r*.26);
  }
  // The quiver and sash are separate volumes above the woven cloth.
  if(archer||ninja||heavy){
    const scarf=heavy?silk:accent;
    body.oval(scarf,0,1.301,-.027,.221,.08,.18);
    body.oval(dark,0,1.282,-.03,.229,.048,.182);
    if(ninja)for(const s of [-1,1]){
      body.sweep(silk,[[.015,1.295,-.136,.056],[s*.178,1.239,-.248,.069],[s*.386,1.078,-.345,.093],[s*.56,1.028,-.485,.078],[s*.717,1.135,-.576,.059],[s*.849,1.027,-.619,0]],.29);
      body.sweep(gold,[[s*.361,1.014,-.36,.007],[s*.526,.947,-.467,.008],[s*.672,1.056,-.54,.007],[s*.814,1.057,-.604,.002]]);
      const blade=(color:string,y:number,w:number,h:number)=>body.oval(color,s*.667*y,1+.745*y,-.256-s*.049,w,h,.056,-s*.73,10);
      blade(ink,-.114,.068,.706);blade(gold,.49,.128,.027);
      blade(gold,-.762,.032,.046);
      blade(accent,-.652,.048,.019);
      blade(leather,.647,.044,.17);blade(gold,.795,.051,.029);
      for(let i=0;i<4;i++)blade(accent,.542+.062*i,.047,.022);
    }
    if(archer){
      const side=female?1:-1;
      body.shape(leather,[[-.388,.092,.088],[.356,.124,.115]],16,-side*.56,side*.152,1.09,-.347);
      body.shape(gold,[[-.4,0,0],[-.391,.096,.092],[-.354,.097,.093]],16,-side*.56,side*.152,1.09,-.347);
      for(const band of [-.298,.249])
        body.shape('#c4874f',[[band,.117,.118],[band+.019,.119,.119]],16,-side*.56,side*.152,1.09,-.347);
      body.shape(gold,[[.321,.126,.12],[.356,.129,.123]],16,-side*.56,side*.152,1.09,-.347);
      for(let i=-1;i<=1;i++){
        body.oval('#9d5a24',side*(.371+i*.073),1.458,-.337,.013,.199,.015,-side*.49);
        body.oval(i===0?cream:silk,side*(.445+i*.073),1.581+i*.029,-.337,.04,.103,.024,-side*.49);
      }
    }
  }
  if(ninja||boxing){
    const waist=female?.174:.205;
    // Wrap the belt around to the rear without covering the painted buckle.
    for(let row=-1;row<=1;row++){
      const sash=Array.from({length:17},(_,i)=>{
        const a=(i-8)*.201;
        return [(waist+.021)*Math.sin(a),.927+row*.031-.016*Math.cos(a),-.157*Math.cos(a),.025];
      });
      body.sweep(accent,sash,1,6);
    }
    if(boxing){
      sun(body,0,1.124,-.196,.101);
      body.oval(female?silk:accent,0,1.124,-.219,.036,.036,.015);
      body.shape(gold,[[.591,female?.363:.313,.259],[.608,female?.359:.309,.257]],24);
    }
    for(const s of [-1,1]){
      body.oval(accent,-.164+s*.042,.927,.112,.056,.063,.051,-s*.66);
      body.sweep(accent,[[-.164,.931,.112,.039],[-.249,.827,.129,.063],[-.299,.756,.174,.067],[-.381,.603+s*.064,.16,.051],[-.462,.48+s*.071,.112,.004]],.28);
    }
  }
  if(!boxing&&!ninja&&!plain){
    // Braided border follows the scalloped edge of the cloak.
    const radius=royal?.705:.482;
    const y=royal?.105:role==='wizard'?.319:.273;
    for(const lift of [.017,.066]){
      const chain=Array.from({length:43},(_,i)=>{
        const a=(i/42-.5)*3.46,k=1+.048*Math.cos(14*a);
        return [Math.sin(a)*(radius+.008-lift*(royal?.34:.22))*k,y+lift+.016*Math.cos(14*a),-.086-Math.cos(a)*(.449-lift*(royal?.261:.295))*k,lift<.03?.009:.005];
      });
      body.sweep(gold,chain,.95,5);
    }
    for(let i=-4;i<=4;i++){
      const a=i*.32;
      const x=Math.sin(a)*(radius-.031),z=-.088-Math.cos(a)*.442;
      body.oval(gold,x,y+.102,z,.012,.029,.013,a,6);
    }
    if(!royal){
      // A raised crest and constellations on the back of the mantle.
      if(archer){
        for(const s of [-1,1])for(let i=0;i<5;i++)
          body.oval(gold,s*(.088+i*.023),.723-i*.038,-.414+i*.001,.014,.046,.011,-s*.8,8);
      }else{
        sun(body,0,.848,-.374,.128);
        body.oval(gem,0,.848,-.401,.042,.043,.019);
      }
      if(role==='wizard'){
        for(const s of [-1,1]){
          const trail=[[.045,.71,-.419],[.152,.641,-.419],[.201,.555,-.435],[.273,.628,-.377],[.315,.554,-.374]];
          for(let i=0;i<trail.length;i++){
            const [x,y,z]=trail[i];
            body.oval(gold,s*x,y,z,.013,.02,.014,.48,6);
            if(i===0)continue;
            const [px,py,pz]=trail[i-1];
            body.sweep(gold,[[s*px,py,pz,.004],[s*x,y,z,.004]],1,5);
          }
        }
      }
    }
  }
  const torso=body.finish('Wizard • robe and harness',root,mat);
  dressHero(torso,look,female);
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
        const short=archer||boxing||royal&&female||plain;
        const sleeve=short?-.18:-.421;
        part.shape(cuff,[[sleeve,short?.148:.107,short?.148:.106],[-.105,.141,.138],[.012,.13,.131],[.087,0,0]]);
        part.shape(gold,[[sleeve,short?.149:.11,short?.15:.109],[sleeve+.016,short?.149:.111,short?.15:.111]]);
        if(ninja||archer||heavy){
          for(const a of [-.385,-.333])for(const d of [-1,1])
            part.oval(gold,d*.021,a,.125,.01,.031,.008,d*.68,6);
        }
        if(role==='wizard'||archer||role==='king'&&!female){
          const hem=role==='king'?cream:silk;
          part.shape(hem,[[-.128,.165,.169],[-.061,.162,.166],[.034,.15,.152],[.109,.07,.07],[.112,0,0]],18);
          part.shape(gold,[[-.132,.167,.172],[-.116,.168,.173]]);
          sun(part,0,-.027,.17,.054);
        }
        if(archer||boxing||royal&&female||plain){
          part.shape(look.skin,[[-.498,.078,.086],[-.304,.114,.119],[-.11,.13,.136]],18);
        }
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
        if(!short)part.shape(gold,[[-.419,.126,.132],[-.397,.126,.132]]);
        if(royal&&female)for(let i=0;i<5;i++){
          const a=i*Math.PI*2/5;
          part.oval(cream,.044*Math.sin(a),-.031+.044*Math.cos(a),.192,.022,.041,.014,-a,6);
        }
      }else{
        // Gathered trouser leg with a fitted ankle and turned boot cuff.
        const puff=female&&archer?.102:.139;
        part.shape(look.bottom,[[-.438,0,0],[-.419,.101,.118],[-.406,puff,.126],[-.371,puff*.95,.123],
          [-.327,puff*1.03,.138,.005,.019],[-.279,puff,.135,0,.023],[-.206,puff*.94,.127],
          [-.075,puff,.128],[.097,.121,.109],[.128,0,0]],18);
        part.oval(plain?'#8a5a3e':'#653c32',0,-.566,.052,.125,.106,.175);
        part.oval(plain?'#583827':'#522e2c',0,-.635,.044,.129,.044,.181);
        part.oval(plain?'#dba45c':'#d18a48',0,-.617,.058,.126,.016,.173);
        part.shape(leather,[[-.558,.11,.134],[-.509,.103,.123],[-.446,.105,.116],[-.405,.119,.131]]);
        part.shape(ninja?ink:plain?'#a06a45':'#945433',[[-.455,.128,.138],[-.393,.137,.138],[-.382,.111,.121]]);
        if(boxing||ninja)for(let k=0;k<3;k++)for(const side of [-1,1]){
          part.oval(ninja?silk:gold,0,-.448-.046*k,.129,.071,.009,.012,side*.35,7);
        }
        if(heavy){
          part.shape(steel,[[-.536,.117,.143],[-.413,.14,.153],[-.326,.143,.151]],16);
          part.shape(gold,[[-.365,.146,.155],[-.343,.148,.154]],16);
          sun(part,0,-.419,.155,.068);
        }
      }
      const mesh=part.finish(side+(arm?' sleeve':' boot'),root,mat);
      mesh.position.set(s*(arm?.269:.146),arm?1.223:.677,0);
      if(arm)mesh.scaling.set(.84,1.054,.85);
      if(arm){
        arms.push(mesh);
        const carry=s===(female&&!royal?-1:1)&&(archer||heavy||role==='wizard'||role==='king'||(female&&royal));
        mesh.rotation.z=s*(carry?.88:.34);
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
      for(let i=0;i<6;i++){
        p.oval(gold,0,-.604+.073*i,.032,.032,.008,.005,i%2?.55:-.55,6);
      }
    }
    weapon=p.finish('Hand equipment',root,mat);
    weapon.scaling.y=heavy||archer?1.04:1.11;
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
      weapon.rotation.z=Math.sign(grip.position.x)*(heavy?.14:-.037);
      const reach=heavy?.845:archer?.846:.832;
      weapon.rotation.x=weapon.position.y<reach?Math.acos(Math.max(0,weapon.position.y/reach)):0;
    }
  });
  root.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(follow));
  return {root,kind:look.accessory,animate(t,moving){
    walking=moving;
    if(!rig&&boxing)for(const arm of arms)arm.rotation.x=-1.88+.11*Math.sin(t*4+arm.position.x*4);
    skull.rotation.z=Math.sin(t*1.68)*.026;
    skull.rotation.y=Math.sin(t*1.15)*.053;
    skull.position.y=1.66+Math.sin(t*2.9)*.009;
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
