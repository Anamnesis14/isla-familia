import { keepPlayerVisible } from './clear-view';
import { AbstractMesh, Color3, DynamicTexture, Material, Mesh, Scene, StandardMaterial, Texture, TransformNode, VertexData } from '@babylonjs/core';
import { GARDEN_PLAN, TREE_PLAN, landscapeRand, overlapsHome } from './bayanihan-landscape-layout';

const tau=Math.PI*2;
const shared=new WeakMap<Scene,StandardMaterial>();
const accents:Record<string,string[]>={
  bayanihan:['#ff6071','#fff1cf','#ffb735','#ed609d'],
  farm:['#ffb418','#ffde54','#ffefcc','#fb8258'],
  fishing:['#fff4cc','#77ebee','#ff896f','#ffe87b'],
  market:['#ff5a69','#ffb035','#ffffe1','#f8747c'],
  forest:['#e6adff','#8ef7e2','#88bef8','#fff0fe'],
  festival:['#ff4c77','#ffbe32','#f795e7','#ff8565'],
  fighting:['#fb8b46','#ffc447','#ffffcb','#ee6243']
};

// A single alpha-tested botanical sheet. Individual leaves have a lit fold
// and a pointed tip. The four cells are leaves, blooms, palm sprays and grass.
function gardenMaterial(scene:Scene){
  const old=shared.get(scene);
  if(old)return old;
  const tex=new DynamicTexture('Island botanical cutouts',{width:512,height:512},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
  const c=tex.getContext() as CanvasRenderingContext2D,random=landscapeRand(1701);
  const tone=(t:number)=>'rgb('+Math.round(t)+' '+Math.round(t)+' '+Math.round(t)+')';
  function leaf(x:number,y:number,a:number,w:number,h:number,v:number){
    c.save();c.translate(x,y);c.rotate(a);
    c.fillStyle=tone(v);c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-w,.25*-h,-w*.68,-h*.78,0,-h);
    c.quadraticCurveTo(w*1.24,-h*.42,0,0);c.fill();
    c.fillStyle=tone(v*.78);c.beginPath();c.moveTo(0,0);
    c.quadraticCurveTo(w*1.24,-h*.42,0,-h);c.lineTo(-w*.09,-h*.48);c.fill();c.restore();
  }
  // Give filtered cutout edges a light pigment at negligible opacity. Empty
  // black pixels otherwise make small leaf clusters turn dark at a distance.
  c.fillStyle='#ffffff01';c.fillRect(0,0,512,512);
  for(let k=0;k<4;k++){
    c.save();c.translate(k%2*256,Math.floor(k/2)*256);c.beginPath();c.rect(5,5,246,246);c.clip();
    if(k===0){
      for(let j=0;j<90;j++){
        const a=j*2.3999,r=Math.sqrt(random())*74;
        const x=128+r*Math.cos(a),y=135+r*Math.sin(a);
        leaf(x,y,a+Math.PI*.5+random()-.5,12+random()*16,24+random()*31,200+random()*54);
      }
    }else if(k===1){
      for(let j=0;j<12;j++){
        const a=j*2.3999,r=24*Math.sqrt(j);
        const x=128+r*Math.cos(a),y=133+r*Math.sin(a),s=11+random()*7;
        for(let p=0;p<5;p++){
          const b=p*tau/5+a;
          c.fillStyle=tone(208+random()*46);c.beginPath();
          c.ellipse(x+Math.cos(b)*s,y+Math.sin(b)*s,s*1.24,s*.87,b,0,tau);c.fill();
        }
        c.fillStyle='#ffdf64';c.beginPath();c.arc(x,y,s*.63,0,tau);c.fill();
      }
    }else{
      for(let j=0;j<(k===2?13:27);j++){
        const w=k===2?30:7;
        leaf(128+(random()-.5)*(k===2?20:173),247,(random()-.5)*(k===2?1.68:.95),w*(.58+random()*.7),90+random()*137,182+72*random());
      }
    }
    c.restore();
  }
  tex.hasAlpha=true;tex.update(false);
  const m=new StandardMaterial('Island garden pigment',scene);
  m.disableLighting=true;m.emissiveColor=Color3.White();
  m.diffuseTexture=tex;m.useAlphaFromDiffuseTexture=true;m.transparencyMode=Material.MATERIAL_ALPHATEST;
  m.alphaCutOff=.46;m.backFaceCulling=false;m.specularColor=Color3.Black();
  shared.set(scene,m);return m;
}

/** World-oriented clusters. Leaf planes are fixed to their branches, with no
 * camera-facing rotation, transparent sorting, per-plant meshes or colliders. */
function nursery(scene:Scene,id:string,salt=0){
  const pos:number[]=[],uv:number[]=[],colors:number[]=[],indices:number[]=[];
  const random=landscapeRand(717+id.charCodeAt(0)+salt),flowers=accents[id];
  const pigments=new Map<string,Color3>();
  function color(hex:string){
    let c=pigments.get(hex);if(!c){c=Color3.FromHexString(hex);pigments.set(hex,c);}return c;
  }
  function spray(k:number,x:number,y:number,z:number,w:number,h:number,a:number,lean:number,tint:string,light=1){
    const cx=Math.cos(a),sz=Math.sin(a),u=(k%2)*.5,v=Math.floor(k/2)*.5;
    const col=color(tint),i=pos.length/3;
    for(const t of [0,1])for(const s of [-.5,.5]){
      pos.push(x+cx*w*s-sz*lean*t,y+h*t,z+sz*w*s+cx*lean*t);
      uv.push(u+(s<0?.01:.49),v+(t===0?.49:.01));
      const q=light*(t===0?(k===1?.91:.67):1.12);
      colors.push(col.r*q,col.g*q,col.b*q,1);
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  const leaves=id==='forest'?['#1e8276','#14705c','#39bf92','#6fc997']:
    ['#208958','#369656','#81c642','#b9dc54'];
  function crown(x:number,y:number,z:number,r:number,h:number,pink:boolean,small=false){
    const palette=pink?['#b23265','#d8456e','#ff7190','#ff9f96']:leaves;
    const n=small?33:id==='farm'?92:176;
    for(let j=0;j<n;j++){
      const a=j*2.39996,t=2*(j+.4)/n-1;
      const f=Math.sqrt(1-t*t)*(.89+random()*.18+.1*Math.sin(5*a+t));
      const dx=f*Math.cos(a),dz=f*Math.sin(a);
      const l=Math.max(0,Math.min(.999,.49+.35*t+.18*dx-.115*dz+.12*(random()-.5)));
      const w=r*(.44+.33*random())*(small?1.5:id==='farm'?1.08:1);
      const u=x+r*dx,v=z+r*dz,b=y+h*t;
      const tilt=w*(t>.3?.52:.24);
      spray(0,u,b-w*.26,v,w,w*.79,a+Math.PI*.5+random()-.5,tilt,palette[Math.floor(l*4)],.86+.41*l);
      if(pink&&j%3===0)spray(1,u+.15*dx,b,v+.15*dz,w*.63,w*.54,a+1.7,tilt*.5,l>.58?'#ffc7b5':'#ff819a');
    }
  }
  function bed(x:number,z:number,r:number,y:number,theme:number,height=1){
    const n=Math.ceil(17*r);
    for(let j=0;j<n;j++){
      const a=j*2.39996,d=Math.sqrt(random()),u=x+Math.cos(a)*r*d,v=z+Math.sin(a)*r*.72*d;
      const h=(.42+.41*random()+.3*(1-d))*height;
      spray(2,u,y,v,h*1.5,h,a,h*.3,leaves[j%3],1.08);
      if(j%3!==1){
        const w=(.27+random()*.4)*height;
        spray(1,u,y+h*.51,v,w,w*.9,a+1.4,w*.26,flowers[(theme+Math.floor(d*2))%4],1.08);
      }
    }
  }
  function tuft(x:number,z:number,h:number,flower:number){
    const a=tau*random();
    for(let k=0;k<2;k++)spray(3,x,0,z,h*1.46,h,a+k*1.57,h*.25,leaves[(k+1)%4],1.18);
    if(flower>=0)spray(1,x,h*.48,z,h*.77,h*.66,a,.13,flowers[flower%4],1.12);
  }
  function finish(label:string,parent?:TransformNode){
    if(!pos.length)return;
    const mesh=new Mesh(id+' '+label,scene),data=new VertexData();
    data.positions=pos;data.indices=indices;data.colors=colors;data.uvs=uv;
    data.applyToMesh(mesh);mesh.material=gardenMaterial(scene);
    mesh.isPickable=false;mesh.checkCollisions=false;if(parent)mesh.parent=parent;
    mesh.freezeWorldMatrix();return mesh;
  }
  return {random,bed,tuft,crown,spray,finish};
}


export function dressBayanihanGardens(scene:Scene){
  const chunks:Mesh[]=[];
  for(const side of [-1,1])for(const half of [-1,1]){
    const b=nursery(scene,'bayanihan',side*17+half*33);
    const here=(p:{x:number;z:number})=>p.x*side>0&&p.z*half>0;
    for(const t of TREE_PLAN.filter(here)){
      const {x,z,scale:s}=t;
      if(t.kind!=='palm')b.crown(x,5.38*s,z,3.05*s,1.98*s,t.kind==='flower');
      b.bed(x,z,1.9*s,.03,t.kind==='flower'?3:1,.94);
    }
    for(const [j,t] of GARDEN_PLAN.filter(here).entries())b.bed(t.x,t.z,t.r*.94,.21,j,1.08);
    // The path and the residential walks keep their full width. Only plant
    // inside the established grass verges and existing pots.
    for(let i=0;i<98;i++){
      const z=half*(14.4+b.random()*29.5);
      const x=side*(4.17+b.random()*1.71);
      b.tuft(x,z,.2+b.random()*.39,i%4===0?Math.floor(Math.abs(z/4)):-1);
    }
    for(const z of [21,27,36,40,43]){
      const x=side*(5.7+b.random()*.59);
      b.bed(x,half*z,.93,.02,z%4,.79);
    }
    for(const z of [31,42])b.bed(side*9.4,half*z,1.2,.24,1);
    for(let j=0;j<6;j++){
      const a=side*Math.PI*.5+side*(j-2.5)*.13;
      const r=15.6+Math.sin(j*2)*.4;
      if(Math.cos(a)*half>0)b.bed(Math.sin(a)*r,Math.cos(a)*r,.92,.13,j%4,1.18);
    }
    for(let j=0;j<105;j++){
      const x=side*(16+b.random()*39),z=half*(1+b.random()*45),r=Math.hypot(x,z);
      if(r>42.8||overlapsHome({x,z,r:.8}))continue;
      for(let k=0;k<4;k++)b.tuft(x+b.random()*1.31,z+b.random()*1.19,.14+b.random()*.32,k===0?j:-1);
    }
    if(half>0){
      for(const [x,z] of [[7.35,50],[8.8,48.85]])b.bed(x*side,z,.81,.67,0);
      for(const [x,z] of [[5.9,52],[6.85,52.5],[8.4,54.3],[9,54.4],[8,57.5],[5.6,59.2]]){
        b.bed(x*side,z,1.18,0,x<7?3:1,1.18);
      }
      // Bougainvillea climbing the outside face of each gateway pier.
      for(let j=0;j<19;j++){
        const x=side*(6.26+.12*Math.sin(j*.78));
        b.spray(0,x,.58+.237*j,49.76,1.03,.91,j*.31-.4,.14,j%2?'#389250':'#65a932');
        if(j%3!==1)b.spray(1,x,.82+.237*j,50.02,.7,.57,j*.4,.12,j%3?'#fc5481':'#ff91ab');
      }
      b.bed(-12+side*5.6,71.5,.79,.64,0,1.14);
      b.bed(13+side*5.5,70.7,1.06,.07,2,.97);
    }else{
      for(const x of [7.5,12.5])b.bed(x*side,-58.8,.69,1.05,0,1.22);
      for(const z of [-71.7,-81.3])b.bed(21.8*side,z,1.03,.51,0,1.2);
      for(let i=0;i<6;i++)b.bed(side*(5.75+.3*Math.sin(i)),-51-i*1.2,.83,.03,1,.84);
    }
    const mesh=b.finish('blooming gardens '+side+' '+half);
    if(mesh)chunks.push(mesh);
  }
  // Keep each quadrant available when viewed from any public approach.
  return chunks;
}

export function dressVillageGardens(scene:Scene,id:string,parent:TransformNode,objects:readonly AbstractMesh[]){
  const b=nursery(scene,id);
  let theme=0;
  for(const mesh of objects){
    if(!mesh.isVisible||mesh.checkCollisions)continue;
    const n=mesh.name;
    if(!/fruit tree crown|forest canopy|balete silver-mint|flowering shrub|flowering topiary|plaza flower shrub|fountain garden flowering canopy|arrival flowering shrub canopy/.test(n))continue;
    const {x,y,z}=mesh.position;
    const size=mesh.getBoundingInfo().boundingBox.extendSize;
    const r=size.x*mesh.scaling.x;
    if(y>3){
      if(n.includes('balete silver-mint')){
        // Keep the textured leaf layer on the same cutaway as its supporting
        // tree. A shared island-wide batch would leave leaves across the lens.
        const canopy=nursery(scene,id,17);
        canopy.crown(x,y,z,r*1.08,size.y*mesh.scaling.y,true);
        const leaves=canopy.finish('balete leaves',parent);
        if(leaves)keepPlayerVisible(scene,[leaves],{x,z,halfWidth:8,halfDepth:7.7,bottom:6.6,top:20},0);
      }else b.crown(x,y,z,r*1.08,size.y*mesh.scaling.y,id==='forest'&&theme%6===3);
      b.bed(x,z,1.97,.105,theme,.99);
    }else{
      b.crown(x,y,z,r,.71*r,false,true);
      b.bed(x,z,r*1.18,Math.max(.115,y-.42),theme,r*.62+.46);
    }
    theme++;
  }
  return b.finish('island blossoms',parent);
}
