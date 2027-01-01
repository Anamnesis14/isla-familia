import test from 'node:test';
import assert from 'node:assert/strict';
import {createRealtimeCombat, HERO_MELEE_RANGE,HERO_RANGED_RANGE, ENEMY_REACH, combatFocusOffset} from '../src/realtime-combat.ts';
import {startDuel} from '../src/pet-duel.ts';
import {heroProfile} from '../src/field-combat.ts';
import {PET_BY_ID,WILDS} from '../src/pet-catalog.ts';
const setup=(className='sword')=>{
 const d=startDuel(PET_BY_ID['zodiac-leo'],WILDS[3],123,undefined,heroProfile('hero-'+className+'-0',100));
 return {d,combat:createRealtimeCombat(d)};
};
const close={heroDistance:1.4,petDistance:1.3,heroClear:true,petClear:true};
function tick(c,t,ctx=close,fps=60){let n=Math.ceil(t*fps);let events=[];for(let i=0;i<n;i++)events.push(...c.update(t/n,ctx));return events}
test('enemy attacks independently even when the player never presses a button',()=>{
 const {d,combat:c}=setup();const events=tick(c,3.5);
 assert.ok(d.hero.hp<100);assert.ok(events.some(e=>e.kind==='enemy-windup'));assert.ok(events.some(e=>e.kind==='enemy-hit'));
});
test('moving out of range during the warning avoids an enemy hit',()=>{
 const {d,combat:c}=setup();
 let n=0;while(!c.enemyWindup&&n++<120)c.update(1/60,close);
 assert.ok(c.enemyWindup);
 const events=tick(c,1,{...close,heroDistance:ENEMY_REACH+2});
 assert.equal(d.hero.hp,100);assert.ok(events.some(e=>e.kind==='enemy-miss'));
});
test('hero and pet actions use independent timers, impact only once, and recheck actual range',()=>{
 const {d,combat:c}=setup();const hp=d.foe.hp;
 assert.equal(c.request('hero'),true);assert.equal(c.request('hero'),false);assert.equal(c.request('strike'),true);
 tick(c,.2);assert.equal(d.foe.hp,hp);
 const events=tick(c,.65);assert.equal(events.filter(e=>e.kind==='hero-hit'||e.kind==='pet-hit').length,2);assert.ok(d.foe.hp<hp);
 const out=setup();out.combat.request('hero');
 assert.equal(tick(out.combat,.8,{...close,heroDistance:HERO_MELEE_RANGE+1}).some(e=>e.kind==='hero-miss'),true);
 assert.equal(out.d.foe.hp,out.d.foe.maxHp);
});
test('ranged attacks reach farther but cannot hit through a collider',()=>{
 const a=setup('archer');a.combat.request('hero');
 tick(a.combat,.8,{...close,heroDistance:HERO_RANGED_RANGE-1});
 assert.ok(a.d.foe.hp<a.d.foe.maxHp);
 const b=setup('wizard');b.combat.request('hero');
 tick(b.combat,.8,{...close,heroDistance:2,heroClear:false});
 assert.equal(b.d.foe.hp,b.d.foe.maxHp);
});
test('timed guard blocks a telegraphed attack but cannot be held permanently',()=>{
 const {d,combat:c}=setup();let n=0;while(!c.enemyWindup&&n++<120)c.update(1/60,close);
 assert.ok(c.enemyWindup);assert.equal(c.request('guard'),true);assert.equal(c.request('guard'),false);
 tick(c,.8);assert.equal(d.hero.hp,100);
 tick(c,5);assert.ok(d.hero.hp<100||d.pet.hp<d.pet.maxHp);
});
test('ability cooldown runs in seconds, not player turns',()=>{
 const {d,combat:c}=setup();assert.equal(c.request('ability'),true);tick(c,.8);
 assert.ok(d.cooldown>0);assert.equal(c.request('ability'),false);
 tick(c,8,{...close,heroDistance:10,petDistance:10});assert.equal(d.cooldown,0);
 assert.equal(c.request('ability'),true);
});
test('frame-rate independence and retreat cancel pending impacts',()=>{
 const outcomes=[24,30,60,120].map(fps=>{const {d,combat:c}=setup();c.request('hero');c.request('strike');tick(c,4,close,fps);return [d.hero.hp,d.pet.hp,d.foe.hp]});
 assert.deepEqual(outcomes,Array(4).fill(outcomes[0]));
 const {d,combat:c}=setup();c.request('hero');c.request('run');tick(c,3);assert.equal(d.over,'fled');assert.equal(d.foe.hp,d.foe.maxHp);
});
test('camera focus stays bounded and does not pull away from the player',()=>{
 assert.deepEqual(combatFocusOffset(0,0,0,0),{x:0,z:0});
 assert.ok(Math.hypot(...Object.values(combatFocusOffset(0,0,20,20)))<=2.2+1e-9);
 assert.deepEqual(combatFocusOffset(1,1,3,1),{x:.8,z:0});
});
