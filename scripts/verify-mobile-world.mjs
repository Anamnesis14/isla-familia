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
    await page.goto('http://127.0.0.1:4173/?perf=1&qaVillage='+village,
      {waitUntil:'domcontentloaded',timeout:60000});
    await page.waitForFunction(()=>{
      const c=document.querySelector('#game');
      return c instanceof HTMLCanvasElement && c.width>0&&c.height>0
        &&document.querySelector('.stick-base')!==null
        &&document.querySelector('.isla-character-curtain')===null;
    },null,{timeout:60000});
    // Allow streamed village scenery to complete on the simulated mobile GPU.
    await page.waitForTimeout(3800);
    const result=await page.evaluate(()=>{
      const canvas=document.querySelector('#game');
      const fps=document.querySelector('[aria-label="3D rendering performance"]')?.textContent??'';
      return {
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
    await page.evaluate(()=>{const meter=document.querySelector('[aria-label="3D rendering performance"]');if(meter instanceof HTMLElement)meter.style.display='none';});
    // CDP captures the painted surface directly. Playwright's high-level
    // screenshot sometimes waits indefinitely for fonts or animation frames
    // in GitHub's software-only Chromium, despite the game running correctly.
    let screenshot='unavailable',captureWarning='';
    try{
      const session=await context.newCDPSession(page);
      try{
        const capture=await Promise.race([
          session.send('Page.captureScreenshot',{
            format:'jpeg',quality:78,fromSurface:true,captureBeyondViewport:false
          }),
          new Promise((_,reject)=>setTimeout(()=>reject(Error('CDP capture deadline exceeded')),9000))
        ]);
        writeFileSync('artifacts/'+village+'-mobile.jpg',
          Buffer.from(capture.data,'base64'));
        screenshot='captured';
      }finally{await session.detach().catch(()=>{});}
    }catch(error){
      captureWarning=String(error);
      // A failed capture is a reporting limitation, not a broken 3D world.
      try{
        await page.screenshot({path:'artifacts/'+village+'-mobile.png',timeout:5000});
        screenshot='captured';
      }catch(fallback){captureWarning+='; '+String(fallback);}
    }
    report.push({village,result,status:'PASS',screenshot,captureWarning});
    process.stdout.write('PASS '+village+' '+result.fps+' | screenshot '+screenshot+'\\n');
  }catch(error){
    failure=true;
    // Save state even if the browser is too overloaded to capture pixels.
    await page.screenshot({path:'artifacts/'+village+'-failure.png',timeout:4000}).catch(()=>{});
    report.push({village,status:'FAIL',message:String(error),errors});
    process.stderr.write('FAIL '+village+' '+String(error)+'\\n');
  }finally{await page.close();}
}
writeFileSync('artifacts/mobile-browser-report.json',JSON.stringify({
  note:'Chromium software-rendered mobile viewport smoke test, not a physical Android/iPhone FPS benchmark',
  report
},null,2));
await browser.close();
if(failure)process.exitCode=1;
