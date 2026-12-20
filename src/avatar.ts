import { AbstractMesh, AnimationGroup, Scene, SceneLoader } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import './avatar.css';

type Motion = 'idle' | 'walk' | 'run';
type AvatarChoice =
  'isla-chibi' | 'explorer' | 'farmer' | 'hoodie' |
  'female-adventurer' | 'female-casual' | 'skater' | 'skater-female';
type Model = { root: AbstractMesh; groups: AnimationGroup[]; actions: Record<Motion, AnimationGroup> };
const STORAGE = 'isla-familia:character-v4';
const CHARACTERS: Record<AvatarChoice, { label: string; file: string; base?: string }> = {
  'isla-chibi': {label:'Isla Familia Chibi · Animated',file:'avatar-skater.glb'},
  explorer: {label:'Island Explorer',file:'Adventurer.glb',base:'https://luanducate.github.io/Ducz.CharacterCreator/models/Male/'},
  farmer: {label:'Village Farmer',file:'Farmer.glb',base:'https://luanducate.github.io/Ducz.CharacterCreator/models/Male/'},
  hoodie: {label:'Casual Hoodie',file:'Casual_Hoodie.glb',base:'https://luanducate.github.io/Ducz.CharacterCreator/models/Male/'},
  'female-adventurer': {label:'Island Adventurer',file:'Adventurer.glb',base:'https://luanducate.github.io/Ducz.CharacterCreator/models/Female/'},
  'female-casual': {label:'Village Casual',file:'Casual.glb',base:'https://luanducate.github.io/Ducz.CharacterCreator/models/Female/'},
  skater: {label:'City Skater',file:'avatar-skater.glb'},
  'skater-female': {label:'City Skater (Female)',file:'avatar-skater-female.glb'}
};

/** One real skinned GLB, not 30 primitive placeholder spheres.
 * KayKit Adventurers model is CC0 and trimmed to the three used clips.
 * Do not reveal the world until the selected model has finished loading.
 */
export function createAnimatedAvatar(scene:Scene,player:AbstractMesh):{
  update:(motion:Motion,dt:number)=>void
}{
  let choice:AvatarChoice='isla-chibi';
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
  let model:Model|null=null;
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
  async function load(selected:AvatarChoice,retry=true){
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
      root.parent=player;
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
    update(motion:Motion,dt:number){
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
