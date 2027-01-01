// Isolated Worker only. Exercise the actual production bundle and real WebSocket
// route in a landscape touch browser, not an offline preview or mock API.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdirSync,writeFileSync } from 'node:fs';
const root='http://127.0.0.1:8787';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=15000){
  const end=Date.now()+ms;while(Date.now()<end){const result=await fn();if(result)return result;await sleep(80);}
  throw Error('Timed out waiting for online field condition');
}
const response=await fetch(root+'/api/account/guest',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Mobile Field QA',character:'hero-sword-0',look:{archetype:'hero-sword-0'}})});
assert.equal(response.status,200);
const session=await response.json();assert.ok(session.token);
const socket=new WebSocket('ws://127.0.0.1:8787/api/world?token='+encodeURIComponent(session.token));
let welcome;
socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.t==='welcome')welcome=m;});
let browser;
const out='artifacts/online-field';mkdirSync(out,{recursive:true});
try{
  await until(()=>welcome);
  assert.equal(welcome.fieldAuthority,true);
  const move=(x,z)=>socket.send(JSON.stringify({t:'move',x,y:1.12,z,rot:0,mode:'land'}));
  // Preposition the QA identity via accepted movement, never an admin bypass.
  for(let z=64;z<=229;z+=3){move(0,z);await sleep(265);}
  for(let x=3;x<=36;x+=3){move(x,229);await sleep(265);}
  move(37,231);await sleep(300);
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const context=await browser.newContext({viewport:{width:780,height:360},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const page=await context.newPage();
  const packets=[],errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('websocket',ws=>ws.on('framereceived',event=>{
    try{const data=JSON.parse(typeof event.payload==='string'?event.payload:event.payload.toString());packets.push(data);if(packets.length>1000)packets.shift();}catch{}
  }));
  await page.addInitScript(s=>{
    localStorage.setItem('isla-familia:session-v1',JSON.stringify(s));
    localStorage.setItem('isla-familia:look-v1',JSON.stringify({archetype:'hero-sword-0'}));
    localStorage.setItem('isla-familia:character-v5','hero-sword-0');
    document.addEventListener('isla-qa-frame',e=>window.worldFixture=e.detail,{once:true,capture:true});
  },session);
  await page.goto(root+'/?qaVillage=farm&qaTime=12',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.worldFixture||document.getElementById('isla-render-error'),undefined,{timeout:90000});
  assert.equal(await page.locator('#isla-render-error').count(),0);
  await until(()=>packets.find(p=>p.t==='welcome'&&p.fieldAuthority&&p.id===welcome.id),20000);
  await page.waitForFunction(()=>{
    const f=window.worldFixture,p=f.player.position,e=f.enemyWorld.snapshots().find(e=>e.id==='uod-bundok');
    return p.x>34&&p.z>228&&e?.visible&&e.hp>0&&Math.hypot(e.x-p.x,e.z-p.z)<3.3;
  },undefined,{timeout:30000});
  // The visible scene converges on the exact room enemy; incoming damage is
  // delivered through real packets and reflected in the practice HP display.
  const shared=await until(()=>packets.findLast(p=>p.t==='field-state'&&p.enemies.some(e=>e.id==='uod-bundok'&&e.owner===welcome.id)));
  const actual=await page.evaluate(()=>window.worldFixture.enemyWorld.snapshots().find(e=>e.id==='uod-bundok'));
  const authoritative=shared.enemies.find(e=>e.id===actual.id);
  assert.ok(Math.hypot(actual.x-authoritative.x,actual.z-authoritative.z)<3,JSON.stringify({actual,authoritative}));
  console.log('PASS mobile 3D client renders authenticated shared enemy state');
  for(let i=0;i<3;i++){
    const result=await page.evaluate(()=>window.worldFixture.enemyWorld.strike('attack'));
    if(result.ok){break;}
    await sleep(500);
  }
  const hit=await until(()=>packets.find(p=>p.t==='combat-result'&&p.ok&&p.enemyId==='uod-bundok'),20000);
  assert.ok(hit.damage>0&&hit.damage<40);
  console.log('PASS rendered client attack reaches the authoritative Worker');
  const hurt=await until(()=>packets.find(p=>p.t==='field-vital'&&p.enemyId==='uod-bundok'&&p.damage>0),18000);
  assert.ok(hurt.hp<100);
  await page.waitForFunction(()=>Number(JSON.parse(localStorage.getItem('isla-familia:practice-hp-v1')))<100,undefined,{timeout:10000});
  console.log('PASS authenticated incoming damage reaches the live HP display');
  // Headless software rendering is a smoke metric, not a physical-phone FPS claim.
  const timing=await page.evaluate(()=>new Promise(resolve=>{
    const samples=[];let last=performance.now();
    const frame=t=>{samples.push(t-last);last=t;if(samples.length>=40){samples.sort((a,b)=>a-b);resolve({p50FrameMs:samples[20],p95FrameMs:samples[38],samples:samples.length});}else requestAnimationFrame(frame);};
    requestAnimationFrame(frame);
  }));
  writeFileSync(out+'/timing.json',JSON.stringify(timing,null,2));console.log('Headless touch-browser frame timing:',JSON.stringify(timing));
  await page.screenshot({path:out+'/online-farm-combat.png'});
  assert.deepEqual(errors,[]);
  await context.close();
}finally{
  try{socket.close();}catch{}
  await browser?.close();
}
// Ensure a rejected/closed WebSocket cannot retain the CI process.
await Promise.all([new Promise(r=>process.stdout.write('',r)),new Promise(r=>process.stderr.write('',r))]);
process.exit(0);
