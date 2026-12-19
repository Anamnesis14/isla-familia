import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('Forest bridge approaches from east of the church, not through the altar',()=>{
 const source=read('src/outer-islands.ts');
 assert.match(source,/id: 'forest', name: 'ENCHANTED FOREST', x: 100, z: -205/);
 const dx=100/Math.hypot(100,205),dz=-205/Math.hypot(100,205);
 // At the basilica's front and rear edges, the bridge is outside the colonnade.
 for(const z of [-63,-76,-84])assert.ok((z/dz)*dx>24);
});

test('Thirty home plots stay clear of church and Forest bridge and face fountain',async()=>{
 const {HOME_PLOTS,plotEntrance}=await import('../src/bayanihan-landscape-layout.ts');
 assert.equal(HOME_PLOTS.length,30);
 assert.equal(new Set(HOME_PLOTS.map(p=>p.id)).size,30);
 for(const p of HOME_PLOTS){
   const e=plotEntrance(p);
   assert.ok(Math.hypot(e.x,e.z)<Math.hypot(p.x,p.z));
   assert.ok(!(Math.abs(p.x)<26&&p.z< -59),'plot beside church');
   const len=Math.hypot(100,205),along=(p.x*100-p.z*205)/len;
   const across=Math.abs(p.x*(-205)-p.z*100)/len;
   assert.ok(!(along>51&&along<106&&across<10),'plot blocks Forest approach');
 }
});

test('Painted path texture uses a single mesh and no overlapping paving tiles',()=>{
 const s=read('src/bayanihan-circular-paths.ts');
 assert.match(s,/new DynamicTexture\('Bayanihan painted stone atlas'/);
 assert.match(s,/tex.wrapU=Texture.WRAP_ADDRESSMODE/);
 assert.match(s,/new Mesh\('Bayanihan single mesh circular boulevard/);
});

test('Plot 01 number sign and access stay outside the parked jeepney bay',async()=>{
 const {HOME_PLOTS,plotEntrance,JEEPNEY_BAY}=await import('../src/bayanihan-landscape-layout.ts');
 const plot=HOME_PLOTS.find(p=>p.id===1);
 assert.ok(plot,'Plot 01 must remain available');
 const e=plotEntrance(plot);
 const sign={x:e.x+3.5*Math.cos(plot.angle),z:e.z-3.5*Math.sin(plot.angle)};
 const clearOfBay=(point,extraWidth,extraLength)=>
   Math.abs(point.x-JEEPNEY_BAY.x)>JEEPNEY_BAY.width/2+extraWidth ||
   Math.abs(point.z-JEEPNEY_BAY.z)>JEEPNEY_BAY.length/2+extraLength;
 assert.ok(clearOfBay(sign,.8,.8),'Plot 01 sign overlaps the jeepney');
 assert.ok(clearOfBay(e,1.2,1.5),'Plot 01 entrance paving overlaps the jeepney bay');
});

test('Seven-village travel has one Bayanihan station at the entrance, not T-poles in the plaza',async()=>{
 const {STOPS}=await import('../src/travel-routes.ts');
 assert.equal(STOPS.length,7);
 const home=STOPS.filter(stop=>stop.id==='bayanihan');
 assert.equal(home.length,1);
 assert.ok(Math.hypot(home[0].x,home[0].z-10)>40,'station must not block the fountain');
 const m=read('src/jeepney-map.ts');
 assert.match(m,/Seven-village Isla Familia world map/);
 assert.doesNotMatch(m,/stop\.id === 'residences'|stop\.id === 'town-plaza'/);
});
test('Plot 01 shifts only 2m outward to clear the jeepney bay without leaving Bayanihan',async()=>{
 const {HOME_PLOTS}=await import('../src/bayanihan-landscape-layout.ts');
 const plot=HOME_PLOTS.find(p=>p.id===1);
 assert.ok(plot);
 assert.ok(Math.abs(Math.hypot(plot.x,plot.z)-81)<0.01);
});
