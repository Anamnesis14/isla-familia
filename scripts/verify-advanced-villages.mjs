import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { gateFrame, VILLAGE_CENTERS } from './environment-fixtures.mjs';

const villageArg=process.env.VILLAGE;
const out='artifacts/graphics-batch-04/'+(villageArg||'all');
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:[
  '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'
]});
const views={
  market:[
    ['court',176,-131,-Math.PI/2,1.15,20],
    ['stalls',192,-115,Math.PI,1.25,16]
  ],
  forest:[
    ['lake',116,-195,-Math.PI/2,1.06,16],
    ['moon-hut',92,-202,Math.PI*.65,1.22,20]
  ],
  festival:[
    ['stage',-176,-107,-Math.PI/2,1.20,20],
    ['ride-plaza',-122,-131,-Math.PI/2,1.09,20]
  ],
  fighting:[
    ['arena',-176,108,-Math.PI/2,1.14,22],
    ['gallery',-200,129,0,1.23,17]
  ],
  farm:[
    ['fields',0,207,-Math.PI/2,1.15,18],
    ['farmhouse',7,224,Math.PI*1.10,1.22,18],
    ['pond',28,181,Math.PI*.77,1.12,13]
  ]
};
const report=[];
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
try{
  for(const [label,port] of [['before',4174],['after',4173]]){
    for(const village of (villageArg?[villageArg]:Object.keys(views))){
      const hour=12;
      const context=await browser.newContext({viewport:{width:780,height:360},deviceScaleFactor:1,isMobile:true,hasTouch:true});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(String(e)));
      page.on('console',m=>{if(/Island visual load could not complete|Farm scenery could not be completed|Basilica batch fallback/.test(m.text()))errors.push(m.text())});
      await page.addInitScript(()=>{
        document.addEventListener('isla-qa-frame',({detail})=>window.worldFixture=detail,{once:true,capture:true});
        localStorage.setItem('isla-familia:look-v1',JSON.stringify({archetype:'hero-wizard-0',accessory:'wizard-hat',top:'#5b53b8'}));
      });
      const frames=n=>page.evaluate(n=>new Promise(resolve=>{
        const {scene}=worldFixture;const cb=scene.onAfterRenderObservable.add(()=>{
          if(--n<=0){scene.onAfterRenderObservable.remove(cb);resolve();}
        });
      }),n);
      const goto=async(x,z,a,b,r)=>{
        await page.evaluate(([x,z,a,b,r])=>{
          const {player,scene,expedition,camera,cozyCamera}=worldFixture;
          expedition.leave();player.position.set(x,1.12,z);player.computeWorldMatrix(true);
          camera.alpha=a;camera.beta=b;camera.radius=r;cozyCamera.snap();expedition.walk(x,z);
        },[x,z,a,b,r]);
        await frames(6);
      };
      const t0=Date.now();
      await page.goto('http://127.0.0.1:'+port+'/?qaTime='+hour+'&qaVillage='+village,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.worldFixture||document.getElementById('isla-render-error'),undefined,{timeout:120000});
      assert.equal(await page.locator('#isla-render-error').count(),0);
      const readyMs=Date.now()-t0;
      await frames(8);
      // Loaded scenery materials and the scene's actual draw workload.
      const names=await page.evaluate(()=>({
        destination:worldFixture.scene.materials.filter(m=>m.name.includes(' / destination ')).map(m=>m.name),
        tree:worldFixture.scene.meshes.filter(m=>m.name==='farm island blossoms').map(m=>m.getTotalVertices()),
        farmWood:worldFixture.scene.materials.filter(m=>m.name.startsWith('farm')||m.name.startsWith('Farm')).filter(m=>m.name.endsWith(' • wood')).length
      }));
      if(label==='after'){
        assert.ok(names.destination.some(n=>n.includes(' / destination ')),JSON.stringify(names));
      }
      for(const [key,x,z,a,b,r] of views[village]){
        await goto(x,z,a,b,r);
        const perf=await page.evaluate(async()=>{
          const {scene}=worldFixture,engine=scene.getEngine(),samples=[],frameMs=[],cpuMs=[],drawCounts=[];
          const hook=scene.onBeforeRenderObservable.add(()=>window.profileStart=performance.now());
          try{
            for(let i=0;i<3;i++){
              let prev=performance.now(),start=prev;
              for(let j=0;j<8;j++)await new Promise(resolve=>scene.onAfterRenderObservable.addOnce(()=>{
                const now=performance.now();frameMs.push(now-prev);prev=now;
                cpuMs.push(now-window.profileStart);
                const count=engine._drawCalls?.current;
                if(Number.isFinite(count))drawCounts.push(count);
                resolve();
              }));
              samples.push(8000/(performance.now()-start));
            }
          }finally{scene.onBeforeRenderObservable.remove(hook);}
          const active=scene.getActiveMeshes();
          let verts=0;
          for(let i=0;i<active.length;i++)verts+=active.data[i].getTotalVertices()*Math.max(1,active.data[i].thinInstanceCount||0);
          return {samples,frameMs,cpuMs,drawCounts,vertices:verts,meshes:active.length,total:scene.meshes.length,
            textures:scene.textures.length,heapMiB:performance.memory?.usedJSHeapSize/1048576,
            renderWidth:engine.getRenderWidth(),renderHeight:engine.getRenderHeight()};
        });
        const p95=a=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1];
        const image=await page.evaluate(()=>new Promise(resolve=>worldFixture.scene.onAfterRenderObservable.addOnce(()=>resolve(document.getElementById('game').toDataURL('image/png')))));
        writeFileSync(out+'/'+label+'-'+village+'-'+hour+'-'+key+'.png',Buffer.from(image.split(',')[1],'base64'));
        report.push({label,village,hour,key,readyMs,medianFps:+median(perf.samples).toFixed(2),...perf,p95Ms:+p95(perf.frameMs).toFixed(1),medianSceneCpuMs:+median(perf.cpuMs).toFixed(1),...names});
        console.log('ENVIRONMENT',JSON.stringify(report.at(-1)));
      }
      if(hour===12){
        // Walk exactly the same approach route used by the established expansion
        // test, with the real player collision capsule and expedition controller.
        const g=gateFrame(VILLAGE_CENTERS.find(v=>v.id===village));
        const from={x:g.x-12*g.dx,z:g.z-12*g.dz},to={x:g.x+5*g.dx,z:g.z+5*g.dz};
        await goto(from.x,from.z,Math.atan2(-g.dz,-g.dx),1.22,10);
        const walk=await page.evaluate(({from,to})=>{
          const {player,expedition}=worldFixture,p=player.position,n=Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.16);
          const d=p.clone().set((to.x-from.x)/n,0,(to.z-from.z)/n);
          for(let i=0;i<n;i++){const old=p.clone();player.computeWorldMatrix(true);player.moveWithCollisions(d);expedition.walk(old.x,old.z);}
          return {distance:Math.hypot(p.x-to.x,p.z-to.z),y:p.y,mode:expedition.state.mode};
        },{from,to});
        assert.ok(walk.distance<.31&&walk.mode==='land'&&Math.abs(walk.y-1.12)<.55,JSON.stringify(walk));
        console.log('PASS approach',label,village,JSON.stringify(walk));
      }
      assert.deepEqual(errors,[]);await context.close();
    }
  }
}finally{
  writeFileSync(out+'/measurements.json',JSON.stringify(report,null,2));
  await browser.close();
}
console.log('PASS matched rendered advanced village comparison');
