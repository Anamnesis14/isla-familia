// Isolated Worker: verify the actual landscape touch HUD and server-owned farming.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const root='http://127.0.0.1:8787';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const guest=await fetch(root+'/api/account/guest',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Mobile Garden QA',character:'hero-sword-0',look:{archetype:'hero-sword-0'}})});
assert.equal(guest.status,200);
const session=await guest.json();assert.ok(session.token);
async function api(path,body){
  const r=await fetch(root+path,{method:body?'POST':'GET',headers:{authorization:'Bearer '+session.token,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  return {status:r.status,data:await r.json()};
}
const initial=(await api('/api/farming')).data;
assert.equal(initial.garden.seeds,5);
assert.equal((await api('/api/progression/earn',{source:'garden-harvest'})).status,409);
assert.equal((await api('/api/economy/earn',{source:'garden-harvest'})).status,409);
// Use accepted movement to position the session before the real browser connects.
const socket=new WebSocket('ws://127.0.0.1:8787/api/world?token='+encodeURIComponent(session.token));
await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Socket welcome timeout')),15000);
  socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.t==='welcome'){clearTimeout(timer);resolve();}});
  socket.addEventListener('error',reject,{once:true});
});
for(let i=1;i<=25;i++){
  socket.send(JSON.stringify({t:'move',x:-29*i/25,y:1.12,z:61-50*i/25,rot:0,mode:'land'}));
  await sleep(270);
}
// Keep the first socket open until the browser reconnects, as in the online field test.
await sleep(4300);
socket.send(JSON.stringify({t:'move',x:-29,y:1.12,z:11,rot:0,mode:'land'}));
await sleep(400);
const positioned=(await api('/api/me')).data;
console.log('Positioned authenticated garden identity',JSON.stringify({x:positioned.player?.x,z:positioned.player?.z}));
assert.ok(Math.hypot(positioned.player.x+29,positioned.player.z-11)<1,'Accepted movement saved near garden');
let browser;
try{
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const context=await browser.newContext({viewport:{width:780,height:360},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const page=await context.newPage();
  await page.addInitScript(s=>{
    localStorage.setItem('isla-familia:session-v1',JSON.stringify(s));
    localStorage.setItem('isla-familia:look-v1',JSON.stringify({archetype:'hero-sword-0'}));
    localStorage.setItem('isla-familia:character-v5','hero-sword-0');
    document.addEventListener('isla-qa-frame',e=>window.worldFixture=e.detail,{once:true,capture:true});
  },session);
  await page.goto(root+'/?qaVillage=bayanihan&qaTime=12',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.worldFixture||document.getElementById('isla-render-error'),undefined,{timeout:90000});
  assert.equal(await page.locator('#isla-render-error').count(),0);
  await page.waitForFunction(()=>document.querySelector('.garden-inventory')?.textContent.includes('Seeds 5'),undefined,{timeout:30000});
  await page.waitForFunction(()=>{
    const p=window.worldFixture?.player.position;
    return p&&Math.hypot(p.x+29,p.z-11)<3;
  },undefined,{timeout:30000});
  console.log('Browser arrived at the authoritative garden bed');
  async function tap(caption){
    try { await page.waitForFunction(c=>{
      const a=document.querySelector('.garden-action'),b=document.querySelector('.isla-hud-interact');
      return a&&!a.hidden&&!a.disabled&&a.textContent.includes(c)&&b&&!b.disabled&&b.textContent.includes('Garden');
    },caption,{timeout:35000}); } catch(e) {
      console.log('Garden HUD state',await page.evaluate(()=>({position:window.worldFixture?.player.position.asArray(),action:document.querySelector('.garden-action')?.outerHTML,interact:document.querySelector('.isla-hud-interact')?.outerHTML,activity:window.worldFixture?.expedition.activity?.title})));throw e;
    }
    await page.locator('.isla-hud-interact').tap();
  }
  async function stage(wanted){
    const deadline=Date.now()+15000;
    while(Date.now()<deadline){
      const v=(await api('/api/farming')).data;
      if(v.garden?.plots[0].stage===wanted)return v;
      await sleep(200);
    }
    throw Error('Expected plot '+wanted);
  }
  await tap('PLANT SEED');assert.equal((await stage('seeded')).garden.seeds,4);
  await tap('WATER CROP');await stage('growing');
  assert.equal((await api('/api/farming/action',{plot:0,action:'harvest',requestId:'early-harvest-qa'})).status,409);
  await tap('HARVEST');
  const final=await stage('empty');
  assert.equal(final.garden.harvests,1);assert.equal(final.garden.seeds,6);
  assert.equal(final.garden.vegetables,1);assert.equal(final.wallet.coins,initial.wallet.coins+15);
  assert.equal((await api('/api/farming/action',{plot:0,action:'harvest',requestId:'second-harvest-qa'})).status,409);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('.garden-inventory')?.textContent.includes('Seeds 6')&&document.querySelector('.garden-inventory')?.textContent.includes('Harvest 1'),undefined,{timeout:90000});
  await context.close();
  console.log('PASS authenticated touch plant, water, timed harvest, inventory, wallet, duplicate rejection and reload persistence');
}finally{try{socket.close();}catch{}await browser?.close();}
await Promise.all([new Promise(r=>process.stdout.write('',r)),new Promise(r=>process.stderr.write('',r))]);
process.exit(0);
