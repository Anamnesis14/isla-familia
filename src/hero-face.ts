import { Color3, DynamicTexture, Mesh, ShaderMaterial, Texture, TransformNode, VertexData } from '@babylonjs/core';
import type { CharacterLook } from './character-look';

type Paint = string | CanvasGradient;

// Coordinates are in the same local space as the hair. The curved surface
// carries the whole expression, including the lids, around the temples.
function paintFace(parent: TransformNode, look: CharacterLook, female: boolean) {
  const sheet = new DynamicTexture('Explorer complexion', 512, parent.getScene(), true,
    Texture.TRILINEAR_SAMPLINGMODE, undefined, false);
  const c = sheet.getContext() as CanvasRenderingContext2D;
  c.scale(.5, .5);
  const path = (d: string, color: Paint) => {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  };
  const oval = (x: number, y: number, w: number, h: number, paint: Paint) => {
    c.fillStyle = paint;
    c.beginPath();
    c.ellipse(x,y,w,h,0,0,Math.PI*2);
    c.fill();
  };
  function soft(x:number, y:number, w:number, h:number, color:string) {
    c.save();
    c.translate(x,y);
    c.scale(w,h);
    const g = c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+'00');
    oval(0,0,1,1,g);
    c.restore();
  }
  function colors(top:number, bottom:number, ...stops:string[]) {
    const g = c.createLinearGradient(0,top,0,bottom);
    stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));
    return g;
  }
  const iris = Color3.FromHexString(look.eyes);
  const ink = '#241833';
  const bright = look.expression === 'bright', brave = look.expression === 'brave';
  const shy = look.expression === 'shy', calm = look.expression === 'calm';
  const eyeHeight = (calm ? .77 : 1) * (look.eyeShape === 'wide' ? 1.12 : look.eyeShape === 'keen' ? .76 : 1);
  const brow = Color3.FromHexString(look.hair).scale(.55).toHexString();
  c.fillStyle=look.skin;
  c.fillRect(0,0,1024,1024);
  // Below the chin the atlas holds a strip of resting lids. The blink shader
  // samples this strip without repainting the texture on animation frames.
  for (const closed of [false,true]) {
    c.save();
    c.translate(512, closed ? 850 : 330);
    if(closed) {
      c.beginPath();c.rect(-512,-140,1024,302);c.clip();
    }
    soft(0,-249,625,261,'#7e312575');
    soft(0,136,370,300,'#ffca731f');
    for(const s of [-1,1]) {
      c.save();
      c.scale(s,1);
      soft(277,123,179,123,shy?'#f35247bb':'#f664435f');
      soft(205,-50,171,151,'#ac4c3450');
      for(const [x,y,r] of [[55,96,3],[93,112,4],[121,98,3],[149,139,4],[190,131,3],[221,153,5],
        [241,118,3],[281,143,5],[319,128,3],[260,169,3],[333,158,4]]) {
        oval(x,y+s*4,r,r*.94,'#90412777');
      }
      oval(292,113,6,4,'#ffe1b7ad');
      c.translate(186,0);
      if (!closed) {
        c.save();
        c.translate(0,-170);
        c.rotate(brave ? -.29 : shy ? .18 : -.01);
        path('M-109 26 C-96 -37 43 -80 115 2 Q44 -30 -42 7 Z',brow);
        c.restore();
      }
      c.scale(1,eyeHeight);
      if(closed) {
        path('M-99 22 Q-8 78 108 11 L131 7 Q118 31 94 33 Q-9 92 -99 22',ink);
      } else {
        const white = 'M-106 30 C-107 -91 -23 -127 49 -98 Q112 -74 115 -18 C109 65 53 91 -24 85 Q-85 81 -106 30';
        path('M-96 -32 Q-39 -154 86 -85 Q-43 -141 -96 -32','#a85033b0');
        path(white,colors(-104,85,'#9c746b','#ffebdc','#fffcf6','#fff8ee'));
        c.save();
        c.clip(new Path2D(white));
        const x = -3-(shy?16:0), y=shy?14:0;
        oval(x,y,75,96,ink);
        oval(x,y+4,70,89,colors(-70,88,'#171127',iris.scale(.50).toHexString(),iris.toHexString(),
          Color3.Lerp(iris,new Color3(.57,.83,1),.43).toHexString()));
        for(let i=-8;i<=8;i++){
          const a=i*.16;
          const sin=Math.sin(a),cos=Math.cos(a);
          c.beginPath();c.moveTo(x+sin*47,y+cos*61);c.lineTo(x+sin*64,y+cos*85);
          c.lineWidth=3;c.strokeStyle='#f8ebff1c';c.stroke();
        }
        oval(x,y-16,43,66,colors(-52,54,'#151023','#181833','#22213e'));
        soft(x-23*s,y-53,25,26,'#fffaff70');
        oval(x-23*s,y-53,12,14,'#fffdf7');
        oval(x+34*s,y+47,5,5,'#cae9ff');
        c.restore();
        path('M-107 27 C-111 -94 -31 -138 57 -111 Q90 -100 111 -75 Q125 -66 142 -69 Q134 -51 117 -47 Q129 -22 106 12 C110 -83 3 -118 -53 -79 Q-99 -52 -107 27',ink);
        if(female)path('M73 -94 Q103 -88 113 -112 Q115 -90 100 -76 Q129 -68 153 -83 Q144 -56 108 -51 Z',ink);
        path('M44 74 Q90 63 109 7 Q103 58 44 74','#6f342b');
      }
      c.restore();
    }
    c.restore();
  }
  // The nose also has a small raised bridge in the mesh.
  soft(512,436,48,40,'#bf512e63');
  soft(512,417,27,20,'#ffda9977');
  oval(507,415,6,4,'#ffe0bb');
  oval(489,442,5,4,'#a34c326c');oval(535,442,5,4,'#a34c326c');
  const lift = brave ? 5 : shy ? 14 : 27;
  const span = shy?71:106;
  c.translate(512,545);
  soft(0,7,119,26,'#b7372440');
  if (bright) {
    path('M-96 -16 Q0 7 96 -16 Q0 91 -96 -16','#672435');
    path('M-56 15 Q0 0 56 15 Q0 48 -56 15','#ef7374');
    path('M-80 -11 Q0 7 80 -11 Q0 23 -80 -11','#fff6dd');
  } else {
    c.beginPath();
    c.moveTo(-span,-lift);c.bezierCurveTo(-span*.89,3,span*.89,3,span,-lift);
    c.lineWidth=8;c.lineCap='round';c.strokeStyle='#702e22';c.stroke();
    for(const s of [-1,1])oval(s*span,-lift,6,6,'#702e22');
    soft(0,11,37,5,'#ffebc593');
  }
  sheet.update(false);
  return sheet;
}

const vertexSource = `
precision highp float;
attribute vec3 position,normal;
uniform mat4 worldViewProjection,worldView;
varying vec3 point,axis;
void main() {
  gl_Position=worldViewProjection*vec4(position,1.);
  point=position;
  axis=mat3(worldView)*normal;
}`;
const fragmentSource = `
precision highp float;
varying vec3 point,axis;
uniform sampler2D portrait;
uniform vec3 skin;
uniform float closure,gaze;
void main() {
  vec2 uv=vec2(.5,300./1024.)-point.xy*(1000./1024.);
  // Compress only the eyelids toward the lash line. Brow, smile and
  // freckles stay on the surface through both phases of a blink.
  float x=abs(point.x);
  float zone=smoothstep(.043,.092,x)*(1.-smoothstep(.31,.36,x));
  float dy=uv.y-330./1024.;
  zone*=1.-smoothstep(.097,.146,abs(dy));
  float t=zone*closure;
  float cy=dy-.035;
  float fy=cy*(1.+1.15*t*(1.-smoothstep(.045,.132,abs(cy))));
  // Shift the pupils inside the eyelids, keeping lashes and brows anchored.
  float iris=(1.-smoothstep(.04,.12,abs(x-.177)))*(1.-smoothstep(.022,.089,abs(dy)));
  vec3 open=texture2D(portrait,vec2(uv.x+iris*gaze,uv.y+fy-cy)).rgb;
  vec3 shut=texture2D(portrait,uv+vec2(0.,520./1024.)).rgb;
  vec3 face=mix(open,shut,smoothstep(.21,.83,t));
  vec3 color=mix(skin,face,smoothstep(.10,.25,point.z));
  vec3 n=normalize(axis);
  float key=dot(n,normalize(vec3(-.42,.53,-.85)));
  float rim=pow(1.-abs(n.z),3.);
  color*=vec3(.84,.73,.72)+vec3(.19,.27,.28)*smoothstep(-.76,.89,key);
  color+=rim*vec3(.075,.047,.05);
  gl_FragColor=vec4(color,1.);
}`;

export function createFace(parent: TransformNode, look: CharacterLook, female:boolean) {
  const scene=parent.getScene();
  const material=new ShaderMaterial('Island portrait',scene,{vertexSource,fragmentSource},{
    attributes:['position','normal'],uniforms:['worldViewProjection','worldView','skin','closure','gaze'],samplers:['portrait']
  });
  material.setColor3('skin',Color3.FromHexString(look.skin)).setFloat('closure',0);
  const sheet=paintFace(parent,look,female);
  material.setTexture('portrait',sheet);
  const mesh=new Mesh('Explorer • face',scene);
  const data=new VertexData(),p:number[]=[],idx:number[]=[],normals:number[]=[];
  const profile=[
    [-.418,.001,.001,.133],[-.404,.104,.119,.146],[-.372,.204,.212,.118],
    [-.319,female?.297:.322,.295,.092],[-.253,female?.369:.396,.35,.071],
    [-.19,.428,.39,.055],[-.155,.442,.404,.052],[-.13,.452,.412,.046],
    [-.106,.459,.416,.043],[-.08,.466,.422,.039],[-.033,.471,.425,.037],
    [.06,.476,.426,.032],[.16,.469,.417,.024],[.25,.431,.39,.019],
    [.34,.34,.32,.014],[.412,.18,.185,.002],[.43,.001,.001,0]
  ];
  const n=56;
  for(const [y,a,b,offset] of profile){
    for(let j=0;j<n;j++){
      const angle=2*Math.PI*j/n, x=a*Math.sin(angle), cos=Math.cos(angle);
      const nose=.037*Math.exp(-((x/.042)**2+((y+.129)/.044)**2));
      const z=offset+b*cos+(cos>0? nose+.056*cos*(1-cos*cos):0);
      const k=p.length/3,q=j===n-1?k+1-n:k+1;
      p.push(x,y,z);
      if(k>=n)idx.push(k-n,k,q,k-n,q,q-n);
    }
  }
  VertexData.ComputeNormals(p,idx,normals);
  data.positions=p;data.indices=idx;data.normals=normals;data.applyToMesh(mesh);
  mesh.isPickable=false;mesh.parent=parent;mesh.material=material;
  mesh.onDisposeObservable.addOnce(()=>sheet.dispose());
  return (time:number,turn=0)=>{
    material.setFloat('gaze',turn*.0022+.0026*Math.sin(1.15*time));
    const t=(time+.85)%4.2;
    material.setFloat('closure',Math.max(0,Math.min(1,1.35-Math.abs(t-.10)*13.5)));
  };
}
