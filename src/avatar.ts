import { contactShadow } from './contact-shadow';
import { buildHero } from './wizard';
import { GroundMotion, Leap, RideSway, RUN_SPEED, WALK_SPEED, HERO_HALF_STANCE, HERO_HIP_HEIGHT, hipReachCorrection } from './locomotion';
import { HeroSecondaryMotion, type MotionAction } from './hero-motion';
import { AbstractMesh, AnimationGroup, Color3, DynamicTexture, Mesh, MeshBuilder, Scene, SceneLoader, StandardMaterial, TransformNode, Quaternion, Vector3 } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import './avatar.css';
import { applyLookToModel, buildAccessory, heroVisual, lookFromArchetype, motionDrive, normalizeLook, type Attachment, type CharacterLook } from './character-look';
import type { FootSurface } from './footsteps';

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
  jump:[], sit:['sit','crouch'], wave:['emote-yes','wave'], dance:['dance'],
  celebrate:['emote-yes','jump'], attack:['attack','attack-melee-right','punch','kick'],
  defend:['guard','crouch','holding-both'], cast:['spell','shoot','holding-both-shoot'],
  fish:['holding-right','shoot'], ride:['drive','sit','crouch'],
  interact:['pick-up','interact-right','crouch'], feedPet:['crouch','pick-up'], turn:['idle']
};
const HOLD_ACTIONS:CharacterAction[]=['sit','defend','fish','ride','wave','dance','interact','feedPet'];
const LOOK_STORAGE='isla-familia:look-v1';
type AvatarChoice =
  'isla-chibi' | 'explorer' | 'farmer' | 'hoodie' |
  'female-adventurer' | 'female-casual' | 'skater' | 'skater-female' |
  'kaykit-knight' | 'kaykit-knight-female' | 'kaykit-mage' | 'kaykit-mage-female' |
  'kaykit-barbarian' | 'kaykit-barbarian-female' | 'kaykit-rogue' | 'kaykit-rogue-female';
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
  'skater-female': {label:'City Skater (Female)',file:'avatar-skater-female.glb'},
  // Class motion rigs from the CC0 KayKit Adventurers pack. See assets/KAYKIT-RIG-SOURCE.md.
  'kaykit-knight': {label:'Knight motion rig',file:'kaykit-knight.glb'},
  'kaykit-knight-female': {label:'Knight motion rig (Female)',file:'kaykit-knight.glb'},
  'kaykit-mage': {label:'Mage motion rig',file:'kaykit-mage.glb'},
  'kaykit-mage-female': {label:'Mage motion rig (Female)',file:'kaykit-mage.glb'},
  'kaykit-barbarian': {label:'Barbarian motion rig',file:'kaykit-barbarian.glb'},
  'kaykit-barbarian-female': {label:'Barbarian motion rig (Female)',file:'kaykit-barbarian.glb'},
  'kaykit-rogue': {label:'Rogue motion rig',file:'kaykit-rogue.glb'},
  'kaykit-rogue-female': {label:'Rogue motion rig (Female)',file:'kaykit-rogue.glb'}
};

export type CharacterChoice = AvatarChoice;
export type CharacterOption = { key: AvatarChoice; label: string; gender: 'male' | 'female' };
/** Playable bundled rigged models. No new modular art is implied here. */
export const CHARACTER_OPTIONS: CharacterOption[] = [
  { key: 'skater', label: 'City Skater', gender: 'male' },
  { key: 'explorer', label: 'Island Explorer', gender: 'male' },
  { key: 'farmer', label: 'Village Farmer', gender: 'male' },
  { key: 'hoodie', label: 'Casual Hoodie', gender: 'male' },
  { key: 'skater-female', label: 'City Skater (Female)', gender: 'female' },
  { key: 'female-adventurer', label: 'Island Adventurer', gender: 'female' },
  { key: 'female-casual', label: 'Village Casual', gender: 'female' },
  { key: 'isla-chibi', label: 'Isla Familia Chibi · Animated', gender: 'female' },
  { key: 'kaykit-knight', label: 'Knight motion rig', gender: 'male' },
  { key: 'kaykit-knight-female', label: 'Knight motion rig (Female)', gender: 'female' },
  { key: 'kaykit-mage', label: 'Mage motion rig', gender: 'male' },
  { key: 'kaykit-mage-female', label: 'Mage motion rig (Female)', gender: 'female' },
  { key: 'kaykit-barbarian', label: 'Barbarian motion rig', gender: 'male' },
  { key: 'kaykit-barbarian-female', label: 'Barbarian motion rig (Female)', gender: 'female' },
  { key: 'kaykit-rogue', label: 'Rogue motion rig', gender: 'male' },
  { key: 'kaykit-rogue-female', label: 'Rogue motion rig (Female)', gender: 'female' }
];

/** One real skinned GLB, not 30 primitive placeholder spheres.
 * KayKit Adventurers model is CC0 and trimmed to the three used clips.
 * Do not reveal the world until the selected model has finished loading.
 */
export function createAnimatedAvatar(scene:Scene,player:AbstractMesh,leap:Leap):{
  gait: GroundMotion;
  update:(motion:Motion,dt:number,speed?:number,turn?:number)=>void; setPose:(next:TravelPose,strike:number,guarding?:boolean)=>void;
  setCharacter:(key:string)=>void; getCharacter:()=>AvatarChoice; ready:()=>Promise<void>;
  setLook:(next:unknown)=>void; getLook:()=>CharacterLook; playAction:(name:CharacterAction)=>boolean;
  setStepHandler:(fn:(surface:FootSurface,running:boolean)=>void)=>void;
  setSurfaceProbe:(fn:(x:number,y:number,z:number)=>FootSurface)=>void;
  pivotDust:()=>void;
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
  const groundShadow=contactShadow(scene,'look contact shadow',1.44,.95);
  groundShadow.parent=player;
  groundShadow.position.y=-1;
  let pose:TravelPose='land',time=0,strike=0,guarding=false;
  // Ground speed in metres per second, eased so the walk and run clips keep
  // pace with the real displacement instead of sliding on the ground.
  const gait = new GroundMotion();
  const hipLocal=new Vector3(),hipWorld=new Vector3();
  const seatedMotion = new RideSway();
  const secondary = new HeroSecondaryMotion();
  let strikeDuration=0;
  let paceNow=0,stepCount=0;
  let turnDustCooldown=0,brakeHold=0,brakeK=0,lastMovePace=0;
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
    // A motion rig draws no base mesh. Keep the visible hero for any look.
    const visual=heroVisual(look) ?? (baseMeshes.length?null:heroVisual(lookFromArchetype('hero-explorer-0')));
    if(visual){
      const character=buildHero(pivot,root,visual,CHARACTER_OPTIONS.find(option=>option.key===choice)?.gender==='female',gait);
      attachments.push(character);
      for(const mesh of baseMeshes)mesh.isVisible=false;
      return;
    }
    try{
      const accessory=buildAccessory(look.accessory,look,scene,root,bounds);
      if(accessory)attachments.push(accessory);
    }catch(error){console.warn('Character accessory failed to build',error);}
    void applyLookToModel(root,look,scene).then(()=>{if(ticket!==lookTicket&&model!==owner)return;}).catch(error=>console.warn('Character colors failed to apply',error));
  }
  // Action playback: bundled clips when the rig has them, else a short pose.
  let actionGroup:AnimationGroup|null=null, actionRemaining=0;
  let heroAction:{kind:CharacterAction;t:number;duration:number}|null=null;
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
    if(pose==='land'&&strike===0&&!emote&&!hover)return;
    const seated=seatedMotion.seat;
    for(const {node,side,leg} of (hover?[]:limbs)){
      if(strike>0&&(leg||side===-1))continue;
      const q=node.rotationQuaternion;if(!q)continue;
      rest.set(node,q.clone());
      const cycle=time*5+(side<0?Math.PI:0);
      // Fade from the biped locomotion pose into balanced hips and braced
      // forearms. No walk/run limb cycling while sitting on a moving animal.
      let bend=strike>0?-1.77*Math.sin(strike*Math.PI*2):
        leg?(-1.14*seated+.32*(1-seated)*Math.sin(cycle*2)):
        (-.77*seated+.92*(1-seated)*Math.sin(cycle));
      let roll=leg?side*.095*seated:
        side*(.13*seated+(.59+.41*Math.cos(cycle))*(1-seated));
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
        }else if(emote.kind==='celebrate'){
          // Both arms raised and a lively little bounce.
          const pulse=.5+.5*Math.sin(t*8);
          bend=leg?.28*Math.sin(t*8):-2.15-.35*pulse;
          roll=leg?0:side*(.4+.28*pulse);
        }
      }
      q.multiplyInPlace(Quaternion.RotationYawPitchRoll(0,bend,roll));
    }
    if(seated>.01&&!hover){
      for(const {node,foot} of toes){
        if(!foot||!node.rotationQuaternion)continue;
        const q=node.rotationQuaternion;
        if(!rest.has(node))rest.set(node,q.clone());
        // Keep toes lifted on both sides of the saddle instead of intersecting
        // the horse's legs. The correction fades away on dismount.
        q.multiplyInPlace(Quaternion.RotationYawPitchRoll(0,.26*seated,0));
      }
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
    procAction=null;heroAction=null;actionRemaining=0;
  }
  function cancelAction(){
    if(!actionGroup&&!procAction)return;
    stopAction();active=null;fadingFrom=null;changeMotion(requestedMotion);
  }
  function playAction(name:CharacterAction):boolean{
    if(!model||!Object.prototype.hasOwnProperty.call(ACTION_CLIPS,name))return false;
    if (name==='jump') {
      if (pose!=='land' || !leap.start()) return false;
      cancelAction();
      return true;
    }
    if (leap.active) return false;
    const clip=(ACTION_CLIPS[name]||[]).map(key=>model!.clips.get(key)).find(Boolean) as AnimationGroup|undefined;
    stopAction();
    if(!clip){
      if(name==='turn')return false;
      procAction={kind:name,t:0,duration:name==='dance'?3.2:name==='wave'?2.4:2};
      actionRemaining=procAction.duration;
      heroAction={...procAction};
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
    heroAction={kind:name,t:0,duration:actionRemaining};
    if(!hold)clip.onAnimationGroupEndObservable.addOnce(()=>{if(actionGroup===clip){actionGroup=null;heroAction=null;active=null;changeMotion(requestedMotion);}});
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
      // Motion rigs have no visible mesh, so they keep their native scale.
      const visible=root.getChildMeshes().length>0;
      const height=visible?Math.max(.05,bounds.max.y-bounds.min.y):2.15;
      const factor=2.15/height;
      root.scaling.scaleInPlace(factor);
      // The walking surface sits about 0.11 m above the terrain origin.
      root.position.y=-1.01-(visible?bounds.min.y*factor:0);
      root.parent=pivot;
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
      actionGroup=null;procAction=null;heroAction=null;actionRemaining=0;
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
    gait,
    playAction,
    getCharacter:()=>choice,
    ready:()=>latestLoad,
    setPose(next,hit,guard=false){
      pose=next;guarding=guard;
      if(hit>strike)strikeDuration=hit;
      strike=hit;
      if(!hit)strikeDuration=0;
    },
    setStepHandler(fn:(surface:FootSurface,running:boolean)=>void){stepHandler=fn;},
    setSurfaceProbe(fn:(x:number,y:number,z:number)=>FootSurface){surfaceProbe=fn;},
    pivotDust(){
      if(turnDustCooldown>0)return;
      turnDustCooldown=.4;
      const at=pivot.getAbsolutePosition();
      const surface:FootSurface=surfaceProbe?surfaceProbe(at.x,at.y,at.z):'grass';
      stepHandler?.(surface,false);
      puffDust(at.x,at.y-.96,at.z,.3,.32,surface);
    },
    update(motion:Motion,dt:number,speed=0,turn=0){
      time+=dt;
      seatedMotion.update(dt,pose==='ride',speed,turn);
      // Ease the drive inputs: cloth and banking react a little after the input.
      speedNow+=(Math.max(0,Math.min(1,speed/RUN_SPEED))-speedNow)*(1-Math.exp(-10*dt));
      paceNow+=(Math.max(0,speed)-paceNow)*(1-Math.exp(-12*dt));
      turnNow+=(Math.max(-6,Math.min(6,turn))-turnNow)*(1-Math.exp(-8*dt));
      const clipPace=Math.min(1,paceNow/RUN_SPEED);
      const strideRatio=motion==='run'?Math.max(.75,Math.min(1.1,.58+.45*clipPace)):Math.max(.55,Math.min(1.05,.6+.45*Math.min(1,paceNow/WALK_SPEED)));
      if(active&&!actionGroup&&!procAction&&pose==='land'&&motion!=='idle')active.speedRatio=strideRatio;
      const activeMove=pose==='land'&&motion!=='idle';
      if(activeMove){lastMovePace=Math.max(0,speed);}
      if(activeMove!==wasMoving){
        dipVel+=activeMove?0.42:-0.85;wasMoving=activeMove;
        // A fast stride that stops leans back on the heels and kicks dust.
        if(!activeMove&&pose==='land'&&strike===0&&lastMovePace>WALK_SPEED){
          brakeK=Math.min(1,lastMovePace/RUN_SPEED);brakeHold=.22;
          const at=pivot.getAbsolutePosition();
          const surface:FootSurface=surfaceProbe?surfaceProbe(at.x,at.y,at.z):'grass';
          for(const side of [-1,1])puffDust(at.x+side*.14,at.y-.96,at.z-side*.16,.24+.08*brakeK,.3,surface);
        }
      }
      dipVel+=(-dip*130-dipVel*15)*dt;
      dip+=dipVel*dt;
      brakeHold=Math.max(0,brakeHold-dt);
      turnDustCooldown=Math.max(0,turnDustCooldown-dt);
      if(actionGroup||procAction){
        actionRemaining-=dt;
        if(procAction)procAction.t+=dt;
        if(heroAction)heroAction.t+=dt;
        if(motion!=='idle'||pose!=='land')cancelAction();
        else if(actionRemaining<=0)cancelAction();
      }
      const swimming=pose==='swim'||pose==='dive';
      const idle=!leap.active&&pose==='land'&&motion==='idle'&&!actionGroup&&!procAction;
      const winged=look.accessory==='wings-fairy'||look.accessory==='wings-angel'||look.accessory==='wings-butterfly';
      flying=winged&&pose==='land'&&!leap.active;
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
      const combatStance=strike>0||guarding||['attack','cast','defend'].includes(heroAction?.kind??'');
      // Combat keeps the grounded feet on their actual support points.
      // Only noncombat full-body emotes/airborne travel bypass the gait.
      const free=pose==='land'&&(!actionGroup&&!procAction||combatStance);
      const at = player.position;
      const floor = pose==='land' ? gait.sample(at.x,at.z,at.y-1.01-leap.height) : at.y-1.01;
      const foot = gait.advance(dt,at.x,floor,at.z,player.rotation.y,
        free && !flying,leap.height,turnNow);
      const stride = free ? .075*gait.pace : 0;
      const cycle = gait.phase*2*Math.PI;
      const sway = free ? Math.sin(cycle)*.016*gait.pace : 0;
      // Fixed leg lengths and reach-based pelvis height, not a forced crouch.
      const groundedGait=free&&gait.enabled&&leap.height===0;
      const bounce = groundedGait ? gait.bodyOffset : 0;
      if (foot && groundShadow) {
        stepCount++;
        const surface = surfaceProbe?.(foot.x,foot.y,foot.z) ?? 'grass';
        stepHandler?.(surface,motion==='run');
        const size = (motion==='run'?.34:.22)+Math.min(.1,paceNow*.01);
        puffDust(foot.x,foot.y+.05,foot.z,size,motion==='run'?.52:.34,surface);
      }
      // Bank into turns and settle with a small dip when a step stops.
      const bank=free?Math.max(-.09,Math.min(.09,-turnNow*(motion==='run'?.02:motion==='walk'?.018:0))):0;
      const free2=pose==='land'&&!actionGroup&&!procAction;
      const grounded=pose==='land';
      const brake=brakeHold>0&&free2&&grounded?-Math.sin((1-brakeHold/.22)*Math.PI)*.16*brakeK:0;
      const target=(swimming?(pose==='dive'?1.59:1.09)+.059*Math.sin(time*4):0)+moodX+stride+brake+seatedMotion.pitch;
      pivot.rotation.x+=(target-pivot.rotation.x)*(1-Math.exp(-12*dt));
      pivot.rotation.z+=(moodZ+sway+bank+seatedMotion.roll-pivot.rotation.z)*(1-Math.exp(-7*dt));
      // Wings lift the feet off the ground, with a slow bob while hovering.
      const lift=flying?(hovering?.17+.03*Math.sin(time*2.1):.05):0;
      pivot.position.y=(swimming?.08*Math.sin(time*4):lift)-.42*seatedMotion.seat+seatedMotion.bob+(groundedGait?0:moodY)+bounce-leap.compression+(groundedGait?0:Math.max(-.085,Math.min(.06,dip)));
      if(groundedGait){
        const world=pivot.computeWorldMatrix(true);
        let correction=0;
        for(const sole of gait.feet){
          hipLocal.set(sole.side*HERO_HALF_STANCE,HERO_HIP_HEIGHT-1.01,0);
          Vector3.TransformCoordinatesToRef(hipLocal,world,hipWorld);
          correction=Math.min(correction,hipReachCorrection(hipWorld.x,hipWorld.y,hipWorld.z,sole));
        }
        pivot.position.y+=Math.max(-.035,correction);
      }
      if(groundShadow){
        const grounded=pose==='land';
        // Rides carry their own contact point; a passenger shadow floating
        // beneath a Ferris wheel or horse seat is visually incorrect.
        groundShadow.setEnabled(grounded);
        if(grounded){
          groundShadow.position.y=floor+.014-at.y;
          const air=Math.max(0,Math.min(.35,lift+leap.height*.32));
          const k=Math.max(.55,1-air*2.1);
          groundShadow.scaling.x=k;groundShadow.scaling.z=k;
          const gm=groundShadow.material as StandardMaterial|null;
          if(gm)gm.alpha=Math.max(.14,.55-air*1.9);
        }
      }
      if(pose!=='land')motion='idle';
      requestedMotion=motion;
      if(!actionGroup&&!procAction&&(motion!==previousMotion||!active))changeMotion(motion);
      previousMotion=motion;
      motionDrive.speed=speedNow;motionDrive.turn=turnNow;
      const action:MotionAction|undefined=strike>0?{kind:'attack',progress:1-strike/Math.max(strikeDuration,.001)}:
        heroAction?{kind:heroAction.kind,progress:heroAction.t/heroAction.duration}:
        guarding&&pose==='land'?{kind:'defend',progress:.5}:undefined;
      const frame=secondary.update(dt,{mode:pose,speed,turn,air:gait.air,seat:seatedMotion.seat,
        phase:gait.phase,action});
      for(const item of attachments)item.animate(time,motion!=='idle'||(pose==='ride'&&paceNow>.8),
        heroAction?{kind:heroAction.kind,t:heroAction.t}:undefined,frame);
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

