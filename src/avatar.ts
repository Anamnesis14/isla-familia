import { AbstractMesh, AnimationGroup, Scene, SceneLoader, TransformNode, Quaternion } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import './avatar.css';

export type TravelPose='land'|'swim'|'dive'|'ride';
type Motion = 'idle' | 'walk' | 'run';
type AvatarChoice =
  'isla-chibi' | 'explorer' | 'farmer' | 'hoodie' |
  'female-adventurer' | 'female-casual' | 'skater' | 'skater-female';
type Model = { root: AbstractMesh; groups: AnimationGroup[]; actions: Record<Motion, AnimationGroup> };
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
  update:(motion:Motion,dt:number)=>void; setPose:(next:TravelPose,strike:number)=>void;
  setCharacter:(key:string)=>void; getCharacter:()=>AvatarChoice; ready:()=>Promise<void>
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
    const label=document.createElement('label');
    label.htmlFor=selector.id;label.textContent='Character';
    const before=panel.querySelector('p');
    panel.insertBefore(label,before);
    panel.insertBefore(selector,before);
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
  let pose:TravelPose='land',time=0,strike=0;
  let limbs:{node:TransformNode,side:number,leg:boolean}[]=[];
  // Apply strokes after the rig evaluates its base clip. Restore before the
  // next animation tick so the additive rotation never accumulates.
  const rest=new Map<TransformNode,Quaternion>();
  scene.onBeforeAnimationsObservable.add(()=>{
    for(const [node,q] of rest)node.rotationQuaternion?.copyFrom(q);
    rest.clear();
  });
  scene.onAfterAnimationsObservable.add(()=>{
    if(pose==='land'&&strike===0)return;
    const seated=pose==='ride';
    for(const {node,side,leg} of limbs){
      if(strike>0&&(leg||side===-1))continue;
      const q=node.rotationQuaternion;if(!q)continue;
      rest.set(node,q.clone());
      const cycle=time*5+(side<0?Math.PI:0);
      const bend=strike>0?-1.77*Math.sin(strike*Math.PI*2):leg?(seated?-1.14:.32*Math.sin(cycle*2)):(seated?-.46:.92*Math.sin(cycle));
      q.multiplyInPlace(Quaternion.RotationYawPitchRoll(0,bend,leg?0:side*(seated?.06:.59+.41*Math.cos(cycle))));
    }
  });
  let model:Model|null=null;
  let latestLoad:Promise<void>=Promise.resolve();
  let currentMotion:Motion='idle',requestedMotion:Motion='idle',previousMotion:Motion='idle';
  let active:AnimationGroup|null=null, fadingFrom:AnimationGroup|null=null;
  let fadeProgress=1,loadId=0;
  let lastLoadFailure=false;

  function dispose(value:Model|null){
    if(!value)return;
    for(const group of value.groups){group.stop();group.dispose();}
    value.root.dispose(false,true);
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
        throw Error('The character model lacks idle, walk or run animation');
      }
      if(ticket!==loadId){
        groups.forEach(g=>g.dispose());root.dispose(false,true);
        return;
      }
      groups.forEach(g=>g.stop());
      const bounds=root.getHierarchyBoundingVectors();
      const height=Math.max(.05,bounds.max.y-bounds.min.y);
      const factor=2.15/height;
      root.scaling.scaleInPlace(factor);
      // The walking surface sits about 0.11 m above the terrain origin.
      root.position.y=-1.01-bounds.min.y*factor;
      root.parent=pivot;
      limbs=result.transformNodes.filter(n=>/^(upper(arm|leg)\.[lr]|(Left|Right)(Arm|UpLeg))$/i.test(n.name))
        .map(node=>({node,side:/left|\.l$/i.test(node.name)?-1:1,leg:/leg/i.test(node.name)}));
      root.getChildMeshes().forEach(mesh=>{
        mesh.isPickable = false;
        mesh.checkCollisions = false;
      });
      dispose(model);
      model={root,groups,actions:{idle,walk,run}};
      active=null;fadingFrom=null;fadeProgress=1;currentMotion='idle';
      changeMotion(requestedMotion);
      choice=selected;selector.value=choice;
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
    getCharacter:()=>choice,
    ready:()=>latestLoad,
    setPose(next,hit){pose=next;strike=hit},
    update(motion:Motion,dt:number){
      time+=dt;
      const swimming=pose==='swim'||pose==='dive';
      const target=swimming?(pose==='dive'?1.59:1.09)+.059*Math.sin(time*4):0;
      pivot.rotation.x+=(target-pivot.rotation.x)*(1-Math.exp(-12*dt));
      pivot.position.y=swimming?.08*Math.sin(time*4):pose==='ride'?-.42:0;
      if(pose!=='land')motion='idle';
      requestedMotion=motion;
      if(motion!==previousMotion || !active)changeMotion(motion);
      previousMotion=motion;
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
