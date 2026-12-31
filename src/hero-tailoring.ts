import { Color3 } from '@babylonjs/core';
import type { CharacterLook } from './character-look';
import { Part } from './sculpt';
import { HERO_HIP_HEIGHT } from './locomotion';

// Heights are measured from the sole. Keep the embroidery, the raised
// metalwork and the garment itself together when the silhouette changes.
export const hipHeight=HERO_HIP_HEIGHT;
export function fittedHeight(y:number,fullLength:boolean){
  const upper=1.405+.838*(y-1.345);
  return fullLength&&y<.85 ? upper-(.85-y)*.283 : upper;
}

export function collarAndBelt(body:Part,female:boolean){
  const leather='#81452c',brass='#f4b955';
  const w=female?.19:.22;
  body.shape('#5f3428',[[.896,w,.163],[.901,w+.003,.165],[.95,w+.003,.164],[.955,w,.16]],32);
  body.shape(leather,[[.904,w+.004,.166],[.948,w+.004,.165]],32);
  // Curved brass frame and its tongue.
  const rim=Array.from({length:25},(_,i)=>{
    const a=i*Math.PI/12;
    const round=(x:number)=>Math.sign(x)*Math.pow(Math.abs(x),.55);
    return [.053*round(Math.cos(a)),.926+.031*round(Math.sin(a)),.174,.006];
  });
  body.sweep(brass,rim,.86,6);
  body.oval(brass,.041,.926,.181,.023,.005,.006);
  for(const s of [-1,1]){
    body.oval('#512d25',s*.085,.926,.155,.005,.005,.004);
    for(const [y,z] of [[1.189,.192],[1.108,.179]])body.oval(brass,s*.035,y,z,.012,.014,.009);
  }
  for(const [y,z] of [[1.189,.196],[1.108,.183]]){
    body.oval('#754228',0,y,z,.04,.013,.011);
    body.oval('#b77344',0,y+.004,z+.009,.028,.003,.004);
  }
  body.shape('#fff1cf',[[1.325,.133,.129],[1.343,.112,.119],[1.354,.108,.111],[1.354,.085,.088]],32);
}

// A flared sleeve with a rolled edge. Fan pleats and the diamond embroidery
// are part of the same draw as the arm, even when the arm is moving.
export function linenSleeve(part:Part,fabric:string,female:boolean){
  const trim='#297c80',cream='#fff0c9';
  const radius=female?.164:.139;
  const first=part.p.length;
  part.shape(fabric,[[-.19,radius*.87,radius*.83],[-.19,radius,radius*.96],[-.179,radius,radius*.96],
    [-.138,radius*.94,radius*.92],[-.101,.127,.122],[-.035,.125,.121],
    [.038,.116,.109],[.068,.092,.085],[.082,.045,.057],[.085,0,0]],32);
  part.shape(cream,[[-.193,radius-.009,radius*.946],[-.191,radius+.003,radius*.966],[-.184,radius+.003,radius*.965]],32);
  const band=(t:number,v:number,d:number)=>{
    const r=radius*(1-(v+.19)*1.5)+d;
    return [r*Math.cos(t),v,.966*r*Math.sin(t)];
  };
  const pigment=Color3.FromHexString(trim);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    const start=part.p.length/3;
    for(const [t,y] of [[0,-.18],[.19,-.161],[0,-.143],[-.19,-.161],
                        [0,-.171],[.084,-.161],[0,-.153],[-.084,-.161]]){
      part.p.push(...band(a+t,y,.009));
      part.c.push(pigment.r,pigment.g,pigment.b,1);
    }
    for(let j=0;j<4;j++){
      const k=start+j,q=start+(j+1)%4;
      part.indices.push(k,q,k+4,q,q+4,k+4);
    }
  }
  if(female)for(let i=first;i<part.p.length;i+=3){
    const angle=Math.atan2(part.p[i+2],part.p[i]);
    const amount=Math.min(1,Math.max(0,-part.p[i+1]/.19))**2;
    const fold=amount*Math.cos(8*angle);
    part.p[i]*=1+.057*fold;part.p[i+2]*=1+.094*fold;
    part.p[i+1]+=.009*fold;
  }
}

export function hands(part:Part,shade:string,side:number,closed:boolean){
  const x=side;
  if(closed){
    part.oval(shade,0,-.49,.014,.074,.074,.081);
    for(let i=0;i<4;i++)part.oval(shade,-x*.016,-.45-.028*i,.065,.058,.021,.038,.06,8);
    part.oval(shade,-x*.054,-.472,.083,.03,.05,.032,x*.41,9);
    return;
  }
  part.shape(shade,[[-.563,.031,.035,x*.014,.031],[-.536,.057,.049,x*.011,.025],
    [-.49,.064,.054,0,.021],[-.445,.051,.058,0,.012],[-.402,.064,.066]],14);
  for(let i=0;i<4;i++){
    const offset=(i-1.5)*.027*x,tip=-.619+.008*(i-1)**2;
    const z=.041-.008*i;
    part.sweep(shade,[[offset,-.512,z,.019],[offset+.015*x,-.553,z+.004,.018],
      [offset+.026*x,tip+.024,z+.019,.015],[offset+.018*x,tip,z+.026,.011],
      [offset+.014*x,tip-.004,z+.026,0]],1.53,6);
  }
  part.sweep(shade,[[-x*.031,-.475,.047,.029],[-x*.065,-.497,.069,.025],
    [-x*.065,-.536,.074,.018],[-x*.052,-.55,.079,0]],1,8);
}

// Still portraits have no pose skeleton. Bend only their display gloves here.
export function boxingGlove(part:Part,skin:string,side:number,high:boolean,rigged:boolean){
  const elbow=-.244;
  part.oval(skin,0,elbow,0,.096,.098,.095);
  const first=part.p.length;
  part.shape('#ffedce',[[-.363,.1,.102],[-.288,.101,.102],[elbow,.086,.088]],16);
  for(let k=0;k<3;k++)part.oval('#fff3da',0,elbow-.021-.029*k,0,.105,.026,.107);
  part.shape('#652133',[[-.441,.128,.132],[-.326,.124,.13]]);
  for(const y of [-.435,-.337])part.shape('#f2b548',[[y-.007,.13,.135],[y+.006,.13,.135]]);
  part.oval('#7a212a',0,-.516,.022,.156,.143,.149,0,16);
  for(let i=-1;i<=1;i++)part.oval('#aa3b35',i*.071,-.563,.003,.078,.109,.134);
  part.oval('#8f2927',-side*.12,-.498,.09,.057,.08,.063,-side*.53);
  for(let k=0;k<8;k++){
    const a=k*Math.PI/4;
    part.oval('#f9cc66',.033*Math.sin(a),-.38+.033*Math.cos(a),-.135,.006,.019,.004,-a,6);
  }
  part.oval('#ffcf5c',0,-.38,-.142,.021,.021,.008);
  if(rigged)return;
  const angle=high?2.18:1.56;
  const sin=Math.sin(angle),cos=Math.cos(angle);
  for(let i=first;i<part.p.length;i+=3){
    const y=part.p[i+1]-elbow,z=part.p[i+2];
    part.p[i]+=side*y*(high?.095:.41);
    part.p[i+1]=elbow+y*cos+z*sin;
    part.p[i+2]=z*cos-y*sin;
  }
}

export function breechesAndBoots(part:Part,look:CharacterLook,side:number,female:boolean){
  const role=look.archetype.split('-')[1];
  const ninja=role==='ninja',boxer=role==='brawler',knight=role==='sword';
  const royal=role==='prince'||role==='king';
  const slipper=royal&&female;
  const slim=slipper||female&&['archer','wizard','sword'].includes(role);
  const width=slim?.69:royal?.84:1;
  const y=(h:number)=>h-hipHeight;
  const bootX=side*.062;
  // An asymmetric crease behind each knee and a gathered cuff.
  const rows:[number,number,number,number,number][]=[
    [.369,0,0,.059,0],[.374,.094,.091,.059,0],[.386,.108,.102,.059,0],
    [.414,.11,.103,.06,.001],[.43,.103,.099,.054,.002],[.466,.126,.119,.054,.012],
    [.491,.115,.108,.06,.021],[.513,.127,.114,.065,.028],[.545,.117,.119,.058,.018],
    [.586,.107,.112,.049,.006],[.663,.12,.118,.028,0],[.755,.119,.121,.004,0],
    [.816,.105,.114,0,0],[.848,.081,.084,0,0],[.863,0,0,0,0]
  ];
  const n=20;
  part.shape(look.bottom,rows.map(([h,w,d,x,z])=>[y(h),w*width,d*width,x*side,z]),n);
  for(let i=0;i<rows.length;i++) for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n,k=i*n+j;
    const knee=i>=4&&i<=9;
    const fold=Math.cos(6*a+.67*i);
    part.p[k*3+1]+=knee?.016*Math.cos(a)*side+.009*fold:0;
    const light=(i===4||i===6?.75:.99)+(knee?.092:.028)*fold;
    for(let c=0;c<3;c++)part.c[4*k+c]*=light;
  }
  const shoe=slipper?look.top:ninja?'#322c42':boxer?'#662e29':'#854b38';
  const sole='#482a28',edge='#c58245',cuff=ninja?'#29273f':'#9a5d43';
  const leather=ninja?'#37324a':'#6b392d';
  part.shape(look.skin,[[y(.058),.055,.068],[y(.282),.058,.062],[y(.4),.074,.071]],14,0,bootX);
  // Layered sole and raised instep. The lowest ring stays flat at y=0.
  const first=part.p.length;
  part.shape(sole,[[y(0),0,0,0,.059],[y(0),.115,.172,0,.059],[y(.012),.125,.18,0,.059],
    [y(.035),.124,.179,0,.059],[y(.041),.119,.173,0,.059]],22,0,bootX);
  part.shape(edge,[[y(.034),.125,.179,0,.059],[y(.04),.124,.177,0,.059]],22,0,bootX);
  part.shape(shoe,[[y(.038),.12,.175,0,.059],[y(.071),.121,.171,0,.059],
    [y(.102),.111,.153,0,.047],[y(.13),.094,.117,0,.018],[y(.159),.089,.093,0,-.005],
    [y(.181),.084,.087,0,-.009],[y(.186),0,0]],22,0,bootX);
  if(slipper){
    part.oval('#f9cf72',bootX,y(.118),.154,.046,.016,.032);
    part.oval('#fff5d1',bootX,y(.13),.15,.018,.016,.018);
  } else {
    part.shape(leather,[[y(.101),.091,.106],[y(.183),.094,.092],[y(.257),.089,.094],[y(.287),.104,.095]],18,0,bootX);
    if(!(ninja||boxer||royal||knight))part.shape(cuff,[[y(.205),.097,.093],[y(.214),.112,.106],[y(.24),.108,.101],
      [y(.287),.104,.102],[y(.307),.096,.094],[y(.301),.061,.067]],20,0,bootX);
    if(ninja||boxer||royal||knight) {
      const trim=ninja?look.top:'#f7bc5f';
      part.shape(ninja?'#262235':knight?'#b4bfce':leather,[[y(.193),.109,.117],[y(.306),.116,.117],[y(.416),.132,.136]],18,0,bootX);
      part.shape(trim,[[y(.395),.134,.139],[y(.416),.135,.139]],18,0,bootX);
      if(knight||royal)part.oval(trim,bootX,y(.324),.119,.031,.037,.012);
      else for(let i=0;i<4;i++)part.oval(trim,bootX,y(.161+i*.045),.12,.079,.007,.01,side*(i%2?.34:-.34),8);
    }
  }
  for(let k=first;k<part.p.length;k+=3){
    // Both toes point a little outward without turning the knee.
    part.p[k]+=side*.164*part.p[k+2];
    if(slipper)part.p[k+1]=y((part.p[k+1]+hipHeight)*.66);
  }
}
