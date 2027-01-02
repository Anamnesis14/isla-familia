import test from 'node:test';
import assert from 'node:assert/strict';
import { HeroSecondaryMotion, heroArmPose, equipmentPose, equipmentBackPose, equipmentDrawBlend, swordHipPose, freeArmPose, actionPulse, mountGait } from '../src/hero-motion.ts';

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


test('equipment remains on the back through exploration, running, emotes and transit',()=>{
  for(const mode of ['land','ride','swim','dive']) {
    const m=new HeroSecondaryMotion();
    for(let i=0;i<90;i++) {
      const frame=m.update(1/30,{mode,speed:8.5,turn:2,air:0,seat:Number(mode==='ride'),phase:i/30,
        action:{kind:['wave','dance','interact','fish','celebrate'][i%5],progress:.5}});
      assert.equal(frame.equipment,0);
      assert.equal(frame.equipmentActive,false);
    }
  }
});
test('combat draws, repeated attacks hold, and recovery smoothly stows at any frame rate',()=>{
  for(const hz of [20,30,60,120]){
    const m=new HeroSecondaryMotion(),base={mode:'land',speed:0,turn:0,air:0,seat:0,phase:0};
    for(const kind of ['attack','defend','cast']){
      for(let i=0;i<Math.ceil(hz*.16);i++)m.update(1/hz,{...base,action:{kind,progress:.5}});
      assert.equal(m.frame.equipment,1);
      // Neither brief gaps between consecutive blows nor turning drop the weapon.
      for(let i=0;i<Math.floor(hz*.12);i++)m.update(1/hz,base);
      assert.equal(m.frame.equipment,1);
      for(let i=0;i<Math.ceil(hz*.5);i++)m.update(1/hz,base);
      assert.equal(m.frame.equipment,0);
      assert.equal(m.frame.equipmentActive,false);
    }
  }
});
test('boarding, swimming or leaping cancels equipment draw even during a combat action',()=>{
  for(const mode of ['ride','swim','dive','land']){
    const m=new HeroSecondaryMotion(),base={mode:'land',speed:0,turn:0,air:0,seat:0,phase:0,action:{kind:'attack',progress:.5}};
    for(let i=0;i<12;i++)m.update(1/60,base);
    assert.equal(m.frame.equipment,1);
    for(let i=0;i<12;i++)m.update(1/60,{...base,mode,air:mode==='land'?1:0});
    assert.equal(m.frame.equipment,0);
  }
});
test('class-specific back sockets keep gear above ground and behind the body',()=>{
  for(const role of ['wizard','archer','king','prince','ninja'])
    for(const female of [false,true])for(const side of [-1,1])for(const trail of [0,.2,.46]){
      const b=equipmentBackPose(role,side,female,trail);
      assert.ok(b.z<-.28&&b.y>=1 && b.y<=1.3 && Math.sign(b.x)===side);
      assert.ok(Object.values(b).every(Number.isFinite));
      const length=role==='prince'||role==='king'&&female?.35:role==='ninja'?.77:role==='archer'||role==='sword'?.88:1;
      assert.ok(b.y-length*Math.abs(Math.cos(b.roll))>.25,'long equipment cannot reach the ground');
      assert.ok(Math.abs(b.roll)<=1.05);
    }
  const l=equipmentBackPose('ninja',-1,false),r=equipmentBackPose('ninja',1,false);
  assert.ok(l.roll*r.roll<0 && Math.abs(l.z-r.z)>.05);
  assert.equal(equipmentDrawBlend(0),0);
  assert.equal(equipmentDrawBlend(.5),.5);
  assert.equal(equipmentDrawBlend(1),1);
});

test('male and female sword hip mounts stay on the anatomical right and clear the floor',()=>{
  for(const female of [false,true]){
    const hip=swordHipPose(female);
    assert.ok(hip.x<-.20&&hip.x>-.30,'right hip, not a left-side or behind-body socket');
    assert.ok(hip.y>1.1&&hip.y<1.22&&Math.abs(hip.z)<.10);
    assert.ok(hip.y-.89*Math.cos(hip.pitch)*Math.cos(hip.roll)>.35);
  }
  const {x:male}=swordHipPose(false),{x:female}=swordHipPose(true);
  assert.ok(male<female,'female belt follows the narrower waist');
});
test('elbows flex naturally with running speed, without becoming stiff or sharply folded',()=>{
  for(const side of [-1,1])for(const swing of [-1,0,1]){
    const walk=freeArmPose(3/8.5,swing,0,side),run=freeArmPose(1,swing,0,side);
    assert.ok(walk.bend>.30&&walk.bend<.5);
    assert.ok(run.bend>walk.bend+.20&&run.bend<1);
    assert.ok(Math.sign(run.x)===side&&Math.abs(run.z)<1.2);
  }
  assert.ok(freeArmPose(0,0,0,1).bend<.2);
});

test('draw, return and counter-rotation stay continuous at 20–120 FPS',async()=>{
  const {equipmentTransfer}=await import('../src/hero-motion.ts');
  assert.equal(equipmentTransfer(0).held,false);
  assert.equal(equipmentTransfer(.30).held,true);
  assert.equal(equipmentTransfer(.30).carry,0);
  assert.equal(equipmentTransfer(1).carry,1);
  assert.ok(equipmentTransfer(.2999).reach>.999);
  for(const hz of [20,30,60,120]){
    const m=new HeroSecondaryMotion();let last=0;
    for(let i=0;i<hz*2;i++){
      const f=m.update(1/hz,{mode:'land',speed:8.5,turn:i<hz?2:-2,air:0,seat:0,phase:i/hz*2});
      assert.ok(Math.abs(f.torsoYaw-last)<.08&&Math.abs(f.torsoRoll)<.13);
      assert.ok(Math.abs(f.headYaw)<=.20);last=f.torsoYaw;
    }
    for(let i=0;i<hz;i++)m.update(1/hz,{mode:'land',speed:0,turn:0,air:0,seat:0,phase:0});
    assert.ok(Math.abs(m.frame.torsoYaw)<.008&&Math.abs(m.frame.torsoRoll)<.008&&Math.abs(m.frame.hairFlutter)<.01);
  }
});

test('companion stance cancels root displacement; swing lifts and idle settles',async()=>{
  const {companionGait,companionPaw,CompanionVisualMotion}=await import('../src/companion-visual-motion.ts');
  for(const shell of [false,true])for(const scale of [.686,1])for(const speed of [1.5,3,8.5]){
    const p=companionGait(speed,scale,shell);
    const a=companionPaw(.05,p),b=companionPaw(.10,p);
    assert.ok(a.planted&&b.planted);
    assert.ok(Math.abs(b.z-a.z+.05*p.stride)<1e-8,'stance travels backwards in exact proportion to world distance');
    const mid=companionPaw((p.stance+1)/2,p);
    assert.ok(mid.y>0&&mid.y<=p.lift&&!mid.planted);
  }
  const gait=new CompanionVisualMotion();
  for(let i=0;i<60;i++)gait.update(i/60,3/60,3,true);
  const before=gait.phase;
  for(let i=60;i<150;i++)gait.update(i/60,0,0,true);
  assert.equal(gait.phase,before);
  assert.ok(gait.profile.reach<.005&&gait.profile.lift<.005);
});

test('actual male/female class meshes keep weapon in the socket until grip, then at the skinned palm',async()=>{
  const {registerHooks}=await import('node:module');
  const hook=registerHooks({resolve(specifier,context,next){
    if(specifier.startsWith('@babylonjs/core/Shaders/ShadersInclude/')&&!specifier.endsWith('.js'))return next(specifier+'.js',context);
    return next(specifier.startsWith('./')&&!/\.[a-z]+$/.test(specifier)&&context.parentURL?.endsWith('.ts')?specifier+'.ts':specifier,context);
  }});
  const priorCanvas=globalThis.OffscreenCanvas,priorPath=globalThis.Path2D;
  globalThis.Path2D=class{};
  globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h}getContext(){return new Proxy({},{
    get(o,k){if(k in o)return o[k];if(String(k).startsWith('create')&&String(k).endsWith('Gradient'))return ()=>({addColorStop(){}});return ()=>{}},
    set(o,k,v){o[k]=v;return true}
  })}};
  let engine;
  try{
    const {NullEngine,Scene,Mesh,TransformNode,Vector3,Matrix}=await import('@babylonjs/core');
    const {buildHero}=await import('../src/wizard.ts');
    engine=new NullEngine({renderWidth:320,renderHeight:240});
    const {equipmentTransfer}=await import('../src/hero-motion.ts');
    for(const role of ['wizard','sword','archer','ninja','king','prince'])for(const female of [false,true]){
      const scene=new Scene(engine);
      try{
        const player=new TransformNode('player',scene),rig=new Mesh('rig',scene);
        for(const side of ['Right','Left'])for(const [name,xyz] of [['Arm',[side==='Right'?-.208:.208,1.3,0]],['Hand',[side==='Right'?-.34:.34,.8,.1]],['UpLeg',[side==='Right'?-.11:.11,.8,0]],['Foot',[side==='Right'?-.13:.13,0,0]]]){
          const node=new TransformNode(side+name,scene);node.parent=rig;node.position.set(...xyz);
        }
        const look={archetype:'hero-'+role+'-0',accessory:'none',skin:'#d99a6c',hair:'#333333',eyes:'#68452d',top:'#4b3f9a',bottom:'#333a63',face:'round',eyeShape:'wide',expression:'smile'};
        const hero=buildHero(player,rig,look,female),m=new HeroSecondaryMotion();
        const weapons=hero.root.getChildMeshes().filter(mesh=>mesh.name.startsWith('Hand equipment'));
        const expected=role==='ninja'?2:role==='prince'?(female?1:0):1;
        assert.equal(weapons.length,expected);
        const stows=weapons.map(w=>w.parent);let t=0;
        for(const p of [0,.10,.299,.30,.301,.45,.65,.85,1,.85,.45,.301,.30,.299,.10,0]){
          const f=m.update(1/60,{mode:'land',speed:2,turn:1,air:0,seat:0,phase:t,action:{kind:'attack',progress:.55}});
          f.equipment=p;f.equipmentActive=p>0;
          hero.animate(t+=1/60,true,undefined,f);scene.onBeforeRenderObservable.notifyObservers(scene);
          for(let j=0;j<weapons.length;j++){
            const w=weapons[j],stow=stows[j];
            w.computeWorldMatrix(true);stow.computeWorldMatrix(true);
            if(!equipmentTransfer(p).held){
              assert.equal(w.parent,stow);
              assert.ok(Vector3.Distance(w.getAbsolutePosition(),stow.getAbsolutePosition())<.0001);
            }else{
              assert.equal(w.parent,hero.root);
              const side=role==='sword'?'Right':role==='ninja'?(j===0?'Right':'Left'):female?'Right':'Left';
              const sleeve=hero.root.getChildMeshes().find(mesh=>mesh.name===side+' sleeve');
              sleeve.computeWorldMatrix(true);sleeve.skeleton.prepare(true);
              const lower=sleeve.skeleton.bones.findIndex(b=>b.name===side+' sleeve elbow');
              const mat=Matrix.FromArray(sleeve.skeleton.getTransformMatrices(sleeve),lower*16);
              const palm=Vector3.TransformCoordinates(Vector3.TransformCoordinates(new Vector3(0,-.492,.041),mat),sleeve.getWorldMatrix());
              assert.ok(Vector3.Distance(w.getAbsolutePosition(),palm)<.002,role+' '+female+' '+p+' actual palm gap '+Vector3.Distance(w.getAbsolutePosition(),palm));
              if(p===.30)assert.ok(Vector3.Distance(w.getAbsolutePosition(),stow.getAbsolutePosition())<.025,role+' '+female+' grab gap '+Vector3.Distance(w.getAbsolutePosition(),stow.getAbsolutePosition()));
            }
          }
        }
      }finally{scene.dispose()}
    }
  }finally{engine?.dispose();hook.deregister();globalThis.OffscreenCanvas=priorCanvas;globalThis.Path2D=priorPath}
});
