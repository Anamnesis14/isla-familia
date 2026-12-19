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
let failure=false;
for(const village of ['bayanihan','farm','fishing','market','forest','festival','fighting','church']){
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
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
    await page.screenshot({path:'artifacts/'+village+'-mobile.png',timeout:20000});
    report.push({village,result,status:'PASS'});
    process.stdout.write('PASS '+village+' '+result.fps+'\\n');
  }catch(error){
    failure=true;
    await page.screenshot({path:'artifacts/'+village+'-failure.png',timeout:6000}).catch(()=>{});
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
