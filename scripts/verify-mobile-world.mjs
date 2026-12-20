import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({headless:true,args:[
  '--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'
]});
const context=await browser.newContext({
  viewport:{width:844,height:390},screen:{width:844,height:390},
  deviceScaleFactor:2,isMobile:true,hasTouch:true
});
const report=[];
// Both basilica approach and rear headland are captured for shoreline QA.
let failure=false;
for(const village of ['bayanihan','farm','fishing','market','forest','festival','fighting','church','churchRear']){
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  // A failed scenery merge can leave an empty island while the HUD still works.
  page.on('console',message=>{
    if(/Island visual load could not complete|Farm scenery could not be completed|Basilica batch fallback/.test(message.text())){
      errors.push(message.text());
    }
  });
  try{
    await page.addInitScript(()=>{
      document.addEventListener('isla-qa-frame',event=>{
        window.worldFrame=event.target.toDataURL('image/jpeg',.91);
        // Exercise actual Babylon ellipsoid collisions with streamed scenery
        // enabled. Testing the island boundary alone misses solid buildings.
        const {player,canExploreArchipelago,center}=event.detail;
        const origin=player.position.clone();
        const locationId=new URLSearchParams(location.search).get('qaVillage');
        const walks=[];
        if(center&&center.id!=='bayanihan'){
          const length=Math.hypot(center.x,center.z);
          const at=d=>[center.x*(1-d/length),center.z*(1-d/length)];
          walks.push([...at(45),...at(21)]);
        }
        if(locationId==='church'){
          for(const side of [-1,1]){
            walks.push([18*side,-60,18*side,-103.1]);
            for(const z of [-67,-76.5])walks.push([18*side,z,13.9*side,z]);
          }
        }
        if(locationId==='churchRear')walks.push([-18,-103.1,18,-103.1]);
        if(locationId==='fishing')walks.push(
          [176,115,176,185],[188,138,188,184],[135,136,176,115],[176,115,205,134]
        );
        window.walkChecks=[];
        try{
          for(const [x,z,tx,tz] of walks){
            player.position.set(x,origin.y,z);
            const steps=Math.ceil(Math.hypot(tx-x,tz-z)/.24);
            const delta=origin.clone().set((tx-x)/steps,0,(tz-z)/steps);
            for(let i=0;i<steps;i++){
              player.computeWorldMatrix(true);
              player.moveWithCollisions(delta);
              if(!canExploreArchipelago(player.position.x,player.position.z))break;
            }
            const end=player.position;
            window.walkChecks.push({x,z,tx,tz,miss:Math.hypot(end.x-tx,end.z-tz)});
          }
        }finally{
          player.position.copyFrom(origin);player.computeWorldMatrix(true);
        }
      },{capture:true,once:true});
    });
    await page.goto('http://127.0.0.1:4173/?perf=1&qaVillage='+village,
      {waitUntil:'domcontentloaded',timeout:60000});
    await page.waitForFunction(()=>{
      const c=document.querySelector('#game');
      return c instanceof HTMLCanvasElement && c.width>0&&c.height>0
        &&document.querySelector('.stick-base')!==null
        &&document.querySelector('.isla-character-curtain')===null;
    },null,{timeout:60000});
    await page.waitForFunction(()=>window.worldFrame&&
      document.querySelector('[aria-label="3D rendering performance"]')?.textContent.includes('FPS'),
      null,{timeout:120000});
    const result=await page.evaluate(()=>{
      const canvas=document.querySelector('#game');
      const fps=document.querySelector('[aria-label="3D rendering performance"]')?.textContent??'';
      return {
        walks:window.walkChecks,
        joystick:document.documentElement.dataset.joystickSide,
        screenshotWidth:canvas?.width??0,
        screenshotHeight:canvas?.height??0,
        error:document.querySelector('#isla-render-error')?.textContent??'',
        fps
      };
    });
    assert.equal(result.joystick,'right');
    assert.ok(result.screenshotWidth>200&&result.screenshotHeight>100);
    assert.equal(result.error,'','The game reported a rendering error');
    assert.match(result.fps,/FPS/,'No rendered game frames were observed');
    assert.deepEqual(errors,[],'Browser page errors');
    const expectedWalks={bayanihan:0,church:6,churchRear:1,fishing:5};
    assert.equal(result.walks.length,expectedWalks[village]??1);
    for(const walk of result.walks)assert.ok(walk.miss<.25,'Blocked route '+JSON.stringify(walk));
    const frame=await page.evaluate(()=>window.worldFrame);
    assert.match(frame,/^data:image\/jpeg;base64,/);
    const bytes=Buffer.from(frame.split(',')[1],'base64');
    assert.ok(bytes.length>5000,'Mobile game canvas was blank or missing');
    writeFileSync('artifacts/'+village+'-mobile.jpg',bytes);
    const screenshot='captured';
    report.push({village,result,status:'PASS',screenshot});
    process.stdout.write('PASS '+village+' '+result.fps+' | screenshot '+screenshot+' | routes '+result.walks.length+'\n');
  }catch(error){
    failure=true;
    // Save state even if the browser is too overloaded to capture pixels.
    await page.screenshot({path:'artifacts/'+village+'-failure.png',timeout:4000}).catch(()=>{});
    report.push({village,status:'FAIL',message:String(error),errors});
    process.stderr.write('FAIL '+village+' '+String(error)+'\n');
  }finally{await page.close();}
}
writeFileSync('artifacts/mobile-browser-report.json',JSON.stringify({
  note:'Chromium software-rendered mobile viewport smoke test, not a physical Android/iPhone FPS benchmark',
  report
},null,2));
await browser.close();
if(failure)process.exitCode=1;
