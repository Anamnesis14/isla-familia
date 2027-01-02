// Real compiled scene in a touch browser. The local QA fixture exposes the
// actual avatar, controls and companion models, never production player data.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
const out='artifacts/character-motion';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:780,height:360},deviceScaleFactor:1,isMobile:true,hasTouch:true});
const page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(String(e)));
await page.addInitScript(()=>{
  localStorage.setItem('isla-familia:character-v5','kaykit-knight');
  localStorage.setItem('isla-familia:look-v1',JSON.stringify({archetype:'hero-sword-0'}));
  document.addEventListener('isla-qa-frame',e=>window.worldFixture=e.detail,{once:true,capture:true});
});
const sample=async n=>page.evaluate(n=>new Promise(resolve=>{
  const f=window.worldFixture,rows=[];
  const observer=f.scene.onAfterRenderObservable.add(()=>{
    const {x,z}=f.player.position,g=f.animatedAvatar.gait,w=f.scene.getMeshByName('Hand equipment');
    const pet=f.scene.getTransformNodeByName('Amikin Emberhorn');
    const wings=f.scene.getTransformNodeByName('Amikin Equinox');
    rows.push({x,z,phase:g.phase,pace:g.pace,body:g.bodyOffset,feet:g.feet.map(p=>({x:p.x,y:p.y,z:p.z,planted:p.planted})),
      socket:w?.parent?.name,paws:pet?.getChildMeshes().filter(m=>m.name.startsWith('Guardian paws')).map(m=>({y:m.position.y,z:m.position.z})),
      wings:wings?.getChildMeshes().filter(m=>m.name.startsWith('Guardian wing')).map(m=>m.rotation.z)});
    if(rows.length>=n){f.scene.onAfterRenderObservable.remove(observer);resolve(rows);}
  });
}),n);
const distance=a=>a.slice(1).reduce((sum,r,i)=>sum+Math.hypot(r.x-a[i].x,r.z-a[i].z),0);
try{
  const base=process.env.ISLA_LOCAL_URL||'http://127.0.0.1:4178';
  await page.goto(base+'/?qaVillage=farm&qaTime=12',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.worldFixture||document.getElementById('isla-render-error'),undefined,{timeout:90000});
  assert.equal(await page.locator('#isla-render-error').count(),0);
  await page.evaluate(()=>window.worldFixture.animatedAvatar.ready());
  const init=await page.evaluate(()=>({character:window.worldFixture.animatedAvatar.getCharacter(),look:window.worldFixture.animatedAvatar.getLook().archetype,weapon:window.worldFixture.scene.getMeshByName('Hand equipment')?.parent?.name}));
  assert.equal(init.weapon,'Right hip scabbard socket',JSON.stringify(init));
  await page.evaluate(()=>window.worldFixture.skills.choose('zodiac-aries'));
  const cdp=await context.newCDPSession(page),stick=page.locator('.stick-base'),b=await stick.boundingBox();
  const x=b.x+b.width/2,y=b.y+b.height/2;
  const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  await touch('touchStart',[{x,y,id:0}]);
  await touch('touchMove',[{x,y:y-b.height*.40,id:0}]);
  const walk=await sample(20);
  assert.equal(await stick.evaluate(e=>e.classList.contains('running')),false);
  assert.ok(distance(walk)>.20,JSON.stringify(walk));
  assert.ok(walk.slice(3).every(r=>r.feet.some(p=>p.planted)),'walking must retain support');
  assert.ok(walk.every(r=>r.socket==='Right hip scabbard socket'));
  assert.ok(walk.some(r=>r.paws?.some(p=>p.y>.005)),'walking companion paw animation');
  await page.screenshot({path:out+'/walk.png'});
  await touch('touchMove',[{x,y:y-b.height*.70,id:0}]);
  const run=await sample(20);
  assert.equal(await stick.evaluate(e=>e.classList.contains('running')),true);
  assert.ok(distance(run)>distance(walk)*1.35,JSON.stringify({walk:distance(walk),run:distance(run)}));
  assert.ok(run.every(r=>r.socket==='Right hip scabbard socket'));
  assert.ok(run.some(r=>r.feet.every(p=>!p.planted)),'run flight phase');
  await page.screenshot({path:out+'/run.png'});
  await touch('touchEnd',[]);
  const settle=await sample(15);
  assert.ok(settle.at(-1).feet.every(p=>p.planted));
  // A real action, then observe rendered hierarchy through draw and return.
  assert.equal(await page.evaluate(()=>window.worldFixture.animatedAvatar.playAction('attack')),true);
  const attack=await sample(20);
  assert.ok(attack.some(r=>r.socket==='Starweaver'),'weapon transferred to actual hero hand');
  await page.screenshot({path:out+'/attack.png'});
  const recovery=await sample(55);
  assert.equal(recovery.at(-1).socket,'Right hip scabbard socket','combat recovery sheathes weapon');
  await page.evaluate(()=>window.worldFixture.skills.choose('zodiac-libra'));
  const flight=await sample(9);
  assert.ok(flight.some(r=>r.wings?.length>=2),'flying companion model loaded');
  assert.ok(new Set(flight.map(r=>r.wings?.[0]).filter(Number.isFinite)).size>2,'wings animate at rest');
  await page.screenshot({path:out+'/flying-companion.png'});
  assert.deepEqual(errors,[]);
  const report={init,walkDistance:distance(walk),runDistance:distance(run),walk,run,settle,attack,recovery,flight};
  writeFileSync(out+'/report.json',JSON.stringify(report,null,2));
  console.log('PASS actual mobile walk/run, foot support, ground/flying companions, sword draw and return',JSON.stringify({walkDistance:report.walkDistance,runDistance:report.runDistance}));
}finally{await browser.close();}
