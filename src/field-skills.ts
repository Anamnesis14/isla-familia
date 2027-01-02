import { contactShadow } from './contact-shadow';
import { buildGuardian } from './guardian';
import { pulse, TURN_TIME } from './field-combat';
import { CompanionPath } from './companion-path';
import { CompanionVisualMotion,companionPaw } from './companion-visual-motion';
import { walkingSurface } from './footsteps';
import { RUN_SPEED } from './locomotion';
import { Ray, Vector3, TransformNode, type Mesh, type Scene } from '@babylonjs/core';
import { GUIDE } from './bayanihan-guide-state';
import { Craft } from './village-craft';
import { LEGACY_ALITAPTAP_KEY, PET_BY_ID, PET_STORAGE_KEY, type PetDef, type WildDef } from './pet-catalog';
import { LEVEL_GAIN, PET_XP_KEY, addPetXp, growthFor, xpForWild } from './pet-progress';

type Wing = { mesh: Mesh; side: number; base: number; amp: number; speed: number };
type PetModel = { root: TransformNode; hover: number; groundPet: boolean; sole:number; flap: (t: number,travel?:number,speed?:number,onLand?:boolean) => void };

export function buildPetModel(scene: Scene, pet: PetDef): PetModel {
  if (pet.species) return buildGuardian(scene, pet);
  const root = new TransformNode('Amikin ' + pet.name, scene);
  const { color, accent } = pet;
  const ink = '#241f2b';
  const wings: Wing[] = [];
  const addWing = (
    side: number,
    x: number,
    y: number,
    z: number,
    draw: (c: Craft) => void,
    base: number,
    amp: number,
    speed: number,
  ) => {
    const wing = new Craft();
    draw(wing);
    const mesh = wing.finish(root, pet.name + ' wing', true);
    mesh.position.set(x, y, z);
    wings.push({ mesh, side, base, amp, speed });
  };
  const c = new Craft();
  let hover = 0;
  const legs=[new Craft(),new Craft()];
  const groundPet=pet.movement==='walk';
  if (pet.shape === 'firefly') {
    c.oval(color, 0, 0, 0, 0.4, 0.36, 0.5);
    c.oval(accent, 0, 0.02, -0.26, 0.3, 0.28, 0.3);
    c.oval(ink, 0.12, 0.06, 0.17, 0.09, 0.11, 0.07);
    c.oval(ink, -0.12, 0.06, 0.17, 0.09, 0.11, 0.07);
    c.oval(accent, 0.22, -0.02, 0.16, 0.08, 0.09, 0.2);
    for (const side of [-1, 1])
      addWing(side, side * 0.2, 0.1, 0, (w) => {
        w.oval(accent, 0, 0, 0, 0.38, 0.1, 0.28);
        w.oval(color, 0, 0, 0.02, 0.2, 0.08, 0.16);
      }, 0, 0.7, 26);
    hover = 0.75;
  } else if (pet.shape === 'bird' || pet.shape === 'rooster' || pet.shape === 'crow') {
    const rooster = pet.shape === 'rooster';
    c.oval(color, 0, 0.54, 0, 0.72, 0.66, 1.06);
    c.oval(accent, 0, 0.48, 0.26, 0.5, 0.46, 0.52);
    c.oval(color, 0, 0.99, 0.4, 0.5, 0.48, 0.5);
    c.oval('#f2b632', 0, 0.94, 0.7, 0.2, 0.16, 0.34);
    c.oval(ink, 0.16, 1.07, 0.6, 0.09, 0.11, 0.07);
    c.oval(ink, -0.16, 1.07, 0.6, 0.09, 0.11, 0.07);
    if (rooster) {
      for (let i = 0; i < 3; i++) c.oval('#e65651', 0, 1.27 - i * 0.03, 0.28 + i * 0.11, 0.16, 0.3, 0.16);
      c.oval('#e65651', 0, 0.82, 0.62, 0.14, 0.22, 0.12);
      for (let i = 0; i < 4; i++)
        c.oval(i % 2 ? accent : color, 0, 0.48 + i * 0.13, -0.62 - i * 0.05, 0.3, 0.14, 0.62, 0, 0.35 + i * 0.12);
    } else {
      c.block(color, 0, 0.46, -0.6, 0.36, 0.13, 0.52, 0, -0.28, 0);
      c.block(accent, 0, 0.4, -0.82, 0.26, 0.09, 0.3, 0, -0.28, 0);
    }
    for(const side of [-1,1]){
      const part=rooster?legs[side>0?1:0]:c;
      part.oval('#f2b632',side*.16,.142,0,.1,.32,.12);
      part.oval('#ffba3c',side*.16,.018,.046,.129,.07,.204);
    }
    for (const side of [-1, 1])
      addWing(side, side * 0.4, 0.66, 0, (w) => {
        w.oval(color, 0, 0, 0, 0.56, 0.08, 0.46);
        w.oval(accent, 0, 0, -0.1, 0.36, 0.07, 0.26);
      }, 0.1, 0.55, 7);
    hover = .83;
  } else if (pet.shape === 'carabao') {
    c.oval(color, 0, 0.78, 0, 1.06, 0.86, 1.46);
    c.oval(color, 0, 0.84, 0.66, 0.6, 0.56, 0.62);
    c.oval(accent, 0, 0.72, 0.93, 0.4, 0.28, 0.28);
    c.oval(ink, 0.2, 0.93, 0.86, 0.09, 0.11, 0.07);
    c.oval(ink, -0.2, 0.93, 0.86, 0.09, 0.11, 0.07);
    for (const side of [-1, 1]) {
      c.block(accent, side * 0.36, 1.08, 0.6, 0.46, 0.13, 0.13, 0, 0, -side * 0.6);
      c.oval(color, side * 0.3, 0.98, 0.62, 0.2, 0.16, 0.12);
      for (const front of [-1, 1]) {
        const leg=legs[side*front>0?1:0];
        leg.block(color, side * 0.34, 0.28, front * 0.46, 0.24, 0.56, 0.26);
        leg.block(ink, side * 0.34, 0.05, front * 0.46, 0.26, 0.14, 0.28);
      }
    }
    c.block(color, 0, 0.68, -0.76, 0.14, 0.5, 0.14, 0, 0.35, 0);
    c.oval(ink, 0, 0.42, -0.86, 0.16, 0.24, 0.16);
    hover = 0;
  } else if (pet.shape === 'cat' || pet.shape === 'dog') {
    const dog = pet.shape === 'dog';
    c.oval(color, 0, 0.46, 0, dog ? 0.72 : 0.6, dog ? 0.6 : 0.54, dog ? 1.08 : 0.96);
    c.oval(color, 0, 0.84, 0.4, dog ? 0.6 : 0.56, dog ? 0.54 : 0.5, 0.54);
    c.oval(dog ? accent : color, 0, 0.74, dog ? 0.7 : 0.63, dog ? 0.36 : 0.2, dog ? 0.26 : 0.16, dog ? 0.3 : 0.16);
    c.oval(ink, 0.13, 0.9, 0.62, 0.09, 0.11, 0.07);
    c.oval(ink, -0.13, 0.9, 0.62, 0.09, 0.11, 0.07);
    c.oval(ink, 0, 0.78, dog ? 0.84 : 0.69, 0.08, 0.06, 0.06);
    if (dog) {
      for (const side of [-1, 1]) c.oval(color, side * 0.3, 0.9, 0.36, 0.18, 0.34, 0.16, 0, side * 0.3);
    } else {
      for (const side of [-1, 1]) {
        c.round(color, side * 0.19, 1.07, 0.39, 0.18, 0.3, 0.14, true);
        c.oval(accent, side * 0.19, 1.04, 0.4, 0.09, 0.14, 0.07);
        c.block(accent, side * 0.32, 0.8, 0.62, 0.2, 0.03, 0.03);
      }
    }
    for (const side of [-1, 1])
      for (const front of [-1, 1]) legs[side*front>0?1:0].oval(color, side * 0.19, 0.16, front * 0.3, 0.2, 0.34, 0.22);
    c.oval(color, 0, 0.68, -0.48, 0.13, 0.13, 0.42, 0, 0.5);
    c.oval(accent, 0, 0.83, -0.67, 0.15, 0.15, 0.15);
    hover = 0;
  } else if (pet.shape === 'ray') {
    c.oval(color, 0, 0.62, 0, 1.2, 0.16, 1.02);
    c.oval(accent, 0, 0.68, 0.06, 0.7, 0.12, 0.6);
    c.oval(ink, 0.26, 0.68, 0.2, 0.09, 0.1, 0.07);
    c.oval(ink, -0.26, 0.68, 0.2, 0.09, 0.1, 0.07);
    c.pole(color, { x: 0, y: 0.62, z: -0.46 }, { x: 0, y: 0.72, z: -1.3 }, 0.08);
    c.oval(accent, 0, 0.72, -1.32, 0.12, 0.12, 0.18);
    for (const side of [-1, 1]) addWing(side, side * 0.55, 0.62, 0, (w) => {
      w.oval(color, 0, 0, 0, 0.46, 0.1, 0.6);
      w.oval(accent, 0, 0.01, 0, 0.24, 0.08, 0.32);
    }, 0.05, 0.25, 4);
    hover = 0.7;
  } else if (pet.shape === 'butterfly') {
    c.oval(color, 0, 0.6, 0, 0.16, 0.18, 0.62);
    c.oval(color, 0, 0.72, 0.3, 0.2, 0.18, 0.2);
    c.oval(ink, 0.08, 0.74, 0.39, 0.06, 0.07, 0.05);
    c.oval(ink, -0.08, 0.74, 0.39, 0.06, 0.07, 0.05);
    c.pole(ink, { x: 0.06, y: 0.8, z: 0.3 }, { x: 0.16, y: 0.98, z: 0.44 }, 0.03);
    c.pole(ink, { x: -0.06, y: 0.8, z: 0.3 }, { x: -0.16, y: 0.98, z: 0.44 }, 0.03);
    for (const side of [-1, 1]) addWing(side, side * 0.07, 0.62, 0, (w) => {
      w.oval(accent, side * 0.26, 0.06, 0.02, 0.5, 0.07, 0.42);
      w.oval(color, side * 0.22, 0.02, -0.26, 0.36, 0.06, 0.3);
      w.oval('#fff7d6', side * 0.3, 0.09, 0.06, 0.14, 0.06, 0.12);
    }, 0, 0.6, 15);
    hover = 0.8;
  } else {
    // Frog.
    c.oval(color, 0, 0.4, 0, 0.74, 0.54, 0.74);
    c.oval(accent, 0, 0.33, 0.26, 0.48, 0.3, 0.34);
    for (const side of [-1, 1]) {
      c.oval(color, side * 0.22, 0.7, 0.2, 0.28, 0.26, 0.26);
      c.oval('#fff7d6', side * 0.22, 0.73, 0.32, 0.14, 0.14, 0.1);
      c.oval(ink, side * 0.22, 0.75, 0.37, 0.07, 0.08, 0.06);
      legs[side>0?1:0].oval(color, side * 0.36, 0.16, 0.28, 0.2, 0.28, 0.34);
      legs[side>0?0:1].oval(color, side * 0.32, 0.2, -0.34, 0.22, 0.36, 0.42, 0, side * 0.3);
    }
    c.block(ink, 0, 0.5, 0.36, 0.3, 0.03, 0.04);
    hover = 0;
  }
  c.finish(root, pet.name + ' body', true);
  const feet=groundPet?legs.map((leg,i)=>leg.finish(root,pet.name+' stride '+i,true)):[];
  const sole=feet.length?Math.min(...feet.map(f=>f.getBoundingInfo().boundingBox.minimum.y)):0;
  const gait=new CompanionVisualMotion();
  return {
    root, hover,groundPet,sole,
    flap(t: number,travel=0,speed=0,onLand=false) {
      gait.update(t,travel,speed,onLand);
      feet.forEach((leg,i)=>{
        const paw=companionPaw(gait.phase+i*.5,gait.profile);
        leg.position.z=onLand?paw.z:0;
        leg.position.y=onLand?paw.y:0;
      });
      for (const wing of wings)
        wing.mesh.rotation.z = wing.base + wing.side * wing.amp * Math.sin(t * wing.speed);
    },
  };
}

type AdventureClient = {
  load(): Promise<any>;
  selectCompanion(petId: string): Promise<any>;
  companionWin(petId: string, wildId: string): Promise<any>;
};

export function fieldSkills(scene: Scene, player: Mesh, adventures?: AdventureClient) {
  let chosenId: string | null = null;
  let xp = 0;
  let snap = true;
  let stillTime = 0, petSpeed = 0;
  const shadow=contactShadow(scene,'Guardian contact shadow',1.04,.83);
  shadow.setEnabled(false);
  const path = new CompanionPath();
  const corridor = new Ray(new Vector3(),new Vector3(),2);
  function clear(x:number,z:number,tx:number,tz:number) {
    corridor.origin.set(x,player.position.y-.46,z);
    corridor.direction.set(tx-x,0,tz-z);
    corridor.length=corridor.direction.length()+.25;
    corridor.direction.normalize();
    return !scene.pickWithRay(corridor,mesh=>mesh!==player&&mesh.checkCollisions&&mesh.isEnabled(),true)?.hit;
  }
  let following = false;
  let encounter: {x:number;z:number}|null=null;
  let encounterMove:'strike'|'ability'|'guard'|'hurt'|null=null;
  let encounterTime=0, previouslyFollowing=false;
  let fieldMove:'strike'|'ability'|'guard'|'hurt'|null=null,fieldTime=0;
  // Combat keeps the companion on the same collision-tested ground/flight path.
  function endEncounter(){
    if(!encounter)return;
    encounter=null;encounterMove=null;encounterTime=0;
    following=previouslyFollowing;stillTime=0;
  }
  let guard = 0,
    dash = 0,
    recharge = 0,
    time = 0,
    land = false;
  try {
    const saved = localStorage.getItem(PET_STORAGE_KEY);
    if (saved && Object.hasOwn(PET_BY_ID,saved)) chosenId = saved;
    else if (localStorage.getItem(LEGACY_ALITAPTAP_KEY) === 'caught') chosenId = 'alitaptap';
    following = !!chosenId;
  } catch {
    /* storage is optional */
  }
  const levels=new Map<string,number>();
  const levelKey=(id:string)=>PET_XP_KEY+':'+id;
  function remember(){
    if(!chosenId)return;
    levels.set(chosenId,xp);
    try{localStorage.setItem(levelKey(chosenId),String(xp));}catch{ /* offline session */ }
  }
  function restore(id:string){
    if(levels.has(id))return levels.get(id)!;
    try{
      const value=Number(localStorage.getItem(levelKey(id)));
      if(Number.isSafeInteger(value)&&value>0)return value;
    }catch{ /* storage disabled */ }
    return 0;
  }
  if (chosenId) {
    xp=restore(chosenId);
    try {
      const saved = JSON.parse(localStorage.getItem(PET_XP_KEY) || 'null');
      if (saved && saved.pet === chosenId && Number.isFinite(saved.xp)) xp = Math.max(xp, Math.floor(saved.xp));
    } catch {
      /* storage is optional */
    }
  }
  function chooseCompanion(id: string, serverXp?: number) {
    if (chosenId===id || !Object.hasOwn(PET_BY_ID,id)) return false;
    endEncounter();
    const next=buildPetModel(scene,PET_BY_ID[id]);
    remember();
    chosenId = id;
    xp = restore(id);
    if (serverXp !== undefined) xp = Math.max(0, Math.floor(serverXp));
    pendingLevel=celebrateTime=stillTime=petSpeed=0;
    burstRoot.setEnabled(false);
    levelToast.hidden=true;
    following = true;
    try {
      localStorage.setItem(PET_STORAGE_KEY, id);
      if (id === 'alitaptap') localStorage.setItem(LEGACY_ALITAPTAP_KEY, 'caught');
    } catch {
      /* storage is optional */
    }
    model?.root.dispose();
    model = next;
    model.root.position.copyFrom(player.position);
    snap = true;
    model.root.setEnabled(land || !!PET_BY_ID[id].species);
    return true;
  }
  let model: PetModel | null = chosenId ? buildPetModel(scene, PET_BY_ID[chosenId]) : null;
  if (adventures) {
    void adventures.load().then((snapshot) => {
      const state = snapshot?.companions;
      if (!state) return;
      for (const entry of state.companions || []) {
        if (!entry || typeof entry.id !== 'string' || !Number.isFinite(entry.xp)) continue;
        levels.set(entry.id, Math.max(0, Math.floor(entry.xp)));
        try { localStorage.setItem(levelKey(entry.id), String(Math.max(0, Math.floor(entry.xp)))); } catch { /* storage is optional */ }
      }
      const active = typeof state.active === 'string' && Object.hasOwn(PET_BY_ID, state.active) ? state.active : '';
      if (active) {
        if (chosenId !== active) chooseCompanion(active, levels.get(active) ?? 0);
        else {
          xp = levels.get(active) ?? xp;
          try { localStorage.setItem(PET_XP_KEY, JSON.stringify({ pet: chosenId, xp })); } catch { /* storage is optional */ }
        }
      } else if (chosenId) {
        // Carry an older local choice into server-owned companion progress once.
        void adventures.selectCompanion(chosenId).catch(() => {});
      }
    }).catch(() => { /* keep cached companion until the next load */ });
  }
  // A short golden burst for a level up, shown beside the player.
  const LEVEL_MOMENT = 1.4;
  const burstRoot = new TransformNode('Amikin level burst', scene);
  const burst = new Craft();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    burst.oval('#ffe27a', Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85, 0.22, 0.22, 0.22);
    burst.oval('#fff7d6', Math.cos(a) * 1.15, 0.12, Math.sin(a) * 1.15, 0.1, 0.1, 0.1);
  }
  burst.oval('#ffd45e', 0, 0.25, 0, 0.42, 0.52, 0.42);
  burst.finish(burstRoot, 'Amikin level burst', true);
  burstRoot.setEnabled(false);
  let pendingLevel = 0,
    celebrateTime = 0;
  const levelToast = document.createElement('output');
  levelToast.className = 'isla-toast isla-levelup';
  levelToast.hidden = true;
  document.body.append(levelToast);
  let levelToastTimer = 0;
  function showLevelToast(level: number) {
    const pet = chosenId ? PET_BY_ID[chosenId] : null;
    if (!pet) return;
    levelToast.textContent =
      `Level up! ${pet.name} reached level ${level}. +${LEVEL_GAIN.hp} HP, +${LEVEL_GAIN.attack} Attack, +${LEVEL_GAIN.defense} Defense, +${LEVEL_GAIN.speed} Speed.`;
    levelToast.hidden = false;
    clearTimeout(levelToastTimer);
    levelToastTimer = window.setTimeout(() => (levelToast.hidden = true), 4200);
  }
  return {
    get guarding() {
      return guard > 0;
    },
    get dashing() {
      return dash > 0;
    },
    get caught() {
      return !!chosenId;
    },
    get following() {
      return following;
    },
    get ready() {
      return land;
    },
    get cooldown() {
      return recharge;
    },
    get pet() {
      return chosenId ? PET_BY_ID[chosenId] : null;
    },
    /** Level, XP and upgraded stats of the chosen Amikin. */
    get growth() {
      return chosenId ? growthFor(PET_BY_ID[chosenId], xp) : null;
    },
    /** Add XP from a battle win to the chosen Amikin. */
    gainWin(wild: WildDef) {
      if (!chosenId) return null;
      const earnedFor = chosenId;
      const result = addPetXp(PET_BY_ID[chosenId], xp, xpForWild(wild));
      xp = result.xp;
      remember();
      try {
        localStorage.setItem(PET_XP_KEY, JSON.stringify({ pet: chosenId, xp }));
      } catch {
        /* storage is optional */
      }
      // The server validates the win and is the source of truth when online.
      if (adventures) {
        void adventures.companionWin(earnedFor, wild.id).then((server) => {
          if (!server?.ok || chosenId !== earnedFor) return;
          const canonical = Number(server.companion?.xp ?? server.xp);
          if (Number.isFinite(canonical)) {
            xp = canonical;
            remember();
            try {
              localStorage.setItem(PET_XP_KEY, JSON.stringify({ pet: chosenId, xp }));
            } catch {
              /* storage is optional */
            }
          }
        }).catch(() => { /* keep the local estimate until the next server sync */ });
      }
      return result;
    },
    /** Celebrate a level up beside the player. Plays when the pet is next seen. */
    celebrate(level: number) {
      if (level > 1) pendingLevel = level;
    },
    /** Keep one active model. Remember progress even when switching offline. */
    choose(id: string) {
      const chosen = chooseCompanion(id);
      if (chosen) void adventures?.selectCompanion(id).then((server) => {
        if (!server?.ok || chosenId !== id) return;
        const canonical = Number(server.companion?.xp);
        if (Number.isFinite(canonical)) { xp = canonical; remember(); }
      }).catch(() => { /* offline choice stays cached */ });
      return chosen;
    },
    beginEncounter(target:{x:number;z:number}){
      if(encounter)endEncounter();
      previouslyFollowing=following;
      following=true;encounter=target;encounterMove=null;encounterTime=0;
      stillTime=0;
    },
    combatMove(kind:'strike'|'ability'|'guard'|'hurt'){
      if(encounter){encounterMove=kind;encounterTime=0;}else{fieldMove=kind;fieldTime=0;}
    },
    get combatPosition(){return encounter&&model?model.root.position:null;},
    endEncounter,
    guard() {
      if (land) guard = 3;
    },
    dash() {
      if (land && !recharge) {
        dash = 0.24;
        recharge = 2;
      }
    },
    recall() {
      following = false;
    },
    summon() {
      if (!chosenId) return false;
      following = true;
      return true;
    },
    update(dt: number, allowed: boolean) {
      time += dt;
      land = allowed;
      dash = land ? Math.max(0, dash - dt) : 0;
      guard = Math.max(0, guard - dt);
      recharge = Math.max(0, recharge - dt);
    },
    follow(dt:number,pose:'land'|'swim'|'dive'|'ride',speed:number,jumpHeight:number,combatPoint?:{x:number;z:number}|null,fieldTarget?:{x:number;z:number}|null){
      if (!model) return;
      const guardian = chosenId ? PET_BY_ID[chosenId].species : undefined;
      const visible = (land || !!guardian) && !!chosenId && following;
      if (model.root.isEnabled() !== visible) model.root.setEnabled(visible);
      shadow.setEnabled(visible && pose==='land');
      if (!visible) {
        snap = true;
        if (burstRoot.isEnabled()) burstRoot.setEnabled(false);
        return;
      }
      const p = player.position,
        rot = player.rotation.y;
      const pos=model.root.position;
      const ground=pose==='land';
      const warp=snap || Math.hypot(p.x-pos.x,p.z-pos.z)>12 || Math.abs(p.y-pos.y)>5;
      const pace=Math.min(1,speed/RUN_SPEED);
      const spread=guardian==='fox' || guardian==='koi' ? .35 : model.groundPet ? 0 : .52;
      // In combat the companion may leave the trail and head for its own target.
      const goalX = combatPoint && !encounter ? combatPoint.x : p.x;
      const goalZ = combatPoint && !encounter ? combatPoint.z : p.z;
      path.update(dt,goalX,goalZ,rot,combatPoint && !encounter ? 1 : pace,warp,clear,spread);
      let tx=path.x,tz=path.z;
      if(combatPoint&&!encounter&&ground){
        if(clear(pos.x,pos.z,combatPoint.x,combatPoint.z)){tx=combatPoint.x;tz=combatPoint.z;}
        fieldTime+=dt;if(fieldTime>=.62){fieldMove=null;fieldTime=0;}
      }else{fieldMove=null;fieldTime=0;}
      if(encounter && ground && !warp){
        encounterTime+=dt;
        if(encounterTime>=TURN_TIME){encounterMove=null;encounterTime=0;}
        const vx=encounter.x-p.x,vz=encounter.z-p.z,d=Math.max(.001,Math.hypot(vx,vz));
        const nx=vx/d,nz=vz/d;
        // Shoulder position stays out of the hero's weapon path.
        const bx=p.x+nx*.35+nz*.95,bz=p.z+nz*.35-nx*.95;
        const attacking=encounterMove==='strike'||encounterMove==='ability';
        const impact=attacking?pulse(encounterTime,1.08):0;
        const t=impact*.88;
        const aimX=bx+(encounter.x-bx)*t,aimZ=bz+(encounter.z-bz)*t;
        if(clear(pos.x,pos.z,aimX,aimZ)){tx=aimX;tz=aimZ;}
        else if(clear(pos.x,pos.z,bx,bz)){tx=bx;tz=bz;}
        else{tx=pos.x;tz=pos.z;}
      }
      const dx=tx-pos.x, dz=tz-pos.z;
      const gap=Math.hypot(dx,dz);
      const blend=warp ? 1 : 1-Math.exp(-dt*(7+4*pace+Math.min(6,2*gap)));
      const travel=warp?0:gap*blend;
      pos.x+=dx*blend;pos.z+=dz*blend;
      petSpeed=warp?0:petSpeed+(travel/Math.max(.001,dt)-petSpeed)*(1-Math.exp(-12*dt));
      const floor=p.y-1.01-jumpHeight;
      const groundY=ground?walkingSurface(pos.x,pos.z,floor):p.y;
      shadow.position.set(pos.x,groundY+.012,pos.z);
      const walking=ground&&model.groundPet;
      const flying=!model.groundPet;
      const fieldPulse=(fieldMove==='strike'||fieldMove==='ability') ? .18*pulse(fieldTime,.62) : 0;
      const attackLift=flying ? (encounter&&(encounterMove==='strike'||encounterMove==='ability') ? .23*pulse(encounterTime,.9) : fieldPulse) : 0;
      const visualPace=Math.min(1,petSpeed/RUN_SPEED);
      const lift=flying ? model.hover+.24*visualPace+.073*Math.sin(time*2.65)+attackLift : .12;
      const targetY=groundY+(walking?-model.sole:lift);
      shadow.scaling.setAll(flying?.62-.09*pace:1);
      pos.y+=(targetY-pos.y)*(warp||walking?1:blend);
      snap=false;
      stillTime=warp||gap>.16?0:stillTime+dt;
      const idleTurn=!encounter&&guardian?Math.min(1,Math.max(0,(stillTime-.55)/.7)):0;
      const heading=gap>.16 && !warp ? Math.atan2(dx,dz) : rot;
      const faceOwner=Math.atan2(p.x-pos.x,p.z-pos.z)-heading;
      const yaw=encounter?Math.atan2(encounter.x-pos.x,encounter.z-pos.z):fieldTarget&&combatPoint?Math.atan2(fieldTarget.x-pos.x,fieldTarget.z-pos.z):
        heading+idleTurn*Math.atan2(Math.sin(faceOwner),Math.cos(faceOwner));
      const delta=yaw-model.root.rotation.y;
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
      model.root.rotation.y+=turn*(warp?1:1-Math.exp(-10*dt));
      if(flying){
        const bank=warp?0:-Math.max(-.52,Math.min(.52,turn*.64))*visualPace;
        model.root.rotation.z+=(bank-model.root.rotation.z)*(warp?1:1-Math.exp(-7*dt));
        model.root.rotation.x+=(.14*visualPace+.043*Math.sin(time*2.65)-model.root.rotation.x)*(warp?1:1-Math.exp(-9*dt));
      }
      model.flap(time,travel,petSpeed,ground);
      if(encounter && encounterMove==='hurt')model.root.rotation.x=-.12*pulse(encounterTime,.36);
      else if(!flying)model.root.rotation.x=0;
      if(!encounter&&combatPoint&&fieldMove){const impact=pulse(fieldTime,.62);model.root.rotation.x+=(fieldMove==='guard'?.08:-.20)*impact;}
      if (pendingLevel) {
        const level = pendingLevel;
        pendingLevel = 0;
        celebrateTime = LEVEL_MOMENT;
        showLevelToast(level);
      }
      if (celebrateTime > 0) {
        celebrateTime = Math.max(0, celebrateTime - dt);
        const k = 1 - celebrateTime / LEVEL_MOMENT;
        const beat = Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k);
        model.root.scaling.setAll(1 + 0.38 * beat);
        const ease = 1 - (1 - k) * (1 - k);
        burstRoot.setEnabled(true);
        burstRoot.position.set(
          model.root.position.x,
          model.root.position.y + 0.45 + 0.9 * ease,
          model.root.position.z,
        );
        burstRoot.rotation.y = ease * 3.2;
        burstRoot.scaling.setAll(0.35 + 1.15 * ease);
        if (celebrateTime <= 0) {
          model.root.scaling.setAll(1);
          burstRoot.setEnabled(false);
        }
      }
    },
  };
}

export { GUIDE };


