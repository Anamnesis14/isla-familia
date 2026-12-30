import test from 'node:test';
import assert from 'node:assert/strict';
import {RideSway} from '../src/locomotion.ts';
import {steerMount, MOUNT_RUN_SPEED, MOUNT_WALK_SPEED,
  MOUNT_SEAT_HEIGHT, FARM_HORSE_STABLE} from '../src/mount-kinematics.ts';
import {readFileSync} from 'node:fs';

test('steered animal mount faces its movement rather than sliding sideways',()=>{
  let yaw=0;
  let last=Infinity;
  for(let i=0;i<40;i++){
    const out=steerMount(yaw,1,0,1/30,MOUNT_RUN_SPEED);
    const turn=Math.atan2(Math.sin(out.yaw-yaw),Math.cos(out.yaw-yaw));
    assert.ok(Math.abs(turn)<=2.7/30+1e-8);
    assert.ok(out.targetX>=0,'the horse accelerates in its facing direction');
    const diff=Math.abs(Math.atan2(Math.sin(Math.PI/2-out.yaw),Math.cos(Math.PI/2-out.yaw)));
    assert.ok(diff<=last+1e-8);
    last=diff;
    yaw=out.yaw;
  }
  assert.ok(last<.03,'the horse should complete its turn');
  assert.ok(MOUNT_RUN_SPEED>MOUNT_WALK_SPEED);
  const stopped=steerMount(yaw,0,0,1/30,MOUNT_RUN_SPEED);
  assert.equal(stopped.targetX,0);
  assert.equal(stopped.targetZ,0);
});

test('mount declares shoreline safety and sensible saddle and walk/run ranges',()=>{
  const controller=readFileSync('src/mount-controller.ts','utf8');
  assert.match(controller,/canExploreArchipelago\(x,z\)/);
  assert.match(controller,/ground===null/);
  assert.match(controller,/moveWithCollisions/);
  assert.ok(FARM_HORSE_STABLE.z>170&&FARM_HORSE_STABLE.z<230);
  assert.ok(MOUNT_SEAT_HEIGHT>1.9&&MOUNT_SEAT_HEIGHT<2.7);
});

test('rider hips and torso respond smoothly to gallop and bank and settle on exit',()=>{
  const sway=new RideSway();
  let peak=0;
  for(let i=0;i<60;i++){
    sway.update(1/60,true,MOUNT_RUN_SPEED,1.6);
    peak=Math.max(peak,Math.abs(sway.bob));
    assert.ok(Number.isFinite(sway.pitch)&&Number.isFinite(sway.roll));
    assert.ok(Math.abs(sway.bob)<.026);
  }
  assert.ok(sway.seat>.95&&sway.pitch>.07&&sway.roll<-.05&&peak>.005);
  for(let i=0;i<60;i++)sway.update(1/60,false,0,0);
  assert.ok(sway.seat<.01&&Math.abs(sway.pitch)<.01&&Math.abs(sway.roll)<.01);
});

test('mount art is the existing animated GLB, not an added primitive placeholder',()=>{
  const b=readFileSync('public/models/Horse_White.glb');
  assert.ok(b.length<550000);
  const json=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  assert.deepEqual(json.animations.map(a=>a.name.split('|')[1]).sort(),['Eating','Idle','Walk']);
  const src=readFileSync('src/mount-controller.ts','utf8');
  assert.match(src,/Horse_White\.glb/);
  assert.match(src,/moveWithCollisions/);
  assert.match(src,/scene/);
  assert.match(readFileSync('src/expedition.ts','utf8'),/mode='mount'/);
  assert.match(readFileSync('src/avatar.ts','utf8'),/seatedMotion/);
});
