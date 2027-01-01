// Server-owned player field resources, defense and attack validation. Client HP
// and damage numbers are never trusted. Field health is separate from practice.
import { ENEMY_BY_ID, isEnemyActive, enemyStats } from '../src/enemy-roster.ts';
import { CLASS_KITS, createCombatState, roleFromArchetype, tickCombat, tryPlayerAttack, playerAttackDamage, enemyHitPlayer, resolveDefeat } from '../src/combat-system.ts';
import { damageEnemy } from '../src/enemy-ai.ts';
import { ALL_PETS, elementMultiplier } from '../src/pet-catalog.ts';
import { companionRole } from '../src/mystic-companion.ts';
import { combatPresence, worldPosition } from '../src/world-protocol.ts';
import { aquaticEnemy, combatWalkAt } from '../src/combat-nav.ts';
import { worldCycle } from '../src/night-world.ts';
import { combatReward } from './combat.js';

const pets=new Map(ALL_PETS.map(p=>[p.id,p]));
const fail=(error,extra={})=>({ok:false,error,...extra});
const within=(a,b,range)=>Math.hypot(a.x-b.x,a.z-b.z)<=range;
const finitePoint=p=>p&&worldPosition(p.x,p.z);
const validId=id=>/^[a-zA-Z0-9_-]{1,48}$/.test(String(id??''));

export function validCombatPresence(p){
  return combatPresence(p)&&combatWalkAt(p.x,p.z,p.mode!=='land');
}
export function fieldResources(player,at){
  const role=roleFromArchetype(player.look?.archetype||player.character);
  const kit=CLASS_KITS[role];
  let data=player.fieldCombat;
  if(!data||!data.resource)data=player.fieldCombat={recent:[],resource:createCombatState(role),updatedAt:at,petReadyAt:0,petSkillReadyAt:0};
  // Migrate old private-enemy storage. Only the room may own enemy HP now.
  delete data.enemies;
  if(!Number.isFinite(data.hp))data.hp=100;
  if(!Number.isFinite(data.lastDamageAt))data.lastDamageAt=at;
  if(!Number.isFinite(data.restAt))data.restAt=at;
  const elapsed=Math.max(0,Math.min(60,(at-(data.updatedAt||at))/1000));
  let state=data.resource;
  if(state.role!==role){
    const next=createCombatState(role);
    next.mana=Math.min(next.maxMana,state.mana);next.stamina=Math.min(next.maxStamina,state.stamina);
    for(const k of ['attackReadyAt','skillReadyAt','dodgeReadyAt','guardTime','guarding','dodgeTime','invulnerable','lastActionAt'])next[k]=state[k];
    state=next;data.resource=state;
  }
  // tickCombat deliberately caps frame dt; advance elapsed wall time in bounded
  // increments. Resource regeneration is calculated once, not per packet.
  tickCombat(state,role,Math.min(.1,elapsed),false);
  const remainder=Math.max(0,elapsed-.1);
  for(const k of ['guardTime','dodgeTime','invulnerable','shield'])state[k]=Math.max(0,(state[k]||0)-remainder);
  if(state.guardTime<=0)state.guarding=false;
  state.mana=Math.min(kit.maxMana,state.mana+kit.manaRegen*elapsed);
  state.stamina=Math.min(kit.maxStamina,state.stamina+kit.staminaRegen*elapsed);
  data.updatedAt=at;
  if(!Array.isArray(data.recent))data.recent=[];
  return {data,state,role,kit};
}
const remember=(data,id)=>{data.recent.push(id);if(data.recent.length>64)data.recent.shift();};
export function fieldHp(player){const v=player?.fieldCombat?.hp;return Number.isFinite(v)?Math.max(0,Math.min(100,v)):100;}

export function fieldDefense(player,presence,req,at,enemy){
  if(!validCombatPresence(presence))return fail('Combat is unavailable here.');
  if(!validId(req.id))return fail('Invalid action ID.');
  const {data,state,role}=fieldResources(player,at);
  if(data.recent.includes(req.id))return fail('Action already processed.');
  if(req.action==='guard'||req.action==='dodge'){
    const result=tryPlayerAttack(state,role,req.action,at/1000);
    if(!result.ok)return fail(result.reason);
  }else{
    // Companion support uses the same global special-ability cooldown, even
    // when the player switches companions; no arbitrary heal amount.
    const pet=pets.get(req.petId);
    if(!pet||!enemy||enemy.owner!==player.id||presence.mode!=='land'||!within(presence,enemy.ai,18))return fail('No active companion encounter.');
    const ability=companionRole(pet);
    if(at<(data.petSkillReadyAt||0))return fail('Companion is recovering.');
    if(req.action==='companion-heal'&&ability==='healer'&&data.hp<70){
      data.hp=Math.min(100,data.hp+Math.max(8,Math.round(100*(.22+.02*pet.stats.hp/100))));
      data.petSkillReadyAt=at+7000;
    }else if(req.action==='companion-guard'&&ability==='guardian'){
      data.petGuardUntil=at+3000;data.petSkillReadyAt=at+8000;
    }else if(req.action==='companion-support'&&ability==='support'){
      enemy.supportUntil=at+3000;data.petSkillReadyAt=at+7000;
    }else return fail('Companion ability unavailable.');
  }
  remember(data,req.id);return {ok:true,hp:data.hp};
}

/** The enemy's actual position, life, ownership and HP come only from the room. */
export function fieldCombatHit(player,presence,request,at,dayMinutes,enemy){
  if(!validCombatPresence(presence))return fail('Combat is unavailable here.');
  const def=ENEMY_BY_ID[request?.enemyId];
  if(!def||!enemy||enemy.ai.def.id!==def.id)return fail('Unknown enemy.');
  if(!isEnemyActive(def,worldCycle(at,dayMinutes).hostile))return fail('Creature is not active.');
  if(enemy.deadUntil>at||enemy.ai.state==='dead')return fail('Enemy is recovering.',{hp:0,respawnMs:Math.max(0,enemy.deadUntil-at)});
  if(enemy.owner&&enemy.owner!==player.id)return fail('Another explorer is in this solo encounter.');
  if(request.life!==undefined&&request.life!==enemy.life)return fail('That enemy life has ended.');
  const kind=request.action;
  if(!['attack','skill','companion','companion-skill'].includes(kind)||!validId(request.id))return fail('Invalid action.');
  const target=enemy.ai;
  const water=aquaticEnemy(def);
  if((presence.mode==='land')===water||!combatWalkAt(target.x,target.z,water))return fail('Invalid encounter location.');
  // Ignore client target coordinates completely for reach. Verify against
  // the actual room position and bounded pet location.
  const {data,state,role,kit}=fieldResources(player,at);
  if(data.recent.includes(request.id))return fail('Action already processed.');
  const isPet=kind.startsWith('companion');
  let pet=null;
  if(isPet){
    pet=pets.get(request.petId);
    const companion={x:request.petX,z:request.petZ};
    if(water||!pet||!finitePoint(companion)||!within(presence,companion,17)||!within(companion,target,3.1)||!within(presence,target,18))
      return fail('Companion is out of range.');
    if(kind==='companion-skill'&&!['striker','healer'].includes(companionRole(pet)))return fail('Companion skill does not strike.');
  }else if(!within(presence,target,(kind==='skill'?kit.skill:kit.attack).range+1.4)){
    return fail('Enemy is out of range.');
  }
  let raw;
  if(isPet){
    const readyKey=kind==='companion-skill'?'petSkillReadyAt':'petReadyAt';
    if(at<(data[readyKey]||0))return fail('Companion is recovering.');
    if(kind==='companion-skill'){
      const healer=companionRole(pet)==='healer';
      raw=Math.round(pet.stats.attack*(healer?1.25:1.5));data[readyKey]=at+(healer?6000:5000);
    }else{
      raw=Math.max(1,Math.round(pet.stats.attack*.85));data[readyKey]=at+Math.max(900,2600-pet.stats.speed/22*1000);
    }
  }else{
    const result=tryPlayerAttack(state,role,kind,at/1000,true);
    if(!result.ok)return fail(result.reason);
    raw=playerAttackDamage(state,role,kind,target.defense,elementMultiplier(kit.element,def.element),1);
  }
  if(!enemy.owner){
    enemy.owner=player.id;enemy.ownerSince=at;target.state='chase';target.stateTime=0;
    const stats=enemyStats(def,player.level);
    target.maxHp=stats.hp;target.hp=stats.hp;target.damage=stats.damage;target.defense=stats.defense;
  }
  enemy.lastHitAt=at;
  const before=target.hp;
  const result=damageEnemy(target,raw,at/1000);
  const damage=before-target.hp;
  remember(data,request.id);
  let reward;
  if(result.dead){
    enemy.deadUntil=at+def.respawn*1000;enemy.owner=null;enemy.boss=null;
    reward=combatReward(player,def.id,def.id+':'+enemy.life,at);
    if(!reward.ok)reward={xp:0,coins:0,reason:reward.error};
  }
  return {ok:true,enemyId:def.id,life:enemy.life,hp:target.hp,maxHp:target.maxHp,damage,reward,respawnMs:result.dead?def.respawn*1000:0};
}

export function applyFieldDamage(player,presence,enemy,amount,at){
  if(!validCombatPresence(presence)||enemy.owner!==player.id)return null;
  const {data,state,role,kit}=fieldResources(player,at);
  const softened=at<(enemy.supportUntil||0)?.65:1;
  const raw=Math.max(1,Math.round(amount*softened*100/(100+kit.defense*2)));
  const damage=enemyHitPlayer(state,raw,state.guarding||at<(data.petGuardUntil||0));
  if(damage>0){data.hp=Math.max(0,data.hp-damage);data.lastDamageAt=at;data.restAt=at;}
  let defeated=false;
  if(data.hp<=0){
    defeated=true;data.hp=resolveDefeat(state,role,0).hp;data.updatedAt=at;
    data.petGuardUntil=0;
  }
  return {hp:data.hp,damage,defeated,enemyId:enemy.ai.def.id};
}
export function restFieldPlayer(player,at,engaged){
  const before=fieldHp(player);
  if(before>=100)return null;
  const {data}=fieldResources(player,at);
  if(engaged){data.restAt=at;return null;}
  if(at-Math.max(data.lastDamageAt,data.restAt)<5000)return null;
  // No offline fast-forward; recovery occurs only while present and unengaged.
  data.hp=Math.min(100,before+5);data.restAt=at;return data.hp;
}
