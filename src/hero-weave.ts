import { Color3, Mesh, ShaderMaterial, Texture, TransformNode, VertexData } from '@babylonjs/core';
import { classes, heroStyles } from './hero-styles';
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

// One draw for the tunic, pleats and mantle. The rest of the rig uses vertex pigments.
export function dressHero(torso:TransformNode,look:CharacterLook,female:boolean){
  const role=look.archetype.split('-')[1];
  const slot=classes.findIndex(c=>c[0]===role);
  if(slot<0)return;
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
  const fabric=new Texture('/models/isla-weave.webp',scene,false,false,Texture.TRILINEAR_SAMPLINGMODE);
  material.setTexture('cloth',fabric).setColor3('dye',dye).setFloat('recolor',change?1:0);
  const data=new VertexData(),pos:number[]=[],tri:number[]=[],uv:number[]=[],tone:number[]=[];
  // [vertical location, width radius, depth radius, fabric height]
  type Row=[number,number,number,number];
  const waist=female?.174:.205;
  const hem=gown?(role==='king'?.095:.205):mage?(female?.297:.37):royal?.56:knight?.54:.585;
  const flare=gown?(role==='king'?.617:.54):mage?(female?.43:.366):female?.347:.298;
  const depth=gown?.42:mage?.308:.244;
  const front:Row[]=[
    [1.345,.089,.092,0],[1.304,.242,.158,.035],[1.245,.281,.177,.107],
    [1.18,.259,.19,.176],[1.052,waist+.018,.158,.311],
    [.986,waist+.008,.153,.379],[.941,waist+.004,.149,.414],[.902,waist+.009,.156,.464],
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
    const cell=train&&royal?(role==='king'?15:14):slot*2+Number(female);
    for(let i=0;i<rows.length;i++){
      const [y,w,d,v]=rows[i];
      for(let j=0;j<=n;j++){
        const u=j/n,a=(u-.5)*(train?3.46:Math.PI);
        const fold=Math.cos(a*(gown||train?14:10));
        const amount=train?v:Math.max(0,(v-.46)*1.85);
        const pleat=1+amount*.047*fold;
        const x=-Math.sin(a)*w*pleat;
        const z=Math.cos(a)*d*pleat*(rear?-1:1)-(train?.086:0);
        const k=pos.length/3;
        const split=mage&&!rear&&v>.64?Math.max(0,1-Math.abs(a)*2.8)*(v-.64)*.38:0;
        pos.push(x,y+.016*amount*fold+split,z);
        const edge=.45*Math.sin(a)+.1*(u-.5);
        const tx=train?Math.abs(2*u-1):.5+edge*(v<.14?.78:v<.54?.95:1);
        uv.push(((cell%4)*256+5+246*tx)/1024,((cell>>2)*256+5+246*v)/1024);
        const shade=.8+.075*fold*amount-.18*Math.abs(Math.sin(a));
        const solid=rear&&!(train&&royal);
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
  return cloth;
}
