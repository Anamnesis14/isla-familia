import {Color3, FresnelParameters, StandardMaterial, TransformNode, type Scene, type Mesh} from '@babylonjs/core';
import { Part } from './sculpt';
import type { PetDef } from './pet-catalog';

const honey='#ffc257', light='#fff6cf', ink='#251936', white='#fffdf5';
const sides=[-1,1];
const tint=(a:string,b:string,f:number)=>Color3.Lerp(Color3.FromHexString(a),Color3.FromHexString(b),f).toHexString();
const night='#241849';

// One painted surface per moving part, with a single material for the whole
// companion. Coordinates are in metres and the face looks along positive Z.
class Spirit extends Part {
  drop(color:string,x:number,y:number,z:number,w:number,h:number,angle=0){
    this.shape(color,[[-h*.5,0,0],[-h*.32,.75*w,.57*w],[-h*.11,w,.72*w],[h*.18,w*.68,w*.47],[h*.5,0,0]],10,angle,x,y,z);
  }
  sparkle(x:number,y:number,z:number,size:number,c=light){
    for(const d of [0,Math.PI/2])this.oval(c,x,y,z,size*.18,size,size*.18,d,5);
  }
  blossom(x:number,y:number,z:number,scale:number,color:string){
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5;
      this.oval(color,x+Math.sin(a)*scale*.6,y+Math.cos(a)*scale*.6,z,scale*.43,scale*.64,scale*.29,-a,7);
    }
    this.oval(honey,x,y,z+.19*scale,.39*scale,.4*scale,.33*scale,0,8);
  }
  crystal(x:number,y:number,z:number,r:number,color:string,angle=0){
    this.shape(color,[[-r,0,0],[-.2*r,r*.56,r*.46],[r*.24,r*.55,r*.46],[r,0,0]],5,angle,x,y,z);
    this.sparkle(x-.1*r,y+.18*r,z+.44*r,.24*r);
  }
  // A small baked gradient gives the sculpt depth even on phones without shadows.
  bake(parent:TransformNode,label:string,paint:StandardMaterial){
    for(let i=0;i<this.p.length;i+=3){
      const lum=.89+.145*Math.tanh(3*(this.p[i+1]-.28))+.035*this.p[i];
      for(let k=0;k<3;k++)this.c[i/3*4+k]*=lum;
    }
    return this.finish(label,parent,paint);
  }
}

export function buildGuardian(scene:Scene,pet:PetDef){
  const root=new TransformNode('Amikin '+pet.name,scene);
  const species=pet.species;
  const ram=species==='ram',bull=species==='bull',fox=species==='fox',crab=species==='crab',
    lion=species==='lion',deer=species==='deer',owl=species==='owl',scorpion=species==='scorpion',
    horse=species==='horse',goat=species==='kirin',dragon=species==='dragon',koi=species==='koi';
  const twin=fox||koi,water=goat||dragon||koi,shell=crab||scorpion;
  const groundPet=pet.movement==='walk';
  const stride=fox?.59:shell?.47:.79;
  let pace=0, cycle=0, grounded=false;
  const pigment=new StandardMaterial('Enamel · '+pet.name,scene);
  pigment.specularColor=new Color3(.085,.068,.101);
  pigment.emissiveColor=new Color3(.067,.048,.076);
  // Rim light shares the existing StandardMaterial pass in portraits and the world.
  pigment.emissiveFresnelParameters=new FresnelParameters({
    leftColor: Color3.FromHexString(pet.accent).scale(.34),
    rightColor: new Color3(.025,.014,.036), power:3.2, bias:0
  });
  pigment.backFaceCulling=false;
  root.onDisposeObservable.addOnce(()=>pigment.dispose());
  const motions:((t:number)=>void)[]=[];
  for(const index of twin?sides:[0]){
    const coat=index<0?pet.accent:pet.color;
    const trim=index<0?pet.color:pet.accent;
    const deep=tint(coat,night,scorpion?.47:.37);
    const gem=ram||lion?'#ff3920':bull||owl?'#21ffe1':deer||scorpion?'#fc297d':dragon?'#3af7ff':goat||koi?'#ff7838':'#9970ff';
    const paint=new Spirit();
    const oval=paint.oval.bind(paint);
    const y=shell?.47:owl?.68:horse?.86:water?.64:.72;
    const z=horse?.22:.155;
    const paws=Array.from({length:shell?6:4},()=>new Spirit());
    let limb=0;
    const parts:{mesh:Mesh;side:number;kind:'fin'|'wing'|'claw'|'tail'|'ear'}[]=[];
    // The body tapers into the chin. Eyes, ears and snouts are modelled
    // separately, so the profile reads correctly in a rotating preview.
    if(!shell){
      if(horse)oval(coat,0,.587,.05,.224,.342,.224);
      if(!water)oval(coat,0,.434,-.109,.273,owl?.345:.283,horse?.494:.349);
      else {
        const curve=dragon?.32:.17;
        paint.sweep(coat,[[0,.54,.15,.259],[-.07,.436,-.123,.247],[-curve,.42,-.35,.177],[-curve,.474,-.54,.147],[-.09,.576,-.68,.125],[.079,.643,-.756,.079]],1.32,12);
        for(let j=0;j<5;j++){
          oval(j%2?honey:trim,-curve*Math.sin(j*.71),.672-.05*Math.sin(j*.83),-.16-j*.102,.053,.051,.061,0,8);
        }
      }
      oval(light,0,.387,.131,.193,.21,.106);
      oval(honey,0,y-.241,z-.093,.288,.054,.224);
      oval(deep,0,y-.232,z-.089,.302,.036,.24);
      paint.crystal(0,y-.309,z+.165,.079,gem);
    }else{
      oval(deep,0,.421,-.059,.394,.228,.346);
      oval(trim,0,.511,-.081,.373,.193,.317);
      oval(coat,0,.527,-.101,.326,.204,.287);
    }
    // Lion rays and pearl shell crest behind the face.
    if(lion)for(let i=0;i<14;i++){
      const a=i*Math.PI/7;
      paint.drop(i%2?'#dd5729':'#ff862f',.374*Math.sin(a),y+.362*Math.cos(a),.011,.136,i%2?.415:.332,-a);
      paint.drop(i%2?'#ffb235':'#ffe283',.334*Math.sin(a),y+.325*Math.cos(a),.117,.094,.234,-a);
    }
    if(crab){
      for(let j=-3;j<=3;j++)oval(trim,j*.082,.694-.012*j*j,-.048,.081,.128,.076,-j*.17);
      oval(white,0,.781,-.01,.078,.082,.079);
    }
    const width=horse?.309:shell?.381:.362;
    const face=owl?trim:coat;
    paint.shape(face,[
      [-.27,0,0],[-.24,width*.56,.178],[-.17,width*.91,.257],[-.076,width,.289],
      [.069,width*.975,.286],[.18,width*.825,.241],[.241,width*.61,.171],[.294,0,0]
    ],24,0,0,y,z);
    if(!owl&&!koi){
      oval(bull?'#ffd6c1':light,0,y-.109,z+.264,bull?.183:.14,bull?.107:.086,.06);
      if(bull){
        for(const s of sides)oval(deep,s*.071,y-.105,z+.323,.021,.017,.011);
        paint.sweep(honey,[[-.04,y-.146,z+.321,.012],[-.049,y-.21,z+.335,.012],[0,y-.246,z+.337,.012],[.049,y-.21,z+.335,.012],[.04,y-.146,z+.321,.012]]);
      }else{
        oval(ink,0,y-.078,z+.322,.038,.024,.022);
        paint.sweep('#663049',[[-.045,y-.135,z+.319,.005],[0,y-.15,z+.322,.006],[.045,y-.135,z+.319,.005]],1,5);
      }
    }
    if(owl)paint.drop(honey,0,y-.078,z+.304,.048,.114,Math.PI);
    if(koi)oval('#eb8099',0,y-.087,z+.294,.051,.029,.024);
    if(ram)for(let i=-2;i<=2;i++){
      oval(light,i*.112,y+.245-.019*i*i,z+.123,.113,.116,.124);
    }
    if(fox||koi)for(const s of sides){
      paint.drop(trim,s*.249,y-.12,z+.151,.075,.247,-s*1.23);
    }
    // Signature gemstones and large lacquered irises.
    const iris=tint(gem,night,.31);
    const eyes=new Spirit();
    for(const s of sides){
      const x=s*(owl?.154:horse?.128:.148);
      if(owl)oval(white,x,y,z+.203,.167,.174,.089);
      const ez=z+(owl?.294:.262);
      const er=owl?.102:.076;
      eyes.oval(ink,x,0,ez,er,er*1.21,.037,0,14);
      eyes.oval(iris,x,-er*.2,ez+.024,er*.79,er*.87,.02);
      eyes.oval('#190f31',x,er*.092,ez+.033,er*.7,er*.88,.021);
      eyes.oval(white,x-.021,.032,ez+.055,.023,.025,.011);
      eyes.oval(trim,x+.022,-.037,ez+.051,.011,.012,.008);
      oval('#ff999f',s*(horse?.192:.23),y-.081,z+.222,.045,.022,.017);
      if(!shell&&!koi){
        if (!ram) {
          const ear=new Spirit();
          if(lion){
            ear.oval(honey,0,0,0,.108,.112,.07);
            ear.oval('#ba5135',s*.003,.012,.043,.071,.072,.029);
          }else{
            const size=fox?.418:dragon?.308:owl?.259:.237;
            const tilt=deer||goat||dragon?.98:.37;
            ear.drop(coat,0,0,0,.119,size,-s*tilt);
            ear.drop(fox?deep:trim,s*.006,.01,.052,.068,size*.74,-s*tilt);
          }
          const earMesh=ear.bake(root,'Guardian ear '+s,pigment);
          earMesh.position.set(s*(lion?.241:.26),y+.222,z-.026);
          parts.push({mesh:earMesh,side:s,kind:'ear'});
        }
      }
      if(owl||shell||water)continue;
      for(const foot of [.071,horse?-.427:-.294]){
        const x=s*(horse?.134:.148);
        const paw=groundPet ? paws[limb++] : paint;
        paw.oval(coat,x,.222,foot,.086,.155,.098);
        paw.oval(fox||lion?light:deep,x,.124,foot+.033,.093,.072,.105);
        paw.oval(honey,x,.178,foot,.089,.016,.099);
        if(lion||deer)for(const toe of [-1,0,1])
          paw.oval('#ffdf98',x+toe*.042,.105,foot+.118,.022,.023,.022,0,6);
      }
    }
    paint.crystal(0,y+.149,z+.274,.086,honey);
    paint.crystal(0,y+.15,z+.294,.061,gem);
    for(const s of sides)paint.sparkle(s*.077,y+.13,z+.251,.028);
    // Visually distinct silhouettes and rear markings for the follow camera.
    for(const s of sides){
      if(ram){
        const curl=Array.from({length:21},(_,i)=>{
          const a=i*.287-.72,r=.191-.0062*i;
          return [s*(.38+r*Math.sin(a)),y+.089+r*Math.cos(a),z+.012+i*.008,.087-i*.0037];
        });
        paint.sweep('#a5442e',curl,1,10);
        for(const i of [3,6,9,12,15]){
          const [x,h,d,r]=curl[i];
          oval(honey,x,h,d,r*1.04,r*1.04,r*1.04,0,9);
        }
        paint.drop('#ff8637',s*.107,1.058,-.052,.106,.318,-s*.39);
      }
      if(bull){
        paint.sweep(honey,[[s*.211,y+.093,z,.098],[s*.384,y+.095,z,.085],[s*.495,y+.141,z,.074],[s*.538,y+.276,z,.036],[s*.499,y+.398,z,0]],1.11);
        paint.crystal(s*.103,y+.297,-.026,.132,gem,-s*.32);
      }
      if(deer||dragon||goat){
        const horn=dragon?'#125888':goat?deep:honey;
        paint.sweep(horn,[[s*.147,y+.184,z-.04,.052],[s*.227,y+.324,z-.047,.042],[s*.245,y+.469,z-.086,.033],[s*.16,y+.606,z-.192,.003]],.96);
        if(goat)paint.crystal(s*.232,y+.435,z-.077,.106,trim,s*.32);
        else paint.sweep(horn,[[s*.223,y+.336,z-.063,.033],[s*.342,y+.371,z-.087,.029],[s*.396,y+.484,z-.135,.002]],1);
        if(deer){
          paint.blossom(s*.29,y+.354,z-.02,.083,'#ff739b');
          paint.blossom(s*.169,y+.28,z+.082,.062,light);
        }
        if(dragon){
          paint.sweep(honey,[[s*.07,y-.12,z+.29,.01],[s*.321,y-.191,z+.256,.011],[s*.463,y-.084,z+.164,.009],[s*.577,y-.122,z+.113,.002]],1);
          for(let i=0;i<3;i++)paint.drop(i%2?trim:deep,s*.322,y+.065-i*.098,z-.034,.076,.267,-s*(.865+i*.41));
        }
      }
      if(shell){
        for(let i=0;i<3;i++){
          const leg=paws[limb++];
          leg.sweep(deep,[[s*.233,.39,.135-i*.163,.037],[s*.451,.236,.181-i*.171,.048],[s*.528,.072,.215-i*.175,.018]],1.04);
          leg.oval(honey,s*.451,.236,.181-i*.171,.052,.043,.047,0,7);
          leg.oval(trim,s*.528,.074,.215-i*.175,.034,.022,.054,0,7);
        }
        if(crab)oval(white,s*.218,.682,.111,.059,.062,.062);
      }
      if(owl){
        // A horned owl with swept brows, ear tufts and a layered breast.
        paint.drop(coat,s*.236,y+.2,z+.13,.091,.414,-s*.63);
        paint.sweep(honey,[[0,y+.08,z+.291,.018],[s*.111,y+.17,z+.273,.034],[s*.236,y+.153,z+.233,.024],[s*.37,y+.231,z+.12,.001]]);
        for(let m=0;m<3;m++) paint.drop(m===1?honey:trim,s*(.108-m*.021),.38-.08*m,.165,.056,.118,s*2.69);
        oval(honey,s*.1,.172,-.044,.079,.061,.095);
      }
      if(fox){
        paint.sweep(deep,[[s*.13,y+.144,z+.224,.004],[s*.202,y+.091,z+.219,.023],[s*.312,y+.112,z+.13,0]]);
      }
      if(horse){
        for(let i=0;i<5;i++)oval(i%2?deep:trim,s*.058,.916-i*.096,-.08-i*.055,.094,.196,.124);
        oval('#aa5939',0,.581,-.213,.237,.119,.218);
        paint.sweep(honey,[[s*.127,.746,.289,.019],[s*.123,.616,.328,.027],[0,.522,.308,.015]]);
      }
      if(koi){
        for(let i=0;i<3;i++)oval(i%2===0?trim:honey,s*(.183-i*.04),.519,-.163-i*.097,.055,.11,.064,-s*.6);
      }
    }
    // The camera usually sees the companion from behind. Carry its colours
    // from the face to the back with individual scales, petals or wool.
    for(const side of sides){
      if(bull)for(let i=0;i<4;i++)
        paint.crystal(side*(.121+i*.029),.688-i*.053,-.129-i*.071,.167-i*.021,i%2?trim:gem,-side*(.33+i*.17));
      if(ram)for(let i=0;i<5;i++){
        const h=i*.55;
        oval(i%2?light:'#ffca82',side*.181,.489+.139*Math.cos(h),-.111-.226*Math.sin(h),.119,.121,.116,0,8);
      }
      if(lion||fox)for(let i=0;i<3;i++){
        const x=side*(.149+i*.029);
        paint.drop(i===1?honey:trim,x,.603-.047*i,-.326,.039,.141,side*.74);
        paint.drop(trim,side*(.244+i*.016),y-.023-.034*i,z+.205-.021*i,.018,.068,-side*1.11);
      }
      if(deer)paint.blossom(side*.132,.61,-.314,.091,side<0?'#fc70d0':light);
      if(shell)for(let i=0;i<3;i++)
        paint.crystal(side*(.205-i*.058),.61+i*.032,-.236,.108-i*.014,crab?light:gem,-side*.63);
      if(water)for(let i=0;i<4;i++)
        paint.drop(i%2?trim:honey,side*.166-(dragon?.228:.118),.554-.029*i,-.185-i*.091,.069,.145,-side*.9);
    }
    if(horse)paint.crystal(0,1.159,.294,.181,honey);
    if(!shell&&!water)for(const s of sides){
      paint.sparkle(s*.103,y+.021,z-.275,.045);
    }
    if(scorpion){
      for(let i=0;i<10;i++){
        const a=i*.298;
        oval(i%2?deep:coat,0,.747-.491*Math.cos(a),-.189-.47*Math.sin(a),.11-i*.004,.116,.117);
      }
      paint.crystal(0,1.163,-.196,.163,gem);
    }
    if(goat||dragon)paint.drop(trim,0,y-.225,z+.233,.077,.219,Math.PI);
    if(fox||lion||bull||horse||ram||water||deer){
      const tail=new Spirit();
      if(water){
        for(const s of sides){
          tail.drop(trim,s*.123,.02,-.052,.13,.495,-s*1.084);
          tail.drop(coat,s*.146,.028,.011,.066,.372,-s*1.084);
        }
        tail.sparkle(0,.019,-.122,.067);
      }else if(fox){
        const s=index;
        tail.sweep(coat,[[0,0,0,.084],[s*.173,.043,-.109,.136],[s*.337,.186,-.162,.19],[s*.428,.356,-.148,.129],[s*.432,.47,-.163,.075]],1);
        tail.drop(trim,s*.423,.48,-.151,.119,.339,s*.36);
      }else if(lion||bull){
        tail.sweep(deep,[[0,0,0,.034],[.232,-.094,-.08,.031],[.353,.041,-.145,.032],[.394,.241,-.166,.039]],1);
        tail.drop(coat,.394,.278,-.169,.082,.214,-.17);
      }else if(horse){
        for(const s of sides)tail.sweep(trim,[[0,.03,0,.078],[s*.11,.01,-.091,.103],[s*.143,-.177,-.146,.076],[s*.067,-.297,-.207,.01]],1);
      }else tail.oval(light,0,.021,-.01,.107,.111,.109);
      const piece=tail.bake(root,'Guardian tail',pigment);
      piece.position.set(water?.093:0,water?.63:horse?.511:.416,water?-.749:horse?-.563:-.394);
      parts.push({mesh:piece,side:0,kind:'tail'});
    }
    if(shell||deer||horse||owl||water)for(const s of sides){
      const fin=new Spirit();
      if(shell){
        fin.sweep(deep,[[0,0,0,.054],[s*.138,.031,.096,.057],[s*.173,.123,.204,.064]],1);
        fin.oval(coat,s*.183,.169,.171,.132,.142,.102);
        fin.drop(trim,s*.239,.269,.164,.068,.234,s*.34);
        fin.drop(trim,s*.103,.24,.166,.056,.174,-s*.125);
        fin.sparkle(s*.188,.165,.277,.055);
      }else{
        const length=water?.336:owl?.638:deer?.526:.68;
        if(!water){
          // Sweep the primaries backwards, with a gold shaft and contrasting tips.
          for(let i=0;i<7;i++){
            const q=i/6, d=length*(1.22-.53*q),h=.24-.38*q,z=.112-.603*q;
            const feather=deer?(i%2?'#ff996c':'#f43e98'):i%2?coat:deep;
            fin.sweep(feather,[[0,0,0,.077],[s*d*.38,.074,z*.37,.106],[s*d*.8,h*.63,z*.85,.092],[s*d,h,z,.006]],.83,7);
            fin.sweep(i%2?trim:light,[[s*d*.51,.066,z*.51,.038],[s*d*.8,h*.63,z*.85,.077],[s*d,h,z,.007]],.94,7);
            fin.sweep(honey,[[s*d*.14,.09,z*.22,.013],[s*d*.51,.151,z*.56,.009],[s*d*.88,h*.82+.054,z*.93,.002]],1,5);
          }
          fin.oval(coat,s*.194,.081,-.068,.238,.105,.188,s*.15);
          for(let i=0;i<3;i++)fin.oval(i===1?honey:trim,s*(.126+.078*i),.177,-.05*i,.047,.022,.053,0,7);
        }else for(let i=0;i<4;i++){
          const a=.82+i*.315;
          const x=s*length*Math.sin(a)*.55;
          const h=length*Math.cos(a)*.55;
          fin.drop(i%2?trim:deep,x,h,-.045*i,.082,length*1.21,-s*a);
          fin.drop(i%2?light:coat,x,h,-.045*i+.036,.046,length*.93,-s*a);
        }
      }
      const piece=fin.bake(root,'Guardian '+(shell?'pincer':'wing')+' '+s,pigment);
      piece.position.set(s*(shell?.328:.18),shell?.275:horse?.661:.526,shell?.169:water?-.114:-.186);
      parts.push({mesh:piece,side:s,kind:shell?'claw':water?'fin':'wing'});
    }
    const scale=twin?.686:1;
    const walkOrder=[0,.5,1,1.5];
    const legs=groundPet?paws.map((p,i)=>{
      const leg=p.bake(root,'Guardian paws '+i,pigment);
      leg.scaling.setAll(scale);
      leg.position.x=index*.397;
      return leg;
    }):[];
    const body=paint.bake(root,pet.name+' spirit',pigment);
    const gaze=eyes.bake(body,'Guardian eyes',pigment);
    gaze.position.y=y;
    for(const part of parts)part.mesh.parent=body;
    body.scaling.setAll(scale);
    body.position.x=index*.397;
    motions.push((t:number)=>{
      const phase=t*3.1+index*Math.PI/2,beat=Math.sin(phase);
      for(let i=0;i<legs.length;i++){
        // Four-beat walk becomes a diagonal trot. Shells use alternating tripods.
        const trot=Math.min(1,Math.max(0,(pace-.42)*3));
        const phaseOffset=Math.PI*(shell?i%2:walkOrder[i]+(i%2)*.5*trot);
        const swing=cycle+phaseOffset+index*.38;
        const u=(swing/(Math.PI*2)+2)%1;
        const recovery=Math.max(0,(u-.5)*2);
        const reach=(shell?.068:.14)*pace*scale;
        legs[i].position.z=reach*(u<.5?1-4*u:-Math.cos(recovery*Math.PI));
        legs[i].position.y=scale*(shell?.061:.098)*Math.sin(recovery*Math.PI)*pace;
      }
      body.rotation.z=beat*(water?.12:grounded?.021:.044);
      body.rotation.y=.071*Math.sin(t*1.75+index)-index*(grounded?.035:.21);
      body.rotation.x=.035*Math.cos(phase);
      body.position.y=grounded?.011*beat+.029*pace*Math.abs(Math.cos(cycle)):koi?.126+.103*beat:.029*beat;
      if(koi)body.position.z=.132*Math.cos(phase);
      gaze.scaling.y=1-.94*Math.max(0,1-Math.abs(((t+.5*index+4)%4)-2)*10);
      for(const {mesh,kind,side} of parts){
        if(kind==='ear'){
          mesh.rotation.z=side*(.16*Math.pow(Math.max(0,Math.sin(t*3.1+side*.35)),12)+.077*pace*Math.cos(cycle));
          mesh.rotation.x=-pace*.26;
        }else if(kind==='tail'){
          mesh.rotation.y=.49*Math.sin(phase+.6)+.17*pace*Math.cos(cycle-.48);
          mesh.rotation.z=.19*beat;
        }else if(kind==='claw')mesh.rotation.z=side*(.082+.151*Math.sin(phase+side));
        else if(kind==='fin'){
          mesh.rotation.z=side*(-.24+.49*Math.sin(phase*1.63));
          mesh.rotation.x=.28*Math.cos(phase*1.63);
        }else{
          const stroke=t*(owl?9.8:deer?12:8.5);
          const glide=.48*pace*Math.max(0,Math.cos(t*1.56));
          mesh.rotation.z=side*(.17+(.62-glide)*Math.sin(stroke));
          mesh.rotation.y=side*(-.09+.14*Math.cos(stroke)+.19*pace);
          mesh.rotation.x=.19*Math.cos(stroke-.39);
        }
      }
    });
  }
  const sparks=new Spirit();
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    sparks.sparkle(.692*Math.cos(a),.24+.153*i,.618*Math.sin(a),.038+.014*(i%2),i%2?pet.accent:honey);
  }
  const stars=sparks.bake(root,pet.name+' motes',pigment);
  return {root,groundPet,sole:.052*(fox?.686:1),hover:koi?.79:water?.92:owl?1.08:.87,flap(t:number,travel=0,speed=0,onLand=false){
    grounded=onLand&&groundPet;
    pace=Math.min(1,speed/2.8);
    cycle=(cycle+travel*2*Math.PI/(stride+.083*Math.min(10,speed)))%(Math.PI*2);
    for(const step of motions)step(t);
    stars.position.y=.084*Math.cos(t*2.6);
    stars.rotation.y=t*.86;
    stars.scaling.setAll(.94+.071*Math.cos(t*3));
  }};
}
