import { AbstractMesh, Color3, DynamicTexture, Mesh, MeshBuilder, Quaternion, Scene, SceneLoader, StandardMaterial, TransformNode } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { GUIDE, GUIDE_STEPS, GUIDE_STORAGE_KEY, canTalkToGuide, nextGuideStep, readGuideProgress, type GuideProgress } from './bayanihan-guide-state';
import './bayanihan-guide.css';

export function createBayanihanGuide(scene:Scene,player:AbstractMesh,resetMovement:()=>void,blocked:()=>boolean,onFinish?:()=>void) {
 let progress:GuideProgress=readGuideProgress(null);
 try{progress=readGuideProgress(JSON.parse(localStorage.getItem(GUIDE_STORAGE_KEY)||'null'));}catch{}
 const save=()=>{try{localStorage.setItem(GUIDE_STORAGE_KEY,JSON.stringify(progress));}catch{}};
 const root=new TransformNode('Aling Nena shopkeeper',scene);root.position.set(GUIDE.x,.05,GUIDE.z);
 const makeMat=(name:string,color:string)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(color);m.specularColor=new Color3(.09,.09,.09);return m;};
 const skin=makeMat('guide warm skin','#dca47c'),hair=makeMat('guide hair','#55392f'),shirt=makeMat('guide blouse','#f7d580'),apron=makeMat('guide apron','#55aa9f'),shoe=makeMat('guide shoes','#705148'),eye=makeMat('guide eyes','#334841');
 const fallback:Mesh[]=[];
 const orb=(name:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,mat:StandardMaterial)=>{
  const m=MeshBuilder.CreateSphere(name,{diameter:1,segments:12},scene);m.parent=root;m.position.set(x,y,z);m.scaling.set(sx,sy,sz);m.material=mat;m.isPickable=false;fallback.push(m);return m;
 };
 orb('guide head',0,1.77,0,.82,.85,.75,skin);
 orb('guide bun',0,2.16,-.12,.43,.42,.43,hair);
 orb('guide hair cap',0,1.99,-.09,.86,.45,.77,hair);
 orb('guide torso',0,1.02,0,.74,.83,.52,shirt);
 orb('guide apron bib',0,.91,.22,.68,.73,.23,apron);
 for(const s of [-1,1]){
  orb('guide eye',s*.16,1.79,.35,.085,.12,.045,eye);
  orb('guide arm',s*.46,1.08,0,.23,.51,.25,skin);
  orb('guide leg',s*.18,.42,0,.28,.59,.3,apron);
  orb('guide shoe',s*.18,.13,.06,.34,.21,.43,shoe);
 }
 // Keep the primitive fallback hidden while the bundled detailed guide loads.
 for(const mesh of fallback)mesh.setEnabled(false);
 const collider=MeshBuilder.CreateCylinder('guide collision',{diameter:.85,height:2.2,tessellation:12},scene);
 collider.position.set(GUIDE.x,1.1,GUIDE.z);collider.isVisible=false;collider.isPickable=false;collider.checkCollisions=true;
 const shadowTex=new DynamicTexture('guide soft contact shade',{width:64,height:64},scene,false);
 const ctx=shadowTex.getContext() as CanvasRenderingContext2D;const gradient=ctx.createRadialGradient(32,32,3,32,32,32);
 gradient.addColorStop(0,'rgba(34,55,37,.45)');gradient.addColorStop(1,'rgba(34,55,37,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);shadowTex.hasAlpha=true;shadowTex.update();
 const shadowMat=makeMat('guide contact shade','#ffffff');shadowMat.diffuseTexture=shadowTex;shadowMat.useAlphaFromDiffuseTexture=true;shadowMat.disableLighting=true;shadowMat.disableDepthWrite=true;
 const shadow=MeshBuilder.CreateGround('guide contact shadow',{width:1.8,height:1.6},scene);shadow.position.set(GUIDE.x,.09,GUIDE.z);shadow.material=shadowMat;shadow.isPickable=false;
 void SceneLoader.ImportMeshAsync('', '/models/', 'bayanihan-guide.glb',scene).then(result=>{
  const imported=result.meshes[0];if(!imported||result.meshes.length<2)throw new Error('Empty guide model');
  imported.parent=root;imported.position.set(0,0,0);imported.rotationQuaternion=Quaternion.Identity();imported.scaling.set(1,1,-1);
  for(const mesh of result.meshes){mesh.isPickable=false;mesh.checkCollisions=false;}
  for(const mesh of fallback)mesh.setEnabled(false);
  scene.metadata={...scene.metadata,guideAsset:'bayanihan-guide-v1'};
 }).catch(error=>{for(const mesh of fallback)mesh.setEnabled(true);console.warn('Guide uses offline visual fallback',error);});
 const labelTexture=new DynamicTexture('Aling Nena name label',{width:512,height:128},scene,false);
 labelTexture.drawText('ALING NENA',null,83,'bold 53px Arial','#fff6d9','#356d66',true);
 const labelMat=makeMat('guide name tag','#ffffff');labelMat.diffuseTexture=labelTexture;labelMat.emissiveColor=new Color3(.62,.62,.62);labelMat.disableLighting=true;labelMat.backFaceCulling=false;
 const label=MeshBuilder.CreatePlane('guide name billboard',{width:2.3,height:.575},scene);label.position.set(GUIDE.x,2.67,GUIDE.z);label.billboardMode=Mesh.BILLBOARDMODE_Y;label.material=labelMat;label.isPickable=false;
 const questMat=makeMat('guide welcome marker','#ffcb61');questMat.emissiveColor=new Color3(.45,.24,.03);
 const marker=MeshBuilder.CreateSphere('guide welcome glimmer',{diameter:.26,segments:10},scene);marker.position.set(GUIDE.x,3.16,GUIDE.z);marker.material=questMat;marker.isPickable=false;
 const ui=document.createElement('div');ui.className='guide-ui';
 ui.innerHTML=`<div class="guide-objective">✦ First visit: meet Aling Nena at the sari-sari store</div>
 <button type="button" class="guide-talk" hidden>Talk to Aling Nena</button>
 <div class="guide-shade" hidden><section class="guide-card" role="dialog" aria-modal="true" aria-labelledby="guide-title">
 <header><div><small>SARI-SARI STORE · VILLAGE GUIDE</small><strong>Aling Nena</strong></div><button type="button" class="guide-close" aria-label="Close dialogue">×</button></header>
 <div class="guide-progress" aria-hidden="true"></div><small class="guide-step"></small>
 <div aria-live="polite"><h2 id="guide-title"></h2><p class="guide-body"></p></div>
 <footer><button type="button" class="guide-back">Back</button><button type="button" class="guide-next">Next →</button></footer>
 </section></div>`;
 document.body.appendChild(ui);
 const get=<T extends HTMLElement>(q:string)=>ui.querySelector<T>(q)!;
 const objective=get('.guide-objective'),talk=get<HTMLButtonElement>('.guide-talk'),shade=get('.guide-shade'),close=get<HTMLButtonElement>('.guide-close'),back=get<HTMLButtonElement>('.guide-back'),next=get<HTMLButtonElement>('.guide-next'),bar=get('.guide-progress'),step=get('.guide-step'),title=get('#guide-title'),body=get('.guide-body');
 let current=progress.step,clock=0;
 function render(){
  const data=GUIDE_STEPS[current];step.textContent=(current+1)+' / '+GUIDE_STEPS.length;title.textContent=data.title;body.textContent=data.body;back.disabled=current===0;next.textContent=current===GUIDE_STEPS.length-1?'Finish ✓':'Next →';
  bar.replaceChildren(...GUIDE_STEPS.map((_,i)=>{const dot=document.createElement('span');if(i<=current)dot.className='active';return dot;}));
 }
 function hide(){shade.hidden=true;resetMovement();talk.hidden=blocked()||!canTalkToGuide(player.position.x,player.position.z);if(!talk.hidden)talk.focus();}
 function open(){if(blocked()||!canTalkToGuide(player.position.x,player.position.z))return;current=progress.completed?0:progress.step;render();resetMovement();shade.hidden=false;close.focus();}
 talk.addEventListener('click',open);close.addEventListener('click',hide);
 back.addEventListener('click',()=>{if(current>0){current--;render();}});
 next.addEventListener('click',()=>{
  if(!progress.completed){const advanced=nextGuideStep({...progress,step:current});progress={...advanced,step:Math.max(advanced.step,progress.step)};save();}
  if(current===GUIDE_STEPS.length-1){hide();onFinish?.();return;}current++;render();
 });
 shade.addEventListener('click',e=>{if(e.target===shade)hide();});
 ui.addEventListener('keydown',e=>{if(e.key==='Escape'&&!shade.hidden){e.preventDefault();e.stopPropagation();hide();}});
 return {completed:()=>progress.completed,isOpen:()=>!shade.hidden,update(dt:number){
  clock+=dt;const dx=player.position.x-GUIDE.x,dz=player.position.z-GUIDE.z,dist=Math.hypot(dx,dz);
  if(dist<12){const delta=Math.atan2(dx,dz)-root.rotation.y;root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*5);}
  label.isVisible=dist<28;marker.isVisible=!progress.completed&&dist<32;marker.position.y=3.16+Math.sin(clock*3)*.12;
  talk.hidden=!shade.hidden||blocked()||!canTalkToGuide(player.position.x,player.position.z);
  // Keep the Home introduction on Bayanihan; it covered distant village
  // scenery after players traveled by jeepney and made screenshots misleading.
  const inHomeVillage=player.position.x*player.position.x+
    player.position.z*player.position.z<92*92;
  objective.hidden=progress.completed||!shade.hidden||blocked()||!inHomeVillage;
 }};
}
