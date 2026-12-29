import {DynamicTexture,Layer,ArcRotateCamera,Color3,Color4,DirectionalLight,Engine,HemisphericLight,MeshBuilder,Scene,StandardMaterial,TransformNode,Vector3} from '@babylonjs/core';
import {buildHero} from './wizard';
import {lookFromArchetype,type Attachment,type CharacterLook} from './character-look';

// One engine, one active scene. Portraits are drawn once per card, one per frame.
export function createStudio(engine:Engine){
  const scene=new Scene(engine);
  scene.clearColor=new Color4(.095,.103,.215,1);
  // A single cached backdrop keeps dark hair legible at any orbit angle.
  const backdrop=new DynamicTexture('Twilight',{width:512,height:256},scene,false);
  const ctx=backdrop.getContext() as CanvasRenderingContext2D;
  const sky=ctx.createRadialGradient(256,117,10,256,117,214);
  sky.addColorStop(0,'#ecb984');
  sky.addColorStop(.32,'#ad8090');
  sky.addColorStop(.63,'#625989');
  sky.addColorStop(1,'#191c40');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,512,256);
  backdrop.update();
  const background=new Layer('Dusk',null,scene,true);
  background.texture=backdrop;
  const camera=new ArcRotateCamera('Portrait',Math.PI/2,1.46,4,Vector3.Zero(),scene);
  camera.minZ=.05;
  const ambient=new HemisphericLight('Skylight',new Vector3(-.3,.85,.55),scene);
  ambient.groundColor=new Color3(.72,.63,.83);ambient.intensity=.78;
  const keyLight=new DirectionalLight('Portrait key',new Vector3(.54,-.65,-.75),scene);
  keyLight.diffuse=new Color3(1,.94,.83);keyLight.intensity=.34;
  const rim=new DirectionalLight('Moon',new Vector3(.4,-.4,.85),scene);
  rim.intensity=.51;
  const stage=new TransformNode('Observatory',scene);
  function disc(radius:number,y:number,hex:string){
    const mesh=MeshBuilder.CreateCylinder('Moon dial',{diameter:radius*2,height:.037,tessellation:80},scene);
    mesh.position.y=y;mesh.parent=stage;
    const mat=new StandardMaterial('Starlight',scene);
    mat.disableLighting=true;mat.emissiveColor=Color3.FromHexString(hex);mesh.material=mat;
    return mesh;
  }
  disc(1.38,-1.127,'#373557');disc(1.36,-1.103,'#ebbd7f');
  disc(1.34,-1.084,'#484673');disc(1.19,-1.075,'#9f8bb6');
  disc(1.17,-1.069,'#514e7d');disc(.68,-1.05,'#36365b').scaling.z=.57;
  const stars=new TransformNode('Stars',scene);
  const light=new StandardMaterial('Fireflies',scene);light.disableLighting=true;light.emissiveColor=Color3.FromHexString('#ffdd9d');
  const point=MeshBuilder.CreateSphere('Firefly',{diameter:.024,segments:3},scene);point.material=light;
  for(let i=0;i<65;i++){
    const m=i?point.createInstance('spark'):point;m.parent=stars;
    m.position.set(3.9*Math.sin(97*i),.32+2.63*Math.sin(i*13.4),-1.4);
    m.scaling.setAll(.25+(i%6)*.17);
  }
  const mount=new TransformNode('Hero',scene);
  let hero:Attachment|undefined,last='',time=.4;
  // Creator preview action: Wave, Dance or Jump on the studio hero.
  let preview:{kind:'wave'|'dance'|'jump';t:number;duration:number}|null=null;
  const cache=new Map<string,string>();
  let pending:{image:HTMLImageElement;id:string;item:Attachment}|undefined;
  const portraitMount=new TransformNode('Card',scene);
  function tileImage(){
    const source=engine.getRenderingCanvas()!,tile=document.createElement('canvas');
    tile.width=tile.height=144;
    tile.getContext('2d')!.drawImage(source,(source.width-source.height)/2,0,source.height,source.height,0,0,144,144);
    return tile.toDataURL('image/webp',.9);
  }
  function portrait(){
    if(!pending){
      const image=document.querySelector<HTMLImageElement>('.hero-scroll img[data-portrait]:not([src])');
      if(!image)return;
      const id=image.dataset.portrait!;
      if(cache.has(id)){image.src=cache.get(id)!;return;}
      const [gender,role,field,value]=id.split(':');
      const item=buildHero(portraitMount,null,{...lookFromArchetype('hero-'+role+'-0'),...(field?{[field]:value}:{})},gender==='female');
      item.root.rotation.y=gender==='female'?-.24:.24;
      pending={image,id,item};
    }
    const {image,id,item}=pending;
    portraitMount.setEnabled(true);mount.setEnabled(false);stage.setEnabled(false);stars.setEnabled(false);
    const closeUp=id.includes(':explorer')||id.split(':').length>2;
    camera.setTarget(new Vector3(0,closeUp?.637:.523,0));
    camera.radius=closeUp?1.51:1.94;camera.beta=1.53;
    scene.render();
    if(item.root.getChildMeshes().every(m=>m.isReady(true))){
      image.src=tileImage();cache.set(id,image.src);
      item.root.dispose(false,true);pending=undefined;
    }
    portraitMount.setEnabled(false);mount.setEnabled(true);stage.setEnabled(true);stars.setEnabled(true);
  }
  function fit(look:CharacterLook,female:boolean){
    const key=JSON.stringify(look)+female;
    if(!hero||key!==last){
      hero?.root.dispose(false,true);hero=buildHero(mount,null,look,female);last=key;
    }
    return hero;
  }

  // A single headshot for the HUD, taken from the same fitted hero on
  // arrival. Continue can also use this without visiting the creator.
  function badge(look:CharacterLook,female:boolean){
    const item=fit(look,female);
    portraitMount.setEnabled(false);
    mount.setEnabled(true);stage.setEnabled(false);stars.setEnabled(false);
    camera.setTarget(new Vector3(0,.702,0));camera.radius=1.16;camera.beta=1.54;
    mount.rotation.y=female?-.108:.108;
    item.animate(.4,false);
    scene.render();
    return item.root.getChildMeshes().every(m=>m.isReady(true))?tileImage():null;
  }

  return {dispose:()=>scene.dispose(),badge,
    previewAction(kind:'wave'|'dance'|'jump'){
      preview={kind,t:0,duration:kind==='jump'?.72:kind==='dance'?3.2:2.4};
    },
    render(look:CharacterLook,female:boolean,yaw:number,radius:number,dt:number,review:boolean){
    time+=dt;
    const item=fit(look,female);
    if(!review)portrait();
    const step=document.querySelector<HTMLElement>('.hero-options')?.dataset.step;
    const face=!review&&Number(step)>=2&&Number(step)<=8;
    const tall=look.archetype.startsWith('hero-wizard-');
    camera.setTarget(new Vector3(0,face?(tall?.669:.604):tall?.126:.054,0));
    camera.beta=face?1.536:1.49;
    // A preview jump lifts the hero slightly and eases the camera back so the
    // head stays in frame.
    const hop=preview?.kind==='jump'?Math.sin(Math.min(1,preview.t/.72)*Math.PI):0;
    camera.radius=radius*(face?(tall?.451:.397):tall?.793:.742)*(1+.34*hop);
    mount.rotation.y=yaw+(review?.42*Math.sin(time*.7):0);
    mount.position.y=hop*.42;
    stars.position.y=Math.sin(time*.55)*.118;
    item.animate(time,false,preview?{kind:preview.kind,t:preview.t}:undefined);
    if(preview){preview.t+=dt;if(preview.t>preview.duration)preview=null;}
    scene.render();
  }};
}
