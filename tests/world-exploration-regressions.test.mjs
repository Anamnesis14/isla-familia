import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {festivalCoastRadius, villageCoastRadius} from '../src/organic-islands.ts';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const bounds=read('src/outer-islands.ts');
const settings=read('src/game-settings.ts');
const game=read('src/main.ts');

test('right-hand movement is the default while a saved left-handed choice is respected',()=>{
 assert.match(settings,/joystickSide: 'right' \}/);
 assert.match(settings,/stored\.joystickSide === 'left' \|\| stored\.joystickSide === 'right'/);
 assert.match(settings,/defaults\.joystickSide/);
 assert.match(settings,/document\.documentElement\.dataset\.joystickSide = options\.joystickSide/);
});
test('Festival island walking boundary stays landward of the entire wavy coast',()=>{
 assert.match(bounds,/coastRadius=festivalCoastRadius\(a\)/);
 assert.match(bounds,/radialDistance<=Math\.min\(92,coastRadius-3\.5\)/);
 for(let i=0;i<720;i++){
   const angle=i*2*Math.PI/720;
   const coastRadius=festivalCoastRadius(angle);
   const walkingRadius=Math.min(92,coastRadius-3.5);
   assert.ok(walkingRadius<=coastRadius-3.49);
   assert.ok(walkingRadius>54,'keep the entrance promenade reachable');
   const toHome=(176*Math.sin(angle)+115*Math.cos(angle))/Math.hypot(176,115);
   assert.ok(Math.hypot(176,115)-(coastRadius+6.7)*toHome>137,'dry beach intersects the main coast');
 }
});
test('every attraction and ticket queue fits on the Festival headland',()=>{
 const sites=[...bounds.matchAll(/\{name:'([^']+)',u:(-?\d+),v:(-?\d+),r:(\d+)\}/g)];
 assert.equal(sites.length,7);
 for(const [,name,x,z,r] of sites){
   const check=(u,v)=>assert.ok(Math.hypot(u,v)<=Math.min(92,festivalCoastRadius(Math.atan2(u,v))-3.5),name+' reaches open water');
   for(let i=0;i<90;i++)check(+x+Math.cos(i*.07)*r,+z+Math.sin(i*.07)*r);
   for(const side of [-1,1])check(+x+side*2.3,+z-r-6);
 }
});
test('Market and Forest sandy banks have a continuous sea channel',()=>{
 for(const [name,phase,sign] of [['market painted',2.53,-1],['forest painted',3.64,1]]){
   for(let i=0;i<720;i++){
     const a=i*Math.PI/360,r=villageCoastRadius(name,a,phase);
     const projection=sign*(76*Math.sin(a)+90*Math.cos(a))/Math.hypot(76,90);
     assert.ok(r>49 && (r+6.7)*projection<56.1);
   }
 }
});
test('visual QA teleport fixtures are strictly localhost only and cannot touch player saves',()=>{
 assert.match(game,/location\.hostname==='127\.0\.0\.1'\|\|location\.hostname==='localhost'/);
 assert.match(game,/STOPS\.find\(s=>s\.id===qaVillage\)/);
 assert.match(game,/farmIsland\?\.preload\(stop\.x,stop\.z\)/);
 assert.match(game,/outerIslands\?\.preload\(stop\.x,stop\.z\)/);
 assert.doesNotMatch(game,/localStorage\.setItem\('qaVillage'/);
});

test('jeepney stops use mounted, double-sided readable boards and a pitched local roof',()=>{
 const stations=read('src/jeepney-map.ts');
 for(const name of ['cedar upright','veranda roof slope','painted roof edge',
   'carved boarding panel','readable mounted face','JEEPNEY STOP'])
   assert.ok(stations.includes(name),name);
 assert.match(stations,/board\.backFaceCulling=true/);
 assert.match(stations,/face\.rotation\.y=side===1\?Math\.PI:0/);
 assert.match(stations,/face\.checkCollisions=false/);
});
test('Bayanihan welcome objective disappears when visiting another island',()=>{
 const guide=read('src/bayanihan-guide.ts');
 assert.match(guide,/const inHomeVillage=player\.position\.x\*player\.position\.x\+/);
 assert.match(guide,/player\.position\.z\*player\.position\.z<92\*92/);
 assert.match(guide,/objective\.hidden=progress\.completed\|\|!shade\.hidden\|\|blocked\(\)\|\|!inHomeVillage/);
});

test('sculpted coast bluffs stay outside every village and bridge walking boundary',async()=>{
 const {scenicCoastElevation}=await import('../src/organic-islands.ts');
 const approaches=[0,Math.PI];
 for(let i=0;i<360;i++){
   const a=i*2*Math.PI/360;
   assert.equal(scenicCoastElevation(a,47.95,48,1.47,approaches),0);
   assert.equal(scenicCoastElevation(a,47,48,1.47,approaches),0);
   assert.ok(scenicCoastElevation(a,55,48,1.47,approaches)>=0);
   assert.ok(scenicCoastElevation(a,55,48,1.47,approaches)<1.4);
 }
 assert.equal(scenicCoastElevation(0,58,48,1.47,approaches),0);
 assert.ok(scenicCoastElevation(1.2,58,48,1.47,approaches)>.3);
 const geography=read('src/organic-islands.ts');
 assert.match(geography,/walkRadius\(i\),opt\.phase,approaches/);
 assert.match(geography,/vertexData\.colors=colors/);
});
test('landscape HUD keeps playable controls and removes duplicated Map and progress surfaces',()=>{
 const css=read('src/adventure-hud.css');
 const hud=read('src/adventure-hud.ts');
 assert.equal((hud.match(/data-shortcut="map"/g)||[]).length,1);
 assert.doesNotMatch(hud,/isla-discovery-strip/);
 assert.match(css,/\.isla-hud-menu button/);
 assert.match(hud,/\.jeepney-mini/);
 assert.match(hud,/\.isla-hud-action-look/);
 assert.match(hud,/\.isla-hud-interact/);
});
