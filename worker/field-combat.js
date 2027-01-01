// The worker owns persistent enemy HP, attack budgets, cooldown, and reward issuance.
// Movement uses the authenticated socket attachment, never a claimed player position.
import { ENEMIES, enemyStats, canSpawnAt } from '../src/enemy-roster.ts';
import { CLASS_KITS, createCombatState, roleFromArchetype, tryPlayerAttack, playerAttackDamage } from '../src/combat-system.ts';
import { ALL_PETS, elementMultiplier } from '../src/pet-catalog.ts';
import { companionRole } from '../src/mystic-companion.ts';
import { combatPresence, worldPosition } from '../src/world-protocol.ts';
import { worldCycle } from '../src/night-world.ts';
import { combatReward } from './combat.js';

const roster=new Map(ENEMIES.map(e=>[e.id,e]));
const pets=new Map(ALL_PETS.map(p=>[p.id,p]));
const fail=(error,extra={})=>({ok:false,error,...extra});
const within=(a,b,range)=>Math.hypot(a.x-b.x,a.z-b.z)<=range;
const finitePoint=p=>p&&worldPosition(p.x,p.z);
const SESSION_IDLE_MS=90000;
export function fieldCombatHit(player,presence,request,at,dayMinutes=40){
  if(!combatPresence(presence))return fail('Combat is unavailable here.');
  const def=roster.get(request?.enemyId);
  if(!def)return fail('Unknown enemy.');
  const kind=request.action;
  if(!['attack','skill','companion','companion-skill'].includes(kind))return fail('Unknown action.');
  const target={x:request.x,z:request.z};
  const water=def.kind==='aquatic'||def.shape==='tide';
  if((presence.mode==='land')===water||!finitePoint(target)||!canSpawnAt(target.x,target.z)||
    !within(def,target,40+def.homeRadius+def.detect*1.7))return fail('Invalid encounter location.');
  if(def.kind==='night'&&!worldCycle(at,dayMinutes).hostile)return fail('This creature appears at night.');
  if(!/^[a-zA-Z0-9_-]{1,48}$/.test(String(request.id??'')))return fail('Invalid action ID.');
  const role=roleFromArchetype(player.look?.archetype||player.character);
  const kit=CLASS_KITS[role];
  const isPet=kind.startsWith('companion');
  let pet=null;
  if(isPet){
    pet=pets.get(request.petId);
    const companion={x:request.petX,z:request.petZ};
    if(water||!pet||!finitePoint(companion)||!within(presence,companion,17)||!within(companion,target,3.1)||!within(presence,target,18))
      return fail('Companion is out of range.');
    if(kind==='companion-skill'&&!['striker','healer'].includes(companionRole(pet)))return fail('Companion skill does not strike.');
  }else if(!within(presence,target,(kind==='skill'?kit.skill:kit.attack).range+2.8)){
    return fail('Enemy is out of range.');
  }
  const data=player.fieldCombat??={enemies:{},recent:[],resource:createCombatState(role),updatedAt:at,petReadyAt:0,petSkillReadyAt:0};
  if(data.recent.includes(request.id))return fail('Action already processed.');
  const lastKill=Number(player.combatLastKill?.[def.id]||0);
  if(lastKill&&at-lastKill<def.respawn*1000)return fail('Enemy is recovering.',{hp:0,respawnMs:def.respawn*1000-(at-lastKill)});
  let encounter=data.enemies[def.id];
  if(!encounter||at-encounter.touched>SESSION_IDLE_MS||(encounter.hp<=0&&at>=encounter.respawnAt)){
    const stats=enemyStats(def,player.level);
    encounter={hp:stats.hp,maxHp:stats.hp,defense:stats.defense,spawnedAt:at,touched:at,respawnAt:0};
  }
  if(encounter.hp<=0)return fail('Enemy is recovering.',{hp:0,respawnMs:Math.max(0,encounter.respawnAt-at)});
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
    let state=data.resource;
    // A cosmetic/class change does not reset the server's action budget.
    const delta=Math.max(0,Math.min(60,(at-data.updatedAt)/1000));
    if(state.role!==role){
      const next=createCombatState(role);
      next.mana=Math.min(next.maxMana,state.mana);next.stamina=Math.min(next.maxStamina,state.stamina);
      next.attackReadyAt=state.attackReadyAt;next.skillReadyAt=state.skillReadyAt;state=next;
    }
    state.mana=Math.min(kit.maxMana,state.mana+kit.manaRegen*delta);
    state.stamina=Math.min(kit.maxStamina,state.stamina+kit.staminaRegen*delta);
    data.updatedAt=at;data.resource=state;
    const result=tryPlayerAttack(state,role,kind,at/1000,true);
    if(!result.ok)return fail(result.reason);
    raw=playerAttackDamage(state,role,kind,encounter.defense,elementMultiplier(kit.element,def.element),1);
  }
  const damage=Math.min(encounter.hp,Math.max(1,Math.round(raw*100/(100+encounter.defense*2))));
  encounter.hp-=damage;encounter.touched=at;
  data.enemies[def.id]=encounter;
  data.recent.push(request.id);if(data.recent.length>64)data.recent.shift();
  let reward;
  if(encounter.hp===0){
    encounter.respawnAt=at+def.respawn*1000;
    reward=combatReward(player,def.id,def.id+':'+encounter.spawnedAt,at);
    if(!reward.ok)reward={xp:0,coins:0,reason:reward.error};
  }
  return {ok:true,enemyId:def.id,hp:encounter.hp,maxHp:encounter.maxHp,damage,reward,respawnMs:encounter.hp===0?def.respawn*1000:0};
}
