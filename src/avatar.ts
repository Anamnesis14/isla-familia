import { AbstractMesh, AnimationGroup, Scene, SceneLoader, MeshBuilder, StandardMaterial, Color3, TransformNode } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

type Motion = 'idle' | 'walk' | 'run';
type AvatarChoice = 'explorer' | 'skater' | 'skater-female';

const STORAGE = 'isla-familia:character-v1';
const CHARACTERS: Record<AvatarChoice, { label: string; file: string }> = {
  explorer: { label: 'Island Explorer', file: 'avatar-explorer.glb' },
  skater: { label: 'City Skater', file: 'avatar-skater.glb' },
  'skater-female': { label: 'City Skater (Female)', file: 'avatar-skater-female.glb' }
};

type Model = {
  root: AbstractMesh;
  groups: AnimationGroup[];
  actions: Record<Motion, AnimationGroup>;
};

/**
 * Three original Kenney CC0 characters, each with skeletal idle/walk/run clips.
 * Only the selected GLB is downloaded. Never changes the movement collider.
 */
export function createAnimatedAvatar(scene: Scene, player: AbstractMesh): {
  update: (motion: Motion, dt: number) => void
} {
  const fallbackMeshes = player.getChildMeshes().slice();
  let model: Model | null = null;
  let currentMotion: Motion = 'idle';
  let active: AnimationGroup | null = null;
  let fadingFrom: AnimationGroup | null = null;
  let fadeProgress = 1;
  let loadId = 0;
  let choice: AvatarChoice = 'explorer';
  let previousMotion: Motion = 'idle';
  let requestedMotion: Motion = 'idle';
  let lastLoadFailure = false;
  try {
    const stored = localStorage.getItem(STORAGE);
    if (stored && Object.prototype.hasOwnProperty.call(CHARACTERS, stored))
      choice = stored as AvatarChoice;
  } catch { /* browser storage may be unavailable */ }

  const panel = document.querySelector<HTMLElement>('#isla-settings-panel');
  const selector = document.createElement('select');
  selector.id = 'avatar-choice';
  for (const key of Object.keys(CHARACTERS) as AvatarChoice[]) {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = CHARACTERS[key].label;
    selector.appendChild(option);
  }
  selector.value = choice;
  const status = document.createElement('div');
  status.className = 'avatar-load-status';
  status.setAttribute('aria-live', 'polite');
  status.textContent = 'Loading character…';
  if (panel) {
    const label = document.createElement('label');
    label.htmlFor = selector.id;
    label.textContent = 'Character';
    const before = panel.querySelector('p');
    panel.insertBefore(label, before);
    panel.insertBefore(selector, before);
    panel.insertBefore(status, before);
  }

  function stopAnimations(value: Model | null) {
    if (!value) return;
    value.groups.forEach(group => {
      group.stop();
      group.dispose();
    });
    value.root.dispose(false, true);
  }

  function changeMotion(next: Motion) {
    if (!model || (next === currentMotion && active)) return;
    const target = model.actions[next];
    if (!target) return;
    if (fadingFrom && fadingFrom !== active && fadingFrom !== target) fadingFrom.stop();
    if (active && active !== target) {
      fadingFrom = active;
      fadingFrom.setWeightForAllAnimatables(1);
    } else {
      fadingFrom = null;
    }
    if (!target.isStarted) target.start(true, next === 'run' ? 1.1 : 1);
    else target.speedRatio = next === 'run' ? 1.1 : 1;
    target.setWeightForAllAnimatables(fadingFrom ? 0 : 1);
    active = target;
    currentMotion = next;
    fadeProgress = fadingFrom ? 0 : 1;
  }

  async function load(selected: AvatarChoice) {
    const ticket = ++loadId;
    selector.disabled = true;
    status.textContent = 'Loading ' + CHARACTERS[selected].label + '…';
    try {
      const result = await SceneLoader.ImportMeshAsync(
        '', '/models/', CHARACTERS[selected].file, scene
      );
      const root = result.meshes[0];
      const groups = result.animationGroups;
      const idle = groups.find(g => g.name.toLowerCase() === 'idle');
      const walk = groups.find(g => g.name.toLowerCase() === 'walk');
      const run = groups.find(g => g.name.toLowerCase() === 'run');
      if (!root || !idle || !walk || !run) {
        groups.forEach(g => g.dispose());
        root?.dispose(false, true);
        throw new Error('Model lacks idle/walk/run animation groups');
      }
      if (ticket !== loadId) {
        groups.forEach(g => g.dispose());
        root.dispose(false, true);
        return;
      }
      groups.forEach(g => g.stop());
      const bounds = root.getHierarchyBoundingVectors();
      const height = Math.max(.05, bounds.max.y - bounds.min.y);
      const factor = 2.15 / height;
      root.scaling.scaleInPlace(factor);
      root.position.y = -1.07 - bounds.min.y * factor;
      root.parent = player;
      // Preserve avatar identity and animation while avoiding accidental interaction hits.
      root.getChildMeshes().forEach(mesh => { mesh.isPickable = false; mesh.checkCollisions = false; });

      stopAnimations(model);
      model = { root, groups, actions: { idle, walk, run } };
      active = null;
      fadingFrom = null;
      fadeProgress = 1;
      currentMotion = 'idle';
      changeMotion(requestedMotion);
      fallbackMeshes.forEach(mesh => mesh.setEnabled(false));
      choice = selected;
      try { localStorage.setItem(STORAGE, choice); } catch { /* no persistence */ }
      status.textContent = 'Character ready · Animated';
      lastLoadFailure = false;
    } catch (error) {
      console.warn('Animated character unavailable; keeping current avatar', error);
      selector.value = choice;
      status.textContent = 'Character download failed · Try again';
      lastLoadFailure = true;
      if (!model) fallbackMeshes.forEach(mesh => mesh.setEnabled(true));
    } finally {
      if (ticket === loadId) selector.disabled = false;
    }
  }

  selector.addEventListener('change', () => {
    const value = selector.value as AvatarChoice;
    if (Object.prototype.hasOwnProperty.call(CHARACTERS, value)) void load(value);
  });
  // Original rounded island mascot, with articulated limbs and a backpack.
  const mascot = new TransformNode('island mascot',scene);
  mascot.parent=player;
  const palette=(name:string,hex:string)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);m.specularColor=new Color3(.12,.12,.12);return m;};
  const skin=palette('mascot peach','#f6c49e'),hair=palette('mascot hair','#49312b'),shirt=palette('mascot teal','#58b9ae'),pants=palette('mascot shorts','#52698c'),shoe=palette('mascot sneakers','#fff0d9'),eye=palette('mascot eyes','#302d42'),white=palette('mascot eye glint','#ffffff'),pink=palette('mascot blush','#ee9b92'),bag=palette('mascot backpack','#d99a52');
  const ball=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,mat:StandardMaterial,parent:TransformNode=mascot)=>{
    const m=MeshBuilder.CreateSphere(name,{diameter:1,segments:20},scene);m.parent=parent;m.position.set(x,y,z);m.scaling.set(w,h,d);m.material=mat;m.isPickable=false;return m;
  };
  ball('rounded head',0,.62,0,1.02,.94,.91,skin);
  ball('hair cap',0,.94,-.07,1.05,.55,.96,hair);
  for(let i=0;i<5;i++)ball('soft fringe',-.36+i*.18,.83,.34,.25,.36,.24,hair).rotation.z=.24;
  for(const side of [-1,1]){
    ball('ear',side*.49,.59,0,.18,.25,.19,skin);
    ball('expressive eye',side*.20,.64,.421,.17,.23,.085,eye);
    ball('eye highlight',side*.20-.035,.70,.464,.052,.065,.025,white);
    ball('rosy cheek',side*.31,.48,.39,.17,.075,.045,pink);
  }
  ball('nose',0,.53,.455,.105,.10,.10,skin);
  ball('smile',0,.41,.425,.13,.045,.035,hair);
  ball('rounded hoodie',0,-.13,0,.75,.65,.53,shirt);
  ball('hood',0,.15,-.19,.58,.26,.37,shirt);
  ball('backpack',0,-.08,-.34,.55,.57,.33,bag);
  const limbs:TransformNode[]=[];
  for(const side of [-1,1]){
    const arm=new TransformNode('shoulder',scene);arm.parent=mascot;arm.position.set(side*.38,.05,0);
    ball('sleeve',side*.055,-.12,0,.25,.34,.26,shirt,arm);
    ball('hand',side*.07,-.33,0,.20,.25,.20,skin,arm);limbs.push(arm);
    const leg=new TransformNode('hip',scene);leg.parent=mascot;leg.position.set(side*.19,-.37,0);
    ball('shorts',0,-.14,0,.31,.36,.32,pants,leg);
    ball('ankle',0,-.36,0,.19,.23,.20,skin,leg);
    ball('sneaker',0,-.56,.07,.31,.22,.45,shoe,leg);limbs.push(leg);
  }
  fallbackMeshes.forEach(m=>m.setEnabled(false));
  selector.style.display='none';
  status.textContent='Island mascot · Original character';
  let stride=0;


  return {
    update(motion: Motion, dt: number) {
      stride += dt * (motion === 'run' ? 12 : motion === 'walk' ? 7 : 2);
      const swing = motion === 'idle' ? .035 : motion === 'run' ? .65 : .38;
      limbs.forEach((limb,i)=>limb.rotation.x=Math.sin(stride+(i===0||i===3?0:Math.PI))*swing);
      mascot.position.y=Math.abs(Math.sin(stride))*(motion==='idle'?.012:.045);
      requestedMotion = motion;
      // Avoid needless animation state changes when walking or running steadily.
      if (motion !== previousMotion || !active) changeMotion(motion);
      previousMotion = motion;
      if (lastLoadFailure && model) lastLoadFailure = false;
      if (fadingFrom && active && fadeProgress < 1) {
        fadeProgress = Math.min(1, fadeProgress + dt / .16);
        const eased = fadeProgress * fadeProgress * (3 - 2 * fadeProgress);
        active.setWeightForAllAnimatables(eased);
        fadingFrom.setWeightForAllAnimatables(1 - eased);
        if (fadeProgress >= 1) {
          fadingFrom.stop();
          fadingFrom = null;
        }
      }
    }
  };
}
