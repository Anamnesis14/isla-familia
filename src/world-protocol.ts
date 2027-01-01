/** Shared wire geometry and travel policy. Never use the old home-only bounds. */
import { STOPS, discoverStops, safeUnlocks } from './travel-routes.ts';
import { isProtectedPlace } from './enemy-roster.ts';

export const WORLD_EDGE=293;
export const MAX_PLAYERS=30;
export const ORIGIN={x:0,y:1.12,z:61,rot:Math.PI};
export type WorldMode='land'|'swim'|'dive'|'boat'|'mount'|'ride'|'interior';
export type WorldPoint={x:number;y:number;z:number;rot:number};
export type WorldPresence=WorldPoint & {mode:WorldMode;hidden?:boolean;last?:number;lastTravel?:number;discovered?:string[];safe?:WorldPoint;embarked?:WorldPoint};
const MODES:WorldMode[]=['land','swim','dive','boat','mount','ride','interior'];
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const round=(v:number)=>Math.round(v*100)/100;

export function worldPosition(x:unknown,z:unknown):boolean{return finite(x)&&finite(z)&&Math.abs(x)<=WORLD_EDGE&&Math.abs(z)<=WORLD_EDGE;}
export function normalizeWorldPoint(x:unknown,y:unknown,z:unknown,rot:unknown):WorldPoint|null{
  if(!worldPosition(x,z)||!finite(x)||!finite(y)||!finite(z)||!finite(rot)||y< -12||y>50)return null;
  return {x:round(x),y:round(y),z:round(z),rot:Math.atan2(Math.sin(rot),Math.cos(rot))};
}
export function worldMode(value:unknown):WorldMode|null{return MODES.includes(value as WorldMode)?value as WorldMode:null;}
export function initialPresence(saved:{x?:number;y?:number;z?:number;rot?:number;worldDiscovered?:string[];lastXp?:Record<string,number>;worldSafe?:WorldPoint}|null):WorldPresence{
  const p=normalizeWorldPoint(saved?.x,saved?.y??1.12,saved?.z,saved?.rot??Math.PI)??ORIGIN;
  const historical=Array.isArray(saved?.worldDiscovered)?[]:STOPS.filter(s=>Number(saved?.lastXp?.['jeepney-discovery:'+s.id])>0).map(s=>s.id);
  const discovered=[...safeUnlocks([...(Array.isArray(saved?.worldDiscovered)?saved.worldDiscovered:[]),...historical])];
  const safe=saved?.worldSafe&&normalizeWorldPoint(saved.worldSafe.x,saved.worldSafe.y,saved.worldSafe.z,saved.worldSafe.rot);
  return {...p,mode:'land',hidden:false,discovered,safe:safe&&isProtectedPlace(safe.x,safe.z)?safe:isProtectedPlace(p.x,p.z)?p:ORIGIN};
}
const speed=(mode:WorldMode)=>mode==='boat'||mode==='ride'?26:mode==='mount'?16:mode==='swim'||mode==='dive'?8:13;
export function movePresence(prior:WorldPresence,raw:Record<string,unknown>,at:number):{ok:boolean;state:WorldPresence;reason?:string}{
  const mode=worldMode(raw.mode??'land');
  if(!mode)return {ok:false,state:prior,reason:'Invalid travel mode'};
  if(prior.last!==undefined&&at-prior.last<140)return {ok:false,state:prior,reason:'Rate limited'};
  if(mode==='interior')return {ok:true,state:{...prior,mode,hidden:true,last:at}};
  const point=normalizeWorldPoint(raw.x,raw.y??1.12,raw.z,raw.rot);
  if(!point)return {ok:false,state:prior,reason:'Outside island bounds'};
  const elapsed=Math.max(.14,Math.min(2,(at-(prior.last??at-250))/1000));
  const gap=Math.hypot(point.x-prior.x,point.z-prior.z);
  const embark=prior.embarked;
  // Authorized return from a vehicle or swim goes back to its recorded embarkation point.
  const returning=mode==='land'&&prior.mode!=='land'&&prior.mode!=='interior'&&!!embark&&Math.hypot(point.x-embark.x,point.z-embark.z)<=22;
  const enteringVehicle=prior.mode==='land'&&['ride','boat','mount'].includes(mode)&&gap<=12;
  if(gap>Math.max(speed(prior.mode),speed(mode))*elapsed+1.5&&!returning&&!enteringVehicle)
    return {ok:false,state:prior,reason:'Movement too far'};
  const next:WorldPresence={...prior,...point,mode,hidden:false,last:at};
  if(prior.mode==='land'&&mode!=='land')next.embarked={x:prior.x,y:prior.y,z:prior.z,rot:prior.rot};
  if(mode==='land'){
    next.embarked=undefined;
    const unlocks=safeUnlocks(prior.discovered);
    for(const id of discoverStops(point.x,point.z,unlocks))unlocks.add(id);
    next.discovered=[...unlocks];
    if(isProtectedPlace(point.x,point.z)&&point.y>=.6&&point.y<=2.5)next.safe=point;
  }
  return {ok:true,state:next};
}
export function travelPresence(prior:WorldPresence,destination:unknown,at:number,recover=false):{ok:boolean;state:WorldPresence;reason?:string}{
  if(prior.lastTravel!==undefined&&at-prior.lastTravel<2200)return {ok:false,state:prior,reason:'Wait for travel'};
  if(recover){
    const p=prior.safe??ORIGIN;
    return {ok:true,state:{...prior,...p,mode:'land',hidden:false,last:at,lastTravel:at,embarked:undefined}};
  }
  const stop=STOPS.find(s=>s.id===destination);
  if(!stop||!safeUnlocks(prior.discovered).has(stop.id))return {ok:false,state:prior,reason:'Discover that station first'};
  const point={x:stop.x,y:1.12,z:stop.z,rot:prior.rot};
  return {ok:true,state:{...prior,...point,mode:'land',hidden:false,last:at,lastTravel:at,safe:point,embarked:undefined}};
}
export function combatPresence(p:WorldPresence|null):boolean{
  return !!p&&!p.hidden&&['land','swim','dive'].includes(p.mode)&&!isProtectedPlace(p.x,p.z);
}
export function duelRange(a:WorldPresence|null,b:WorldPresence|null):boolean{
  return !!a&&!!b&&combatPresence(a)&&combatPresence(b)&&a.mode==='land'&&b.mode==='land'&&Math.hypot(a.x-b.x,a.z-b.z)<=8;
}
