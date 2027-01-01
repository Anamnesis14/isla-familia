// One authoritative enemy roster for the world. Each encounter is exclusively
// owned by one explorer, so there are no group fights or shared scoring.
import { ENEMIES, enemyStats, isEnemyActive } from '../src/enemy-roster.ts';
import { combatAnchor, combatWalkAt, aquaticEnemy } from '../src/combat-nav.ts';
import { createEnemyAI, stepEnemy } from '../src/enemy-ai.ts';
import { BOSS_BY_ENEMY, createBossFight, stepBossFight, checkBossEnrage } from '../src/boss-battles.ts';
import { worldCycle } from '../src/night-world.ts';
import { validCombatPresence, fieldCombatHit, fieldDefense, applyFieldDamage, fieldHp, restFieldPlayer } from './field-combat.js';

const STREAM=80, SIMULATE=60, STEP_MS=240, LEASH=36, DISCONNECT_GRACE=8000;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const mediumMatches=(p,e)=>(p.mode!=='land')===aquaticEnemy(e.ai.def);
const eligible=(p,e)=>!!p&&!p.guest&&validCombatPresence(p)&&mediumMatches(p,e);
function freshEnemy(def,anchor,at,level=1){
  const ai=createEnemyAI(def,anchor.x,anchor.z,at/1000,enemyStats(def,level));
  ai.homeX=anchor.x;ai.homeZ=anchor.z;
  return {ai,life:at,owner:null,ownerSince:0,ownerMissingAt:0,lastHitAt:0,deadUntil:0,supportUntil:0,boss:null};
}
export class SharedFieldRoom {
  constructor(saved=[],at=Date.now()){
    this.enemies=new Map();
    this.lastTick=at;this.lastSave=at;this.restChecks=new Map();
    this.hpCache=new Map();this.lastSnapshot=new Map();
    const old=new Map(saved.map(e=>[e.id,e.data]));
    for(const def of ENEMIES){
      const anchor=combatAnchor(def);
      if(!anchor)continue;
      let e=freshEnemy(def,anchor,at);
      const prior=old.get(def.id);
      if(prior&&prior.ai&&Number.isFinite(prior.life)&&combatWalkAt(prior.ai.x,prior.ai.z,aquaticEnemy(def))){
        e={...e,...prior,ai:{...e.ai,...prior.ai,def,homeX:anchor.x,homeZ:anchor.z}};
      }
      this.enemies.set(def.id,e);
    }
  }
  serialize(e){
    const {def,...ai}=e.ai;
    return {...e,ai};
  }
  reset(e,at){
    const anchor={x:e.ai.homeX,z:e.ai.homeZ};
    Object.assign(e,freshEnemy(e.ai.def,anchor,Math.max(at,e.life+1)));
  }
  ownedBy(id){return [...this.enemies.values()].find(e=>e.owner===id)??null;}
  setHp(id,hp){this.hpCache.set(id,hp);}
  forget(id){this.lastSnapshot.delete(id);this.restChecks.delete(id);this.hpCache.delete(id);}
  view(peer,at,dayMinutes){
    const night=worldCycle(at,dayMinutes).hostile;
    const enemies=[];
    if(!peer.hidden){
      for(const e of this.enemies.values()){
        const a=e.ai;
        if(!isEnemyActive(a.def,night)||gap(peer,a)>STREAM)continue;
        enemies.push({id:a.def.id,life:e.life,x:a.x,z:a.z,yaw:a.yaw,hp:a.hp,maxHp:a.maxHp,state:a.state,
          stateTime:a.stateTime,speed:a.speedNow,owner:e.owner,deadUntil:e.deadUntil,boss:e.boss});
      }
    }
    return {t:'field-state',at,enemies,hp:this.hpCache.get(peer.id)??100};
  }
  acquire(e,peer,record,at){
    if(e.owner)return e.owner===peer.id;
    if(this.ownedBy(peer.id))return false;
    e.owner=peer.id;e.ownerSince=at;e.ownerMissingAt=0;
    const a=e.ai,stats=enemyStats(a.def,record?.level??peer.level??1);
    a.maxHp=stats.hp;a.hp=stats.hp;a.damage=stats.damage;a.defense=stats.defense;
    a.state='chase';a.stateTime=0;
    if(a.def.boss){const boss=BOSS_BY_ENEMY[a.def.id];if(boss)e.boss=createBossFight(boss,record?.level??1);}
    return true;
  }
  hit(record,presence,request,at,dayMinutes){
    const e=this.enemies.get(request.enemyId);
    if(!e)return {ok:false,error:'Unknown enemy.'};
    if(this.ownedBy(record.id)&&e.owner!==record.id)return {ok:false,error:'Finish your current solo encounter first.'};
    const result=fieldCombatHit(record,presence,request,at,dayMinutes,e);
    // Acquiring via a ranged/companion strike also starts the boss pattern,
    // without refilling damage already dealt.
    if(result.ok&&e.owner&&e.ai.def.boss&&!e.boss){
      const def=BOSS_BY_ENEMY[e.ai.def.id];if(def)e.boss=createBossFight(def,record.level);
    }
    if(result.ok)this.setHp(record.id,fieldHp(record));
    return result;
  }
  defend(record,peer,request,at){
    const result=fieldDefense(record,peer,request,at,this.ownedBy(peer.id));
    if(result.ok)this.setHp(record.id,fieldHp(record));
    return result;
  }
  /** Drive the room only while movement/watch packets arrive. A bounded
   * elapsed-time step prevents idle catch-up attacks after reconnection. */
  advance(peers,at,dayMinutes,io){
    const elapsed=at-this.lastTick;
    if(elapsed<STEP_MS)return false;
    this.lastTick=at;
    const night=worldCycle(at,dayMinutes).hostile;
    const allAuthenticated=peers.filter(p=>!p.player.guest);
    const allById=new Map(allAuthenticated.map(p=>[p.player.id,p]));
    const authenticated=allAuthenticated.filter(p=>!p.player.hidden);
    const active=authenticated.filter(p=>p.player.last===undefined||at-p.player.last<7000);
    const byId=new Map(active.map(p=>[p.player.id,p]));
    const dt=Math.min(.48,elapsed/1000);
    const steps=Math.max(1,Math.ceil(dt/.08)),step=dt/steps;
    for(const e of this.enemies.values()){
      const a=e.ai,def=a.def;
      if(e.deadUntil>at)continue;
      if(a.state==='dead'){this.reset(e,at);io.persist(e);continue;}
      if(!isEnemyActive(def,night)){
        if(e.owner){this.reset(e,at);io.persist(e);}
        continue;
      }
      // Limit simulation to the terrain patches used by nearby explorers.
      const nearby=active.filter(p=>gap(p.player,a)<SIMULATE||gap(p.player,{x:a.homeX,z:a.homeZ})<SIMULATE);
      if(!nearby.length&&!e.owner)continue;
      let target=e.owner?byId.get(e.owner):null;
      if(e.owner){
        if(!target){
          const connected=allById.get(e.owner);
          if(connected?.player.hidden){this.reset(e,at);io.persist(e);continue;}
          if(!e.ownerMissingAt)e.ownerMissingAt=at;
          if(at-e.ownerMissingAt>=DISCONNECT_GRACE){this.reset(e,at);io.persist(e);}
          continue;
        }
        e.ownerMissingAt=0;
        if(!eligible(target.player,e)||gap(target.player,a)>Math.max(def.detect*1.9,24)||
          gap(a,{x:a.homeX,z:a.homeZ})>LEASH){
          this.reset(e,at);io.persist(e);continue;
        }
      }else{
        // Deterministic nearest explorer; already engaged players do not
        // attract another foe, and other explorers cannot steal this one.
        target=nearby.filter(p=>eligible(p.player,e)&&!this.ownedBy(p.player.id)&&gap(p.player,a)<=def.detect)
          .sort((x,y)=>gap(x.player,a)-gap(y.player,a)||x.player.id.localeCompare(y.player.id))[0]??null;
        if(target)this.acquire(e,target.player,io.read(target.player.id),at);
      }
      const p=target?.player??{x:a.homeX,z:a.homeZ};
      let defeat=false;
      const hit=(damage)=>{
        if(!target||defeat)return;
        const record=io.read(p.id);if(!record)return;
        const vital=applyFieldDamage(record,p,e,damage,at);
        if(!vital)return;
        this.setHp(p.id,vital.hp);io.write(record);
        io.vital(target,vital);
        if(vital.defeated){defeat=true;this.reset(e,at);io.persist(e);}
      };
      for(let i=0;i<steps&&!defeat;i++){
        const events=stepEnemy(a,{now:at/1000-(steps-i-1)*step,playerX:p.x,playerZ:p.z,
          playerSafe:!target,canWalk:(x,z)=>combatWalkAt(x,z,aquaticEnemy(def))&&gap({x,z},{x:a.homeX,z:a.homeZ})<=LEASH,
          safeZone:(x,z)=>!combatWalkAt(x,z,aquaticEnemy(def)),night,guarding:false,bossPatternAttack:!!e.boss},step);
        for(const ev of events)if(ev.type==='attack')hit(ev.damage);
        if(defeat)break;
        if(e.boss&&target){
          const boss=BOSS_BY_ENEMY[def.id];
          e.boss.hp=a.hp;e.boss.maxHp=a.maxHp;e.boss.damage=a.damage;
          checkBossEnrage(e.boss,boss);
          for(const ev of stepBossFight(e.boss,boss,step,p,a))if(ev.type==='strike'&&ev.hit)hit(ev.damage);
        }
      }
    }
    // Rest only outside encounters, at most once every five seconds.
    for(const peer of active){
      const p=peer.player;
      if(at-(this.restChecks.get(p.id)??0)<5000)continue;
      this.restChecks.set(p.id,at);
      if((this.hpCache.get(p.id)??100)>=100)continue;
      const record=io.read(p.id);if(!record)continue;
      const engaged=!!this.ownedBy(p.id);
      const hp=restFieldPlayer(record,at,engaged);
      if(hp!==null||engaged){io.write(record);if(hp!==null){this.setHp(p.id,hp);io.vital(peer,{hp});}}
    }
    const persist=at-this.lastSave>=5000;
    if(persist){
      this.lastSave=at;
      for(const e of this.enemies.values())if(e.owner||e.deadUntil>at||active.some(p=>gap(p.player,e.ai)<SIMULATE))io.persist(e);
    }
    for(const peer of authenticated){
      const view=this.view(peer.player,at,dayMinutes);
      if(view.enemies.length||at-(this.lastSnapshot.get(peer.player.id)??0)>=1200){
        this.lastSnapshot.set(peer.player.id,at);io.snapshot(peer,view);
      }
    }
    return true;
  }
}
