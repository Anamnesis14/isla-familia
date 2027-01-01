import { TransformNode, Vector3, Ray, MeshBuilder, StandardMaterial, Color3, type Mesh, type Scene } from '@babylonjs/core';
import { Craft } from './village-craft';
import { PET_WINS_KEY, WILDS, type WildDef } from './pet-catalog';
import { startDuel, type DuelState } from './pet-duel';
import { pulse, type FieldAction, type HeroProfile, type HeroAction } from './field-combat';
import { createRealtimeCombat, HERO_CONTACT, COMBAT_LEASH } from './realtime-combat';
import { walkingSurface } from './footsteps';
import './pet-battle.css';

type Offer = (title: string, caption: string, perform: () => void, priority?: number) => void;
type Skills = ReturnType<typeof import('./field-skills').fieldSkills>;

function buildWildModel(scene: Scene, wild: WildDef) {
  const root = new TransformNode('Wild animal ' + wild.name, scene);
  const { color, accent } = wild;
  const ink = '#241f2b';
  const c = new Craft();
  const legs:{pivot:TransformNode;phase:number}[]=[];
  const wings:{pivot:TransformNode;side:number}[]=[];
  function leg(x:number,hip:number,z:number,width:number,height:number,phase:number){
    const pivot=new TransformNode(wild.name+' leg joint',scene);pivot.parent=root;pivot.position.set(x,hip,z);
    const part=new Craft();part.block(color,0,-height*.42,0,width,height*.84,width*1.08);
    part.block(wild.shape==='boar'?ink:accent,0,-height*.86,width*.12,width*1.08,height*.22,width*1.25);
    part.finish(pivot,wild.name+' articulated paw',true);legs.push({pivot,phase});
  }
  if (wild.shape === 'rat') {
    c.oval(color, 0, 0.3, 0, 0.42, 0.34, 0.62);
    c.oval(color, 0, 0.34, 0.34, 0.34, 0.3, 0.36);
    c.oval(accent, 0.14, 0.54, 0.28, 0.22, 0.24, 0.1);
    c.oval(accent, -0.14, 0.54, 0.28, 0.22, 0.24, 0.1);
    c.oval(ink, 0.09, 0.4, 0.48, 0.07, 0.09, 0.06);
    c.oval(ink, -0.09, 0.4, 0.48, 0.07, 0.09, 0.06);
    c.oval(accent, 0, 0.28, 0.54, 0.12, 0.1, 0.08);
    c.pole(accent, { x: 0, y: 0.26, z: -0.3 }, { x: 0.28, y: 0.3, z: -0.92 }, 0.06);
    for(const side of [-1,1])for(const end of [-1,1])
      leg(side*.15,.23,end*.20,.115,.23,side===end?0:Math.PI);
  } else if (wild.shape === 'crow') {
    c.oval(color, 0, 0.56, 0, 0.52, 0.46, 0.86);
    c.oval(color, 0, 0.9, 0.36, 0.36, 0.34, 0.38);
    c.oval(accent, 0, 0.86, 0.6, 0.14, 0.12, 0.28);
    c.oval(accent, 0.12, 0.97, 0.5, 0.07, 0.08, 0.06);
    c.oval(accent, -0.12, 0.97, 0.5, 0.07, 0.08, 0.06);
    c.block(color, 0, 0.54, -0.56, 0.3, 0.1, 0.5, 0, -0.3, 0);
    for (const side of [-1, 1]) {
      const pivot=new TransformNode(wild.name+' wing joint',scene);pivot.parent=root;pivot.position.set(side*.18,.58,-.06);
      const wing=new Craft();wing.block(color,side*.19,0,0,.46,.08,.5);
      wing.finish(pivot,wild.name+' wing',true);wings.push({pivot,side});
      c.oval(accent, side * 0.12, 0.08, 0.04, 0.06, 0.2, 0.06);
    }
  } else if (wild.shape === 'snake') {
    c.oval(color, 0, 0.18, 0, 0.82, 0.3, 0.82);
    c.oval(color, 0, 0.36, 0, 0.58, 0.26, 0.58);
    c.oval(color, 0, 0.52, 0.2, 0.42, 0.28, 0.46);
    c.oval(color, 0, 0.7, 0.36, 0.34, 0.3, 0.44);
    c.oval(accent, 0.13, 0.74, 0.52, 0.09, 0.11, 0.07);
    c.oval(accent, -0.13, 0.74, 0.52, 0.09, 0.11, 0.07);
    c.oval('#e65651', 0, 0.64, 0.62, 0.05, 0.04, 0.18);
    c.oval(accent, 0, 0.42, 0.02, 0.3, 0.14, 0.3);
    c.oval(accent, 0, 0.56, 0.22, 0.2, 0.1, 0.22);
  } else {
    // Wild boar.
    c.oval(color, 0, 0.62, 0, 1.0, 0.78, 1.3);
    c.oval(color, 0, 0.64, 0.62, 0.66, 0.58, 0.6);
    c.oval(accent, 0, 0.58, 0.9, 0.4, 0.28, 0.28);
    c.oval(ink, 0.18, 0.72, 0.84, 0.08, 0.1, 0.06);
    c.oval(ink, -0.18, 0.72, 0.84, 0.08, 0.1, 0.06);
    for (const side of [-1, 1]) {
      c.round(accent, side * 0.18, 0.52, 0.94, 0.1, 0.32, 0.1);
      c.oval(color, side * 0.32, 0.86, 0.54, 0.2, 0.26, 0.14, 0, side * 0.3);
      for(const end of [-1,1])leg(side*.30,.49,end*.38,.24,.49,side===end?0:Math.PI);
    }
    c.pole(color, { x: 0, y: 0.7, z: -0.62 }, { x: 0.1, y: 0.84, z: -0.92 }, 0.08);
  }
  c.finish(root, wild.name + ' body');
  let stride=0,amplitude=0,flight=0;
  return {root,animate(dt:number,travel:number){
    // Distance-driven diagonal foot cycle: no leg cycling while stationary.
    stride+=travel*(wild.shape==='rat'?10:6.5);
    const speed=travel/Math.max(dt,.001);
    amplitude+=(Math.min(.46,speed*.26)-amplitude)*(1-Math.exp(-12*dt));
    for(const leg of legs)leg.pivot.rotation.x=Math.sin(stride+leg.phase)*amplitude;
    flight+=dt*8;
    for(const wing of wings)wing.pivot.rotation.z=wing.side*(.17+Math.sin(flight)*.63);
  }};
}

type BattleHooks = {
  hero:()=>HeroProfile; canFight:()=>boolean; action:(name:HeroAction)=>boolean;
  damage:(amount:number)=>void; reset:()=>void; walkable:(x:number,z:number)=>boolean;
};
export function createPetBattle(scene: Scene, player: Mesh, skills: Skills, hooks: BattleHooks, onWin?: (wild: WildDef) => void) {
  let wins=0;
  try{wins=Number(localStorage.getItem(PET_WINS_KEY))||0;}catch{}
  const wilds=WILDS.map((def,i)=>{
    const model=buildWildModel(scene,def),root=model.root;
    root.position.set(def.x,.12,def.z);root.setEnabled(false);
    return {def,root,animate:model.animate,x:def.x,z:def.z,r:def.r,phase:i*1.37,dead:false,respawn:0};
  });
  const line=new Ray(Vector3.Zero(),Vector3.Forward(),1);
  function clearBetween(x:number,y:number,z:number,tx:number,tz:number,margin=0){
    line.origin.set(x,y,z);line.direction.set(tx-x,0,tz-z);line.length=line.direction.length()+margin;
    if(line.length<.01)return true;
    line.direction.normalize();
    return !scene.pickWithRay(line,m=>m!==player&&m.checkCollisions&&m.isEnabled(),true)?.hit;
  }
  const clearTo=(x:number,z:number)=>clearBetween(player.position.x,player.position.y-.38,player.position.z,x,z);
  const bolt=new TransformNode('Field spell projectile',scene);
  const spell=new Craft();spell.oval('#d8c4ff',0,0,0,.20,.20,.34);spell.oval('#fff4af',0,0,.12,.10,.10,.13);
  spell.finish(bolt,'Spell mote',true);bolt.setEnabled(false);
  const arrow=new TransformNode('Field arrow projectile',scene);
  const shaft=new Craft();shaft.pole('#e8c18d',{x:0,y:0,z:-.29},{x:0,y:0,z:.25},.027);shaft.oval('#b4e7ff',0,0,.25,.08,.08,.15);
  shaft.finish(arrow,'Arrow flight',true);arrow.setEnabled(false);
  // One reused ground indicator warns of an incoming close-range attack.
  const warning=MeshBuilder.CreateTorus('Enemy attack warning',{diameter:2,thickness:.085,tessellation:32},scene);
  const warningMat=new StandardMaterial('Enemy warning amber',scene);
  warningMat.emissiveColor=Color3.FromHexString('#ffb64a');warningMat.diffuseColor=Color3.FromHexString('#ff9f39');warningMat.alpha=.82;
  warning.material=warningMat;warning.isPickable=false;warning.checkCollisions=false;warning.setEnabled(false);
  const toast=document.createElement('output');toast.className='isla-toast';toast.hidden=true;document.body.append(toast);
  let toastTimer=0;
  function notify(message:string){
    toast.textContent=message;toast.hidden=false;clearTimeout(toastTimer);
    toastTimer=window.setTimeout(()=>{toast.hidden=true;},2800);
  }

  // Deliberately non-modal: touch joystick, drag orbit and walking stay live.
  const panel=document.createElement('section');panel.className='isla-duel';panel.hidden=true;
  panel.setAttribute('aria-label','Field combat');
  panel.innerHTML=`
    <div class="isla-duel-board">
      <div class="isla-duel-side"><strong data-hero-name>You</strong><div class="isla-duel-hp hero"><i data-hero-hp></i></div><span data-hero-hp-text></span></div>
      <div class="isla-duel-side foe"><strong data-foe-name></strong><div class="isla-duel-hp"><i data-foe-hp></i></div><span data-foe-hp-text></span></div>
      <div class="isla-duel-side"><strong data-pet-name></strong><div class="isla-duel-hp pet"><i data-pet-hp></i></div><span data-pet-hp-text></span></div>
      <p class="isla-duel-tip" data-tip></p>
    </div>
    <div class="isla-duel-log" aria-live="polite" data-log></div>
    <div class="isla-duel-actions">
      <button type="button" data-act="hero">Attack</button>
      <button type="button" data-act="guard">Guard</button>
      <button type="button" data-act="strike">Companion strike</button>
      <button type="button" data-act="ability"></button>
      <button type="button" data-act="run">Retreat</button>
    </div>
    <div class="isla-duel-result" hidden data-result-box><p data-result></p><button type="button" class="isla-duel-close" data-close>Close</button></div>`;
  document.body.append(panel);
  const q=<T extends HTMLElement>(selector:string)=>panel.querySelector<T>(selector)!;
  const foeName=q('[data-foe-name]'),foeHp=q('[data-foe-hp]'),foeHpText=q('[data-foe-hp-text]'),
    heroHp=q('[data-hero-hp]'),heroHpText=q('[data-hero-hp-text]'),
    petName=q('[data-pet-name]'),petHp=q('[data-pet-hp]'),petHpText=q('[data-pet-hp-text]'),
    tip=q('[data-tip]'),log=q('[data-log]'),actions=q('.isla-duel-actions'),
    hero=q<HTMLButtonElement>('[data-act="hero"]'),guard=q<HTMLButtonElement>('[data-act="guard"]'),
    strike=q<HTMLButtonElement>('[data-act="strike"]'),ability=q<HTMLButtonElement>('[data-act="ability"]'),
    run=q<HTMLButtonElement>('[data-act="run"]'),result=q('[data-result]'),resultBox=q('[data-result-box]'),
    close=q<HTMLButtonElement>('[data-close]');
  const put=(node:HTMLElement,value:string)=>{if(node.textContent!==value)node.textContent=value;};
  let duel:DuelState|null=null;
  let combat:ReturnType<typeof createRealtimeCombat>|null=null;
  let active:(typeof wilds)[number]|null=null;
  let original:Vector3|null=null;
  let petId='',settled=false,renderClock=0,hitAge=10,swingAge=10;
  let reward:{gained:number;leveledTo:number|null}|null=null,shotStart:Vector3|null=null;
  function render(){
    if(!duel||!combat)return;
    const d=duel,c=combat;
    put(foeName,d.foe.name);put(petName,d.pet.name);
    if(d.hero){heroHp.style.width=d.hero.hp/d.hero.maxHp*100+'%';put(heroHpText,'HP '+d.hero.hp+' / '+d.hero.maxHp);put(hero,d.hero.label);}
    foeHp.style.width=d.foe.hp/d.foe.maxHp*100+'%';petHp.style.width=d.pet.hp/d.pet.maxHp*100+'%';
    put(foeHpText,'HP '+d.foe.hp+' / '+d.foe.maxHp);put(petHpText,'HP '+d.pet.hp+' / '+d.pet.maxHp);
    panel.dataset.warning=c.enemyWindup??'';
    const message=c.enemyWindup?'Incoming attack! Move away or guard.':c.guarding?'Guard active':d.stun>0?'Enemy stunned':d.over?'':'Move freely · attacks need range';
    put(tip,message);
    put(log,d.log.slice(-1).join(''));
    put(guard,c.guardCooldown>0?'Guard ('+Math.ceil(c.guardCooldown)+'s)':'Guard');
    put(ability,d.pet.abilityName+(d.cooldown>0?' ('+Math.ceil(d.cooldown)+'s)':''));
    hero.disabled=!c.canRequest('hero');guard.disabled=!c.canRequest('guard');
    strike.disabled=!c.canRequest('strike');ability.disabled=!c.canRequest('ability');run.disabled=!c.canRequest('run');
    actions.hidden=!!d.over;resultBox.hidden=!d.over;
    if(d.over){
      let copy=d.over==='win'?'Victory! You and '+d.pet.name+' drove '+d.foe.name+' away.':d.over==='fled'?'You and your companion stepped away safely.':'You are exhausted. Rest before another battle.';
      if(d.over==='win'&&reward){copy+=' +'+reward.gained+' XP.';if(reward.leveledTo)copy+=' Level up! '+d.pet.name+' reached level '+reward.leveledTo+'.';}
      put(result,copy);
    }
  }
  function open(def:WildDef){
    const pet=skills.pet;
    if(!pet){notify('Choose one Amikin partner from the Amikin menu first.');return;}
    const profile=hooks.hero();
    if(!panel.hidden||!hooks.canFight())return;
    if(profile.hp<=0){notify('Rest or eat before another battle.');return;}
    active=wilds.find(w=>w.def===def&&!w.dead)??null;
    if(!active)return;
    const dx=active.root.position.x-player.position.x,dz=active.root.position.z-player.position.z;
    if(Math.hypot(dx,dz)>2.8||!clearTo(active.root.position.x,active.root.position.z)){notify('Move closer to the animal.');active=null;return;}
    original=active.root.position.clone();player.rotation.y=Math.atan2(dx,dz);
    settled=false;reward=null;shotStart=null;hitAge=swingAge=10;renderClock=0;petId=pet.id;
    hooks.reset();skills.beginEncounter(active.root.position);
    duel=startDuel(pet, def, (Date.now() % 100000) + 1, skills.growth, profile);
    combat=createRealtimeCombat(duel);
    panel.hidden=false;document.body.classList.add('isla-fighting');render();
  }
  function endVisuals(){
    warning.setEnabled(false);bolt.setEnabled(false);arrow.setEnabled(false);
    skills.endEncounter();
    if(active){active.root.scaling.setAll(1);active.root.rotation.x=0;}
  }
  function finish(){
    if(!duel?.over||settled)return;
    settled=true;endVisuals();
    if(duel.over==='win'&&active){
      wins++;try{localStorage.setItem(PET_WINS_KEY,String(wins));}catch{}
      const gain=skills.gainWin(active.def);
      reward=gain?{gained:gain.gained,leveledTo:gain.levelAfter>gain.levelBefore?gain.levelAfter:null}:null;
      if(reward?.leveledTo)skills.celebrate(reward.leveledTo);
      active.dead=true;active.respawn=45;active.root.setEnabled(false);onWin?.(active.def);
    }
    render();
  }
  function act(kind:FieldAction){
    if(!duel||!combat||!active||!combat.canRequest(kind))return;
    if(kind==='run'){combat.request(kind);finish();return;}
    if(kind==='hero'||kind==='guard'){
      if(!hooks.action(kind==='guard'?'defend':duel.hero!.action))return;
      if(kind==='hero'){
        player.rotation.y=Math.atan2(active.root.position.x-player.position.x,active.root.position.z-player.position.z);
        shotStart=player.position.clone();shotStart.y+=.35;
      }
      if(kind==='guard')skills.combatMove('guard');
    }else{
      const defensive=kind==='ability'&&['guard','heal'].includes(duel.pet.abilityEffect);
      skills.combatMove(defensive?'guard':kind);
    }
    combat.request(kind);render();
  }
  hero.onclick=()=>act('hero');guard.onclick=()=>act('guard');strike.onclick=()=>act('strike');
  ability.onclick=()=>act('ability');run.onclick=()=>act('run');
  function cleanup(){
    endVisuals();panel.hidden=true;document.body.classList.remove('isla-fighting');
    duel=null;combat=null;active=null;original=null;shotStart=null;
  }
  close.onclick=cleanup;
  // Desktop QA/accessibility without replacing the mobile controls.
  window.addEventListener('keydown',e=>{
    if(panel.hidden||e.repeat||e.target instanceof HTMLElement&&e.target.matches('input,textarea,[contenteditable]'))return;
    if(e.code==='Escape'){e.preventDefault();if(duel?.over)cleanup();else act('run');}
  });
  function chase(w:NonNullable<typeof active>,dt:number){
    const p=w.root.position,dx=player.position.x-p.x,dz=player.position.z-p.z,d=Math.hypot(dx,dz);
    if(d<=1.50||combat?.enemyWindup||duel?.stun)return;
    // Short terrain/collision-tested steps. A blocked direct route can sidestep,
    // but neither path may cross a fence or exceed the encounter leash.
    const heading=Math.atan2(dx,dz),step=Math.min(d-1.5,1.72*dt);
    for(const offset of [0,.65,-.65]){
      const x=p.x+Math.sin(heading+offset)*step,z=p.z+Math.cos(heading+offset)*step;
      if(!original||Math.hypot(x-original.x,z-original.z)>COMBAT_LEASH||!hooks.walkable(x,z))continue;
      if(!clearBetween(p.x,walkingSurface(p.x,p.z,.12)+.53,p.z,x,z,.42))continue;
      p.x=x;p.z=z;break;
    }
  }
  function updateActive(w:NonNullable<typeof active>,dt:number,allowed:boolean){
    if(!duel||!combat||!original||duel.over)return;
    const p=w.root.position,heroPos=player.position;
    if(!allowed||skills.pet?.id!==petId||Math.hypot(heroPos.x-original.x,heroPos.z-original.z)>COMBAT_LEASH+2){
      combat.request('run');finish();return;
    }
    const priorX=p.x,priorZ=p.z;chase(w,dt);
    w.animate(dt,Math.hypot(p.x-priorX,p.z-priorZ));
    const ground=walkingSurface(p.x,p.z,.12);
    p.y=ground+(w.def.shape==='crow'?.52:0);
    const petPos=skills.combatPosition;
    const heroDistance=Math.hypot(heroPos.x-p.x,heroPos.z-p.z);
    const petDistance=petPos?Math.hypot(petPos.x-p.x,petPos.z-p.z):Infinity;
    const heroClear=clearTo(p.x,p.z);
    const petClear=!!petPos&&clearBetween(petPos.x,ground+.48,petPos.z,p.x,p.z);
    const hp=duel.hero?.hp??0,foeBefore=duel.foe.hp;
    const events=combat.update(dt,{heroDistance,petDistance,heroClear,petClear});
    if(duel.hero&&hp>duel.hero.hp)hooks.damage(hp-duel.hero.hp);
    if(duel.foe.hp<foeBefore)hitAge=0;
    for(const e of events){
      if(e.kind==='enemy-hit'||e.kind==='enemy-block'||e.kind==='enemy-miss'){
        swingAge=0;if(e.kind==='enemy-hit'&&e.target==='pet')skills.combatMove('hurt');
      }
    }
    if(duel.over){finish();return;}
    hitAge+=dt;swingAge+=dt;
    const aim=combat.enemyWindup==='pet'&&petPos?petPos:heroPos;
    const heading=Math.atan2(aim.x-p.x,aim.z-p.z);
    const delta=heading-w.root.rotation.y;w.root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-12*dt));
    const hit=pulse(hitAge,.30),swing=pulse(swingAge,.34);
    w.root.rotation.x=-.15*hit+.16*swing+.09*combat.enemyProgress;
    w.root.scaling.setAll(1-.07*hit+.04*swing+.045*combat.enemyProgress);
    warning.setEnabled(!!combat.enemyWindup);
    if(combat.enemyWindup){warning.position.set(p.x,ground+.025,p.z);warning.scaling.setAll(1+.13*Math.sin(combat.enemyProgress*Math.PI*5));}
    const attack=combat.heroAction,casting=attack&&duel.hero?.action==='cast';
    const fly=!!casting&&attack!.age>=.20&&attack!.age<HERO_CONTACT&&!!shotStart;
    const isArrow=duel.hero?.label==='Shoot arrow';
    bolt.setEnabled(fly&&!isArrow);arrow.setEnabled(fly&&isArrow);
    if(fly&&shotStart&&attack){
      const projectile=isArrow?arrow:bolt,k=(attack.age-.20)/(HERO_CONTACT-.20);
      projectile.position.set(shotStart.x+(p.x-shotStart.x)*k,shotStart.y+(p.y+.42-shotStart.y)*k,shotStart.z+(p.z-shotStart.z)*k);
      projectile.rotation.y=Math.atan2(p.x-shotStart.x,p.z-shotStart.z);
    }
    renderClock+=dt;if(events.length||renderClock>.12){renderClock=0;render();}
  }
  return {
    get isOpen(){return !panel.hidden;},
    get movementLocked(){return !!combat?.movementLocked&&!duel?.over;},
    get focus(){return active&&!duel?.over?active.root.position:null;},
    update(dt:number,p:{x:number;z:number},allowed=true){
      for(const w of wilds){
        if(w.dead){w.respawn-=dt;if(w.respawn<=0){w.dead=false;w.root.setEnabled(true);}continue;}
        const near=Math.hypot(p.x-w.x,p.z-w.z)<105;
        if(w.root.isEnabled()!==near)w.root.setEnabled(near);
        if(w===active&&!panel.hidden&&!duel?.over){updateActive(w,dt,allowed&&near);continue;}
        if(!near)continue;
        w.root.scaling.setAll(1);w.root.rotation.x=0;
        w.phase+=dt*(.26+.05*Math.cos(w.phase*2));
        const u=Math.sin(w.phase),v=Math.cos(w.phase),ease=1-Math.exp(-6*dt);
        const oldX=w.root.position.x,oldZ=w.root.position.z;
        w.root.position.set(w.root.position.x+(w.x+w.r*u-w.root.position.x)*ease,
          .12+(w.def.shape==='crow'?.5+.12*Math.sin(w.phase*2):.04*Math.abs(Math.sin(w.phase*4))),
          w.root.position.z+(w.z+w.r*.62*v-w.root.position.z)*ease);
        w.root.rotation.y=Math.atan2(-v*.62,u);
        w.animate(dt,Math.hypot(w.root.position.x-oldX,w.root.position.z-oldZ));
      }
    },
    offers(offer:Offer){
      if(!panel.hidden||!hooks.canFight())return;
      for(const w of wilds){
        if(w.dead)continue;
        const d=Math.hypot(player.position.x-w.root.position.x,player.position.z-w.root.position.z);
        if(d>2.8||!clearTo(w.root.position.x,w.root.position.z))continue;
        if(skills.pet)offer('Battle',w.def.name+' · '+w.def.element,()=>open(w.def),4.6-d*.1);
        else offer('Wild animal',w.def.name,()=>notify('Choose one Amikin partner from the Amikin menu first.'),4.4-d*.1);
      }
    }
  };
}
