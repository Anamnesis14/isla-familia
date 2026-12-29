import { buildHero } from './wizard';
import { heroGear } from './hero-gear';
import { AbstractMesh, AnimationGroup, Color3, DynamicTexture, Mesh, MeshBuilder, Scene, SceneLoader, StandardMaterial, TransformNode, Quaternion, Vector3 } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import './avatar.css';
import { applyLookToModel, buildAccessory, heroVisual, motionDrive, normalizeLook, type Attachment, type CharacterLook } from './character-look';
import type { FootSurface } from './footsteps';
import { JUMP, createLocomotion, stepLocomotion } from './locomotion';

export type TravelPose='land'|'swim'|'dive'|'ride';
type Motion = 'idle' | 'walk' | 'run';
export type CharacterAction=
  'jump'|'sit'|'wave'|'dance'|'celebrate'|'attack'|'defend'|'cast'|'fish'|'ride'|'interact'|'feedPet'|'turn';
/** Stage 02 animation list. Clips come from the bundled rig when present; else a light in-engine pose. */
export const CHARACTER_ACTIONS:{key:CharacterAction;label:string}[]=[
  {key:'jump',label:'Jump'},{key:'sit',label:'Sit'},{key:'wave',label:'Wave'},{key:'dance',label:'Dance'},
  {key:'celebrate',label:'Celebrate'},{key:'attack',label:'Attack'},{key:'defend',label:'Defend'},
  {key:'cast',label:'Cast'},{key:'fish',label:'Fish'},{key:'ride',label:'Ride pose'},
  {key:'interact',label:'Interact'},{key:'feedPet',label:'Feed pet'},{key:'turn',label:'Turn'}
];
const ACTION_CLIPS:Record<CharacterAction,string[]> = {
  jump:['jump'], sit:['sit','crouch'], wave:['emote-yes','wave'], dance:['dance'],
  celebrate:['emote-yes','jump'], attack:['attack','attack-melee-right','punch','kick'],
  defend:['crouch','holding-both','guard'], cast:['shoot','holding-both-shoot'],
  fish:['holding-right','shoot'], ride:['drive','sit','crouch'],
  interact:['pick-up','interact-right','crouch'], feedPet:['crouch','pick-up'], turn:['idle']
};
const HOLD_ACTIONS:CharacterAction[]=['sit','defend','fish','ride','wave','dance','interact','feedPet'];
const LOOK_STORAGE='isla-familia:look-v1';
type AvatarChoice =
  'isla-chibi' | 'explorer' | 'farmer' | 'hoodie' |
  'female-adventurer' | 'female-casual' | 'skater' | 'skater-female';
type Model = { skeletons: import('@babylonjs/core').Skeleton[]; root: AbstractMesh; groups: AnimationGroup[]; actions: Record<Motion, AnimationGroup>; clips: Map<string, AnimationGroup> };
// In production, the old 'isla-chibi' choice actually loaded the skater GLB.
// Isolate new choices so that persisted v4 data cannot silently switch players to chubby.
const STORAGE = 'isla-familia:character-v5';
const CHARACTERS: Record<AvatarChoice, { label: string; file: string; base?: string }> = {
  'isla-chibi': {label:'Isla Familia Chibi · Animated',file:'isla-chibi.glb'},
  explorer: {label:'Island Explorer',file:'Adventurer.glb',base:'https://luanducate.github.io/Ducz.CharacterCreator/models/Male/'},
  farmer: {label:'Village Farmer',file:'Farmer.glb',base:'https://luanducate.github.io/Ducz.CharacterCreator/models/Male/'},
  hoodie: {label:'Casual Hoodie',file:'Casual_Hoodie.glb',base:'https://luanducate.github.io/Ducz.CharacterCreator/models/Male/'},
  'female-adventurer': {label:'Island Adventurer',file:'Adventurer.glb',base:'https://luanducate.github.io/Ducz.CharacterCreator/models/Female/'},
  'female-casual': {label:'Village Casual',file:'Casual.glb',base:'https://luanducate.github.io/Ducz.CharacterCreator/models/Female/'},
  skater: {label:'City Skater',file:'avatar-skater.glb'},
  'skater-female': {label:'City Skater (Female)',file:'avatar-skater-female.glb'}
};

export type CharacterChoice = AvatarChoice;
export type CharacterOption = { key: AvatarChoice; label: string; gender: 'male' | 'female' };
/** Playable bundled rigged models. No new modular art is implied here. */
/** Ground speeds (m/s) for walking, running and the short pet dash. */
export const AVATAR_CRUISE = { walk: 2.2, run: 6.5, dash: 15 };
/** Natural ground speed (m/s) of the bundled walk and run clips at speedRatio 1. */
const CLIP_PACE = { walk: 1.1, run: 4.6 };
/** Step phase speed (rad/s) at speedRatio 1, so dust puffs land on real footfalls. */
const CLIP_CADENCE = { walk: 5.89, run: 9.42 };
export const CHARACTER_OPTIONS: CharacterOption[] = [
  { key: 'skater', label: 'City Skater', gender: 'male' },
  { key: 'explorer', label: 'Island Explorer', gender: 'male' },
  { key: 'farmer', label: 'Village Farmer', gender: 'male' },
  { key: 'hoodie', label: 'Casual Hoodie', gender: 'male' },
  { key: 'skater-female', label: 'City Skater (Female)', gender: 'female' },
  { key: 'female-adventurer', label: 'Island Adventurer', gender: 'female' },
  { key: 'female-casual', label: 'Village Casual', gender: 'female' },
  { key: 'isla-chibi', label: 'Isla Familia Chibi · Animated', gender: 'female' }
];

/** One real skinned GLB, not 30 primitive placeholder spheres.
 * KayKit Adventurers model is CC0 and trimmed to the three used clips.
 * Do not reveal the world until the selected model has finished loading.
 */
export function createAnimatedAvatar(scene:Scene,player:AbstractMesh):{
  update:(motion:Motion,dt:number,speed?:number,turn?:number)=>void; setPose:(next:TravelPose,strike:number)=>void;
  setCharacter:(key:string)=>void; getCharacter:()=>AvatarChoice; ready:()=>Promise<void>;
  setLook:(next:unknown)=>void; getLook:()=>CharacterLook; playAction:(name:CharacterAction)=>boolean;
  setStepHandler:(fn:(surface:FootSurface,running:boolean)=>void)=>void;
  setSurfaceProbe:(fn:(x:number,y:number,z:number)=>FootSurface)=>void;
  jump:()=>boolean; isAirborne:()=>boolean
}{
  // Keep the official production character as the starting appearance.
  let choice:AvatarChoice='skater';
  try{
    // Do not silently migrate an old character choice: a previous build
    // could show a round prototype before swapping to the intended chibi.
    // Only explicit choices made in this character picker are persisted.
    const selected=localStorage.getItem(STORAGE);
    if(selected && Object.prototype.hasOwnProperty.call(CHARACTERS,selected))
      choice=selected as AvatarChoice;
  }catch{/* Storage is optional. */}
  const panel=document.querySelector<HTMLElement>('#isla-settings-panel');
  const selector=document.createElement('select');
  selector.id='avatar-choice';
  selector.hidden=true;
  for(const key of Object.keys(CHARACTERS) as AvatarChoice[]){
    const option=document.createElement('option');
    option.value=key;option.textContent=CHARACTERS[key].label;
    selector.appendChild(option);
  }
  selector.value=choice;
  const status=document.createElement('div');
  status.className='avatar-load-status';
  status.setAttribute('aria-live','polite');
  status.textContent='Preparing character…';
  if(panel){
    const before=panel.querySelector('p');
    panel.insertBefore(status,before);
  }
  // The canvas may already have been drawn while assets load. Cover it so
  // no placeholder or empty-avatar flash is ever presented as gameplay.
  const curtain=document.createElement('div');
  curtain.className='isla-character-curtain';
  curtain.setAttribute('role','status');
  curtain.setAttribute('aria-live','polite');
  curtain.innerHTML='<div class="isla-character-loading"><div class="isla-character-emblem" aria-hidden="true">✿</div><strong>ISLA FAMILIA</strong><p>Preparing your explorer…</p><div class="isla-character-pulse" aria-hidden="true"></div></div>';
  document.body.appendChild(curtain);
  const pivot=new TransformNode('Explorer posture',scene);
  pivot.parent=player;
  // Soft contact shadow. Mobile runs without dynamic shadow maps, so this
  // keeps the character grounded and shrinks while winged characters hover.
  let groundShadow:Mesh|null=null;
  function buildGroundShadow(sw:number,sd:number){
    groundShadow?.dispose(false,true);
    const tex=new DynamicTexture('look contact shadow tex',96,scene,false);
    const ctx=tex.getContext() as unknown as CanvasRenderingContext2D;
    const grad=ctx.createRadialGradient(48,48,4,48,48,46);
    grad.addColorStop(0,'rgba(12,26,28,0.7)');
    grad.addColorStop(0.55,'rgba(12,26,28,0.36)');
    grad.addColorStop(1,'rgba(12,26,28,0)');
    ctx.clearRect(0,0,96,96);ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
    tex.hasAlpha=true;tex.update();
    const mat=new StandardMaterial('look contact shadow mat',scene);
    mat.disableLighting=true;mat.emissiveTexture=tex;mat.opacityTexture=tex;
    mat.diffuseColor=Color3.Black();mat.specularColor=Color3.Black();
    mat.alpha=0.55;mat.backFaceCulling=false;
    const disc=MeshBuilder.CreateGround('look contact shadow',{width:sw,height:sd},scene);
    disc.parent=player;disc.position.set(0,-1.0,0);
    disc.material=mat;disc.isPickable=false;disc.receiveShadows=false;
    groundShadow=disc;
  }
  let pose:TravelPose='land',time=0,strike=0;
  // Vertical movement: the collider stays on the ground plane while the
  // visible character jumps. Landing squash and dust follow the real impact.
  const flight=createLocomotion();
  let jumpQueued=false,landHold=0,landK=0;
  // Ground speed in metres per second, eased so the walk and run clips keep
  // pace with the real displacement instead of sliding on the ground.
  let paceNow=0,stridePhase=0,stepCount=0;
  // Main connects these to the surface probe and the audio layer.
  let stepHandler:((surface:FootSurface,running:boolean)=>void)|null=null;
  let surfaceProbe:((x:number,y:number,z:number)=>FootSurface)|null=null;
  const DUST_TINT:Record<FootSurface,[number,number,number]> = {
    grass:[.9,.94,.76], stone:[.96,.94,.9], wood:[.93,.84,.7], sand:[.99,.93,.78], water:[.86,.95,.98]
  };
  type Dust={mesh:Mesh;mat:StandardMaterial;life:number;max:number;size:number;rise:number};
  const dust:Dust[]=[];
  function buildDust(){
    const tex=new DynamicTexture('Footstep dust tex',64,scene,false);
    const ctx=tex.getContext() as unknown as CanvasRenderingContext2D;
    const grad=ctx.createRadialGradient(32,32,2,32,32,31);
    grad.addColorStop(0,'rgba(255,255,255,0.95)');
    grad.addColorStop(0.5,'rgba(255,255,255,0.45)');
    grad.addColorStop(1,'rgba(255,255,255,0)');
    ctx.clearRect(0,0,64,64);ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
    tex.hasAlpha=true;tex.update();
    for(let i=0;i<8;i++){
      const mat=new StandardMaterial('Footstep dust mat '+i,scene);
      // Unlit puffs: emissive white times the surface tint stays bright in sun.
      mat.disableLighting=true;mat.emissiveTexture=tex;mat.opacityTexture=tex;
      mat.diffuseColor=Color3.White();mat.emissiveColor=Color3.White();
      mat.specularColor=Color3.Black();mat.alpha=0;mat.backFaceCulling=false;
      const mesh=MeshBuilder.CreatePlane('Footstep dust '+i,{size:1},scene);
      mesh.material=mat;mesh.isPickable=false;mesh.receiveShadows=false;
      mesh.billboardMode=Mesh.BILLBOARDMODE_ALL;mesh.setEnabled(false);
      dust.push({mesh,mat,life:0,max:1,size:.2,rise:0});
    }
  }
  function puffDust(x:number,y:number,z:number,size:number,rise:number,surface:FootSurface){
    if(!dust.length)buildDust();
    const free=dust.find(d=>d.life<=0)??dust[(stepCount+dust.length)%dust.length];
    const tint=DUST_TINT[surface]??DUST_TINT.grass;
    free.life=free.max=.5;free.size=size;free.rise=rise;
    free.mat.emissiveColor.set(tint[0],tint[1],tint[2]);
    free.mesh.position.set(x,y,z);free.mesh.scaling.setAll(size);free.mesh.setEnabled(true);
    free.mat.alpha=.72;
  }
  let limbs:{node:TransformNode,side:number,leg:boolean}[]=[];
  let toes:{node:TransformNode,side:number,foot:boolean}[]=[];
  // Winged characters float a little and stand on tip-toe while hovering.
  let flying=false,hovering=false;
  const storedLook=(()=>{try{return JSON.parse(localStorage.getItem(LOOK_STORAGE)||'null');}catch{return null;}})();
  // The skater remains the animation source. On a first visit the visible
  // mesh already matches the Explorer on the gender screen.
  let look:CharacterLook=normalizeLook(storedLook??(choice.startsWith('skater')?{archetype:'hero-explorer-0'}:null));
  let lookTicket=0, attachments:Attachment[]=[], modelBounds:{min:Vector3,max:Vector3}|null=null;
  function clearAttachments(){for(const item of attachments){item.root.dispose(false,true);item.root.getChildMeshes().forEach(m=>m.material?.dispose());}attachments=[];}
  function applyLook(){
    if(!model||!modelBounds)return;
    const ticket=++lookTicket, owner=model, root=owner.root, bounds=modelBounds;
    clearAttachments();
    const baseMeshes=root.getChildMeshes();
    for(const mesh of baseMeshes)mesh.isVisible=true;
    const visual=heroVisual(look);
    if(visual){
      const character=buildHero(pivot,root,visual,CHARACTER_OPTIONS.find(option=>option.key===choice)?.gender==='female');
      attachments.push(character);
      for(const mesh of baseMeshes)mesh.isVisible=false;
      return;
    }
    try{
      const accessory=buildAccessory(look.accessory,look,scene,root,bounds);
      if(accessory)attachments.push(accessory);
      const gear=heroGear(root,look,bounds.min.y,bounds.max.y);
      if(gear)attachments.push(gear);
    }catch(error){console.warn('Character accessory failed to build',error);}
    void applyLookToModel(root,look,scene).then(()=>{if(ticket!==lookTicket&&model!==owner)return;}).catch(error=>console.warn('Character colors failed to apply',error));
  }
  // Action playback: bundled clips when the rig has them, else a short pose.
  let actionGroup:AnimationGroup|null=null, actionRemaining=0;
  let procAction:{kind:CharacterAction;t:number;duration:number}|null=null;
  // Apply strokes after the rig evaluates its base clip. Restore before the
  // next animation tick so the additive rotation never accumulates.
  const rest=new Map<TransformNode,Quaternion>();
  scene.onBeforeAnimationsObservable.add(()=>{
    for(const [node,q] of rest)node.rotationQuaternion?.copyFrom(q);
    rest.clear();
  });
  scene.onAfterAnimationsObservable.add(()=>{
    const emote=pose==='land'&&!strike?procAction:null;
    const hover=flying&&hovering&&strike===0&&!emote;
    const airborne=pose==='land'&&!flight.grounded&&strike===0&&!emote&&!hover;
    const squash=pose==='land'&&strike===0&&!emote&&!hover&&!airborne&&landHold>0;
    if(pose==='land'&&strike===0&&!emote&&!hover&&!airborne&&!squash)return;
    const seated=pose==='ride';
    for(const {node,side,leg} of (hover?[]:limbs)){
      if(strike>0&&(leg||side===-1))continue;
      const q=node.rotationQuaternion;if(!q)continue;
      rest.set(node,q.clone());
      const cycle=time*5+(side<0?Math.PI:0);
      let bend=strike>0?-1.77*Math.sin(strike*Math.PI*2):leg?(seated?-1.14:.32*Math.sin(cycle*2)):(seated?-.46:.92*Math.sin(cycle));
      let roll=leg?0:side*(seated?.06:.59+.41*Math.cos(cycle));
      if(airborne){
        // Tuck the legs and raise the arms on the way up; reach down to the
        // ground and spread the arms for balance on the way down.
        const rise=Math.max(-1,Math.min(1,flight.vy/JUMP.speed));
        if(leg){bend=rise>0?-.16-.62*rise:-.2;roll=0;}
        else{bend=rise>0?-.28-1.05*rise:-.5;roll=side*(rise>0?.34:.56);}
      }else if(squash){
        // Short knee bend as the impact is absorbed.
        const k=landK*Math.min(1,landHold/.22);
        bend=leg?-.62*k:.34*k;roll=leg?0:side*(.32+.2*k);
      }
      if(emote){
        const t=emote.t;
        if(emote.kind==='wave'){
          if(side===1&&!leg){bend=-2.35;roll=.35+Math.sin(t*10)*.55;}
          else if(leg){bend=.12*Math.sin(t*3);roll=0;}
        }else if(emote.kind==='dance'){
          bend=leg?.38*Math.sin(t*7+side):-.85+Math.sin(t*7+side)*.8;
          roll=leg?0:side*(.5+.45*Math.cos(t*7));
        }else if(emote.kind==='defend'){
          bend=leg?.22:-1.55+Math.sin(t*5)*.1;roll=leg?0:side*.15;
        }else if(emote.kind==='cast'){
          bend=leg?.1:(side===1?-2.2:-.7);roll=leg?0:side*(side===1?.2:-.35);
        }else if(emote.kind==='interact'||emote.kind==='feedPet'){
          bend=leg?.55:side===-1?-1.35+Math.sin(t*6)*.35:-.5;roll=0;
        }else if(emote.kind==='jump'){
          // Crouch, spring and land: a short read rather than a frozen pose.
          const phase=Math.min(1,emote.t/.8);
          const hop=Math.sin(phase*Math.PI);
          bend=leg?-.72*hop:side*(.32*hop);
          roll=leg?0:side*(.95*hop);
        }else if(emote.kind==='celebrate'){
          // Both arms raised and a lively little bounce.
          const pulse=.5+.5*Math.sin(t*8);
          bend=leg?.28*Math.sin(t*8):-2.15-.35*pulse;
          roll=leg?0:side*(.4+.28*pulse);
        }
      }
      q.multiplyInPlace(Quaternion.RotationYawPitchRoll(0,bend,roll));
    }
    if(hover){
      // Point the feet down and ease the knees, like a light tip-toe in air.
      for(const {node,side,foot} of toes){
        const q=node.rotationQuaternion;if(!q)continue;
        rest.set(node,q.clone());
        const wobble=Math.sin(time*2.1+side)*.05;
        q.multiplyInPlace(Quaternion.RotationYawPitchRoll(0,foot?-0.62+wobble:-0.22+wobble,0));
      }
    }
  });
  let model:Model|null=null;
  let latestLoad:Promise<void>=Promise.resolve();
    let currentMotion:Motion='idle',requestedMotion:Motion='idle',previousMotion:Motion='idle';
  let speedNow=0,turnNow=0,dip=0,dipVel=0,wasMoving=false;
  let active:AnimationGroup|null=null,fadingFrom:AnimationGroup|null=null;
  let fadeProgress=1,loadId=0;
  let lastLoadFailure=false;

  function dispose(value:Model|null){
    if(!value)return;
    for(const group of value.groups){group.stop();group.dispose();}
    value.root.dispose(false,true);
    value.skeletons.forEach(s=>s.dispose());
  }
  function changeMotion(next:Motion){
    if(!model || (next===currentMotion && active))return;
    const target=model.actions[next];
    if(!target)return;
    if(fadingFrom&&fadingFrom!==active&&fadingFrom!==target)fadingFrom.stop();
    if(active && active!==target){
      fadingFrom=active;
      fadingFrom.setWeightForAllAnimatables(1);
    }else fadingFrom=null;
    if(!target.isStarted)target.start(true,next==='run'?1.1:1);
    else target.speedRatio=next==='run'?1.1:1;
    target.setWeightForAllAnimatables(fadingFrom?0:1);
    active=target;currentMotion=next;fadeProgress=fadingFrom?0:1;
  }
  function stopAction(){
    if(actionGroup){actionGroup.stop();actionGroup=null;}
    procAction=null;actionRemaining=0;
  }
  function cancelAction(){
    if(!actionGroup&&!procAction)return;
    stopAction();active=null;fadingFrom=null;changeMotion(requestedMotion);
  }
  function triggerJump(){
    if(pose!=='land'||strike>0)return false;
    jumpQueued=true;return true;
  }
  function playAction(name:CharacterAction):boolean{
    if(!model||!Object.prototype.hasOwnProperty.call(ACTION_CLIPS,name))return false;
    // The journal Jump button uses the same live jump as the Jump key.
    if(name==='jump'&&triggerJump())return true;
    const clip=(ACTION_CLIPS[name]||[]).map(key=>model!.clips.get(key)).find(Boolean) as AnimationGroup|undefined;
    stopAction();
    if(!clip){
      if(name==='turn')return false;
      procAction={kind:name,t:0,duration:name==='dance'?3.2:name==='wave'?2.4:2};
      actionRemaining=procAction.duration;
      if(active)active.setWeightForAllAnimatables(.35);
      return true;
    }
    const fps=clip.targetedAnimations?.[0]?.animation?.framePerSecond||60;
    const raw=(clip.to-clip.from)/fps;
    const seconds=Number.isFinite(raw)&&raw>0?raw:1.2;
    const hold=HOLD_ACTIONS.includes(name);
    if(active)active.setWeightForAllAnimatables(0);
    if(fadingFrom)fadingFrom.stop();
    fadingFrom=null;
    clip.start(hold,1);
    actionGroup=clip;
    actionRemaining=hold?Math.max(2.4,Math.min(4.5,seconds)):Math.max(.4,Math.min(4,seconds));
    if(!hold)clip.onAnimationGroupEndObservable.addOnce(()=>{if(actionGroup===clip){actionGroup=null;active=null;changeMotion(requestedMotion);}});
    return true;
  }
  function load(selected:AvatarChoice,retry=true){
    latestLoad=runLoad(selected,retry);
    return latestLoad;
  }
  async function runLoad(selected:AvatarChoice,retry=true){
    const ticket=++loadId;selector.disabled=true;
    status.textContent='Loading '+CHARACTERS[selected].label+'…';
    try{
      const option=CHARACTERS[selected];
      const result=await SceneLoader.ImportMeshAsync('',option.base??'/models/',option.file,scene);
      const root=result.meshes[0];
      const groups=result.animationGroups;
      const byName=(name:Motion)=>groups.find(g=>g.name.toLowerCase()===name);
      const idle=byName('idle'),walk=byName('walk'),run=byName('run');
      if(!root||!idle||!walk||!run){
        groups.forEach(g=>g.dispose());
        root?.dispose(false,true);
        result.skeletons.forEach(s=>s.dispose());
        throw Error('The character model lacks idle, walk or run animation');
      }
      if(ticket!==loadId){
        groups.forEach(g=>g.dispose());root.dispose(false,true);
        result.skeletons.forEach(s=>s.dispose());
        return;
      }
      groups.forEach(g=>g.stop());
      const bounds=root.getHierarchyBoundingVectors();
      const capturedBounds={min:bounds.min.clone(),max:bounds.max.clone()};
      const height=Math.max(.05,bounds.max.y-bounds.min.y);
      const factor=2.15/height;
      root.scaling.scaleInPlace(factor);
      // The walking surface sits about 0.11 m above the terrain origin.
      root.position.y=-1.01-bounds.min.y*factor;
      root.parent=pivot;
      // Contact shadow sized from the scaled body footprint.
      buildGroundShadow(
        Math.max(.55,(bounds.max.x-bounds.min.x)*factor*1.15),
        Math.max(.55,(bounds.max.z-bounds.min.z)*factor*1.5)
      );
      limbs=result.transformNodes.filter(n=>/^(upper(arm|leg)\.[lr]|(Left|Right)(Arm|UpLeg))$/i.test(n.name))
        .map(node=>({node,side:/left|\.l$/i.test(node.name)?-1:1,leg:/leg/i.test(node.name)}));
      toes=result.transformNodes.filter(n=>/^(Left|Right)(Foot|Toes|Leg)$|^(foot|toes|lowerleg)\.(l|r)$/i.test(n.name))
        .map(node=>({node,side:/left|\.l$/i.test(node.name)?-1:1,foot:/foot|toes/i.test(node.name)}));
      root.getChildMeshes().forEach(mesh=>{
        mesh.isPickable = false;
        mesh.checkCollisions = false;
        // Sharper character textures without changing the bundled art.
        try{
          const mats=Array.isArray(mesh.material)?mesh.material:mesh.material?[mesh.material]:[];
          for(const mat of mats)for(const tex of mat.getActiveTextures())tex.anisotropicFilteringLevel=4;
        }catch{/* Optional polish. */}
      });
      clearAttachments();
      dispose(model);
      model={root,groups,skeletons:result.skeletons,actions:{idle,walk,run},clips:new Map(groups.map(g=>[g.name.toLowerCase(),g]))};
      modelBounds=capturedBounds;
      active=null;fadingFrom=null;fadeProgress=1;currentMotion='idle';
      actionGroup=null;procAction=null;actionRemaining=0;
      changeMotion(requestedMotion);
      choice=selected;selector.value=choice;
      applyLook();

      try{localStorage.setItem(STORAGE,choice);}catch{/* Optional. */}
      status.textContent='Animated character ready';
      lastLoadFailure=false;
      curtain.remove();
    }catch(error){
      if(ticket!==loadId)return;
      console.warn('Character model failed to load',error);
      status.textContent='Character load failed · Try again';
      lastLoadFailure=true;
      if(!model && retry && selected==='isla-chibi'){
        // Preserve playability using a second bundled skinned avatar, not
        // the ugly assembly of primitive spheres.
        void load('skater',false);
        return;
      }
      if(model){curtain.remove();selector.value=choice;}
      else{
        curtain.innerHTML='<div class="isla-character-loading"><strong>Explorer unavailable</strong><p>We could not load the animated character.</p><button type="button" class="isla-character-retry">Retry character</button></div>';
        curtain.querySelector('button')?.addEventListener('click',()=>{
          curtain.querySelector('button')?.remove();
          void load('isla-chibi');
        });
      }
    }finally{if(ticket===loadId)selector.disabled=false;}
  }
  selector.addEventListener('change',()=>{
    const next=selector.value as AvatarChoice;
    if(Object.prototype.hasOwnProperty.call(CHARACTERS,next))void load(next);
  });
  // The initial selection is a local GLB: no remote dependency or swap.
  void load(choice);
  return {
    setCharacter(key){
      if(!Object.prototype.hasOwnProperty.call(CHARACTERS,key))return;
      if(selector.value!==key){selector.value=key;selector.dispatchEvent(new Event('change'));}
    },
    setLook(next){
      const normalized=normalizeLook(next);
      const changed=JSON.stringify(normalized)!==JSON.stringify(look);
      look=normalized;
      try{localStorage.setItem(LOOK_STORAGE,JSON.stringify(look));}catch{/* Optional. */}
      if(changed||!attachments.length)applyLook();
    },
    getLook:()=>look,
    playAction,
    getCharacter:()=>choice,
    ready:()=>latestLoad,
    setPose(next,hit){pose=next;strike=hit},
    jump:triggerJump,
    isAirborne:()=>!flight.grounded,
    setStepHandler(fn:(surface:FootSurface,running:boolean)=>void){stepHandler=fn;},
    setSurfaceProbe(fn:(x:number,y:number,z:number)=>FootSurface){surfaceProbe=fn;},
    update(motion:Motion,dt:number,speed=0,turn=0){
      time+=dt;
      // Ease the drive inputs: cloth and banking react a little after the input.
      speedNow+=(Math.max(0,Math.min(1,speed/AVATAR_CRUISE.run))-speedNow)*(1-Math.exp(-10*dt));
      paceNow+=(Math.max(0,speed)-paceNow)*(1-Math.exp(-12*dt));
      turnNow+=(Math.max(-6,Math.min(6,turn))-turnNow)*(1-Math.exp(-8*dt));
      // Play each clip at the rate that matches the real ground speed, so the
      // planted feet stay on the ground instead of sliding.
      const strideRatio=motion==='run'?Math.max(.6,Math.min(1.6,paceNow/CLIP_PACE.run)):Math.max(.55,Math.min(2,paceNow/CLIP_PACE.walk));
      if(active&&!actionGroup&&!procAction&&pose==='land'&&motion!=='idle')active.speedRatio=strideRatio;
      const activeMove=pose==='land'&&motion!=='idle';
      if(activeMove!==wasMoving){dipVel+=activeMove?0.42:-0.85;wasMoving=activeMove;}
      // Jump physics. Buffered input lets a slightly early press still jump.
      const jumped=stepLocomotion(flight,dt,jumpQueued&&pose==='land'&&strike===0);
      jumpQueued=false;
      if(pose!=='land'){flight.y=0;flight.vy=0;flight.grounded=true;}
      if(jumped.landed>0){
        const at=pivot.getAbsolutePosition();
        const surface:FootSurface=surfaceProbe?surfaceProbe(at.x,at.y,at.z):'grass';
        const ring=(path:number)=>{for(let i=0;i<5;i++){const a=i*1.2566+path;puffDust(at.x+Math.cos(a)*.2,at.y-.96,at.z+Math.sin(a)*.2,.2+.08*jumped.landed,.26,surface);}};
        ring(stepCount*.7);
        dipVel-=1.5*jumped.landed;
        landHold=.22;landK=jumped.landed;
      }
      landHold=Math.max(0,landHold-dt);
      dipVel+=(-dip*130-dipVel*15)*dt;
      dip+=dipVel*dt;
      if(actionGroup||procAction){
        actionRemaining-=dt;
        if(procAction)procAction.t+=dt;
        if(motion!=='idle'||pose!=='land')cancelAction();
        else if(actionRemaining<=0)cancelAction();
      }
      const swimming=pose==='swim'||pose==='dive';
      const idle=pose==='land'&&motion==='idle'&&!actionGroup&&!procAction;
      const winged=look.accessory==='wings-fairy'||look.accessory==='wings-angel'||look.accessory==='wings-butterfly';
      flying=winged&&pose==='land';
      hovering=flying&&idle;
      let moodX=0,moodY=0,moodZ=0;
      if(idle){
        switch(look.expression){
          case 'bright':moodY=Math.abs(Math.sin(time*4.6))*.045;break;
          case 'calm':moodZ=Math.sin(time*.9)*.018;break;
          case 'brave':moodX=.05;break;
          case 'shy':moodX=.085;moodZ=Math.sin(time*1.3)*.02;break;
          default:moodZ=Math.sin(time*1.7)*.02;
        }
      }
      // Lean into a walk/run and add a gentle body sway + footfall bounce so
      // movement reads clearly even when a clip is subtle on a small screen.
      const free=pose==='land'&&!actionGroup&&!procAction;
      const stride=free?(motion==='run'?.11:motion==='walk'?.05:0):0;
      // Step cadence follows the clip playback, so the same phase drives the
      // body bounce and the footstep dust puffs at each footfall.
      const cadence=(motion==='run'?CLIP_CADENCE.run:CLIP_CADENCE.walk)*strideRatio;
      const grounded=pose==='land'&&flight.grounded;
      if(free&&motion!=='idle'&&grounded)stridePhase+=dt*cadence;
      const sway=free?(motion==='run'?Math.sin(stridePhase)*.035:motion==='walk'?Math.sin(stridePhase)*.02:0):0;
      const bounce=free&&motion!=='idle'?Math.abs(Math.sin(stridePhase))*.045:0;
      if(free&&motion!=='idle'&&!flying&&grounded){
        const steps=Math.floor(stridePhase/Math.PI);
        if(steps!==stepCount){
          if(steps>stepCount&&groundShadow){
            const at=pivot.getAbsolutePosition();
            const side=steps%2?1:-1;
            const surface:FootSurface=surfaceProbe?surfaceProbe(at.x,at.y,at.z):'grass';
            stepHandler?.(surface,motion==='run');
            const size=(motion==='run'?.34:.22)+Math.min(.1,paceNow*.01);
            puffDust(at.x+side*.1,at.y-.96,at.z+side*.04,size,motion==='run'?.52:.34,surface);
          }
          stepCount=steps;
        }
      }
      // Bank into turns and settle with a small dip when a step stops.
      const bank=free?Math.max(-.2,Math.min(.2,-turnNow*(motion==='run'?.03:motion==='walk'?.045:0))):0;
      const airTilt=pose==='land'&&!flight.grounded?(flight.vy>0?.1:-.09):0;
      const target=(swimming?(pose==='dive'?1.59:1.09)+.059*Math.sin(time*4):0)+moodX+stride+airTilt;
      pivot.rotation.x+=(target-pivot.rotation.x)*(1-Math.exp(-12*dt));
      pivot.rotation.z+=(moodZ+sway+bank-pivot.rotation.z)*(1-Math.exp(-7*dt));
      // Wings lift the feet off the ground, with a slow bob while hovering.
      const lift=flying?(hovering?.17+.03*Math.sin(time*2.1):.05):0;
      pivot.position.y=(swimming?.08*Math.sin(time*4):pose==='ride'?-.42:lift)+moodY+bounce+Math.max(-.085,Math.min(.06,dip))+flight.y;
      if(groundShadow){
        const shadowOn=pose==='land'||pose==='ride';
        groundShadow.setEnabled(shadowOn);
        if(shadowOn){
          const air=Math.max(0,Math.min(1.25,lift+flight.y));
          groundShadow.scaling.x=Math.max(.42,1-air*.34);groundShadow.scaling.z=Math.max(.42,1-air*.34);
          const gm=groundShadow.material as StandardMaterial|null;
          if(gm)gm.alpha=Math.max(.12,.55-air*.62);
        }
      }
      if(pose!=='land')motion='idle';
      requestedMotion=motion;
      if(!actionGroup&&!procAction&&(motion!==previousMotion||!active))changeMotion(motion);
      previousMotion=motion;
      motionDrive.speed=speedNow;motionDrive.turn=turnNow;
      motionDrive.air=pose==='land'&&!flight.grounded?Math.max(-1,Math.min(1,flight.vy/JUMP.speed)):0;
      for(const item of attachments)item.animate(time,motion!=='idle');
      for(const puff of dust){
        if(puff.life<=0)continue;
        puff.life-=dt;
        const k=Math.max(0,Math.min(1,puff.life/puff.max));
        if(puff.life<=0){puff.mesh.setEnabled(false);puff.mat.alpha=0;continue;}
        const grow=1+(1-k)*2.2;
        puff.mesh.scaling.setAll(puff.size*grow);
        puff.mesh.position.y+=puff.rise*dt;
        puff.mat.alpha=.72*k;
      }
      if(lastLoadFailure && model)lastLoadFailure=false;
      if(fadingFrom&&active&&fadeProgress<1){
        fadeProgress=Math.min(1,fadeProgress+dt/.16);
        const eased=fadeProgress*fadeProgress*(3-2*fadeProgress);
        active.setWeightForAllAnimatables(eased);
        fadingFrom.setWeightForAllAnimatables(1-eased);
        if(fadeProgress>=1){fadingFrom.stop();fadingFrom=null;}
      }
    }
  };
}
