import test from 'node:test';
import assert from 'node:assert/strict';
import { Drive, GroundMotion, Leap, arc, WALK_SPEED, RUN_SPEED, HERO_LEG_LENGTH, HERO_HIP_HEIGHT, HERO_HALF_STANCE, ankleOffset, gaitProfile, fixedLegDistance } from '../src/locomotion.ts';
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

test('walk retains world-space support, modest knee flex and near-standing height at 20–120 FPS',()=>{
  for(const hz of [20,30,60,120]){
    const g=new GroundMotion();
    let sum=0,count=0,contacts=0;
    for(let i=0;i<4*hz;i++){
      const z=i*WALK_SPEED/hz;
      if(g.advance(1/hz,0,0,z,0,true,0,0))contacts++;
      if(i<hz)continue;
      assert.ok(g.feet.some(f=>f.planted),'a walk has no flight phase');
      assert.ok(g.bodyOffset>=-.07 && g.bodyOffset<=0);
      sum+=g.bodyOffset;count++;
      for(const f of g.feet){
        const a=ankleOffset(f.pitch);
        const d=Math.hypot(f.x-f.side*HERO_HALF_STANCE,
          HERO_HIP_HEIGHT+g.bodyOffset-f.y-a.y,z-f.z-a.z);
        assert.ok(d<=HERO_LEG_LENGTH+.001,'foot must be reachable without stretch');
        assert.ok(f.y<=.04+.001,'low swing rather than marching');
        assert.ok(2*Math.acos(Math.min(1,d/HERO_LEG_LENGTH))<Math.PI/3,'no exaggerated walk knee bend');
      }
    }
    assert.ok(sum/count>-.04);
    assert.ok(contacts>=12);
    for(let i=0;i<hz;i++)g.advance(1/hz,0,0,(4*hz-1)*WALK_SPEED/hz,0,true,0,0);
    assert.ok(g.feet.every(f=>f.planted&&f.pitch===0));
    assert.ok(g.bodyOffset>=-.005);
  }
});

test('sprint has a flight phase and reversals never move a still-planted foot',()=>{
  for(const hz of [20,30,60,120]){
    const g=new GroundMotion();let z=0,flight=0,locked=0;
    for(let i=0;i<4*hz;i++){
      const yaw=i<2*hz?0:Math.PI;
      z+=(i<2*hz?1:-1)*RUN_SPEED/hz;
      const old=g.feet.map(f=>({x:f.x,y:f.y,z:f.z,planted:f.planted}));
      g.advance(1/hz,0,0,z,yaw,true,0,0);
      if(g.feet.every(f=>!f.planted))flight++;
      g.feet.forEach((f,j)=>{
        if(i>0&&old[j].planted&&f.planted){
          assert.deepEqual([f.x,f.y,f.z],[old[j].x,old[j].y,old[j].z]);locked++;
        }
        assert.ok(Number.isFinite(f.y+g.bodyOffset+f.pitch));
      });
    }
    assert.ok(flight>0&&locked>0);
  }
  assert.ok(gaitProfile(WALK_SPEED/RUN_SPEED).stance>.5);
  assert.ok(gaitProfile(1).stance<.5);
});

test('leg reach is clamped and heel/toe roll keeps its contact edge at ground level',()=>{
  for(const d of [0,.015,.2,HERO_LEG_LENGTH,2,100])assert.ok(fixedLegDistance(d)<=HERO_LEG_LENGTH);
  for(const pitch of [-.15,-.05,0,.12,.24]){
    const edge=pitch>=0?.235:-.12;
    const a=ankleOffset(pitch);
    assert.ok(Math.abs(a.y-.145*Math.cos(pitch)-edge*Math.sin(pitch))<1e-12);
    assert.ok(Math.abs(a.z-.145*Math.sin(pitch)+edge*Math.cos(pitch)-edge)<1e-12);
  }
});

test('Babylon rig keeps actual femur/shin lengths fixed and tracks grounded ankle targets',async()=>{
  // Native Node test runner resolves the same extensionless TS imports as Vite.
  const {registerHooks}=await import('node:module');
  const hook=registerHooks({resolve(specifier,context,next){
    return next(specifier.startsWith('./')&&!/\.[a-z]+$/.test(specifier)&&context.parentURL?.endsWith('.ts')
      ?specifier+'.ts':specifier,context);
  }});
  try {
    const {NullEngine,Scene,TransformNode,StandardMaterial,Matrix,Quaternion,Vector3,Space,VertexBuffer}=await import('@babylonjs/core');
    const {heroSkeleton,bindLimb}=await import('../src/hero-rig.ts');
    const {Part}=await import('../src/sculpt.ts');
    const {breechesAndBoots}=await import('../src/hero-tailoring.ts');
    const engine=new NullEngine(),scene=new Scene(engine);
    try{
      const root=new TransformNode('hero',scene),rig=heroSkeleton(root);
      const limbs=[-1,1].map(side=>{
        const part=new Part();
        breechesAndBoots(part,{archetype:'male-sword',skin:'#ffe0ae',top:'#eeeeff',bottom:'#334060'},side,false);
        const mesh=part.finish('boot '+side,root,new StandardMaterial('mat '+side,scene));
        mesh.position.set(side*.111,HERO_HIP_HEIGHT,0);
        const offset=rig.bones.length,limb=bindLimb(mesh,false,rig);
        const weights=mesh.getVerticesData(VertexBuffer.MatricesWeightsKind);
        const indices=mesh.getVerticesData(VertexBuffer.MatricesIndicesKind);
        for(let i=0;i<mesh.getTotalVertices();i++){
          if(part.p[i*3+1]+HERO_HIP_HEIGHT<.08){
            assert.equal(indices[i*4+1],offset+2);
            assert.equal(weights[i*4+1],1,'rigid shoe sole does not bend with shin');
          }
        }
        return {mesh,limb,bones:rig.bones.slice(offset,offset+3)};
      });
      const inverse=Matrix.Identity(),rotation=Quaternion.Identity(),g=new GroundMotion();
      for(let i=0;i<150;i++){
        const yaw=.35,z=i*WALK_SPEED/60;
        const x=Math.sin(yaw)*z,depth=Math.cos(yaw)*z;
        g.advance(1/60,x,0,depth,yaw,true,0,0);
        root.position.set(x,g.bodyOffset,depth);root.rotation.y=yaw;
        root.computeWorldMatrix(true).invertToRef(inverse);
        root.absoluteRotationQuaternion.conjugateToRef(rotation);
        limbs.forEach(({mesh,limb,bones},j)=>{
          const foot=g.feet[j];
          limb.plant(foot,inverse,rotation);
          mesh.computeWorldMatrix(true);bones[0].computeAbsoluteMatrices();
          for(const bone of bones.slice(1))assert.ok(Math.abs(bone.getPosition(Space.LOCAL).length()-HERO_LEG_LENGTH/2)<1e-6);
          const a=ankleOffset(foot.pitch);
          const target=new Vector3(foot.x+Math.sin(foot.yaw)*a.z,foot.y+a.y,foot.z+Math.cos(foot.yaw)*a.z);
          assert.ok(Vector3.Distance(bones[2].getAbsolutePosition(mesh),target)<.002,`actual ankle follows world target: frame ${i} side ${j} target ${target.toString()} actual ${bones[2].getAbsolutePosition(mesh).toString()} offset ${g.bodyOffset}`);
        });
      }
      // Force an unreachable sole target: solve to full extension, never stretch.
      g.feet[0].set(100,-3,100,0,true);
      limbs[0].limb.plant(g.feet[0],inverse,rotation);
      for(const bone of limbs[0].bones.slice(1))
        assert.ok(Math.abs(bone.getPosition(Space.LOCAL).length()-HERO_LEG_LENGTH/2)<1e-6);
    }finally{scene.dispose();engine.dispose();}
  }finally{hook.deregister();}
});

test('turning in place lifts one foot while the other remains fixed',()=>{
  const g=new GroundMotion();let steps=0;
  g.advance(1/60,0,0,0,0,true,0,0);
  for(let i=1;i<120;i++){
    const yaw=Math.min(Math.PI,i*Math.PI/60);
    const before=g.feet.map(f=>({x:f.x,z:f.z,planted:f.planted}));
    g.advance(1/60,0,0,0,yaw,true,0,0);
    assert.ok(g.feet.some(f=>f.planted));
    g.feet.forEach((f,j)=>{
      if(before[j].planted&&f.planted)assert.deepEqual([f.x,f.z],[before[j].x,before[j].z]);
      if(before[j].planted&&!f.planted)steps++;
    });
  }
  assert.ok(steps>=2 && g.feet.every(f=>f.planted));
});
