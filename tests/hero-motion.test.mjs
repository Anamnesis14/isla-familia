import test from 'node:test';
import assert from 'node:assert/strict';
import { HeroSecondaryMotion, heroArmPose, equipmentPose, actionPulse, mountGait } from '../src/hero-motion.ts';

test('secondary motion follows actual speed, acceleration and turning at 20–120 FPS',()=>{
  const runs=[20,30,60,120].map(hz=>{
    const motion=new HeroSecondaryMotion();
    for(let i=0;i<hz*2;i++)motion.update(1/hz,{speed:8.5,turn:2,air:0,seat:0,phase:0,mode:'land'});
    const moving={...motion.frame};
    assert.ok(moving.pace>.98 && moving.trail>.29 && moving.sway<-.06);
    for(let i=0;i<hz*2;i++)motion.update(1/hz,{speed:0,turn:0,air:0,seat:0,phase:0,mode:'land'});
    assert.ok(Math.abs(motion.frame.trail)<.025 && Math.abs(motion.frame.sway)<.02);
    return moving.trail;
  });
  assert.ok(Math.max(...runs)-Math.min(...runs)<.025);
});

test('mounted motion feeds cloth and a braced rider rather than biped arm cycling',()=>{
  const motion=new HeroSecondaryMotion();
  for(let i=0;i<60;i++) motion.update(1/60,{speed:7.2,turn:-2,air:0,seat:1,phase:i/60,mode:'ride'});
  assert.ok(motion.frame.trail>.24&&motion.frame.sway>0&&motion.frame.seat===1);
  const left=heroArmPose('wizard',-1,true,motion.frame),right=heroArmPose('wizard',1,true,motion.frame);
  assert.ok(left&&right&&left.z>.2&&right.z>.2&&left.x<0&&right.x>0);
  assert.ok(left.bend>.6&&right.bend>.6);
});

test('attack, defend and cast are distinct, bounded arm and hand-equipment poses',()=>{
  const motion=new HeroSecondaryMotion();
  const base={speed:0,turn:0,air:0,seat:0,phase:0,mode:'land'};
  const attack=motion.update(1/60,{...base,action:{kind:'attack',progress:.55}});
  const a=heroArmPose('sword',1,true,attack),w=equipmentPose('sword',1,attack,.55);
  const defend=motion.update(1/60,{...base,action:{kind:'defend',progress:.5}});
  const d=heroArmPose('sword',1,true,defend),g=equipmentPose('sword',1,defend,.55);
  assert.ok(a&&d&&a.z>d.z&&d.bend>a.bend);
  assert.ok(Math.abs(w.yaw-g.yaw)>.4);
  const cast=motion.update(1/60,{...base,action:{kind:'cast',progress:.5}});
  assert.ok(heroArmPose('wizard',1,true,cast).y>-.4);
  for(const role of ['wizard','archer','sword','king','prince'])for(let i=0;i<=100;i++){
    const frame=motion.update(1/60,{...base,action:{kind:'dance',progress:i/100}});
    const angles=equipmentPose(role,1,frame,.4);
    assert.ok(Object.values(angles).every(Number.isFinite));
    assert.ok(Math.abs(angles.yaw)<=1.25&&Math.abs(angles.roll)<=.6);
    // tool tilts away from the ground rather than pushing its lowest tip through it
    assert.ok(angles.pitch>=0);
  }
  assert.equal(actionPulse(0),0);assert.ok(actionPulse(1)<1e-6);
});

test('walk gait fully settles on dismount and fades up from actual movement',()=>{
  let blend=0;
  for(let i=0;i<60;i++)blend=mountGait(blend,7.2,1/60).blend;
  assert.ok(blend>.99);
  for(let i=0;i<60;i++)blend=mountGait(blend,0,1/60).blend;
  assert.equal(blend,0);
  assert.equal(mountGait(0,0,1/60).ratio,0);
  assert.ok(mountGait(.5,7.2,1/60).ratio>mountGait(.5,3.3,1/60).ratio);
});

test('action starts and ends blend to zero without spinning the equipment',()=>{
  const motion=new HeroSecondaryMotion();
  const base={speed:0,turn:0,air:0,seat:0,phase:0,mode:'land'};
  for(const progress of [0,1]){
    const f=motion.update(1/60,{...base,action:{kind:'attack',progress}});
    assert.equal(heroArmPose('sword',1,true,f).blend,0);
    const angles=equipmentPose('sword',1,f,1);
    const idle=motion.update(1/60,base);
    assert.deepEqual(angles,equipmentPose('sword',1,idle,1));
  }
});

test('the live avatar feeds actual carrier motion into the grip and cloth, and dismounted horse keeps settling',async()=>{
  const {readFileSync}=await import('node:fs');
  const read=path=>readFileSync(path,'utf8');
  assert.match(read('src/avatar.ts'),/secondary\.update\(dt,\{mode:pose,speed,turn/);
  assert.match(read('src/wizard.ts'),/equipmentPose\(role,side,frame,weapon\.position\.y\)/);
  assert.match(read('src/wizard.ts'),/frame\?\.trail,frame\?\.sway/);
  assert.match(read('src/hero-weave.ts'),/setVerticesData\('train',trainWeight,false,1\)/);
  assert.match(read('src/hero-weave.ts'),/setVector2\('inertia',inertia\)/);
  assert.match(read('src/expedition.ts'),/farmHorse\.settle\(dt\)/);
  assert.match(read('src/mount-controller.ts'),/if\(ready&&!mounted&&gaitBlend>0\)animate\(dt\)/);
  assert.doesNotMatch(read('src/wizard.ts'),/weapon\.rotation\.y=et\*9/);
});
