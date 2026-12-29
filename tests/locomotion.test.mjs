import test from 'node:test';
import assert from 'node:assert/strict';
import { Drive, GroundMotion, Leap, arc } from '../src/locomotion.ts';
import { CompanionPath } from '../src/companion-path.ts';

test('acceleration, braking and peak jump height are consistent across frame rates',()=>{
  const runs=[20,30,60,120].map(hz=>{
    let z=0,peak=0;
    const drive=new Drive(), jump=new Leap();
    jump.start();
    for(let i=0;i<hz*2;i++){
      drive.advance(1/hz,0,i<hz?9.5:0,false);
      z+=drive.dz;
      jump.step(1/hz);
      peak=Math.max(peak,jump.height);
    }
    assert.equal(jump.active,false);
    assert.equal(jump.height,0);
    assert.equal(drive.vz,0);
    assert.ok(Math.abs(peak-.81)<.01);
    return z;
  });
  assert.ok(Math.max(...runs)-Math.min(...runs)<.004);
});

test('a collision cancels normal velocity while sliding along a wall remains possible',()=>{
  const drive=new Drive();
  drive.advance(.05,3,4,false);
  drive.resolve(0,drive.dz);
  assert.ok(Math.abs(drive.vx)<.00001);
  assert.ok(drive.vz>0);
  drive.reset();
  drive.advance(.05,0,9.5,false);
  drive.resolve(0,0);
  assert.ok(Math.abs(drive.vz)<.00001);
  assert.ok(Math.abs(arc(Math.PI*2-.02)+.02)<.0001);
});

test('planted feet hold world position on a ramp and standing against a wall creates no footsteps',()=>{
  for(const speed of [1.7,5.2,9.5,15]){
    const gait=new GroundMotion();
    gait.sample=(_x,z)=>.11+z*.13;
    let locked=0,hits=0;
    const hz=60;
    for(let i=0;i<=hz;i++){
      const z=i*speed/hz;
      const feet=gait.feet.map(f=>({...f}));
      if(gait.advance(1/hz,0,.11+z*.13,z,0,true,0,0))hits++;
      gait.feet.forEach((f,j)=>{
        if(!f.planted || !feet[j].planted || i<2)return;
        assert.equal(f.x,feet[j].x);
        assert.equal(f.z,feet[j].z);
        assert.equal(f.y,feet[j].y);
        assert.equal(f.y,gait.sample(f.x,f.z));
        locked++;
      });
    }
    assert.ok(locked>4 && hits>1);
    for(let i=0;i<hz;i++)
      assert.equal(gait.advance(1/hz,0,.11+speed*.13,speed,0,true,0,0),undefined);
    assert.ok(gait.feet.every(f=>f.planted));
    gait.advance(.016,185,.11,-50,1,true,0,0);
    for(const f of gait.feet)assert.ok(Math.hypot(f.x-185,f.z+50)<.18);
  }
});

test('jump respects air control, rejects double jumps and gives the bamboo trail extra height',()=>{
  const jump=new Leap(),drive=new Drive();
  assert.ok(jump.start(true));
  assert.ok(!jump.start());
  jump.step(.05);
  assert.ok(jump.compression>0 && jump.height===0);
  drive.vz=5;
  drive.advance(.05,0,-5,true);
  assert.ok(drive.vz>4);
  jump.step(.452);
  assert.ok(jump.height>1.73);
  jump.reset();
  assert.equal(jump.compression,0);
});

test('companion follows recent corners, narrows its formation at obstacles and resets after travel',()=>{
  const path=new CompanionPath();
  const blocked=()=>false;
  for(let i=0;i<11;i++)path.update(.03,0,i*.2,0,1,i===0,blocked);
  path.update(.03,.4,2,Math.PI/2,1,false,blocked);
  assert.ok(Math.abs(path.x)<.001 && Math.abs(path.z-1.4)<.001);
  path.update(.03,120,-70,0,0,true,()=>true);
  assert.ok(Math.hypot(path.x-120,path.z+70)<1.6 && path.x>121);
});

test('wide companions leave room for their wings and tuck behind in narrow passages',()=>{
  const path=new CompanionPath();
  for(const pace of [0,.6,1]){
    path.update(1/30,0,0,0,pace,true,()=>true,.52);
    assert.ok(path.x>1.45);
    path.update(1/30,0,0,0,pace,true,()=>false,.52);
    assert.equal(path.x,0);
    assert.ok(path.z<-.6);
  }
});
