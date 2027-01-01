import { duelFlee,fieldEnemyHit,fieldHeroHit,fieldPetHit,fieldStatusTick,type DuelState } from './pet-duel.ts';
import type { FieldAction } from './field-combat';
export const HERO_MELEE_RANGE=2.1,HERO_RANGED_RANGE=6.4,COMPANION_RANGE=1.95,ENEMY_REACH=2.05;
export const HERO_CONTACT=.48,PET_CONTACT=.58,ENEMY_WINDUP=.72;
export const COMBAT_LEASH=9;
export type Target='hero'|'pet';
type Contact={heroDistance:number;petDistance:number;heroClear:boolean;petClear:boolean};
type Slot={age:number;hit:boolean;kind:'hero'|'strike'|'ability'};
export type CombatEvent={kind:'hero-hit'|'hero-miss'|'pet-hit'|'pet-miss'|'enemy-windup'|'enemy-hit'|'enemy-miss'|'enemy-block'|'enemy-stunned'|'status';target?:Target};
/** A bounded camera bias leaves the explorer in view and respects manual orbit. */
export function combatFocusOffset(px:number,pz:number,fx:number,fz:number){
 const dx=fx-px,dz=fz-pz,d=Math.hypot(dx,dz),factor=Math.min(.4,2.2/Math.max(d,.001));
 return {x:dx*factor,z:dz*factor};
}
/** Continuous solo encounter simulation. All timers use simulation seconds. */
export function createRealtimeCombat(d:DuelState){
 let hero:Slot|null=null,pet:Slot|null=null,guard=0,guardCooldown=0;
 let enemyDelay=1.05,windup=0,target:Target|null=null,attacks=0,statusTime=0;
 const epsilon=1e-7;
 const range=(c:Contact,t:Target)=>t==='hero'?c.heroDistance:c.petDistance;
 const clear=(c:Contact,t:Target)=>t==='hero'?c.heroClear:c.petClear;
 const petSupport=()=>['guard','heal'].includes(d.pet.abilityEffect);
 function canRequest(kind:FieldAction){
  if(d.over)return false;
  if(kind==='run')return true;
  if(kind==='hero')return !!d.hero&&d.hero.hp>0&&!hero&&guard<=epsilon;
  if(kind==='guard')return !!d.hero&&d.hero.hp>0&&!hero&&guardCooldown<=epsilon;
  return d.pet.hp>0&&!pet&&(kind!=='ability'||d.cooldown<=epsilon);
 }
 function request(kind:FieldAction){
  if(!canRequest(kind))return false;
  if(kind==='run'){duelFlee(d);hero=pet=null;guard=windup=0;target=null;return true;}
  if(kind==='guard'){guard=.98;guardCooldown=2.6;d.log.push('Guard ready.');}
  else if(kind==='hero')hero={kind,age:0,hit:false};
  else pet={kind,age:0,hit:false};
  return true;
 }
 function update(dt:number,c:Contact):CombatEvent[]{
  const events:CombatEvent[]=[];
  if(d.over||!Number.isFinite(dt)||dt<=0)return events;
  guard=Math.max(0,guard-dt);guardCooldown=Math.max(0,guardCooldown-dt);
  d.cooldown=Math.max(0,d.cooldown-dt);d.stun=Math.max(0,d.stun-dt);
  if(hero){
   hero.age+=dt;
   if(!hero.hit&&hero.age+epsilon>=HERO_CONTACT){
    hero.hit=true;
    const hit=c.heroClear&&c.heroDistance<=(d.hero?.action==='cast'?HERO_RANGED_RANGE:HERO_MELEE_RANGE);
    if(hit)fieldHeroHit(d);else d.log.push('Your attack missed. Move closer.');
    events.push({kind:hit?'hero-hit':'hero-miss'});
   }
   if(hero.age+epsilon>=.82)hero=null;
  }
  if(!d.over&&pet){
   pet.age+=dt;
   if(!pet.hit&&pet.age+epsilon>=PET_CONTACT){
    pet.hit=true;
    const special=pet.kind==='ability',hit=(special&&petSupport())||(c.petClear&&c.petDistance<=COMPANION_RANGE);
    fieldPetHit(d,special,hit);events.push({kind:hit?'pet-hit':'pet-miss'});
   }
   if(pet.age+epsilon>=.96)pet=null;
  }
  if(!d.over){
   statusTime+=dt;
   while(statusTime+epsilon>=1&&!d.over){statusTime-=1;const hp=d.foe.hp;fieldStatusTick(d);if(d.foe.hp!==hp)events.push({kind:'status'});}
  }
  if(!d.over){
   if(d.stun>epsilon){
    if(target){target=null;windup=0;events.push({kind:'enemy-stunned'});}
    enemyDelay=Math.max(enemyDelay,.5);
   }else if(target){
    windup+=dt;
    if(windup+epsilon>=ENEMY_WINDUP){
     const t=target;
     if(range(c,t)<=ENEMY_REACH&&clear(c,t)&&(t!=='pet'||d.pet.hp>0)){
      const block=guard>epsilon||d.shield;fieldEnemyHit(d,t,guard>epsilon);
      events.push({kind:block?'enemy-block':'enemy-hit',target:t});
     }else{d.log.push(d.foe.name+' misses.');events.push({kind:'enemy-miss',target:t});}
     target=null;windup=0;enemyDelay=1.32;attacks++;d.round++;
    }
   }else{
    enemyDelay=Math.max(0,enemyDelay-dt);
    if(enemyDelay<=epsilon){
     // The enemy prefers the explorer, but can target an active nearby pet.
     const choosePet=attacks%2===1&&d.pet.hp>0&&c.petDistance<=ENEMY_REACH&&c.petClear;
     const t:Target=choosePet?'pet':'hero';
     if(range(c,t)<=ENEMY_REACH&&clear(c,t)){
      target=t;windup=0;events.push({kind:'enemy-windup',target:t});
     }
    }
   }
  }
  if(d.over){hero=pet=null;target=null;windup=guard=0;}
  if(d.log.length>12)d.log.splice(0,d.log.length-12);
  return events;
 }
 return {request,canRequest,update,get heroAction(){return hero;},get petAction(){return pet;},
  get guarding(){return guard>epsilon;},get guardCooldown(){return guardCooldown;},
  get movementLocked(){return !!hero||guard>epsilon;},get enemyWindup(){return target;},
  get enemyProgress(){return target?Math.min(1,windup/ENEMY_WINDUP):0;},
  get state(){return d;}};
}
