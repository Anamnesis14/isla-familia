import test from 'node:test';
import assert from 'node:assert/strict';
import { heroProfile, pulse, CONTACT_TIME,COUNTER_TIME,TURN_TIME } from '../src/field-combat.ts';
import { PET_BY_ID,WILDS } from '../src/pet-catalog.ts';
import { startDuel,duelHeroStrike,duelHeroGuard,duelStrike,duelAbility,duelFlee } from '../src/pet-duel.ts';
import { practiceHealth } from '../src/explorer-state.ts';
const pet=PET_BY_ID['zodiac-leo'], wild=WILDS[3];
const game=(hp=100)=>startDuel(pet,wild,123,undefined,heroProfile('hero-sword-0',hp));
test('hero attack uses its archetype; all seven classes and explorer have a valid action',()=>{
  for (const key of ['wizard','archer','sword','ninja','prince','king','brawler','explorer']) {
    const h=heroProfile('hero-'+key+'-0',80);
    assert.equal(h.hp,80);
    assert.ok(h.atk>0 && h.def>0 && h.label);
    assert.equal(h.action,['wizard','archer'].includes(key)?'cast':'attack');
  }
  const d=game(), old=d.foe.hp;
  duelHeroStrike(d);
  assert.ok(d.foe.hp<old); assert.ok(d.hero.hp<100); assert.equal(d.counter,'hero');
  const ph=d.pet.hp; duelStrike(d);
  assert.ok(d.pet.hp<ph); assert.equal(d.counter,'pet');
});
test('guard protects both fighters while advancing a turn without damage',()=>{
  const d=game();d.cooldown=2;
  duelHeroGuard(d);
  assert.equal(d.hero.hp,100);assert.equal(d.pet.hp,d.pet.maxHp);assert.equal(d.foe.hp,d.foe.maxHp);
  assert.equal(d.heroGuard,false);assert.equal(d.round,2);assert.equal(d.cooldown,1);
  duelHeroStrike(d);assert.ok(d.pet.hp<d.pet.maxHp);
});
test('a companion ability respects cooldown even when interleaved with hero actions',()=>{
  const d=game();
  duelAbility(d);
  const hp=d.foe.hp,round=d.round;
  assert.ok(d.cooldown>0);duelAbility(d);assert.equal(d.foe.hp,hp);assert.equal(d.round,round);
  duelHeroStrike(d);assert.equal(d.round,round+1);
});
test('companion fatigue permits hero attack but blocks pet actions; zero hero HP causes retreat',()=>{
  const d=game();d.pet.hp=0;
  const old=d.foe.hp;duelStrike(d);duelAbility(d);assert.equal(d.foe.hp,old);
  duelHeroStrike(d);assert.ok(d.foe.hp<old);assert.equal(d.counter,'hero');
  const weak=game(1);duelHeroStrike(weak);assert.equal(weak.hero.hp,0);assert.equal(weak.over,'lose');
  const after=weak.foe.hp;duelHeroStrike(weak);assert.equal(weak.foe.hp,after);
});
test('victory and retreat cannot be followed by extra damage or rounds',()=>{
  const d=game();d.foe.hp=1;duelHeroStrike(d);
  assert.equal(d.over,'win');assert.equal(d.counter,null);assert.equal(d.hero.hp,100);
  const r=d.round;duelStrike(d);duelHeroGuard(d);duelFlee(d);assert.equal(d.round,r);assert.equal(d.over,'win');
  const f=game();duelFlee(f);duelHeroStrike(f);assert.equal(f.foe.hp,f.foe.maxHp);assert.equal(f.over,'fled');
});
test('battle health is saved, bounded at zero, and uses existing rest recovery',()=>{
  const saved=[];const h=practiceHealth(20,n=>saved.push(n));
  h.battleDamage(7);h.battleDamage(50);h.battleDamage(-10);h.battleDamage(NaN);
  assert.equal(h.hp,0);assert.deepEqual(saved,[13,0]);h.recover(5,true);assert.equal(h.hp,5);
});
test('contact, counter and recovery are ordered and frame-rate independent',()=>{
  assert.ok(CONTACT_TIME<COUNTER_TIME && COUNTER_TIME<TURN_TIME);
  for(const fps of [24,30,60,120]){
    let impact=0,ended=0,t=0;
    while(t<TURN_TIME){const previous=t;t+=1/fps;if(previous<CONTACT_TIME&&t>=CONTACT_TIME)impact++;if(previous<TURN_TIME&&t>=TURN_TIME)ended++;}
    assert.equal(impact,1);assert.equal(ended,1);
  }
  assert.equal(pulse(-1,1),0);assert.ok(Math.abs(pulse(1,1))<1e-9);assert.equal(pulse(.5,1),1);
});
