// Real game bundle in mobile Chromium (software rendering). No production API
// or player data. Test actual element bounds and touch actions after the build.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdirSync,writeFileSync } from 'node:fs';
const out='artifacts/mobile-hud';mkdirSync(out,{recursive:true});
const base=process.env.ISLA_LOCAL_URL || 'http://127.0.0.1:4178';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:780,height:360},deviceScaleFactor:1,isMobile:true,hasTouch:true});
const page=await context.newPage(), errors=[], evidence=[];
page.on('pageerror',error=>errors.push(String(error)));
await page.addInitScript(()=>{
  document.addEventListener('isla-qa-frame',event=>window.worldFixture=event.detail,{capture:true});
});
const rects=()=>page.evaluate(()=>{
  const selectors={
    profile:'.isla-profile-badge',wallet:'.isla-wallet',home:'.residential-open',
    shortcuts:'.isla-links',ribbon:'.isla-location-ribbon',look:'.isla-hud-action-look',
    creator:'.isla-camera:not(.isla-hud-action-look)',map:'.jeepney-mini',
    online:'.online-hud',garden:'.garden-hud',actions:'.isla-hud-actions',
    dock:'.isla-hud-menu',joystick:'.stick-base',field:'.isla-field-status'
  };
  const boxes={};
  for(const [name,selector] of Object.entries(selectors)){
    const el=document.querySelector(selector);if(!el)continue;
    const r=el.getBoundingClientRect(),cs=getComputedStyle(el);
    if(r.width&&r.height&&cs.display!=='none'&&cs.visibility!=='hidden')
      boxes[name]={x:r.x,y:r.y,w:r.width,h:r.height};
  }
  const online=document.querySelector('.online-hud'), onlineOverflow=[];
  if(online && boxes.online){
    const original=online.textContent;
    for(const status of [original,'CONNECTING · Isla Familia','CONNECTED · Joining world','OFFLINE · Reconnecting','NETWORK ISSUE · Retry soon','OFFLINE · Return to reconnect','ONLINE 30/30']){
      online.textContent=status;
      if(online.scrollWidth>online.clientWidth+1)onlineOverflow.push(status);
    }
    online.textContent=original;
  }
  const overlaps=[],outside=[];
  for(const [name,a] of Object.entries(boxes)){
    if(a.x<-.5||a.y<-.5||a.x+a.w>innerWidth+.5||a.y+a.h>innerHeight+.5)outside.push(name);
    for(const [other,b] of Object.entries(boxes)){
      if(name>=other)continue;
      const x=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
      const y=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
      if(x>1&&y>1)overlaps.push([name,other,Math.round(x*y)]);
    }
  }
  const buttons=[...document.querySelectorAll('.isla-hud-menu button,.isla-links button,.isla-hud-actions button:not([hidden])')].filter(e=>{
    const r=e.getBoundingClientRect(),style=getComputedStyle(e);
    return !!(r.width&&r.height&&style.visibility!=='hidden'&&style.display!=='none');
  });
  const buttonOutside=buttons.filter(e=>{const r=e.getBoundingClientRect();return r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5}).map(e=>e.dataset.shortcut||e.textContent);
  return {width:innerWidth,height:innerHeight,side:document.documentElement.dataset.joystickSide,
    boxes,overlaps,outside,buttonOutside,onlineOverflow,blur:getComputedStyle(document.querySelector('.isla-status')).backdropFilter};
});
const check=async label=>{
  const state=await rects();evidence.push({label,...state});
  assert.deepEqual(state.overlaps,[],label+' overlapping HUD zones: '+JSON.stringify(state.overlaps));
  assert.deepEqual(state.outside,[],label+' zones outside screen');
  assert.deepEqual(state.buttonOutside,[],label+' buttons outside screen');
  assert.deepEqual(state.onlineOverflow,[],label+' clipped connection status');
  assert.equal(state.blur,'none',label+' touch glass should not reblur the live canvas');
  for(const name of ['home','wallet','dock','actions','joystick','map','ribbon','shortcuts'])assert.ok(state.boxes[name],label+' missing '+name);
  return state;
};
const waitFrame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
try{
  await page.goto(base+'/?qaVillage=farm&qaTime=12',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.worldFixture||document.getElementById('isla-render-error'),undefined,{timeout:90000});
  assert.equal(await page.locator('#isla-render-error').count(),0);
  // Garden inventory is a contextual panel, not a floating panel on every island.
  assert.equal(await page.locator('.garden-hud').isVisible(),false);
  const screenSizes=[[780,360],[844,390],[667,375],[640,320]];
  for(const [width,height] of screenSizes){
    await page.setViewportSize({width,height});await waitFrame();
    for(const side of ['right','left']){
      await page.evaluate(value=>document.documentElement.dataset.joystickSide=value,side);
      await check(width+'x'+height+' '+side);
    }
  }
  await page.setViewportSize({width:780,height:360});
  await page.evaluate(()=>document.documentElement.dataset.joystickSide='right');await waitFrame();
  await page.screenshot({path:out+'/farm-mobile.png'});
  // Home directory and the relocated emote command are still real tap targets.
  await page.locator('.residential-open').tap();assert.equal(await page.locator('.residential-shade').isVisible(),true);
  await page.locator('.residential-close').tap();
  await page.locator('.isla-hud-actions [data-shortcut="menu"]').tap();
  await page.locator('.isla-journal').getByRole('button',{name:'Emotes'}).tap();
  assert.equal(await page.locator('#isla-journal-title').textContent(),'Actions and emotes');
  await page.locator('.isla-journal header button').tap();
  // Browser touch events, including capture outside the joystick's visible rim.
  const cdp=await context.newCDPSession(page), stick=page.locator('.stick-base');
  const box=await stick.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  await touch('touchStart',[{x,y,id:0}]);
  await touch('touchMove',[{x:x-box.width*.36,y,id:0}]);
  assert.equal(await stick.evaluate(e=>e.classList.contains('running')),false);
  await touch('touchMove',[{x:x-box.width*.60,y,id:0}]);
  await page.waitForFunction(()=>document.querySelector('.stick-base').classList.contains('running'));
  await touch('touchCancel',[]);
  await page.waitForFunction(()=>!document.querySelector('.stick-base').classList.contains('running'));
  assert.equal(await page.locator('.stick-knob').evaluate(e=>e.style.transform),'translate(0px, 0px)');
  // A real garden panel appears only when approaching the existing garden beds.
  await page.evaluate(()=>{
    const {player,expedition,cozyCamera}=window.worldFixture;
    expedition.leave();player.position.set(-29,1.12,11);player.computeWorldMatrix(true);
    cozyCamera.snap();expedition.walk(-29,11);
  });
  await page.waitForFunction(()=>!document.querySelector('.garden-action').hidden,undefined,{timeout:30000});
  const garden=await check('Bayanihan garden');assert.ok(garden.boxes.garden);
  await page.screenshot({path:out+'/garden-mobile.png'});
  // This is a browser timing sample only, not Android or iPhone device FPS.
  const frames=await page.evaluate(()=>new Promise(resolve=>{
    const ns=[];let last=performance.now();
    const frame=t=>{ns.push(t-last);last=t;if(ns.length<24)requestAnimationFrame(frame);else{
      ns.sort((a,b)=>a-b);resolve({samples:ns.length,p50FrameMs:ns[12],p95FrameMs:ns[22]});
    }};requestAnimationFrame(frame);
  }));
  assert.deepEqual(errors,[]);
  writeFileSync(out+'/report.json',JSON.stringify({viewportChecks:evidence,frames,pageErrors:errors},null,2));
  console.log('PASS 8 landscape/handedness layouts, garden proximity, Home, Emotes, walk/run and touch cancel',JSON.stringify(frames));
}finally{await browser.close();}
