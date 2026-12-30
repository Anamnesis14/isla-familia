import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HOME_PLOTS,JEEPNEY_BAY,plotEntrance,plotDoorApproach,plotAccessRoute,houseFacingAngle,overlapsHome,TREE_PLAN,GARDEN_PLAN} from '../src/bayanihan-landscape-layout.ts';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const residences=read('src/bayanihan-residences.ts');
const church=read('src/bayanihan-church.ts');
const main=read('src/main.ts');
const housing=read('src/housing.ts');

function corners(p){
 const {x,z,w,d,angle}=p;
 return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]
  .map(([u,v])=>[x+u*Math.cos(angle)+v*Math.sin(angle),
    z-u*Math.sin(angle)+v*Math.cos(angle)]);
}
function collide(a,b,gap=0){
 const ca=corners(a),cb=corners(b);
 for(const polygon of [ca,cb])for(let i=0;i<4;i++){
   const u=polygon[i],v=polygon[(i+1)%4];
   const ax=-(v[1]-u[1]),az=v[0]-u[0];
   const p=ca.map(q=>q[0]*ax+q[1]*az);
   const q=cb.map(q=>q[0]*ax+q[1]*az);
   const pad=gap*Math.hypot(ax,az);
   if(Math.max(...p)+pad<Math.min(...q)||
      Math.max(...q)+pad<Math.min(...p))return false;
 }
 return true;
}
test('all 30 reserved 10-by-12m rotated parcels have clearance and remain buildable',()=>{
 assert.equal(HOME_PLOTS.length,30);
 for(let i=0;i<HOME_PLOTS.length;i++){
   const p=HOME_PLOTS[i];
   assert.equal(p.w,10);
   assert.equal(p.d,12);
   for(let j=i+1;j<HOME_PLOTS.length;j++){
     assert.equal(collide(p,HOME_PLOTS[j],.3),false,
       'Plot '+p.id+' overlaps Plot '+HOME_PLOTS[j].id);
   }
 }
});
test('home footprints and first two reserved lots avoid the parked jeepney and bridge lanes',()=>{
 const bay={...JEEPNEY_BAY,angle:0,w:JEEPNEY_BAY.width,d:JEEPNEY_BAY.length};
 for(const p of HOME_PLOTS)assert.equal(collide(p,bay,1.2),false,
   'Plot '+p.id+' touches jeepney parking');
 assert.ok(plotEntrance(HOME_PLOTS[0]).z>75);
 assert.ok(Math.hypot(plotEntrance(HOME_PLOTS[0]).x,
   plotEntrance(HOME_PLOTS[0]).z)<Math.hypot(HOME_PLOTS[0].x,HOME_PLOTS[0].z));
});
test('empty home lots cull only when the player is away from Bayanihan',()=>{
 assert.match(residences,/const parcelMeshes=scene\.meshes\.slice\(firstParcelMesh\)/);
 assert.match(residences,/const range=parcelsEnabled\?163:149/);
 assert.match(residences,/mesh\.setEnabled\(visible\)/);
 assert.match(main,/const residentialScenery=buildResidentialPlots\(scene\)/);
 assert.match(main,/residentialScenery\.update\(player\.position\.x,player\.position\.z\)/);
 assert.match(residences,/for\(const p of HOME_PLOTS\)/);
});
test('church remains accessible while distant church visuals and collision proxies unload',()=>{
 assert.match(church,/let churchVisible=true/);
 assert.match(church,/const threshold=churchVisible\?174:158/);
 assert.match(church,/show\('fixed',nearby\)/);
 assert.match(church,/churchColliders\)collision\.setEnabled\(nearby\)/);
 assert.match(church,/if\(!nearby\)/);
 assert.match(church,/camera\.radius=oldRadius;camera\.beta=oldBeta/);
 assert.match(church,/show\('roof',!inside\)/);
});

test('rotated home footprints remain clear of trees and garden beds',()=>{
 for(const node of [...TREE_PLAN,...GARDEN_PLAN])
   assert.equal(overlapsHome(node),false,'garden intersects rotated plot');
 const p=HOME_PLOTS.find(p=>p.id===6);
 assert.ok(p);
 // Local-corner point is inside the rotated plot despite lying outside its
 // old axis-aligned rectangle. Do not plant a tree here.
 const u=p.w*.4,v=p.d*.38;
 const x=p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle);
 const z=p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle);
 assert.equal(overlapsHome({x,z,r:.15}),true);
 assert.equal(overlapsHome({x:Infinity,z:0,r:1}),false);
});

test('church rear promenade and side passages stay clear of reserved house footprints',()=>{
 const publicPaths=[
   {x:0,z:-103.1,w:37.2,d:3.2,angle:0},
   ...[-1,1].map(side=>({x:side*18,z:-84.5,w:2.7,d:40,angle:0}))
 ];
 for(const route of publicPaths)for(const plot of HOME_PLOTS){
   assert.equal(collide(route,plot,.2),false,
     'Plot '+plot.id+' blocks church public walkway at '+route.x+','+route.z);
 }
 assert.match(church,/chapel rear pedestrian promenade/);
 assert.match(church,/chapel side pedestrian path/);
});

test('church planters and bell tower leave both paved seaside passages open',()=>{
 // Walkway center x=+/-18, 2.7m wide; allow 0.6m for player clearance.
 const paths=[-18,18].map(x=>({x,z:-84.5,w:2.7,d:40,angle:0}));
 for(const side of [-1,1]){
   for(const z of [-71.7,-81.3]){
     const planter={x:side*21.8,z,w:2.2,d:1.55,angle:0};
     assert.equal(collide(planter,paths[side===-1?0:1],.6),false,
       'flower planter encroaches on side passage');
   }
 }
 // Bell tower pillars are at x=20.6/25.4, safely beyond the east-side path.
 for(const x of [20.6,25.4])for(const z of [-92.4,-87.6])
   assert.equal(collide({x,z,w:.9,d:.9,angle:0},paths[1],.6),false,
     'bell tower pillar encroaches on east-side passage');
 assert.match(church,/chapel rear pedestrian promenade/);
});

test('church-side walkways physically meet rear promenade without a gap',()=>{
 const promenade={x:0,z:-103.1,w:37.2,d:3.2,angle:0};
 const left={x:-18,z:-84.5,w:2.7,d:40,angle:0};
 const right={x:18,z:-84.5,w:2.7,d:40,angle:0};
 for(const path of [left,right]){
   const rearEdge=path.z-path.d/2;
   const promenadeFront=promenade.z+promenade.d/2;
   assert.ok(rearEdge<=promenadeFront,
     'side walkway stops short of rear promenade');
   const sideLeft=path.x-path.w/2,sideRight=path.x+path.w/2;
   const rearLeft=promenade.x-promenade.w/2,rearRight=promenade.x+promenade.w/2;
   const overlap=Math.min(sideRight,rearRight)-Math.max(sideLeft,rearLeft);
   assert.ok(overlap>=1.5,
     'side walkway and rear promenade lack a usable pedestrian overlap');
 }
 // Each side door's landing must reach its adjoining public walkway.
 for(const z of [-67,-76.5])for(const side of [-1,1]){
   const landing={x:side*17,z,w:2.85,d:3.4,angle:0};
   const path=side<0?left:right;
   assert.equal(collide(landing,path),true,
     'side doorway landing is disconnected from public walkway');
 }
});

test('all house entrances face Bayanihan fountain by default',()=>{
  assert.equal(HOME_PLOTS.length,30);
  // House doors are constructed on model-local +Z; Babylon yaw rotates this
  // into (sin(yaw), cos(yaw)) in world X/Z. Check every lot, not only Plot 01.
  for(const plot of HOME_PLOTS){
    const angle=houseFacingAngle(plot);
    const r=Math.hypot(plot.x,plot.z);
    const dx=Math.sin(angle),dz=Math.cos(angle);
    assert.ok(Math.abs(dx+plot.x/r)<1e-10,
      'Plot '+plot.id+' has a door facing away from the fountain');
    assert.ok(Math.abs(dz+plot.z/r)<1e-10,
      'Plot '+plot.id+' has a door facing away from the fountain');
    assert.ok(Math.hypot(dx-plot.frontX,dz-plot.frontZ)<1e-10,
      'Plot '+plot.id+' door faces away from its inward lot frontage');
    // The entrance step is about 4.56m in front of the model center.
    assert.ok(Math.hypot(plot.x+4.56*dx,plot.z+4.56*dz)<r-4.5);
  }
  // Preserve individual rotation adjustments; zero degrees now means inward.
  assert.match(housing,/root\.rotation\.y = houseFacingAngle\(lot\);/);
  assert.match(housing,/if \(lot\.rotation\) m\.rotation\.y \+=/);
  assert.match(housing,/0° faces fountain/);
});

test('Plot 01 has a paved, house-clear dogleg away from the jeepney bay',()=>{
  const p=HOME_PLOTS[0], route=plotAccessRoute(p),yaw=houseFacingAngle(p);
  assert.equal(route.length,3);
  for(let segment=1;segment<route.length;segment++){
    const a=route[segment-1],b=route[segment];
    for(let i=0;i<=80;i++){
      const t=i/80,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
      const dx=x-p.x,dz=z-p.z;
      const localX=dx*Math.cos(yaw)-dz*Math.sin(yaw);
      const localZ=dx*Math.sin(yaw)+dz*Math.cos(yaw);
      const houseGap=Math.hypot(Math.max(0,Math.abs(localX)-3.6),
        Math.max(0,Math.abs(localZ)-4.2));
      assert.ok(houseGap>.55,'route crosses house at segment '+segment+' t='+t);
      const bayGap=Math.hypot(Math.max(0,Math.abs(x-JEEPNEY_BAY.x)-JEEPNEY_BAY.vehicleWidth/2),
        Math.max(0,Math.abs(z-JEEPNEY_BAY.z)-JEEPNEY_BAY.vehicleLength/2));
      assert.ok(bayGap>.9,'route blocks jeepney at segment '+segment+' t='+t);
    }
  }
  assert.match(residences,/plotAccessRoute\(p\)/);
  assert.match(residences,/plot 01 safe curved entry segment/);
  for(const p of HOME_PLOTS.slice(1))assert.equal(plotAccessRoute(p).length,2);
});


test('front-door interaction is reachable at every house, including side-marker Plot 01',()=>{
  const p=HOME_PLOTS[0],marker=plotEntrance(p),door=plotDoorApproach(p);
  assert.ok(Math.hypot(marker.x-door.x,marker.z-door.z)>4.5,
    'Plot 01 cannot be opened from the door if only side-marker distance is used');
  assert.match(housing,/const e = plotEntrance\(plot\), door = plotDoorApproach\(plot\);/);
  assert.match(housing,/const d = Math\.min\(/);
  assert.match(housing,/walls\.checkCollisions = false;/,
    'only the cheap hidden envelope should collide, not the decorative duplicate wall');
  for(const lot of HOME_PLOTS){const approach=plotDoorApproach(lot);
    assert.ok(Math.hypot(approach.x-lot.x,approach.z-lot.z)>6.3);
  }
});
