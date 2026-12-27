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
export function wizard(pivot:TransformNode,rig:AbstractMesh,look:CharacterLook,female:boolean):Attachment{
  const scene=pivot.getScene(),root=new TransformNode('Starweaver',scene);
  root.parent=pivot;root.position.y=-1.01;
  const mat=new StandardMaterial('Embroidered silk',scene);
  mat.specularColor=new Color3(.08,.07,.06);mat.backFaceCulling=false;
  mat.emissiveColor=new Color3(.018,.015,.02);
  const silk=look.top,ink='#302046',gold='#ffcb60',cream='#fff2cd',leather='#743d37',gem='#57f7ee';
  const dark=Color3.FromHexString(silk).scale(.66).toHexString();
  const head=new Part(),body=new Part(),eyes=new Part();
  head.oval(look.skin,0,0,.035,.488,.443,.446,0,32);
  head.oval(look.hair,0,.09,-.087,.515,.458,.442,0,28);
  for(const s of [-1,1]){
    head.oval(look.skin,s*.466,-.055,.02,.085,.109,.085);
    head.oval(gold,s*.498,-.145,.062,.036,.045,.036);
    head.oval(look.hair,s*.421,.065,.19,.091,.215,.108,s*.18);
    if(female){
      head.oval(look.hair,s*.453,-.16,-.19,.145,.31,.148,-s*.24);
      head.oval(gold,s*.427,-.038,-.19,.152,.049,.155);
    }
    const x=s*.178;
    eyes.oval('#291935',x,-.035,.442,.076,.102,.033);
    eyes.oval(look.eyes,x,-.046,.461,.059,.082,.024);
    eyes.oval('#251930',x,-.024,.474,.042,.058,.016);
    eyes.oval('#ffffff',x-.019,.011,.49,.021,.024,.011);
    eyes.oval(cream,x+.023,-.081,.482,.011,.011,.007);
    head.oval(look.hair,x,.107,.432,.076,.018,.017,s*(look.expression==='brave'?.32:-.1));
    head.oval('#e68b7e',s*.264,-.141,.382,.057,.023,.014);
    head.oval('#713540',s*.027,-.174,.444,.034,.012,.011,s*.31);
  }
  for(let i=-2;i<=2;i++){
    const x=i*.143;
    head.oval(look.hair,x,.258+Math.abs(i)*.021,.394-x*x,.108,.145+(i===-1?.06:0),.073,.56);
  }
  // Gold rolled edge, curved brim, ribbon and a soft folded tip.
  head.shape(gold,[[.245,0,0],[.268,.704,.628],[.298,.711,.629],[.31,0,0]],40,0,0,0,0,.029);
  head.shape(silk,[[.284,.704,.624],[.327,.681,.604],[.366,.51,.461],[.382,.39,.36]],40,0,0,0,0,.029);
  head.shape(silk,[[.323,.47,.437],[.487,.395,.38],[.642,.296,.28,.018],[.804,.212,.193,.085],[.945,.134,.12,.201],[.967,.089,.09,.335],[.884,.047,.045,.448],[.838,0,0,.472]],32);
  head.shape(ink,[[.356,.476,.442],[.48,.414,.399]],32);
  head.shape(gold,[[.47,.426,.404],[.494,.414,.395]],32);
  head.oval(gold,.47,.834,0,.055,.067,.055);
  function jewel(p:Part,x:number,y:number,z:number,r:number){
    p.oval(gold,x,y,z,r,r*1.2,r*.45,0,6);
    p.oval(gem,x,y,z+r*.33,r*.68,r*.87,r*.39,0,6);
    p.oval(cream,x-r*.15,y+r*.23,z+r*.71,r*.13,r*.18,r*.08);
  }
  jewel(head,0,.424,.431,.093);
  const skull=head.finish('Wizard • fitted hat and head',root,mat);
  skull.position.y=1.625;
  const gaze=eyes.finish('Wizard • eyes',skull,mat);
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
  const torso=body.finish('Wizard • robe and harness',root,mat);
  const nodes=new Map(rig.getChildTransformNodes().map(n=>[n.name,n]));
  const joints:{mesh:Mesh;start:TransformNode;end:TransformNode}[]=[];
  for(const s of [-1,1]){
    const side=s<0?'Right':'Left';
    for(const arm of [true,false]){
      const part=new Part();
      if(arm){
        part.oval(leather,0,-.468,0,.102,.124,.104);
        part.shape(silk,[[-.418,.147,.143],[-.36,.144,.143],[-.117,.115,.119],[0,.123,.118],[.073,0,0]]);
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
  return {root,kind:'wizard-hat',animate(t,moving){
    skull.rotation.z=Math.sin(t*1.68)*.026;
    skull.rotation.y=Math.sin(t*1.15)*.053;
    skull.position.y=1.625+Math.sin(t*2.9)*.009;
    gaze.scaling.y=(t%3.73)<.115?.074:look.expression==='calm'?.72:1;
    torso.rotation.y=moving?.055*Math.sin(t*6):0;
  }};
}
