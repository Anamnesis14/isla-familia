import type { GroundMotion } from './locomotion';
import { equipmentPose, equipmentBackPose, equipmentTransfer, swordHipPose, freeArmPose, heroArmPose, type HeroMotionFrame } from './hero-motion';
import { heroSkeleton, bindLimb } from './hero-rig';
import { boxingGlove, breechesAndBoots, collarAndBelt, hands, linenSleeve, hipHeight, fittedHeight } from './hero-tailoring';
import {Part} from './sculpt';
import { dressHero, heroPigments } from './hero-weave';
import { createFace } from './hero-face';
import { sculptHair } from './hero-hair';
import { Color3, Matrix, Quaternion, Mesh, TransformNode, Vector3 } from '@babylonjs/core';
import type { AbstractMesh } from '@babylonjs/core';
import type { Attachment, CharacterLook } from './character-look';

export function buildHero(pivot:TransformNode,rig:AbstractMesh|null,look:CharacterLook,female:boolean,gait?:GroundMotion):Attachment{
  const [,role,variant]=look.archetype.split('-');
  const royal=role==='king'||role==='prince',heavy=role==='sword',plain=role==='explorer';
  const trim=variant==='2'?'#d8fcff':variant==='1'?'#ffb875':'#ffd47e';
  const scene=pivot.getScene(),root=new TransformNode('Starweaver',scene);
  root.parent=pivot;root.position.y=-1.01;
  const mat=heroPigments(scene);
  const silk=look.top,ink='#242446',gold=plain?'#2f8a8e':trim,cream='#fff2cd',leather='#743d37',gem=role==='prince'&&variant==='0'?'#2b70d4':role==='king'||heavy?'#e7324b':variant==='1'?'#f5535c':variant==='2'?'#a7a0ff':'#57f7ee';
  const dark=Color3.FromHexString(silk).scale(.66).toHexString();
  const steel='#cdd5e0',ninja=role==='ninja',boxing=role==='brawler',archer=role==='archer';
  const accent=boxing?(female?'#f9ac37':'#8c2629'):silk;
  const head=new Part(),body=new Part();
  const face=look.face??'round';
  const flowing=sculptHair(head,look,female,role);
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
  if(role==='wizard')jewel(head,0,.424,.455,.093);
  if(royal){
    const high=role==='king';
    head.shape(gold,[[.306,.522,.512],[.368,.53,.511],[.424,.502,.484]],32);
    head.shape(silk,[[.34,.535,.516],[.388,.521,.51]],32);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5, h=(high?.67:.54)+(i%2?-.079:0);
      head.shape(gold,[[.398,.144,.127],[.441,.076,.072],[h,0,0]],10,0,.38*Math.sin(a),0,.375*Math.cos(a));
      head.oval(gold,.38*Math.sin(a),h,.375*Math.cos(a),.031,.038,.031);
    }
    for(let i=-3;i<=3;i++){
      const a=i*.377, x=.512*Math.sin(a),z=.516*Math.cos(a);
      const rise=high?.132:.073;
      head.sweep(gold,[[x-.088,.383,z+.11*Math.sin(a),.012],[x,.393+rise,z,.018],[x+.088,.383,z-.11*Math.sin(a),.012]],.95);
      if(i)jewel(head,x,.411,z,high?.047:.032);
      if(high){
        head.oval(gold,x,.593-.02*Math.abs(i),z*.76,.024,.131,.018,-a*.57,7);
        head.oval(cream,x,.721-.02*Math.abs(i),z*.76,.022,.022,.021);
      }
    }
    jewel(head,0,.441,.525,high?.094:.073);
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
  const skull=head.finish('Explorer • hair and headdress',root,mat);
  const headHeight=1.695;
  skull.scaling.set(face==='oval'?.508:face==='soft'?.58:.544,face==='oval'?.592:.552,.54);
  skull.position.y=headHeight;
  const blink=createFace(skull,look,female);
  const tail=flowing?.(skull,mat);
  body.shape(look.skin,[[1.259,.117,.108],[1.34,.093,.091],[1.41,.089,.092],[1.498,.126,.123]],24);
  for(let i=0;i<body.c.length;i+=4){
    const shadow=Math.max(0,(body.p[i/4*3+1]-1.345)*1.9);
    body.c[i]*=1-shadow*.66;body.c[i+1]*=1-shadow;body.c[i+2]*=1-shadow;
  }
  if(plain)collarAndBelt(body,female);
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
  if(heavy){
    const waist=female?.174:.205;
    body.shape(leather,[[.913,waist+.019,.169],[.963,waist+.019,.169]],32);
    body.shape(gold,[[.913,waist+.021,.171],[.921,waist+.021,.171]],32);
    body.shape(gold,[[.956,waist+.021,.171],[.963,waist+.021,.171]],32);
    body.oval(gold,0,.937,.174,.055,.036,.013,0,12);
    body.oval(ink,0,.937,.185,.034,.019,.009,0,12);
    body.oval(gold,.023,.937,.193,.026,.006,.006);
  }
  for(let i=1;i<body.p.length;i+=3)body.p[i]=fittedHeight(body.p[i],royal||role==='wizard');
  const torso=body.finish('Explorer • robe and harness',root,mat);
  torso.scaling.set(.834,1,.86);
  const weave=dressHero(torso,look,female);
  // A real belt-mounted right hip holster. Its transform derives from the
  // swaying torso itself, so it cannot lag behind or float away from the belt.
  let swordSocket:TransformNode|undefined;
  if(heavy){
    const hip=swordHipPose(female);
    const mount=new TransformNode('Right hip belt socket',scene);
    mount.parent=torso;
    mount.position.set(hip.x/torso.scaling.x,hip.y/torso.scaling.y,hip.z/torso.scaling.z);
    mount.scaling.set(1/torso.scaling.x,1/torso.scaling.y,1/torso.scaling.z);
    swordSocket=new TransformNode('Right hip scabbard socket',scene);
    swordSocket.parent=mount;
    swordSocket.rotation.set(hip.pitch,hip.yaw,hip.roll);
    const sheath=new Part();
    // Follow the existing blade's silhouette and keep the mouth open below
    // the crossguard. The sword and scabbard use exactly the same local scale.
    sheath.shape('#49312c',[[-.842,0,0,.113],[-.831,.042,.030,.113],[-.677,.086,.044,.035],[-.517,.088,.047],[-.169,.075,.041],[-.163,.075,.041],[-.163,.061,.029],[-.192,.061,.029]],12);
    sheath.shape(gold,[[-.842,0,0,.113],[-.826,.044,.031,.112],[-.798,.052,.033,.105]],12);
    sheath.shape(gold,[[-.202,.079,.046],[-.171,.079,.046],[-.168,.062,.031]],12);
    sheath.shape('#9e6346',[[-.60,.087,.046,.017],[-.579,.087,.046,.012]],12);
    sheath.shape('#9e6346',[[-.315,.08,.044],[-.294,.08,.044]],12);
    const cover=sheath.finish('Sword scabbard — right hip',swordSocket,mat);
    cover.scaling.setAll(1.07);
    // Visible leather hanger bridges from the torso belt surface to the
    // scabbard mouth. Both ends are on the same animated body hierarchy.
    const hanger=new Part();
    const mouth=new Vector3(0,-.19*1.07,0);
    mouth.rotateByQuaternionToRef(Quaternion.RotationYawPitchRoll(hip.yaw,hip.pitch,hip.roll),mouth);
    mouth.addInPlace(new Vector3(hip.x,hip.y,hip.z));
    const waist=female?.174:.205,ex=mouth.x/torso.scaling.x,ey=mouth.y/torso.scaling.y,ez=mouth.z/torso.scaling.z;
    for(const lift of [-.021,.021]){
      hanger.sweep(leather,[[-waist-.005,1.055+lift,-.055,.027],
        [(-waist+ex)*.5,1.045+lift,(ez-.055)*.5,.027],[ex,ey+lift,ez,.027]],1.22,10);
    }
    // Flat connector panel and brass fastener occupy the gap rather than air.
    hanger.oval(leather,(ex-waist)*.5,1.048,(ez-.055)*.5,.094,.049,.031,.05,16);
    hanger.oval(gold,-waist-.018,1.055,-.045,.013,.015,.012,0,10);
    hanger.oval(gold,ex,ey,ez+.039,.017,.017,.01,0,10);
    hanger.finish('Right hip leather belt hanger',torso,mat);
  }
  const nodes=new Map((rig?.getChildTransformNodes()??[]).map(n=>[n.name,n]));
  const arms:Mesh[]=[];
  let primaryGrip:Mesh|undefined;
  const grips:Mesh[]=[],gear:{weapon:Mesh;grip:Mesh;handOffset:Vector3;stow:TransformNode}[]=[];
  const skeleton=rig?heroSkeleton(root):null;
  const joints:{mesh:Mesh;limb:ReturnType<typeof bindLimb>;start:TransformNode;end:TransformNode}[]=[];
  for(const s of [-1,1]){
    const side=s<0?'Right':'Left';
    for(const arm of [true,false]){
      const part=new Part();
      const carry=arm&&(ninja||heavy&&s===-1||s===(female?-1:1)&&(archer||role==='wizard'||role==='king'||(female&&royal)));
      if(arm){
        const cuff=heavy?steel:ninja?ink:royal||archer?cream:silk;
        const leatherGlove=heavy||ninja||archer;
        if(!boxing)hands(part,leatherGlove?leather:look.skin,s,carry);
        const short=archer||boxing||royal&&female||plain;
        const sleeve=short?-.18:-.421;
        if(plain)linenSleeve(part,silk==='#e6d5b0'?'#ebd5b5':cuff,female);
        else {
          part.shape(cuff,[[sleeve,short?.148:.107,short?.148:.106],[-.105,.141,.138],[.012,.13,.131],[.087,0,0]]);
          part.shape(gold,[[sleeve,short?.149:.11,short?.15:.109],[sleeve+.016,short?.149:.111,short?.15:.111]]);
        }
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
        if(archer||royal&&female||plain){
          part.shape(look.skin,[[-.45,.053,.057,0,.012],[-.405,.065,.067,0,.007],
            [-.328,.089,.088],[-.293,.09,.09],[-.246,.085,.087],[-.14,.099,.101]],18);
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
          part.shape(look.skin,[[-.251,.096,.094],[-.157,.103,.102]]);
          boxingGlove(part,look.skin,s,s===(female?1:-1),!!skeleton);
        }
        if(!short)part.shape(gold,[[-.419,.126,.132],[-.397,.126,.132]]);
        if(royal&&female)for(let i=0;i<5;i++){
          const a=i*Math.PI*2/5;
          part.oval(cream,.044*Math.sin(a),-.031+.044*Math.cos(a),.192,.022,.041,.014,-a,6);
        }
      }else{
        breechesAndBoots(part,look,s,female);
      }
      const mesh=part.finish(side+(arm?' sleeve':' boot'),root,mat);
      mesh.position.set(s*(arm?.208:.111),arm?1.3:hipHeight,0);
      if(arm)mesh.scaling.set(.8,1.075,.81);
      if(arm){
        arms.push(mesh);
        mesh.rotation.z=s*(carry?.96:.407);
        if(carry){grips.push(mesh);primaryGrip??=mesh;}
        if(boxing){mesh.rotation.x=-.441;mesh.rotation.z=s*.36;}
      }
      // Skater rigs use LeftArm names; KayKit rigs use upperarm.l names.
      const lr=s<0?'r':'l';
      const start=nodes.get(side+(arm?'Arm':'UpLeg')) ?? nodes.get((arm?'upperarm':'upperleg')+'.'+lr);
      const end=nodes.get(side+(arm?'Hand':'Foot')) ?? nodes.get((arm?'hand':'foot')+'.'+lr);
      if(start&&end&&skeleton)joints.push({mesh,start,end,limb:bindLimb(mesh,arm,skeleton)});
    }
  }
  for(const grip of grips){
    const p=new Part(),side=Math.sign(grip.position.x);
    const rod=(hex:string,lo:number,hi:number,r:number)=>p.shape(hex,[[lo,0,0],[lo,r,r],[hi,r,r],[hi,0,0]],10);
    if(ninja){
      // Matched blades with a wrapped hilt. Each has its own real hand socket.
      rod(leather,-.12,.16,.035);
      for(let k=0;k<5;k++)p.oval(accent,0,-.084+k*.053,.022,.038,.015,.016,-side*.7,8);
      p.oval(gold,0,-.146,0,.095,.026,.053);
      p.shape('#a6bed2',[[-.754,0,0,side*.085],[-.637,.036,.018,side*.065],[-.388,.043,.022,side*.028],[-.15,.042,.023]],8);
      p.sweep('#f4f6ed',[[side*.085,-.754,0,0],[side*.1,-.634,.005,.009],[side*.07,-.38,.008,.012],[side*.04,-.16,.01,.01]],1,5);
    }else if(archer){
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
    let stow=swordSocket;
    if(!stow){
      const back=equipmentBackPose(role,side,female);
      const mount=new TransformNode('Gear harness mount '+side,scene);
      mount.parent=torso;
      mount.position.set(back.x/torso.scaling.x,back.y/torso.scaling.y,back.z/torso.scaling.z);
      mount.scaling.set(1/torso.scaling.x,1/torso.scaling.y,1/torso.scaling.z);
      stow=new TransformNode('Gear back socket '+side,scene);
      stow.parent=mount;stow.rotation.set(back.pitch,back.yaw,back.roll);
      // A short visible leather loop spans the robe to the grip mount.
      const strap=new Part(),x=back.x/torso.scaling.x,z=back.z/torso.scaling.z;
      for(const offset of [-.025,.025])strap.sweep(leather,[[x+offset,back.y+.025,-.158,.024],
        [x+offset,back.y,z*.78,.023],[x+offset,back.y,z,.023]],1.1,8);
      strap.oval(gold,x,back.y,z+.018,.037,.023,.016,0,10);
      strap.finish('Gear harness leather loop '+side,torso,mat);
    }
    const weapon=p.finish(grip===primaryGrip?'Hand equipment':'Hand equipment offhand',stow,mat);
    weapon.scaling.setAll(ninja?1:heavy||archer?1.07:1.14);
    gear.push({weapon,grip,handOffset:new Vector3(0,-.492,.041),stow});
  }
  // Retarget the animated limb directions, keeping short chibi proportions.
  const inverse=Matrix.Identity(),inverseRotation=Quaternion.Identity();
  const dir=new Vector3(),handPosition=new Vector3(),gripTarget=new Vector3();
  const gripInverse=Matrix.Identity(),shoulder=new Vector3();
  const handRotation=new Quaternion(),backRotation=new Quaternion(),drawRotation=new Quaternion();
  const sockets=new Map(gear.map(item=>[item.grip,item]));
  let walking=false;
  let frame:HeroMotionFrame|undefined;
  const follow=scene.onBeforeRenderObservable.add(()=>{
    if(joints.length){
      root.computeWorldMatrix(true).invertToRef(inverse);
      root.absoluteRotationQuaternion.conjugateToRef(inverseRotation);
    }
    // Anchors move with the actual torso, keeping sleeves and gear harness
    // connected while the shoulders counter-rotate.
    const torsoWorld=torso.computeWorldMatrix(true);
    for(const {mesh,start,end,limb} of joints){
      const side=limb.side;
      if(limb.arm){
        shoulder.set(side*.208/torso.scaling.x,1.3,0);
        Vector3.TransformCoordinatesToRef(shoulder,torsoWorld,shoulder);
        Vector3.TransformCoordinatesToRef(shoulder,inverse,mesh.position);
      }
      if (!limb.arm && gait?.enabled) {
        limb.plant(gait.feet[side>0?1:0],inverse,inverseRotation);
        continue;
      }
      start.computeWorldMatrix(true);end.computeWorldMatrix(true);
      end.getAbsolutePosition().subtractToRef(start.getAbsolutePosition(),dir);
      Vector3.TransformNormalToRef(dir,inverse,dir).normalize();
      let bend=0;
      if(limb.arm){
        const armed=sockets.has(mesh);
        // Both arms move freely while equipment is stowed. The chosen arm
        // changes pose only on an actual draw, attack or return.
        const held=armed&&!!frame&&frame.equipment>.30;
        const pace=frame?.mode==='land'?Math.max(gait?.enabled?gait.pace:0,frame.pace):gait?.enabled?gait.pace:0;
        const air=gait?.air??0;
        const swing=-side*Math.cos((gait?.phase??0)*Math.PI*2-.85);
        dir.x=side*Math.max(held?1.27:.32,Math.abs(dir.x));
        if(held)dir.z*=.48;
        if(boxing&&!walking&&dir.y<-.55)dir.set(.36*side,-.86,.41);
        const drive=Math.min(1,pace*3.5+air*2);
        if(boxing){
          // Hold the guard, but let the gloves ride the stride.
          dir.x+=(side*(.34+air*.65)-dir.x)*drive;
          dir.y+=(-.86+air*.37-dir.y)*drive;
          dir.z+=(.42+swing*.24*pace+air*.24-dir.z)*drive;
          bend=side===(female?1:-1)?1.85:1.29;
        }else if(held){
          // The carrying arm hangs close and sways with the step.
          dir.x+=(side*(1.32+air*.2)-dir.x)*drive;
          dir.y+=(-.86+air*.41-dir.y)*drive;
          dir.z+=(.16+swing*(.24+.12*pace)+air*.22-dir.z)*drive;
          bend=.5+pace*.14+air*.31;
        }else{
          // Free arms swing opposite the same-side leg. The elbows fold more
          // as the hero speeds up, and the forearm leads on the forward pass.
          const natural=freeArmPose(pace,swing,air,side);
          dir.x+=(natural.x-dir.x)*drive;
          dir.y+=(natural.y-dir.y)*drive;
          dir.z+=(natural.z-dir.z)*drive;
          bend=natural.bend;
        }
        const override=frame?heroArmPose(role,side,held,frame):null;
        if(override){
          dir.x+=(override.x-dir.x)*override.blend;
          dir.y+=(override.y-dir.y)*override.blend;
          dir.z+=(override.z-dir.z)*override.blend;
          bend+=(override.bend-bend)*override.blend;
        }
        dir.normalize();
      }
      const gearItem=sockets.get(mesh);
      limb.aim(dir,bend,gearItem?.handOffset);
      if(gearItem&&frame&&frame.equipment>0&&frame.equipment<1){
        const transfer=equipmentTransfer(frame.equipment);
        gearItem.stow.computeWorldMatrix(true);
        mesh.computeWorldMatrix(true).invertToRef(gripInverse);
        Vector3.TransformCoordinatesToRef(gearItem.stow.getAbsolutePosition(),gripInverse,gripTarget);
        // Before the grab the arm reaches the stationary socket; after the
        // grab the same arm pulls the grip into its combat pose. Reverse
        // this continuous path for sheathing. No detached weapon arc.
        const weight=transfer.held?1-transfer.carry:transfer.reach;
        Vector3.LerpToRef(gearItem.handOffset,gripTarget,weight,gripTarget);
        if(transfer.held){
          const sweep=Math.sin(transfer.carry*Math.PI);
          gripTarget.x+=side*.065*sweep;gripTarget.y+=.035*sweep;
        }
        limb.aimGrip(gripTarget,gearItem.handOffset);
      }
    }
    for(const {weapon,grip,handOffset,stow} of gear){
      const transfer=equipmentTransfer(frame?.equipment??0);
      if(!transfer.held){
        if(weapon.parent!==stow)weapon.parent=stow;
        weapon.position.setAll(0);weapon.rotation.setAll(0);
        continue;
      }
      if(weapon.parent!==root)weapon.parent=root;
      const matrix=grip.computeWorldMatrix(true);
      Vector3.TransformCoordinatesToRef(handOffset,matrix,handPosition);
      root.computeWorldMatrix(true).invertToRef(inverse);
      Vector3.TransformCoordinatesToRef(handPosition,inverse,weapon.position);
      const side=Math.sign(grip.position.x);
      if(frame){
        const angles=equipmentPose(role,side,frame,weapon.position.y);
        stow.computeWorldMatrix(true);
        root.absoluteRotationQuaternion.conjugateToRef(inverseRotation);
        inverseRotation.multiplyToRef(stow.absoluteRotationQuaternion,backRotation);
        // The actual palm supplies position throughout the carried phase.
        // Only orientation blends from holster to wrist.
        Quaternion.RotationYawPitchRollToRef(angles.yaw,angles.pitch,angles.roll,handRotation);
        Quaternion.SlerpToRef(backRotation,handRotation,transfer.carry,drawRotation);
        drawRotation.toEulerAnglesToRef(weapon.rotation);
      }else{
        // Creator portraits retain a calm pose. The in-world weapon has
        // no independent spinning animation: its origin stays in the hand.
        const reach=heavy?.869:archer?.868:.854;
        weapon.rotation.set(weapon.position.y<reach?Math.acos(Math.max(0,weapon.position.y/reach)):0,0,side*.08);
      }
    }
  });
  root.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(follow));
  return {root,kind:look.accessory,animate(t,moving,emote,motion){
    walking=moving;frame=motion;
    if(!rig)for(const arm of arms){
      if(boxing)arm.rotation.x=-.441+.105*Math.sin(t*4+arm.position.x*4);
      else if(!sockets.has(arm))arm.rotation.z=Math.sign(arm.position.x)*(.414+.023*Math.sin(2.9*t));
    }
    skull.rotation.x=0;torso.rotation.z=0;
    skull.rotation.z=Math.sin(t*1.68)*.026;
    skull.rotation.y=Math.sin(t*1.15)*.035+(frame?.headYaw??(gait?.turn??0)*.024);
    skull.position.y=headHeight+Math.sin(t*2.9)*.009;
    blink(t,gait?.turn??0);
    weave?.(t,frame?.pace??gait?.pace??0,frame?.turn??gait?.turn??0,frame?.air??gait?.air??0,
      frame?.phase??gait?.phase??0,frame?.trail,frame?.sway);
    if(tail) {
      const phase=moving&&gait?.enabled ? gait.phase*Math.PI*2 : t*2.25;
      tail.rotation.x=(frame?.hairPitch??(moving?.19:.025))+(frame?.hairFlutter??Math.sin(phase*2-.6)*(moving?.065:.025));
      tail.rotation.z=Math.sin(phase)*(moving?.075:.032)+(frame?.hairRoll??0);
    }
    torso.rotation.y=(frame?.torsoYaw??0)+.019*Math.sin(t*(role==='brawler'?4:royal?1:2))*(1-(frame?.pace??0));
    torso.rotation.z=frame?.torsoRoll??0;
    if(!moving){
      if(role==='archer')skull.rotation.y+=.16*Math.sin(t*1.2);
      if(role==='ninja')skull.rotation.x=.089+.041*Math.sin(t*2);
      if(role==='sword')torso.rotation.z+=.015*Math.sin(t*2.34);
      if(role==='king')skull.rotation.x=-.07;
      if(role==='prince')skull.rotation.z+=.059*Math.cos(t*1.47);
    }else skull.rotation.x=0;
    if(role==='brawler'&&!moving)skull.position.y+=.031*Math.sin(t*4);
    // Action flourishes for the procedural hero, with or without a rig.
    if(emote){
      const et=emote.t;
      if(emote.kind==='wave')skull.rotation.z+=.11*Math.sin(et*3.1);
      else if(emote.kind==='dance'){
        skull.rotation.z+=.15*Math.sin(et*7);
        skull.rotation.y+=.1*Math.sin(et*3.5);
        torso.rotation.z=.045*Math.sin(et*7);
      }else if(emote.kind==='celebrate'){
        skull.rotation.x=-.13+.045*Math.sin(et*8);
        skull.position.y+=.028+.018*Math.sin(et*8);
      }else if(emote.kind==='attack'||emote.kind==='cast')skull.rotation.x=.07;
      else if(emote.kind==='defend')skull.rotation.x=.09;
      else if(emote.kind==='interact'||emote.kind==='feedPet')skull.rotation.x=.13+.05*Math.sin(et*6);
    }
    // Equipment is positioned and rotated only by the post-animation grip solver.
  }};
}

