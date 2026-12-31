import { TransformNode, Vector3, Ray, type Mesh, type Scene } from '@babylonjs/core';
import { Craft } from './village-craft';
import { PET_WINS_KEY, WILDS, elementMultiplier, type WildDef } from './pet-catalog';
import { duelAbility, duelFlee, duelStrike, duelHeroStrike, duelHeroGuard, startDuel, type DuelState } from './pet-duel';
import { CONTACT_TIME, COUNTER_TIME, TURN_TIME, pulse, type FieldAction, type HeroProfile, type HeroAction } from './field-combat';
import './pet-battle.css';

type Offer = (title: string, caption: string, perform: () => void, priority?: number) => void;
type Skills = ReturnType<typeof import('./field-skills').fieldSkills>;

function buildWildModel(scene: Scene, wild: WildDef): TransformNode {
  const root = new TransformNode('Wild animal ' + wild.name, scene);
  const { color, accent } = wild;
  const ink = '#241f2b';
  const c = new Craft();
  if (wild.shape === 'rat') {
    c.oval(color, 0, 0.3, 0, 0.42, 0.34, 0.62);
    c.oval(color, 0, 0.34, 0.34, 0.34, 0.3, 0.36);
    c.oval(accent, 0.14, 0.54, 0.28, 0.22, 0.24, 0.1);
    c.oval(accent, -0.14, 0.54, 0.28, 0.22, 0.24, 0.1);
    c.oval(ink, 0.09, 0.4, 0.48, 0.07, 0.09, 0.06);
    c.oval(ink, -0.09, 0.4, 0.48, 0.07, 0.09, 0.06);
    c.oval(accent, 0, 0.28, 0.54, 0.12, 0.1, 0.08);
    c.pole(accent, { x: 0, y: 0.26, z: -0.3 }, { x: 0.28, y: 0.3, z: -0.92 }, 0.06);
    for (const side of [-1, 1])
      c.oval(accent, side * 0.16, 0.15, 0.2, 0.14, 0.1, 0.18);
  } else if (wild.shape === 'crow') {
    c.oval(color, 0, 0.56, 0, 0.52, 0.46, 0.86);
    c.oval(color, 0, 0.9, 0.36, 0.36, 0.34, 0.38);
    c.oval(accent, 0, 0.86, 0.6, 0.14, 0.12, 0.28);
    c.oval(accent, 0.12, 0.97, 0.5, 0.07, 0.08, 0.06);
    c.oval(accent, -0.12, 0.97, 0.5, 0.07, 0.08, 0.06);
    c.block(color, 0, 0.54, -0.56, 0.3, 0.1, 0.5, 0, -0.3, 0);
    for (const side of [-1, 1]) {
      c.block(color, side * 0.34, 0.58, -0.06, 0.46, 0.08, 0.5, 0, 0, side * 0.32);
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
      c.block(color, side * 0.3, 0.24, 0.38, 0.24, 0.48, 0.26);
      c.block(color, side * 0.3, 0.24, -0.38, 0.24, 0.48, 0.26);
      c.block(ink, side * 0.3, 0.05, 0.38, 0.26, 0.12, 0.28);
      c.block(ink, side * 0.3, 0.05, -0.38, 0.26, 0.12, 0.28);
    }
    c.pole(color, { x: 0, y: 0.7, z: -0.62 }, { x: 0.1, y: 0.84, z: -0.92 }, 0.08);
  }
  c.finish(root, wild.name + ' body');
  return root;
}

type BattleHooks = {
  hero:()=>HeroProfile; canFight:()=>boolean; action:(name:HeroAction)=>boolean;
  damage:(amount:number)=>void; reset:()=>void;
};
export function createPetBattle(scene: Scene, player: Mesh, skills: Skills, hooks: BattleHooks, onWin?: (wild: WildDef) => void) {
  let wins = 0;
  try {
    wins = Number(localStorage.getItem(PET_WINS_KEY)) || 0;
  } catch {
    /* storage is optional */
  }
  const wilds = WILDS.map((def, i) => {
    const root = buildWildModel(scene, def);
    root.position.set(def.x, 0.12, def.z);
    root.setEnabled(false);
    return { def, root, x: def.x, z: def.z, r: def.r, phase: i * 1.37, dead: false, respawn: 0 };
  });
  const line=new Ray(Vector3.Zero(),Vector3.Forward(),1);
  function clearTo(x:number,z:number){
    line.origin.set(player.position.x,player.position.y-.38,player.position.z);
    line.direction.set(x-player.position.x,0,z-player.position.z);
    line.length=line.direction.length();
    if(line.length<.01)return true;
    line.direction.normalize();
    return !scene.pickWithRay(line,m=>m!==player&&m.checkCollisions&&m.isEnabled(),true)?.hit;
  }
  // Reuse two tiny visual meshes instead of allocating particles on each turn.
  const bolt=new TransformNode('Field spell projectile',scene);
  const spell=new Craft();
  spell.oval('#d8c4ff',0,0,0,.20,.20,.34);
  spell.oval('#fff4af',0,0,.12,.10,.10,.13);
  spell.finish(bolt,'Spell mote',true);bolt.setEnabled(false);
  const arrow=new TransformNode('Field arrow projectile',scene);
  const shaft=new Craft();
  shaft.pole('#e8c18d',{x:0,y:0,z:-.29},{x:0,y:0,z:.25},.027);
  shaft.oval('#b4e7ff',0,0,.25,.08,.08,.15);
  shaft.finish(arrow,'Arrow flight',true);arrow.setEnabled(false);
  const toast = document.createElement('output');
  toast.className = 'isla-toast';
  toast.hidden = true;
  document.body.append(toast);
  let toastTimer = 0;
  function notify(text: string) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (toast.hidden = true), 2800);
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'isla-duel';
  dialog.innerHTML = `
    <div class="isla-duel-board">
      <div class="isla-duel-side">
        <small class="isla-duel-element" data-foe-element></small>
        <strong data-foe-name></strong>
        <div class="isla-duel-hp"><i data-foe-hp></i></div>
        <span data-foe-hp-text></span>
      </div>
      <div class="isla-duel-side">
        <small class="isla-duel-element">Explorer</small>
        <strong>You</strong>
        <div class="isla-duel-hp hero"><i data-hero-hp></i></div>
        <span data-hero-hp-text></span>
      </div>
      <div class="isla-duel-side">
        <small class="isla-duel-element" data-pet-element></small>
        <strong data-pet-name></strong>
        <div class="isla-duel-hp pet"><i data-pet-hp></i></div>
        <span data-pet-hp-text></span>
      </div>
    </div>
    <p class="isla-duel-tip" data-tip></p>
    <div class="isla-duel-log" aria-live="polite" data-log></div>
    <div class="isla-duel-actions">
      <button type="button" data-act="hero">Attack</button>
      <button type="button" data-act="guard">Guard</button>
      <button type="button" data-act="strike">Companion strike</button>
      <button type="button" data-act="ability"></button>
      <button type="button" data-act="run">Retreat</button>
    </div>
    <p class="isla-duel-result" hidden data-result></p>
    <button type="button" class="isla-duel-close" hidden data-close>Close</button>`;
  document.body.append(dialog);
  const q = <T extends HTMLElement>(selector: string) => dialog.querySelector<T>(selector)!;
  const foeName = q('[data-foe-name]'),
    foeElement = q('[data-foe-element]'),
    foeHp = q('[data-foe-hp]'),
    foeHpText = q('[data-foe-hp-text]'),
    heroHp = q('[data-hero-hp]'),
    heroHpText = q('[data-hero-hp-text]'),
    hero = q<HTMLButtonElement>('[data-act="hero"]'),
    guard = q<HTMLButtonElement>('[data-act="guard"]'),
    petName = q('[data-pet-name]'),
    petElement = q('[data-pet-element]'),
    petHp = q('[data-pet-hp]'),
    petHpText = q('[data-pet-hp-text]'),
    tip = q('[data-tip]'),
    log = q('[data-log]'),
    actions = q('.isla-duel-actions'),
    strike = q<HTMLButtonElement>('[data-act="strike"]'),
    ability = q<HTMLButtonElement>('[data-act="ability"]'),
    run = q<HTMLButtonElement>('[data-act="run"]'),
    result = q('[data-result]'),
    close = q<HTMLButtonElement>('[data-close]');
  const put = (node: HTMLElement, value: string) => {
    if (node.textContent !== value) node.textContent = value;
  };
  let duel: DuelState | null = null;
  let active: (typeof wilds)[number] | null = null;
  let settled = false;
  let anchor:Vector3|null=null;
  let pending:{kind:FieldAction;t:number;resolved:boolean;countered:boolean;damage:number;hit:boolean}|null=null;
  let reward: { gained: number; leveledTo: number | null } | null = null;

  function render() {
    if (!duel) return;
    const d = duel;
    put(foeName, d.foe.name);
    put(petName, d.pet.name);
    if(d.hero){
      heroHp.style.width=d.hero.hp/d.hero.maxHp*100+'%';
      put(heroHpText,'HP '+d.hero.hp+' / '+d.hero.maxHp);
      put(hero,d.hero.label);
    }
    put(foeElement, d.foe.element);
    put(petElement, d.pet.element + ' · Lv ' + d.pet.level);
    foeHp.style.width = (d.foe.hp / d.foe.maxHp) * 100 + '%';
    petHp.style.width = (d.pet.hp / d.pet.maxHp) * 100 + '%';
    put(foeHpText, 'HP ' + d.foe.hp + ' / ' + d.foe.maxHp);
    put(petHpText, 'HP ' + d.pet.hp + ' / ' + d.pet.maxHp);
    const mine = elementMultiplier(d.pet.element, d.foe.element),
      theirs = elementMultiplier(d.foe.element, d.pet.element);
    let copy = mine > 1 ? `${d.pet.name} is strong against ${d.foe.element} (+50% damage).` : mine < 1 ? `${d.pet.name} is weak against ${d.foe.element} (−25% damage).` : 'Even element match.';
    copy += theirs > 1 ? ` ${d.foe.name} is strong against ${d.pet.element} (+50% damage to you).` : theirs < 1 ? ` ${d.foe.name} is weak against ${d.pet.element}.` : '';
    put(tip, copy);
    log.replaceChildren(
      ...d.log.slice(-2).map((line) => {
        const p = document.createElement('p');
        p.textContent = line;
        return p;
      }),
    );
    log.scrollTop = log.scrollHeight;
    const ready = d.cooldown > 0 ? 'ready in ' + d.cooldown : 'ready';
    put(ability, `${d.pet.abilityName} (${ready})`);
    ability.disabled = d.cooldown > 0 || !!d.over || !!pending || d.pet.hp<=0;
    strike.disabled = !!d.over || !!pending || d.pet.hp<=0;
    hero.disabled = guard.disabled = !!d.over || !!pending || !d.hero || d.hero.hp<=0;
    run.disabled = !!d.over || !!pending;
    if (d.over && !pending) {
      result.hidden = false;
      let winCopy = `Victory! You and ${d.pet.name} drove ${d.foe.name} away.`;
      if (d.over === 'win' && reward) {
        winCopy += ` +${reward.gained} XP.`;
        if (reward.leveledTo) winCopy += ` Level up! ${d.pet.name} is now level ${reward.leveledTo}.`;
      }
      put(
        result,
        d.over === 'win'
          ? winCopy
          : d.over === 'fled'
            ? 'You and your companion stepped away safely.'
            : 'You are exhausted. Rest before another battle.',
      );
      actions.hidden = true;
      close.hidden = false;
    } else {
      result.hidden = true;
      actions.hidden = false;
      close.hidden = true;
    }
  }

  function open(def: WildDef) {
    const pet = skills.pet;
    if (!pet) {
      notify('Choose one Amikin partner from the Amikin menu first.');
      return;
    }
    const profile=hooks.hero();
    if(dialog.open || !hooks.canFight())return;
    if(profile.hp<=0){notify('Rest or eat before another battle.');return;}
    active = wilds.find((w) => w.def === def && !w.dead) ?? null;
    if(!active)return;
    const dx=active.root.position.x-player.position.x,dz=active.root.position.z-player.position.z;
    const distance=Math.max(.001,Math.hypot(dx,dz));
    if(distance>2.8 || !clearTo(active.root.position.x,active.root.position.z)){notify('Move closer to the animal.');active=null;return;}
    const reach=Math.min(distance,1.55);
    anchor=new Vector3(player.position.x+dx/distance*reach,active.root.position.y,player.position.z+dz/distance*reach);
    player.rotation.y=Math.atan2(dx,dz);
    pending=null;
    hooks.reset();
    skills.beginEncounter(anchor);
    settled = false;
    reward = null;
    duel = startDuel(pet, def, (Date.now() % 100000) + 1, skills.growth, profile);
    render();
    dialog.showModal();
  }

  function act(kind: FieldAction) {
    if (!duel || duel.over || pending) return;
    if(kind==='run'){duelFlee(duel);finishTurn();return;}
    if((kind==='strike'||kind==='ability') && (duel.pet.hp<=0 || (kind==='ability'&&duel.cooldown>0)))return;
    if(kind==='hero'||kind==='guard'){
      if(!duel.hero || duel.hero.hp<=0 || !hooks.action(kind==='guard'?'defend':duel.hero.action))return;
      if(kind==='guard')skills.combatMove('guard');
    }else{
      const defensive=kind==='ability' && ['guard','heal'].includes(duel.pet.abilityEffect);
      skills.combatMove(defensive?'guard':kind);
    }
    pending={kind,t:0,resolved:false,countered:false,damage:0,hit:false};
    render();
  }
  function resolveTurn(){
    if(!duel||!pending||pending.resolved)return;
    pending.resolved=true;
    const hp=duel.hero?.hp??0,foeHp=duel.foe.hp;
    if(pending.kind==='strike')duelStrike(duel);
    else if(pending.kind==='ability')duelAbility(duel);
    else if(pending.kind==='hero')duelHeroStrike(duel);
    else duelHeroGuard(duel);
    pending.damage=hp-(duel.hero?.hp??0);
    pending.hit=duel.foe.hp<foeHp;
    // Persist damage immediately so closing/reloading cannot evade the outcome.
    if(pending.damage>0)hooks.damage(pending.damage);
  }
  function finishTurn(){
    if(!duel)return;
    if (duel.over && !settled) {
      settled = true;
      if (duel.over === 'win' && active) {
        wins++;
        try {
          localStorage.setItem(PET_WINS_KEY, String(wins));
        } catch {
          /* storage is optional */
        }
        const gain = skills.gainWin(active.def);
        reward = gain
          ? { gained: gain.gained, leveledTo: gain.levelAfter > gain.levelBefore ? gain.levelAfter : null }
          : null;
        if (reward) {
          duel.log.push(`${duel.pet.name} gains ${reward.gained} XP.`);
          if (reward.leveledTo) {
            duel.log.push(`Level up! ${duel.pet.name} reached level ${reward.leveledTo}.`);
            skills.celebrate(reward.leveledTo);
          }
        }
        active.dead = true;
        active.respawn = 45;
        active.root.setEnabled(false);
        onWin?.(active.def);
      }
    }
    render();
  }
  hero.onclick=()=>act('hero');
  guard.onclick=()=>act('guard');
  strike.onclick = () => act('strike');
  ability.onclick = () => act('ability');
  run.onclick = () => act('run');
  close.onclick = () => dialog.close();
  function cleanup(){
    if(pending){resolveTurn();pending=null;finishTurn();}
    bolt.setEnabled(false);arrow.setEnabled(false);
    skills.endEncounter();
    if(active){active.root.scaling.setAll(1);active.root.rotation.x=0;}
    duel=null;active=null;anchor=null;
  }
  dialog.addEventListener('cancel',event=>{
    event.preventDefault();
    if(pending)return;
    if(duel&&!duel.over)act('run');
    else dialog.close();
  });
  dialog.addEventListener('close',cleanup);

  return {
    get isOpen() {
      return dialog.open;
    },
    update(dt: number, p: { x: number; z: number }) {
      for (const w of wilds) {
        if (w.dead) {
          if(w===active&&dialog.open)continue;
          w.respawn -= dt;
          if (w.respawn <= 0) {
            w.dead = false;
            w.root.setEnabled(true);
          }
          continue;
        }
        const near = Math.hypot(p.x - w.x, p.z - w.z) < 105;
        if (w.root.isEnabled() !== near) w.root.setEnabled(near);
        if (!near) continue;
        if(w===active && anchor && dialog.open){
          let x=anchor.x,z=anchor.z;
          const dx=player.position.x-x,dz=player.position.z-z;
          const d=Math.max(.001,Math.hypot(dx,dz));
          let hit=0,counter=0;
          if(pending){
            pending.t+=dt;
            const casting=pending.kind==='hero'&&duel?.hero?.action==='cast';
            const flyingArrow=casting&&duel?.hero?.label==='Shoot arrow';
            const projectile=flyingArrow?arrow:bolt;
            const airborne=!!casting&&pending.t>=.20&&pending.t<CONTACT_TIME;
            bolt.setEnabled(airborne&&!flyingArrow);
            arrow.setEnabled(airborne&&flyingArrow);
            if(airborne){
              const k=(pending.t-.20)/(CONTACT_TIME-.20);
              projectile.position.set(player.position.x+(anchor.x-player.position.x)*k,
                player.position.y+.35+(anchor.y+.42-player.position.y-.35)*k,
                player.position.z+(anchor.z-player.position.z)*k);
              projectile.rotation.y=Math.atan2(anchor.x-player.position.x,anchor.z-player.position.z);
            }
            if(pending.t>=CONTACT_TIME)resolveTurn();
            if(pending.resolved && pending.hit)hit=pulse(pending.t-CONTACT_TIME,.34);
            if(pending.t>=COUNTER_TIME && duel?.counter){
              if(!pending.countered){
                pending.countered=true;
                if(duel.counter==='pet')skills.combatMove('hurt');
              }
              counter=pulse(pending.t-COUNTER_TIME,.34);
              const target=duel.counter==='pet'?skills.combatPosition:player.position;
              const vx=(target?.x??player.position.x)-x,vz=(target?.z??player.position.z)-z;
              const range=Math.max(.001,Math.hypot(vx,vz));
              x+=vx/range*.52*counter;z+=vz/range*.52*counter;
            }
            if(pending.t>=TURN_TIME){
              pending=null;finishTurn();
              if(w.dead)continue;
            }
          }
          x-=dx/d*.14*hit;z-=dz/d*.14*hit;
          const ease=1-Math.exp(-11*dt);
          w.root.position.x+=(x-w.root.position.x)*ease;
          w.root.position.z+=(z-w.root.position.z)*ease;
          w.root.position.y=anchor.y+.08*counter;
          w.root.rotation.y=Math.atan2(dx,dz);
          w.root.rotation.x=-.16*hit+.19*counter;
          w.root.scaling.setAll(1-.07*hit+.045*counter);
          continue;
        }
        w.root.scaling.setAll(1);
        w.root.rotation.x=0;
        w.phase += dt * (0.26 + 0.05 * Math.cos(w.phase * 2));
        const u = Math.sin(w.phase),
          v = Math.cos(w.phase);
        const roamEase=1-Math.exp(-6*dt);
        w.root.position.set(
          w.root.position.x+(w.x+w.r*u-w.root.position.x)*roamEase,
          0.12 + (w.def.shape === 'crow' ? 0.5 + 0.12 * Math.sin(w.phase * 2) : 0.04 * Math.abs(Math.sin(w.phase * 4))),
          w.root.position.z+(w.z+w.r*.62*v-w.root.position.z)*roamEase,
        );
        w.root.rotation.y = Math.atan2(-v * 0.62, u);
      }
    },
    offers(offer: Offer) {
      if (dialog.open || !hooks.canFight()) return;
      for (const w of wilds) {
        if (w.dead) continue;
        const d = Math.hypot(player.position.x - w.root.position.x, player.position.z - w.root.position.z);
        if (d > 2.8 || !clearTo(w.root.position.x,w.root.position.z)) continue;
        if (skills.pet)
          offer('Battle', w.def.name + ' · ' + w.def.element, () => open(w.def), 4.6 - d * 0.1);
        else
          offer(
            'Wild animal',
            w.def.name,
            () => notify('Choose one Amikin partner from the Amikin menu first.'),
            4.4 - d * 0.1,
          );
      }
    },
  };
}

