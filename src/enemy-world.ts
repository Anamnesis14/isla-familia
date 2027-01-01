/** Scene wiring for enemies, real-time combat, bosses and companion abilities.
 * Models are original low-poly meshes built on demand, only near the player. */
import { ArcRotateCamera, Color3, Mesh, MeshBuilder, Ray, Scene, StandardMaterial, TransformNode, Vector3 } from '@babylonjs/core';
import { Craft } from './village-craft';
import { ENEMIES, canSpawnAt, enemyStats, isEnemyActive, respawnLeft, type EnemyDef } from './enemy-roster';
import { createEnemyAI, damageEnemy, stepEnemy, type EnemyAI, type EnemyContext } from './enemy-ai';
import { CLASS_KITS, createCombatState, createProjectile, enemyHitPlayer, playerAttackDamage, projectileHits, resolveDefeat, roleFromArchetype, stepProjectile, tickCombat, tryPlayerAttack, type AttackDef, type CombatState, type Projectile } from './combat-system';
import { blendCamera, combatView } from './combat-camera';
import { advanceGait, attackPose, gaitPose } from './combat-motion';
import { BOSS_BY_ENEMY, bossReward, checkBossEnrage, createBossFight, stepBossFight, type BossFight } from './boss-battles';
import { createCompanionCombat, stepCompanion, type CompanionCombat } from './mystic-companion';
import { elementMultiplier, type PetDef } from './pet-catalog';
import { addUniqueReward, killToken } from './multiplayer-combat';
import { walkingSurface } from './footsteps';
import type { FieldHitIntent, FieldHitResult } from './multiplayer';
import type {FieldSnapshot, FieldVital, FieldDefenseAction, FieldEnemyView} from './shared-field';
import {combatAnchor,combatWalkAt} from './combat-nav';
import { compatibleMedium, contactInRange, type CombatMedium, type CombatActionKind } from './combat-coordination';

export type EnemyWorldOptions = {
  role: () => string;
  level: () => number;
  guarding: () => boolean;
  health: { readonly hp: number; hurt: (amount: number, guarded?: boolean) => number; heal: (amount: number) => boolean; syncFieldHp:(value:number)=>number; revive: (value?: number) => number };
  getPet: () => PetDef | null;
  safePoint: () => { x: number; z: number };
  teleport: (x: number, z: number) => void;
  onReward: (def: EnemyDef, reward: { xp: number; coins: number;reason?:string } | null, token: string) => void;
  verifiedCombat:()=>boolean;
  onHit:(intent:FieldHitIntent)=>Promise<FieldHitResult|null>;
  sharedField:()=>boolean;
  sharedState:()=>FieldSnapshot|null;
  localId:()=>string;
  fieldVitals:()=>FieldVital[];
  onDefense:(action:FieldDefenseAction,petId?:string)=>void;
  onCompanionAction?:(kind:'strike'|'ability'|'guard'|'hurt')=>void;
  onMessage: (text: string) => void;
  onAction: (kind: CombatActionKind, attack?: AttackDef) => void;
};

type EnemyModel = {
  root: TransformNode;
  body: Mesh;
  legs: Mesh[];
  wings: Mesh[];
  tail: Mesh | null;
  hover: number;
  phase: number;
};

type ActiveEnemy = {
  def: EnemyDef;
  ai: EnemyAI;
  model: EnemyModel | null;
  spawnKey: number;
  deadAt: number | null;
  bossFight: BossFight | null;
  supportUntil: number;
  warned: string;
  phase: number;
  visible: boolean;
  net?:FieldEnemyView;
};

type Shot = { proj: Projectile; mesh: Mesh; target: ActiveEnemy; damage: number;kind:'attack'|'skill' };

const STREAM_RADIUS = 72;
const UPDATE_RADIUS = 58;
const MAX_AI_UPDATES = 8;
const FIXED_DT_CAP = 0.05;
const isAquatic = (def: EnemyDef) => def.kind==='aquatic'||def.shape==='tide';


function buildEnemyModel(scene: Scene, def: EnemyDef): EnemyModel {
  const root = new TransformNode('Enemy ' + def.name, scene);
  const { body, accent } = def;
  const ink = '#241f2b';
  const craft = new Craft();
  const shape = def.shape;
  let hover = 0.12;
  if (shape === 'bat' || shape === 'moth') {
    craft.oval(body, 0, 0.72, 0, 0.42, 0.34, 0.5);
    craft.oval(body, 0, 0.86, 0.32, 0.3, 0.28, 0.3);
    craft.oval(ink, 0.11, 0.9, 0.46, 0.07, 0.09, 0.05);
    craft.oval(ink, -0.11, 0.9, 0.46, 0.07, 0.09, 0.05);
    craft.oval(accent, 0, 0.78, 0.45, 0.13, 0.1, 0.14);
    hover = 1.05;
  } else if (shape === 'wisp') {
    craft.oval(body, 0, 0.8, 0, 0.44, 0.46, 0.44);
    craft.oval(accent, 0, 0.84, 0.06, 0.28, 0.3, 0.28);
    craft.oval(ink, 0.11, 0.86, 0.28, 0.07, 0.09, 0.05);
    craft.oval(ink, -0.11, 0.86, 0.28, 0.07, 0.09, 0.05);
    craft.pole(body, { x: 0, y: 0.58, z: -0.1 }, { x: 0.05, y: 0.28, z: -0.32 }, 0.13);
    hover = 1.18;
  } else if (shape === 'crab' || shape === 'tide') {
    craft.oval(body, 0, 0.42, 0, 0.95, 0.46, 0.82);
    craft.oval(accent, 0, 0.36, 0.28, 0.6, 0.28, 0.42);
    craft.oval(ink, 0.2, 0.62, 0.34, 0.08, 0.1, 0.06);
    craft.oval(ink, -0.2, 0.62, 0.34, 0.08, 0.1, 0.06);
    for (const side of [-1, 1]) {
      craft.block(body, side * 0.58, 0.42, 0.18, 0.34, 0.2, 0.36, 0, side * 0.3, 0);
      craft.oval(accent, side * 0.72, 0.52, 0.34, 0.2, 0.18, 0.22);
    }
    if (shape === 'tide') {
      craft.oval(accent, 0, 0.94, 0, 0.42, 0.34, 0.42);
      craft.oval(body, 0, 1.12, 0, 0.24, 0.22, 0.24);
      hover = 0.34;
    }
  } else if (shape === 'serpent') {
    for (let i = 0; i < 4; i++) {
      craft.oval(i % 2 ? accent : body, Math.sin(i * 0.9) * 0.24, 0.28 + i * 0.24, -i * 0.28, 0.5 - i * 0.06, 0.42, 0.56);
    }
    craft.oval(body, 0, 1.28, 0.34, 0.4, 0.34, 0.46);
    craft.oval(ink, 0.12, 1.34, 0.54, 0.07, 0.09, 0.05);
    craft.oval(ink, -0.12, 1.34, 0.54, 0.07, 0.09, 0.05);
    craft.oval(accent, 0, 1.18, 0.6, 0.08, 0.06, 0.16);
  } else if (shape === 'golem' || shape === 'warden') {
    craft.block(body, 0, 0.62, 0, 0.86, 1.05, 0.68);
    craft.block(accent, 0, 1.26, 0.04, 0.6, 0.36, 0.54);
    craft.oval(ink, 0.15, 1.3, 0.3, 0.09, 0.1, 0.05);
    craft.oval(ink, -0.15, 1.3, 0.3, 0.09, 0.1, 0.05);
    craft.block(body, -0.62, 0.74, 0.05, 0.3, 0.74, 0.32);
    craft.block(body, 0.62, 0.74, 0.05, 0.3, 0.74, 0.32);
    craft.oval(accent, 0, 1.04, 0.34, 0.2, 0.22, 0.1);
    if (shape === 'warden') {
      craft.block(accent, 0, 1.52, 0, 0.44, 0.16, 0.4);
      craft.oval(accent, 0.2, 1.7, 0, 0.14, 0.2, 0.14);
      craft.oval(accent, -0.2, 1.7, 0, 0.14, 0.2, 0.14);
      craft.oval(ink, 0, 1.86, 0, 0.14, 0.16, 0.14);
    }
  } else if (shape === 'shade') {
    craft.oval(body, 0, 0.72, 0, 0.56, 0.5, 0.5);
    craft.oval(body, 0, 0.3, 0, 0.66, 0.6, 0.54);
    craft.oval(accent, 0.13, 0.84, 0.3, 0.08, 0.11, 0.05);
    craft.oval(accent, -0.13, 0.84, 0.3, 0.08, 0.11, 0.05);
    craft.oval(accent, 0, 0.66, 0.34, 0.12, 0.05, 0.05);
    hover = 0.26;
  } else {
    // Sprout: a walking seedling.
    craft.oval(body, 0, 0.42, 0, 0.44, 0.46, 0.44);
    craft.oval(body, 0, 0.74, 0, 0.36, 0.36, 0.38);
    craft.oval(ink, 0.11, 0.78, 0.3, 0.07, 0.09, 0.05);
    craft.oval(ink, -0.11, 0.78, 0.3, 0.07, 0.09, 0.05);
    craft.oval(accent, 0.2, 1.02, 0, 0.26, 0.12, 0.34, 0.5);
    craft.oval(accent, -0.2, 1.02, 0, 0.26, 0.12, 0.34, -0.5);
    craft.pole(body, { x: 0, y: 0.9, z: 0 }, { x: 0, y: 1.04, z: 0 }, 0.06);
  }
  const finish = craft.finish(root, def.name + ' body') as Mesh;
  const legs: Mesh[] = [];
  const legsNeeded = shape !== 'wisp' && shape !== 'shade' && shape !== 'serpent' && shape !== 'tide';
  if (legsNeeded) {
    for (const side of [-1, 1]) {
      const lc = new Craft();
      lc.block(body, 0, 0, 0, 0.18, 0.36, 0.2);
      lc.block(accent, 0, -0.18, 0.04, 0.22, 0.1, 0.28);
      const leg = lc.finish(root, def.name + ' leg') as Mesh;
      leg.position.set(side * 0.24, 0.18, 0.02);
      legs.push(leg);
    }
  }
  const wings: Mesh[] = [];
  if (shape === 'bat' || shape === 'moth') {
    for (const side of [-1, 1]) {
      const wc = new Craft();
      wc.oval(accent, side * 0.3, 0, 0, 0.62, 0.07, 0.46);
      wc.oval(body, side * 0.24, 0.03, -0.06, 0.42, 0.06, 0.3);
      const wing = wc.finish(root, def.name + ' wing') as Mesh;
      wing.position.set(side * 0.18, 0.78, -0.02);
      wings.push(wing);
    }
  }
  let tail: Mesh | null = null;
  if (shape === 'crab' || shape === 'tide' || shape === 'shade') {
    const tc = new Craft();
    tc.oval(accent, 0, 0, -0.16, 0.26, 0.16, 0.5);
    tail = tc.finish(root, def.name + ' tail') as Mesh;
    tail.position.set(0, 0.46, -0.32);
  }
  root.scaling.setAll(def.boss ? 1.5 : 1);
  return { root, body: finish, legs, wings, tail, hover, phase: 0 };
}

function canWalkAt(x:number,z:number,aquatic:boolean):boolean {
  return combatWalkAt(x,z,aquatic);
}
/** Choose the closest playable anchor, keeping the original island and enemy identity. */
function spawnAnchor(def:EnemyDef) {return combatAnchor(def);}
function spawnAI(def:EnemyDef,x:number,z:number,clock:number,level:number){
  const ai=createEnemyAI(def,x,z,clock,enemyStats(def,level));
  ai.homeX=x;ai.homeZ=z;return ai;
}

export function createEnemyWorld(scene: Scene, player: Mesh, camera: ArcRotateCamera, options: EnemyWorldOptions) {
  const enemies: ActiveEnemy[] = ENEMIES.flatMap((def) => {const anchor=spawnAnchor(def);return anchor?[{
    def,
    ai: spawnAI(def,anchor.x,anchor.z,0,options.level()),
    model: null,
    spawnKey: Date.now(),
    deadAt: null,
    bossFight: null,
    supportUntil: 0,
    warned: '',
    phase: 0,
    visible: false,
  }]:[];});
  const claimed = new Set<string>();
  let clock = 0;
  let combat: CombatState = createCombatState(roleFromArchetype(options.role()));
  let companion: CompanionCombat | null = null;
  let companionPetId = '';
  let companionGuard = 0;
  let lockedTarget: ActiveEnemy | null = null;
  let lockUntil = 0;
  let cameraEngaged = false;
  let medium: CombatMedium = null;
  let night = false;
  let pending: {target:ActiveEnemy; attack:AttackDef; damage:number; at:number;kind:'attack'|'skill'} | null = null;
  let rng = 1337;

  const boltMat = new StandardMaterial('combat bolt light', scene);
  boltMat.emissiveColor = new Color3(1, 0.86, 0.45);
  boltMat.disableLighting = true;
  const warningMat = new StandardMaterial('combat warning ring', scene);
  warningMat.emissiveColor = new Color3(1, 0.32, 0.26);
  warningMat.disableLighting = true;
  warningMat.alpha = 0.42;
  warningMat.backFaceCulling = false;
  const warningRing = MeshBuilder.CreateTorus('combat warning ring', { diameter: 2, thickness: 0.12, tessellation: 28 }, scene);
  warningRing.material = warningMat;
  warningRing.isPickable = false;
  warningRing.setEnabled(false);
  const shots: Shot[] = [];
  const warnings: Array<{ x: number; z: number; radius: number; until: number }> = [];
  const ray = new Ray(new Vector3(), new Vector3(0, 0, 1), 2);
  let lastDefeatNotice = -999;
  let shared=false;
  let lastSharedAt=-1;

  function nextRng(): number {
    rng = (rng * 1664525 + 1013904223) % 4294967296;
    return rng / 4294967296;
  }

  function levelNow(): number {
    return Math.max(1, Math.floor(options.level() || 1));
  }

  function modelFor(e: ActiveEnemy): EnemyModel {
    if (!e.model) e.model = buildEnemyModel(scene, e.def);
    return e.model;
  }

  function alive(e: ActiveEnemy): boolean {
    return e.ai.state !== 'dead';
  }

  function hostile(e: ActiveEnemy, p: Vector3): boolean {
    return eligible(e) && (shared ? e.net?.owner===options.localId() || e===lockedTarget&&clock<lockUntil : ['chase','windup','recover'].includes(e.ai.state) || e === lockedTarget && clock < lockUntil)
      && Math.hypot(e.ai.x - p.x, e.ai.z - p.z) < 23;
  }

  function blockedByScene(x: number, z: number, nx: number, nz: number): boolean {
    if (Math.hypot(nx-x,nz-z)<.05) return false;
    ray.origin.set(x, walkingSurface(x,z,.12)+.85, z);
    ray.direction.set(nx - x, 0, nz - z);
    ray.length = Math.hypot(nx - x, nz - z) + 0.28;
    ray.direction.normalize();
    const hit = scene.pickWithRay(ray, (m) => m !== player && m.checkCollisions && m.isEnabled() && !m.name.startsWith('Enemy '), true);
    return !!hit?.hit;
  }

  function aquaticEnemy(e: ActiveEnemy) { return isAquatic(e.def); }
  function eligible(e: ActiveEnemy) {
    const p = player.position;
    return !!medium && canSpawnAt(p.x,p.z) && e.visible && alive(e) && (!shared || !!e.net && (!e.net.owner||e.net.owner===options.localId())) &&
      compatibleMedium(medium,aquaticEnemy(e)) && Math.hypot(e.ai.x-p.x,e.ai.z-p.z)<30 && isEnemyActive(e.def,night) && !blockedByScene(p.x,p.z,e.ai.x,e.ai.z);
  }
  function discardActions() {
    cameraEngaged=false;lockedTarget=null;lockUntil=0;pending=null;companionGuard=0;
    combat.guarding=false;combat.guardTime=0;combat.dodgeTime=0;combat.action='idle';combat.actionTime=0;combat.actionDuration=0;
    warnings.length=0;warningRing.setEnabled(false);
    for(const shot of shots)shot.mesh.dispose();shots.length=0;
    for(const e of enemies) if(!shared&&alive(e)){
      if(['chase','windup','recover'].includes(e.ai.state)){e.ai.state='idle';e.ai.stateTime=0;e.ai.cooldown=Math.max(e.ai.cooldown,1);}
      e.bossFight=null;
    }
  }
  function contextFor(e: ActiveEnemy, p: Vector3): EnemyContext {
    const aquatic = aquaticEnemy(e);
    const playerSafe = !eligible(e);
    return {
      now: clock,
      playerX: p.x,
      playerZ: p.z,
      playerSafe,
      canWalk: (x, z) => canWalkAt(x, z, aquatic) && !blockedByScene(e.ai.x, e.ai.z, x, z),
      safeZone: (x, z) => !canSpawnAt(x, z),
      night,
      guarding: false,
      bossPatternAttack: !!e.bossFight,
    };
  }

  function awardKill(e: ActiveEnemy,reward:NonNullable<FieldHitResult['reward']>|null=null): void {
    const token = killToken(e.def.id, e.spawnKey);
    if (!addUniqueReward(claimed, token)) return;
    e.deadAt = clock;
    e.visible = false;
    e.model?.root.setEnabled(false);
    e.bossFight = null;
    if (lockedTarget === e) lockedTarget = null;
    options.onReward(e.def, reward, token);
  }

  function applyVisualDamage(e: ActiveEnemy,raw:number,reward:NonNullable<FieldHitResult['reward']>|null=null,verifiedHp?:number): boolean {
    const res=damageEnemy(e.ai,raw,clock);
    if(verifiedHp!==undefined){
      e.ai.hp=verifiedHp;res.dead=verifiedHp<=0;
      if(res.dead)e.ai.state='dead';
      else if(e.ai.state==='dead'){e.ai.state='chase';e.ai.stateTime=0;}
    }
    if (e.bossFight) {
      const boss = BOSS_BY_ENEMY[e.def.id];
      if (boss) {
        e.bossFight.maxHp = e.ai.maxHp;
        e.bossFight.hp = e.ai.hp;
        if (checkBossEnrage(e.bossFight, boss)) options.onMessage(e.def.name + ' is enraged! Watch the dark red warnings.');
      }
    }
    lockUntil = clock + 5;
    if (lockedTarget !== e) lockedTarget = e;
    if (res.dead) {
      if (e.bossFight) e.bossFight.hp = 0;
      awardKill(e,reward);
    } else if (res.retreat) {
      options.onMessage(e.def.name + ' is hurt and backs away.');
    }
    return res.dead;
  }

  function applyEnemyDamage(e:ActiveEnemy,raw:number,kind:FieldHitIntent['action'],pet?:PetDef){
    if(!alive(e))return;
    if(!options.verifiedCombat()){applyVisualDamage(e,raw);return;}
    const life=e.spawnKey;
    const intent:FieldHitIntent={enemyId:e.def.id,life:shared?e.net?.life:undefined,action:kind,x:e.ai.x,z:e.ai.z};
    if(pet&&companion){intent.petId=pet.id;intent.petX=companion.x;intent.petZ=companion.z;}
    void options.onHit(intent).then(result=>{
      if(!result)return;
      if(shared){
        if(!result.ok){if((kind==='attack'||kind==='skill')&&result.error)options.onMessage(result.error);return;}
        if(result.reward&&result.life!==undefined){
          const token=killToken(e.def.id,result.life);
          if(addUniqueReward(claimed,token))options.onReward(e.def,result.reward,token);
        }
        if(e.net?.life===result.life)e.ai.stagger=e.def.boss?.12:.28;
        return;
      }
      if(e.spawnKey!==life||!alive(e))return;
      if(!result.ok){
        if(result.hp===0&&result.respawnMs){
          e.ai.hp=0;e.ai.state='dead';e.deadAt=clock-Math.max(0,e.def.respawn-result.respawnMs/1000);
          e.visible=false;e.model?.root.setEnabled(false);if(lockedTarget===e)lockedTarget=null;
        }
        return;
      }
      if(!Number.isFinite(result.hp)||!Number.isFinite(result.damage)||!result.maxHp)return;
      // The animation and collision are local, but the worker is the source of enemy HP and coins.
      const hp=result.hp!,damage=result.damage!;
      e.ai.maxHp=result.maxHp;
      e.ai.hp=Math.max(1,hp+damage);
      const reconstructed=damage*(100+e.ai.defense*2)/100;
      applyVisualDamage(e,reconstructed,result.reward??null,hp);
    }).catch(()=>{/* No verified result, no persistent reward. */});
  }

  function hurtPlayer(amount: number, guarded: boolean): void {
    if(shared)return;
    if(!medium || !canSpawnAt(player.position.x,player.position.z)) return;
    const dmg = enemyHitPlayer(combat, amount, guarded);
    if (dmg <= 0) return;
    options.health.hurt(dmg, false);
    if (options.health.hp <= 0 && clock - lastDefeatNotice > 4) {
      lastDefeatNotice = clock;
      const role = roleFromArchetype(options.role());
      const defeat = resolveDefeat(combat, role, options.health.hp);
      options.health.revive(defeat.hp);
      const safe = options.safePoint();
      options.teleport(safe.x, safe.z);
      medium=null;discardActions();
      options.onMessage('You were defeated. You wake up safely with no lost items.');
      for (const other of enemies) {
        if (other.ai.state !== 'dead') {
          other.ai.state = 'idle';
          other.ai.stateTime = 0;
          other.ai.cooldown = 2.5;
          other.ai.hp = Math.min(other.ai.maxHp, other.ai.hp + Math.round(other.ai.maxHp * 0.2));
        }
        other.bossFight = null;
      }
      for (const shot of shots) shot.mesh.dispose();
      shots.length = 0;
    }
  }

  function guardActive(): boolean {
    return combat.guarding || options.guarding() || companionGuard > 0;
  }

  function pickTarget(range: number, requireHostile = false): ActiveEnemy | null {
    const p = player.position;
    let best: ActiveEnemy | null = null;
    let bestGap = Infinity;
    for (const e of enemies) {
      if (!eligible(e)) continue;
      if (requireHostile && !hostile(e, p)) continue;
      const gap = Math.hypot(e.ai.x - p.x, e.ai.z - p.z);
      if (gap <= range && gap < bestGap) { best = e; bestGap = gap; }
    }
    return best;
  }

  function strike(kind: CombatActionKind): { ok: boolean; reason?: string } {
    if (!medium || !canSpawnAt(player.position.x,player.position.z)) return {ok:false,reason:'Combat is unavailable here.'};
    if(pending && (kind==='attack'||kind==='skill')) return {ok:false,reason:'Finish the current attack first.'};
    const role = roleFromArchetype(options.role());
    if (role !== combat.role) {pending=null;combat = createCombatState(role);}
    const kit = CLASS_KITS[role];
    const attack = kind === 'skill' ? kit.skill : kit.attack;
    const reach = kind === 'guard' || kind === 'dodge' ? 0 : (attack?.kind === 'melee' || attack?.kind === 'dash' ? attack.range + 0.8 : attack?.range ?? 2.6) + 0.6;
    const target = reach > 0 ? (lockedTarget && eligible(lockedTarget) && Math.hypot(lockedTarget.ai.x-player.position.x,lockedTarget.ai.z-player.position.z)<=reach ? lockedTarget : pickTarget(reach)) : null;
    const result = tryPlayerAttack(combat, role, kind, clock, !!target);
    if (!result.ok) {
      options.onMessage(result.reason);
      return { ok: false, reason: result.reason };
    }
    if(target)player.rotation.y=Math.atan2(target.ai.x-player.position.x,target.ai.z-player.position.z);
    if(kind==='guard'||kind==='dodge')pending=null;
    options.onAction(kind,result.attack);
    if(shared&&(kind==='guard'||kind==='dodge'))options.onDefense(kind);
    if (kind === 'guard') { options.onMessage('Guard up. The next hit is softened.'); return { ok: true }; }
    if (kind === 'dodge') { options.onMessage('Dodge!'); return { ok: true }; }
    if (!target || !result.attack) return { ok: true };
    const atk = result.attack;
    const variance = 0.92 + 0.16 * nextRng();
    const mult = elementMultiplier(kit.element, target.def.element);
    const damage = playerAttackDamage(combat, role, kind === 'skill' ? 'skill' : 'attack', target.ai.defense, mult, variance);
    lockUntil = clock + 5;
    lockedTarget = target;
    if(!shared&&target.def.boss&&!target.bossFight){
      const boss=BOSS_BY_ENEMY[target.def.id];
      if(boss)target.bossFight=createBossFight(boss,levelNow());
    }
    pending={target,attack:atk,damage,at:clock+atk.windUp,kind:kind==='skill'?'skill':'attack'};
    return { ok: true };
  }

  function releaseAttack() {
    if(!pending || clock<pending.at)return;
    const {target,attack,damage,kind}=pending;pending=null;
    const p=player.position;
    if(!contactInRange(Math.hypot(target.ai.x-p.x,target.ai.z-p.z),attack.range,!blockedByScene(p.x,p.z,target.ai.x,target.ai.z),eligible(target)))return;
    if(attack.projectile){
      const from={x:p.x,y:p.y+.2,z:p.z};
      const aimY=(target.model?.root.position.y??.12)+(target.def.boss?1.1:.65);
      const proj=createProjectile(from,{x:target.ai.x,z:target.ai.z},attack.projectile);
      const flight=Math.max(.05,Math.hypot(target.ai.x-p.x,target.ai.z-p.z)/attack.projectile.speed);
      proj.vy=(aimY-from.y)/flight-.5*proj.gravity*flight;
      const mesh=MeshBuilder.CreateSphere('Combat bolt',{diameter:attack.projectile.radius*1.6,segments:6},scene);
      mesh.material=boltMat;mesh.isPickable=false;mesh.position.set(proj.x,proj.y,proj.z);
      shots.push({proj,mesh,target,damage,kind});
    }else applyEnemyDamage(target,damage,kind);
  }

  function respawn(e: ActiveEnemy): void {
    e.ai = spawnAI(e.def,e.ai.homeX,e.ai.homeZ,clock,levelNow());
    e.deadAt = null;
    e.spawnKey=Date.now();
    e.supportUntil = 0;
    e.warned = '';
    e.bossFight = null;
  }

  function updateModel(e: ActiveEnemy, dt: number): void {
    const model = modelFor(e);
    const root = model.root;
    root.setEnabled(e.visible);
    if (!e.visible) return;
    const speed = e.ai.speedNow;
    const pace = Math.min(1, speed / 4);
    e.phase = advanceGait(e.phase, speed * dt, e.def.boss ? 1.3 : 0.85);
    const pose = gaitPose(e.phase, pace);
    model.legs.forEach((leg, i) => { leg.rotation.x = i === 0 ? pose.leftLeg : pose.rightLeg; });
    const hover = e.def.kind === 'flying' || e.def.kind === 'aquatic' || e.def.shape === 'wisp' ? model.hover + Math.sin(clock * 2.4 + e.ai.spawnAt) * 0.09 : 0.12;
    root.position.set(e.ai.x, (aquaticEnemy(e)?-.28:walkingSurface(e.ai.x,e.ai.z,.12)-.12) + hover + pose.bob * 0.4, e.ai.z);
    root.rotation.y = e.ai.yaw;
    root.rotation.x = 0;
    root.rotation.z = 0;
    const boss=e.bossFight,pattern=boss&&BOSS_BY_ENEMY[e.def.id]?.patterns[boss.patternIndex];
    if(boss&&pattern&&(boss.state==='warn'||boss.state==='recover')){
      const t=boss.state==='warn'?.45*Math.min(1,boss.timer/(pattern.windUp*(boss.enraged?.76:1))):.45+.55*Math.min(1,boss.timer/Math.max(.2,pattern.recover));
      const pose=attackPose(t);
      root.rotation.x=-pose.forward*.72;
      root.rotation.z=pose.twist*(pattern.kind==='charge'?.12:.3);
      root.position.y+=pose.lift*.65;
    }else if (e.ai.state === 'windup') {
      const pattern = e.bossFight ? null : e.def;
      const t = pattern ? e.ai.stateTime / Math.max(0.1, e.def.windUp) : 0;
      const lunge = attackPose(t);
      root.rotation.x = -lunge.forward * 0.5;
      root.rotation.z = Math.sin(t * Math.PI * 2) * 0.05;
    }
    if (e.ai.stagger > 0) root.rotation.z = Math.sin(e.ai.stagger * 40) * 0.09;
    model.wings.forEach((wing, i) => {
      const side = i === 0 ? -1 : 1;
      wing.rotation.z = side * (0.35 + 0.5 * Math.sin(clock * 11 + e.ai.spawnAt));
      wing.rotation.x = Math.cos(clock * 11 + e.ai.spawnAt) * 0.22;
    });
    if (model.tail) model.tail.rotation.y = Math.sin(clock * 4 + e.ai.spawnAt) * 0.35;
  }

  function syncSharedField(step:number):boolean {
    const online=options.sharedField();
    if(online!==shared){
      shared=online;lastSharedAt=-1;discardActions();
      for(const e of enemies){e.net=undefined;respawn(e);e.visible=false;e.model?.root.setEnabled(false);}
    }
    if(!shared)return false;
    let defeated=false;
    const vitals=options.fieldVitals();
    for(const vital of vitals){
      options.health.syncFieldHp(vital.hp);
      if(vital.error)options.onMessage(vital.error);
      if(vital.damage&&vital.enemyId){
        const def=enemies.find(e=>e.def.id===vital.enemyId)?.def;
        options.onMessage((def?.name??'Enemy')+' hits you for '+vital.damage+'.');
      }
      if(vital.defeated){
        defeated=true;discardActions();
        resolveDefeat(combat,roleFromArchetype(options.role()),0);
        options.onMessage('You were defeated. You wake up safely with no lost items.');
      }
    }
    const frame=options.sharedState();
    if(frame&&frame.at!==lastSharedAt){
      lastSharedAt=frame.at;
      const known=new Map(frame.enemies.map(e=>[e.id,e]));
      for(const e of enemies)e.net=known.get(e.def.id);
      if(!defeated&&!vitals.length&&frame.enemies.some(e=>e.owner===options.localId()))options.health.syncFieldHp(frame.hp);
    }
    for(const e of enemies){
      const v=e.net;
      if(!v){e.visible=false;e.model?.root.setEnabled(false);continue;}
      const a=e.ai,changed=e.spawnKey!==v.life;
      if(changed||Math.hypot(a.x-v.x,a.z-v.z)>9){
        a.x=v.x;a.z=v.z;a.yaw=v.yaw;e.spawnKey=v.life;e.phase=0;
      }else{
        const alpha=1-Math.exp(-step*11);
        a.x+=(v.x-a.x)*alpha;a.z+=(v.z-a.z)*alpha;
        a.yaw+=Math.atan2(Math.sin(v.yaw-a.yaw),Math.cos(v.yaw-a.yaw))*alpha;
      }
      const sameState=!changed&&a.state===v.state;
      a.hp=v.hp;a.maxHp=v.maxHp;a.state=v.state;
      a.stateTime=sameState?Math.min(v.stateTime+.24,Math.max(v.stateTime,a.stateTime+step)):v.stateTime;
      a.speedNow=v.speed;
      const b=v.boss,old=e.bossFight;
      e.bossFight=b?{...b,timer:!changed&&old&&old.state===b.state&&old.cycles===b.cycles&&old.patternIndex===b.patternIndex?Math.min(b.timer+.24,Math.max(b.timer,old.timer+step)):b.timer}:null;
      e.deadAt=null;
      a.stagger=Math.max(0,a.stagger-step);
    }
    return defeated;
  }
  function update(dt: number, paused = false, sharedNight = false, layer: CombatMedium = null): void {
    const step = Math.max(0, Math.min(FIXED_DT_CAP, dt));
    clock += step;
    night=sharedNight;
    const nextMedium=paused||!canSpawnAt(player.position.x,player.position.z)?null:layer;
    if (nextMedium!==medium || !nextMedium && cameraEngaged) discardActions();
    medium=nextMedium;
    const role = roleFromArchetype(options.role());
    if (role !== combat.role) combat = createCombatState(role);
    tickCombat(combat, role, step, true);
    companionGuard = Math.max(0, companionGuard - step);
    const p = player.position;
    const sharedDefeat=syncSharedField(step);
    if(sharedDefeat)medium=null;
    if(shared)warnings.length=0;

    // Sync the companion state with the chosen Amikin.
    const pet = options.getPet();
    if (pet && (pet.id !== companionPetId || !companion)) {
      companionPetId = pet.id;
      companion = createCompanionCombat(pet, p.x + 1.1, p.z, clock);
    } else if (!pet && companion) {
      companion = null;
      companionPetId = '';
    }

    // Stream enemies: build models only when close, update only the nearest few.
    const visibleNow: ActiveEnemy[] = [];
    for (const e of enemies) {
      if(shared&&(!e.net||e.ai.state==='dead'||e.ai.hp<=0)){e.visible=false;e.model?.root.setEnabled(false);continue;}
      if (!shared&&e.ai.state === 'dead' && e.deadAt !== null) {
        const left = respawnLeft(e.def, e.deadAt, clock);
        if (left <= 0) respawn(e);
        else continue;
      }
      const active = shared?!!e.net:isEnemyActive(e.def, night);
      const gap = Math.hypot(e.ai.x - p.x, e.ai.z - p.z);
      e.visible = active && gap <= STREAM_RADIUS;
      if (!e.visible) {
        e.model?.root.setEnabled(false);
        continue;
      }
      visibleNow.push(e);
    }
    if(!medium){for(const e of visibleNow.slice(0,MAX_AI_UPDATES))updateModel(e,step);return;}
    visibleNow.sort((a, b) => Math.hypot(a.ai.x - p.x, a.ai.z - p.z) - Math.hypot(b.ai.x - p.x, b.ai.z - p.z));

    for (let i = 0; i < visibleNow.length; i++) {
      const e = visibleNow[i];
      if(!medium)break;
      if (i < MAX_AI_UPDATES) {
        const gap = Math.hypot(e.ai.x - p.x, e.ai.z - p.z);
        if(shared){
          // Warnings, attack poses and damage now follow the shared server state.
          if(e.net?.owner===options.localId()){
            const b=e.bossFight,pattern=b&&BOSS_BY_ENEMY[e.def.id]?.patterns[b.patternIndex];
            if(b&&pattern&&b.state==='warn'){
              const remaining=Math.max(0,pattern.windUp*(b.enraged?.76:1)-b.timer);
              const radius=pattern.kind==='beam'||pattern.kind==='charge'?pattern.range:pattern.radius;
              warnings.push({x:e.ai.x,z:e.ai.z,radius,until:clock+remaining+.13});
              const key=pattern.id+':'+b.cycles;
              if(e.warned!==key){e.warned=key;options.onMessage(pattern.warning);}
            }else if(!b&&e.ai.state==='windup'){
              warnings.push({x:e.ai.x,z:e.ai.z,radius:e.def.attackRange+.8,until:clock+Math.max(0,e.def.windUp-e.ai.stateTime)+.13});
            }
          }
        }else if (gap <= UPDATE_RADIUS) {
          const ctx = contextFor(e, p);
          const events = stepEnemy(e.ai, ctx, step);
          for (const ev of events) {
            if (ev.type === 'attack' && eligible(e)) {
              const softened = clock < e.supportUntil ? 0.65 : 1;
              options.onMessage(e.def.name + ' hits you for ' + Math.round(ev.damage * softened) + '.');
              hurtPlayer(ev.damage * softened, guardActive());
            } else if (ev.type === 'warn' && eligible(e) && !e.bossFight) {
              warnings.push({ x: ev.x, z: ev.z, radius: ev.radius, until: clock + ev.remaining + 0.15 });
            }
          }
          // Boss pattern cycles: warned attacks, then a strike with clear text.
          const boss = BOSS_BY_ENEMY[e.def.id];
          if(boss && e.bossFight && !eligible(e))e.bossFight=null;
          if (boss && e.bossFight && eligible(e)) {
            e.bossFight.hp = e.ai.hp;
            e.bossFight.maxHp = e.ai.maxHp;
            e.bossFight.damage = e.ai.damage;
            const bossEvents = stepBossFight(e.bossFight, boss, step, { x: p.x, z: p.z, guarding: false }, { x: e.ai.x, z: e.ai.z });
            for (const bev of bossEvents) {
              if (bev.type === 'warn') {
                warnings.push({ x: bev.x, z: bev.z, radius: bev.radius, until: clock + bev.remaining + 0.1 });
                const key = bev.name + ':' + e.bossFight.cycles;
                if (e.warned !== key) {
                  e.warned = key;
                  options.onMessage(bev.warning);
                }
              } else if (bev.type === 'strike') {
                if (bev.hit && bev.damage > 0) {
                  options.onMessage(bev.name + ' hits you for ' + bev.damage + '.');
                  hurtPlayer(bev.damage, guardActive());
                } else {
                  options.onMessage('You dodged ' + bev.name + '.');
                }
              } else if (bev.type === 'enrage') {
                options.onMessage(bev.name + ' is enraged!');
              }
            }
          }
        }
        updateModel(e, step);
      } else {
        // Far enemies stay visible with their last pose, without AI cost.
        e.model?.root.setEnabled(true);
      }
    }

    if(!medium)return;
    releaseAttack();
    // Player projectiles: arc, gravity and hit radius.
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      const oldX=s.proj.x,oldZ=s.proj.z;
      stepProjectile(s.proj, step);
      s.mesh.position.set(s.proj.x, s.proj.y, s.proj.z);
      const t = s.target;
      const clear=!blockedByScene(oldX,oldZ,s.proj.x,s.proj.z);
      const hit = clear && eligible(t) && projectileHits(s.proj, { x: t.ai.x, y: (t.model?.root.position.y??.12)+(t.def.boss?1.1:.65), z: t.ai.z, radius: t.def.boss?1.3:1.05 });
      if (hit) {
        applyEnemyDamage(t,s.damage,s.kind);
        s.mesh.dispose();
        shots.splice(i, 1);
      } else if (!clear || !eligible(t) || s.proj.life <= 0 || !Number.isFinite(s.proj.x)) {
        s.mesh.dispose();
        shots.splice(i, 1);
      }
    }

    // Companion combat: independent movement, strikes, healing, guards and support.
    if (companion && pet && medium==='land') {
      const target = pickTarget(15, true);
      const events = stepCompanion(companion, pet, {
        now: clock, playerX: p.x, playerZ: p.z, playerHp: options.health.hp, playerMaxHp: 100,
        target: target ? { id: target.def.id, x: target.ai.x, z: target.ai.z } : null,
        allies: enemies.filter((e) => e.visible && alive(e)).slice(0, 3).map((e) => ({ x: e.ai.x, z: e.ai.z, radius: 0.8 })),
        canWalk: (x, z) => canWalkAt(x, z, false) && !blockedByScene(companion!.x, companion!.z, x, z),
      }, step);
      for (const ev of events) {
        if (ev.type === 'strike') {
          options.onCompanionAction?.(ev.skill?'ability':'strike');
          const t = enemies.find((e) => e.def.id === ev.targetId);
          if (t && eligible(t)) applyEnemyDamage(t,ev.damage,ev.skill?'companion-skill':'companion',pet);
        } else if (ev.type === 'heal') {
          if(shared)options.onDefense('companion-heal',pet.id);
          else if (options.health.heal(ev.amount)) options.onMessage(pet.name + ' heals you for ' + ev.amount + ' HP.');
        } else if (ev.type === 'guard') {
          options.onCompanionAction?.('guard');
          if(shared)options.onDefense('companion-guard',pet.id);
          else {companionGuard = Math.max(companionGuard, ev.duration);options.onMessage(pet.name + ' guards you.');}
        } else if (ev.type === 'support') {
          const t = enemies.find((e) => e.def.id === ev.targetId);
          if (t) {
            if(shared)options.onDefense('companion-support',pet.id);
            else {t.supportUntil = clock + ev.duration;options.onMessage(pet.name + ' weakens ' + t.def.name + '.');}
          }
        }
      }
    }

    // Combat camera: keep both fighters in view, nudge only when the enemy blocks.
    const engaged = pickTarget(23, true);
    cameraEngaged = !!engaged;
    if (engaged) {
      const current = { alpha: camera.alpha, beta: camera.beta, radius: camera.radius, target: { x: camera.target.x, y: camera.target.y, z: camera.target.z } };
      const limits = {
        lowerRadius: camera.lowerRadiusLimit ?? 7,
        upperRadius: camera.upperRadiusLimit ?? 32,
        lowerBeta: camera.lowerBetaLimit ?? 0.35,
        upperBeta: camera.upperBetaLimit ?? 1.48,
      };
      const view = combatView(
        { x: p.x, y: p.y, z: p.z },
        { x: engaged.ai.x, y: 1, z: engaged.ai.z },
        current, limits, engaged.def.boss ? 1.5 : 1,
        { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      ).view;
      const next = blendCamera(current, view, step, 3.4);
      camera.alpha = next.alpha;
      camera.beta = next.beta;
      camera.radius = next.radius;
      camera.target.set(next.target.x, next.target.y, next.target.z);
    }

    // Show one clear attack warning ring at the most urgent threat.
    while (warnings.length && warnings[0].until <= clock) warnings.shift();
    const warn = warnings.find((w) => w.until > clock);
    if (warn) {
      const r = Math.max(0.6, warn.radius);
      warningRing.setEnabled(true);
      warningRing.position.set(warn.x, 0.18, warn.z);
      warningRing.scaling.setAll(r);
      warningMat.alpha = 0.3 + 0.24 * (0.5 + 0.5 * Math.sin(clock * 14));
      warningRing.rotation.y = clock * 1.4;
    } else {
      warningRing.setEnabled(false);
    }
    if (warnings.length > 24) warnings.splice(0, warnings.length - 24);
  }

  function offers(offer: (title: string, caption: string, perform: () => void, priority?: number) => void): void {
    if(!medium)return;
    if (cameraEngaged && lockedTarget && eligible(lockedTarget)) {
      const gap = Math.hypot(lockedTarget.ai.x - player.position.x, lockedTarget.ai.z - player.position.z);
      offer('Attack', lockedTarget.def.name + ' · ' + Math.ceil(lockedTarget.ai.hp) + ' HP · ' + CLASS_KITS[combat.role].attack.name, () => strike('attack'), 6.2 - gap * 0.05);
    }
    for (const e of enemies) {
      if (!eligible(e)) continue;
      const gap = Math.hypot(e.ai.x - player.position.x, e.ai.z - player.position.z);
      const reach = e.def.boss ? 8 : 5;
      if (gap > reach) continue;
      offer(
        e.def.boss ? 'Boss fight' : 'Fight',
        e.def.name + ' · Lv ' + enemyStats(e.def, levelNow()).level + ' · ' + Math.ceil(e.ai.hp) + ' HP',
        () => {
          if (!shared && e.def.boss && !e.bossFight) {
            const boss = BOSS_BY_ENEMY[e.def.id];
            if (boss) e.bossFight = createBossFight(boss, levelNow());
          }
          lockedTarget = e;
          lockUntil = clock + 6;
          const res = strike('attack');
          if (res.ok) options.onMessage('You attack ' + e.def.name + ' with ' + CLASS_KITS[combat.role].attack.name + '.');
        },
        5.4 - gap * 0.1,
      );
    }
  }

  return {
    update,
    offers,
    strike,
    get status(){
      const kit=CLASS_KITS[combat.role];
      const target=pickTarget(Math.max(kit.attack.range,kit.skill.range)+.6)??pickTarget(14,true);
      return {available:!!target&&!!medium,engaged:cameraEngaged,target:target?.def.name??'',hp:target?.ai.hp??0,maxHp:target?.ai.maxHp??0,
        mana:combat.mana,maxMana:combat.maxMana,stamina:combat.stamina,maxStamina:combat.maxStamina,
        guarding:combat.guarding,attack:kit.attack.name,skill:kit.skill.name,attackReady:clock>=combat.attackReadyAt&&!pending,skillReady:clock>=combat.skillReadyAt&&!pending,dodgeReady:clock>=combat.dodgeReadyAt};
    },
    get cameraEngaged() {
      return cameraEngaged;
    },
    get role() {
      return combat.role;
    },
    get kit() {
      return CLASS_KITS[combat.role];
    },
    get combat() {
      return combat;
    },
    companionTarget():{x:number;z:number}|null {const target=medium==='land'?pickTarget(15,true):null;return target?{x:target.ai.x,z:target.ai.z}:null;},
    companionPoint(): { x: number; z: number } | null {
      if (!companion || medium!=='land' || !cameraEngaged) return null;
      const target = pickTarget(15, true);
      return target ? { x: companion.x, z: companion.z } : null;
    },
    get sharedThreat(){return shared&&enemies.some(e=>e.net&&e.net.hp>0&&(!e.net.owner||e.net.owner===options.localId())&&Math.hypot(e.ai.x-player.position.x,e.ai.z-player.position.z)<e.def.detect+4);},
    snapshots(){return enemies.map(e=>({id:e.def.id,name:e.def.name,kind:e.def.kind,x:e.ai.x,z:e.ai.z,homeX:e.ai.homeX,homeZ:e.ai.homeZ,hp:e.ai.hp,maxHp:e.ai.maxHp,visible:e.visible,state:e.ai.state}));},
    stats() {
      return {
        total: enemies.length,
        visible: enemies.filter((e) => e.visible).length,
        updated: Math.min(MAX_AI_UPDATES, enemies.filter((e) => e.visible).length),
        boss: enemies.filter((e) => e.def.boss).length,
        night,
      };
    },
  };
}

