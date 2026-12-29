import { fittedHeight } from './hero-tailoring';
import { Color3, DynamicTexture, Mesh, ShaderMaterial, Texture, TransformNode, VertexBuffer, VertexData } from '@babylonjs/core';
import { heroStyles } from './hero-styles';
import type { CharacterLook } from './character-look';

// The front and back of each tailored piece have independent UVs. The fourth
// atlas row ends with blue and crimson brocade for the royal trains.
const vertexSource = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
attribute vec4 color;
uniform mat4 worldViewProjection;
varying vec2 clothUV;
varying vec4 shade;
void main(){
  gl_Position = worldViewProjection * vec4(position,1.);
  clothUV = uv;
  shade = color;
}`;
const fragmentSource = `
precision mediump float;
uniform sampler2D cloth;
uniform vec3 dye;
uniform float recolor;
varying vec2 clothUV;
varying vec4 shade;
void main(){
  vec3 pigment=texture2D(cloth,clothUV).rgb;
  float luma=dot(pigment,vec3(.30,.57,.13));
  // Keep highlights, metals and stitched borders distinct when changing dye.
  float fiber=1.-smoothstep(.58,.91,luma);
  float gold=smoothstep(.13,.42,pigment.r-pigment.b)*smoothstep(.43,.72,pigment.g);
  vec3 tinted=dye*(.31+1.58*luma)+vec3(.17*luma);
  vec3 base=mix(pigment,tinted,recolor*fiber*(1.-gold));
  gl_FragColor=vec4(mix(base,shade.rgb,shade.a),1.);
}`;

// Two 256 x 512 panels use the full texture, including the back seen by
// the follow camera. The belt and toggles are fitted over this material.
function linenTexture(scene:import('@babylonjs/core').Scene,hex:string){
  const texture=new DynamicTexture('Linen tunic',512,scene,true,Texture.TRILINEAR_SAMPLINGMODE,undefined,false);
  const c=texture.getContext() as CanvasRenderingContext2D;
  const dye=Color3.FromHexString(hex);
  const fabric=hex==='#e6d5b0'?'#ffebcb':hex;
  const teal=dye.g>.56?'#296e70':'#fadd97';
  c.fillStyle=fabric;c.fillRect(0,0,512,512);
  for(const back of [0,1]) {
    c.save();c.translate(back*256,0);
    c.beginPath();c.rect(0,0,256,512);c.clip();
    const side=c.createLinearGradient(0,0,256,0);
    side.addColorStop(0,'#50220e78');side.addColorStop(.21,'#71392414');
    side.addColorStop(.52,'#fff9da2c');side.addColorStop(.78,'#81442409');side.addColorStop(1,'#4d26185c');
    c.fillStyle=side;c.fillRect(0,0,256,512);
    const drape=c.createLinearGradient(0,0,0,512);
    for(const [t,color] of [[0,'#9d552d72'],[.1,'#843f1b04'],[.31,'#8b491c11'],[.381,'#8b491c30'],
      [.401,'#fffcf150'],[.46,'#7a372d96'],[.56,'#71392405'],[.75,'#b3723026'],[.9,'#ffeeca0d'],[1,'#83462145']] as const)
      drape.addColorStop(t,color);
    c.fillStyle=drape;c.fillRect(0,0,256,512);
    c.strokeStyle='#60402414';c.lineWidth=1;
    for(let x=0;x<256;x+=3){
      c.beginPath();c.moveTo(x+.5,0);c.lineTo(x+.5,512);c.stroke();
    }
    for(let y=0;y<512;y+=3){
      c.fillStyle=y%2?'#ffecd218':'#48351c0c';c.fillRect(0,y,256,1);
    }
    for(const [y,h,w] of [[460,32,32],[7,18,24]]){
      c.fillStyle=teal;c.fillRect(0,y-4,256,2);c.fillRect(0,y+h+2,256,2);
      for(let x=0;x<256;x+=w){
        c.save();c.translate(x+w/2,y+h/2);c.scale(w/32,h/32);c.rotate(Math.PI/4);
        c.strokeStyle=teal;c.lineWidth=4;c.strokeRect(-9,-9,18,18);
        c.fillRect(-3,-3,6,6);c.restore();
        c.fillRect(x-2,y,5,6);c.fillRect(x-2,y+h-6,5,6);
      }
    }
    if(!back){
      c.fillStyle='#79422f';c.beginPath();c.moveTo(112,0);c.lineTo(144,0);c.lineTo(128,79);c.fill();
      c.strokeStyle='#a9784d';c.lineWidth=2;
      c.beginPath();c.moveTo(111,0);c.lineTo(124,73);c.lineTo(124,150);c.lineTo(132,150);
      c.lineTo(132,73);c.lineTo(145,0);c.stroke();
    }
    c.restore();
  }
  texture.update(false);
  return texture;
}

// One draw for the tunic, pleats and mantle. The rest of the rig uses vertex pigments.
export function dressHero(torso:TransformNode,look:CharacterLook,female:boolean){
  const role=look.archetype.split('-')[1];
  const plain=role==='explorer';
  // The weave sheet keeps its original seven class columns; Explorer has its own painted tunic.
  const slot=['wizard','archer','sword','ninja','prince','king','brawler'].indexOf(role);
  if(slot<0&&!plain)return null;
  const royal=role==='king'||role==='prince',gown=royal&&female;
  const mage=role==='wizard',knight=role==='sword';
  const scene=torso.getScene();
  const cloth=new Mesh('Woven '+role+' panels',scene);
  const dye=Color3.FromHexString(look.top);
  const base=heroStyles.find(s=>s.key==='hero-'+role+'-0')!.defaults.top;
  const change=base!==look.top;
  const night=Color3.FromHexString("#242346");
  const material=new ShaderMaterial('Island embroidery',scene,{vertexSource,fragmentSource},{
    attributes:['position','uv','color'],uniforms:['worldViewProjection','dye','recolor'],samplers:['cloth']
  });
  material.backFaceCulling=false;
  const fabric=plain
    ? linenTexture(scene,look.top)
    : new Texture('/models/isla-weave.webp',scene,false,false,Texture.TRILINEAR_SAMPLINGMODE);
  material.setTexture('cloth',fabric).setColor3('dye',dye).setFloat('recolor',plain?0:change?1:0);
  const data=new VertexData(),pos:number[]=[],tri:number[]=[],uv:number[]=[],tone:number[]=[],swayWeight:number[]=[];
  // [vertical location, width radius, depth radius, fabric height]
  type Row=[number,number,number,number];
  const waist=female?.174:.205;
  const hem=gown?(role==='king'?.095:.205):mage?(female?.297:.37):royal?.56:knight?.54:.585;
  const flare=plain?(female?.34:.325):gown?(role==='king'?.617:.54):mage?(female?.43:.366):female?.347:.298;
  const depth=gown?.42:mage?.308:.244;
  const front:Row[]=[
    [1.345,.089,.092,0],[1.304,.242,.158,.035],[1.245,.281,.177,.107],
    [1.18,.259,.19,.176],[1.052,waist+.018,.158,.311],
    [.999,waist+.032,.177,.369],[.969,waist+.014,.158,.393],[.941,waist+.004,.149,.414],[.902,waist+.009,.156,.464],
    [.829,waist+.037,.18,.531],[.749,waist+.082,.206,.639],
    [hem+(.749-hem)*.48,flare*.925,depth*.929,.836],[hem+.031,flare,depth,.967],[hem,flare,depth,1]
  ];
  const cape:Row[]=[
    [1.302,.207,.135,0],[1.244,.312,.168,.105],[1.093,.337,.218,.21],
    [.855,.374,.256,.406],[.623,royal?.533:.392,.333,.61],
    [royal?.292:.412,royal?.642:.442,.392,.83],
    [royal?.105:mage?.319:.273,royal?.705:.482,.441,1]
  ];
  function sew(rows:Row[],rear:boolean,train:boolean){
    const n=40;
    const cell=plain?0:train&&royal?(role==='king'?15:14):slot*2+Number(female);
    for(let i=0;i<rows.length;i++){
      const [y,w,d,v]=rows[i];
      for(let j=0;j<=n;j++){
        const u=j/n,a=(u-.5)*(train?3.46:Math.PI);
        const fold=Math.cos(a*(gown||train?14:10));
        const amount=train?v:Math.max(0,(v-.46)*1.85);
        const pleat=1+amount*(plain?.021:.047)*fold;
        const x=-Math.sin(a)*w*pleat;
        const z=Math.cos(a)*d*pleat*(rear?-1:1)-(train?.086:0);
        const k=pos.length/3;
        const split=mage&&!rear&&v>.64?Math.max(0,1-Math.abs(a)*2.8)*(v-.64)*.38:0;
        const lift=plain?.051*amount*Math.sin(a)**2+.004*amount*fold:.016*amount*fold;
        pos.push(x,fittedHeight(y+lift+split,train&&royal||gown||mage),z);
        // Lower hem and cape rows move most; stiff front panels move less.
        swayWeight.push(train?Math.max(0,(v-.05)/.95):Math.max(0,(v-.39)/.61)*(rear?.8:.45));
        const edge=.45*Math.sin(a)+.1*(u-.5);
        const tx=train?Math.abs(2*u-1):.5+edge*(v<.14?.78:v<.54?.95:1);
        if(plain)uv.push((Number(rear)*256+2+252*tx)/512,(2+508*v)/512);
        else uv.push(((cell%4)*256+5+246*tx)/1024,((cell>>2)*256+5+246*v)/1024);
        const shade=.8+.075*fold*amount-.18*Math.abs(Math.sin(a));
        const solid=rear&&!plain&&!(train&&royal);
        const paint=role==='ninja'&&!train?night:dye;
        tone.push(paint.r*shade,paint.g*shade,paint.b*shade,solid?1:Math.min(.31,.21*(1-Math.cos(a))+.056*amount*(1-fold)));
        if(i&&j)tri.push(k-n-2,k-1,k,k,k-n-1,k-n-2);
      }
    }
  }
  sew(front,false,false);sew(front,true,false);
  if(royal||knight||mage||role==='archer')sew(cape,true,true);
  data.positions=pos;data.indices=tri;data.uvs=uv;data.colors=tone;
  data.applyToMesh(cloth);cloth.parent=torso;cloth.material=material;
  cloth.isPickable=false;cloth.hasVertexAlpha=false;
  cloth.onDisposeObservable.addOnce(()=>fabric.dispose());
  // Cloth motion: light ripple in the wind, trailing hem at speed, lateral
  // swing on turns and a lift on jumps. Positions relax back when still.
  const basePos=pos.slice();
  let lastT=-1,side=0,sideVel=0,lift=0,liftVel=0;
  const sway=(time:number,speed:number,turn:number,air:number)=>{
    const vertices=cloth.getVerticesData(VertexBuffer.PositionKind);
    if(!vertices)return;
    const dt=lastT<0?.016:Math.min(.05,Math.max(.004,time-lastT));lastT=time;
    const sideTarget=Math.max(-.16,Math.min(.16,-turn*.022*(.4+speed)));
    sideVel+=(sideTarget-side)*46*dt;sideVel*=Math.exp(-9*dt);side+=sideVel*dt;
    const liftTarget=Math.max(-.16,Math.min(.2,air*.18));
    liftVel+=(liftTarget-lift)*40*dt;liftVel*=Math.exp(-10*dt);lift+=liftVel*dt;
    const phase=time*(1.6+speed*5.6);
    // More speed pushes the hem backward and adds a small flutter.
    const flow=.03*speed+.06*Math.max(0,speed-.2);
    for(let i=0;i<swayWeight.length;i++){
      const w=swayWeight[i]??0,k=i*3;
      const bx=basePos[k],by=basePos[k+1],bz=basePos[k+2];
      if(w<=0){vertices[k]=bx;vertices[k+1]=by;vertices[k+2]=bz;continue;}
      const wave=Math.sin(phase-by*3.4+bx*4.2);
      const flutter=Math.sin(phase*1.7-by*5.1+bx*2.3);
      vertices[k]=bx+w*(side+flutter*.012*(.3+speed));
      vertices[k+1]=by+w*(lift*.9+Math.abs(wave)*.012*speed);
      vertices[k+2]=bz-w*(flow+wave*.014*(.35+speed));
    }
    cloth.updateVerticesData(VertexBuffer.PositionKind,vertices,false,false);
  };
  return {cloth,sway};
}

// The tunic and complexion already have baked lighting. Give the rest of
// the hero the same soft fill so night lighting never leaves a bright face
// floating over dark arms. All pieces share this material.
export function heroPigments(scene:import('@babylonjs/core').Scene){
  const vertexSource=`
    precision highp float;
    attribute vec3 position,normal;
    attribute vec4 color;
    uniform mat4 worldViewProjection,worldView;
    varying vec3 tint,axis;
    void main(){
      gl_Position=worldViewProjection*vec4(position,1.);
      axis=mat3(worldView)*normal;
      tint=color.rgb;
    }`;
  const fragmentSource=`
    precision mediump float;
    varying vec3 tint,axis;
    void main(){
      vec3 n=normalize(axis);
      vec3 key=normalize(vec3(-.39,.55,-.82));
      float light=smoothstep(-.87,.94,dot(n,key));
      float rim=1.-min(1.,abs(n.z));
      float shine=max(0.,dot(n,normalize(vec3(-.27,.47,-1.))));
      vec3 color=tint*mix(vec3(.67,.57,.62),vec3(1.07,1.045,1.04),light);
      color+=vec3(.098,.098,.145)*rim*rim*(.45+.55*max(0.,n.y));
      color+=vec3(.05,.045,.035)*pow(shine,22.);
      gl_FragColor=vec4(color,1.);
    }`;
  const material=new ShaderMaterial('Island pigments',scene,{vertexSource,fragmentSource},{
    attributes:['position','normal','color'],uniforms:['worldViewProjection','worldView']
  });
  material.backFaceCulling=false;
  return material;
}
