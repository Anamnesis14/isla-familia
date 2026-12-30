/** Deterministic landscape plan. Housing remains reserved, never decorated. */
export type GardenPoint = Readonly<{x:number; z:number; r:number}>;
export type VillageTree = GardenPoint & Readonly<{kind:'mango'|'flower'|'palm'; scale:number}>;
// Keep the basilica, jeepney stop and sari-sari NPC free of home parcels.
// Six bridge axes divide the residential ring into clear, walkable arcs.
const bridgeAngles=[0,Math.atan2(176,115),Math.atan2(176,-115),Math.PI,
  2*Math.PI-Math.atan2(176,-115),2*Math.PI-Math.atan2(176,115),2*Math.PI];
const circularAngles:number[]=[];
for(let sector=0;sector<6;sector++){
  // Slightly denser side arcs preserve all 30 homes while clearing the north
  // entrance and the south-facing church without stacking plots.
  const slots=[6,6,5,6,6,5][sector];
  const a=bridgeAngles[sector],b=bridgeAngles[sector+1];
  for(let slot=1;slot<=slots;slot++){
    const angle=a+(b-a)*slot/(slots+1);
    if(angle<.25||Math.abs(angle-Math.PI)<.25||angle>2*Math.PI-.25)continue;
    circularAngles.push(angle);
  }
}
circularAngles.sort((a,b)=>a-b);
// Keep the south basilica forecourt and the new Forest bridge approach open.
// Five parcels are moved to an inner residential arc, still facing the fountain.
const relocatedAngles=[75,90,105,260,280].map(deg=>deg*Math.PI/180);
let relocated=0;
export const HOME_PLOTS = circularAngles.map((originalAngle,i)=>{
  const deg=originalAngle*180/Math.PI;
  const nearChurchOrForest=(deg>=140&&deg<=165)||(deg>=190&&deg<=207);
  const angle=nearChurchOrForest?relocatedAngles[relocated++]:originalAngle;
  // Keep the established residential ring unchanged. Plot 01 has a separate
  // lateral access marker so the jeepney bay stays clear without moving homes.
  // The original 11m tangential parcels geometrically overlapped at the
  // closely spaced east/west ring sectors. A 10m frontage leaves clearance
  // while keeping the 12m building depth and all thirty empty properties.
  // The first two lots shift slightly outward to clear the jeepney boarding
  // bay; their entrance guides remain on the pedestrian side.
  const radius=nearChurchOrForest?63:i===0?81:i===1?80:79;
  return {id:i+1,x:radius*Math.sin(angle),z:radius*Math.cos(angle),w:10,d:12,
    angle,frontX:-Math.sin(angle),frontZ:-Math.cos(angle)};
});
export const TREE_PLAN: readonly VillageTree[] = [
  ...[-1,1].flatMap(s=>[-42,-24,24,41].map((z,i)=>({x:s*(9.7+(i%2)*.6),z,r:3.3,kind:(i===1||i===3?'flower':'mango') as VillageTree['kind'],scale:.78+(i%3)*.08}))),
  ...[-1,1].flatMap(s=>[-79,-65,65,79].flatMap(z=>[26,47,73].map((x,i)=>({x:s*x,z,r:3.1,kind:(z>0&&i!==1?'palm':i===1?'flower':'mango') as VillageTree['kind'],scale:.8+(i%3)*.13})))),
  ...[-1,1].flatMap(s=>[-42,-19,19,42].map((z,i)=>({x:s*77,z,r:3.2,kind:(i===1?'flower':'mango') as VillageTree['kind'],scale:.9+(i%2)*.15}))),
].filter(p=>!overlapsHome(p));
export const GARDEN_PLAN: readonly GardenPoint[] = [
  ...[-1,1].flatMap(s=>[-1,1].map(t=>({x:s*10.4,z:t*6.9,r:2.1}))),
  ...[-1,1].flatMap(s=>[18,32,44,-18,-33].map(z=>({x:s*7.5,z,r:1.7}))),
  ...[-1,1].map(s=>({x:s*22.5,z:73,r:2.4}))
].filter(p=>!overlapsHome(p));
export const BENCH_PLAN = [-1,1].flatMap(s=>[-1,1].map(t=>({x:s*8.6,z:t*10.3,r:1.8,angle:t>0?Math.PI:0}))).filter(p=>!overlapsHome(p));
export function overlapsHome(point:GardenPoint):boolean {
  // Plot lawns are rotated to face the plaza. Check landscaping in each
  // parcel's LOCAL orientation, not an axis-aligned rectangle: the old test
  // allowed trees and flower beds to grow into diagonal home corners.
  if(![point.x,point.z,point.r].every(Number.isFinite)||point.r<0)return false;
  return HOME_PLOTS.some(p=>{
    const dx=point.x-p.x,dz=point.z-p.z;
    const localX=dx*Math.cos(p.angle)-dz*Math.sin(p.angle);
    const localZ=dx*Math.sin(p.angle)+dz*Math.cos(p.angle);
    return Math.hypot(Math.max(0,Math.abs(localX)-p.w/2),
      Math.max(0,Math.abs(localZ)-p.d/2))<point.r;
  });
}
export function landscapeRand(seed:number) {
  let n=seed>>>0;
  return () => ((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}

export type HomePlot = (typeof HOME_PLOTS)[number];
/**
 * House model entrances are built on local +Z. Default to the direction of
 * the central fountain, not the outward radial angle of the reserved lot.
 * Derive facing from the actual parcel position so relocated lots also work.
 * Saved player rotation remains an additional, optional adjustment.
 */
export function houseFacingAngle(plot: HomePlot): number {
  return Math.atan2(-plot.x, -plot.z);
}
export const PLOT_ARRIVAL_RADIUS=2.8;
export function plotNumber(id:number):string { return String(id).padStart(2,'0'); }
export function findPlot(id:number):HomePlot|undefined { return HOME_PLOTS.find(p=>p.id===id); }
export function plotEntrance(p:HomePlot) {
  // Plot 01 borders the parked jeepney. Approach from its western side
  // instead of placing entrance paving and signage inside the vehicle bay.
  if(p.id===1)return {x:p.x-6.4,z:p.z+1};
  return {x:p.x+p.frontX*(p.d/2+3),z:p.z+p.frontZ*(p.d/2+3)};
}
/** A safe standing position just outside the house facade, toward the fountain. */
export function plotDoorApproach(p:HomePlot):{x:number;z:number} {
  return {x:p.x+p.frontX*6.5,z:p.z+p.frontZ*6.5};
}
/**
 * Plot 01 keeps its existing side entrance clear of the jeepney stop.
 * Walking directly toward the door cuts diagonally through the house.
 * Route around its western side before turning across the open frontage.
 */
export function plotAccessRoute(p:HomePlot):readonly {x:number;z:number}[] {
  const start=plotEntrance(p),front=plotDoorApproach(p);
  if(p.id!==1)return [start,front];
  const elbow={x:start.x+p.frontX*6,z:start.z+p.frontZ*6};
  return [start,elbow,front];
}
export function plotDistance(p:HomePlot,x:number,z:number):number {const e=plotEntrance(p);return Math.hypot(e.x-x,e.z-z);}
export function nearestPlot(x:number,z:number,maxDistance=3.5):HomePlot|undefined {
  if(!Number.isFinite(x)||!Number.isFinite(z)||maxDistance<0)return undefined;
  return HOME_PLOTS.reduce<HomePlot|undefined>((best,p)=>plotDistance(p,x,z)<=maxDistance&&(!best||plotDistance(p,x,z)<plotDistance(best,x,z))?p:best,undefined);
}
/** Angle relative to the same camera-forward/right axes used by player movement. */
export function guideAngle(dx:number,dz:number,forwardX:number,forwardZ:number):number {
  if(![dx,dz,forwardX,forwardZ].every(Number.isFinite))return 0;
  return Math.atan2(dx*(-forwardZ)+dz*forwardX,dx*forwardX+dz*forwardZ);
}
/** Rows are naturally north-to-south and columns are ordered by world X. */
export function directoryRows():HomePlot[][] {
  return Array.from({length:5},(_,row)=>HOME_PLOTS.slice(row*6,row*6+6));
}

/** Park the vehicle beside the stop, outside the pedestrian arrival point. */
export const JEEPNEY_BAY={x:22,z:63.8,width:4.1,length:8.5,vehicleWidth:2.9,vehicleLength:6.95} as const;
export const JEEPNEY_BOARDING={x:13,z:74,radius:7.2} as const;
export function isNearJeepneyBoardingPoint(x:number,z:number):boolean {
  if(!Number.isFinite(x)||!Number.isFinite(z))return false;
  return Math.hypot(x-JEEPNEY_BOARDING.x,z-JEEPNEY_BOARDING.z)<=JEEPNEY_BOARDING.radius ||
    Math.hypot(Math.max(0,Math.abs(x-JEEPNEY_BAY.x)-JEEPNEY_BAY.vehicleWidth/2),Math.max(0,Math.abs(z-JEEPNEY_BAY.z)-JEEPNEY_BAY.vehicleLength/2))<=3.2;
}
