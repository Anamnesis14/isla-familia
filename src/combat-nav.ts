/** Pure navigation shared by the authoritative field room and its renderer.
 * Uses the current terrain, deck, coast, lake and bridge geometry. Mesh obstacle
 * raycasts remain a client presentation/attack check. No Babylon dependency. */
import {canSpawnAt,type EnemyDef} from './enemy-roster.ts';
import {insideBasilicaHeadland} from './basilica-headland.ts';
import {clamp01,coastHome,distance,lakeSurface,type Point} from './expansion-layout.ts';
import {bridgeShoreHeight} from './bridge-shore-clearance.ts';
const SEA_LEVEL=-1.55;
export function organicIslandRadius(angle:number, phase:number):number {
  return 54
    +2.4*Math.sin(angle*3+phase)
    +1.65*Math.cos(angle*5-phase*.7)
    +.8*Math.sin(angle*9+phase*1.1);
}

// Limit only the coast facing Bayanihan. Both the beach mesh and movement
// use this profile, so walking cannot continue onto the water between them.
export function festivalCoastRadius(a:number):number{
  const toward=(176*Math.sin(a)+115*Math.cos(a))/Math.hypot(176,115);
  const natural=organicIslandRadius(a,4.52)*1.8;
  if(toward<=0)return natural;
  const limit=(63+1.4*Math.sin(7*a)+.8*Math.cos(11*a))/toward;
  const blend=Math.max(0,1-Math.abs(limit-natural)/9);
  return Math.min(natural,limit)-2.25*blend*blend;
}

export function villageCoastRadius(name:string,a:number,phase:number):number {
  if(name==='festival painted')return festivalCoastRadius(a);
  const natural=organicIslandRadius(a,phase);
  // The Market and Forest centers are only 117.8 m apart. Taper their
  // facing beaches, keeping the full 48 m navigable plateau on both sides.
  const sign=name==='market painted'?-1:name==='forest painted'?1:0;
  const toward=sign*(76*Math.sin(a)+90*Math.cos(a))/Math.hypot(76,90);
  if(toward<=0)return natural;
  return Math.min(natural,49.3/toward);
}

export function scenicCoastElevation(angle:number,radius:number,walkRadius:number,phase:number,approaches:readonly number[]):number {
  if(![angle,radius,walkRadius,phase].every(Number.isFinite))return 0;
  const ramp=Math.max(0,Math.min(1,(radius-walkRadius-.5)/5));
  if(ramp<=0)return 0;
  const access=approaches.reduce((nearest,direction)=>{
    const arc=Math.abs(Math.atan2(Math.sin(angle-direction),Math.cos(angle-direction)));
    return Math.min(nearest,arc);
  },Math.PI);
  // Keep every radial bridge landing and the Fishing harbour at ground level.
  const clearing=Math.max(0,Math.min(1,(access-.19)/.22));
  const rise=.8+.30*Math.sin(angle*5+phase)+.16*Math.cos(angle*9-phase);
  return ramp*ramp*(3-2*ramp)*clearing*clearing*(3-2*clearing)*Math.max(.24,rise);
}


export const HARBOR = [
  {name:'fishing pier',u:0,start:24.5,end:71,width:7},
  {name:'fishing edge platform shore gangway',u:12,start:31,end:60,width:4},
  {name:'fishing edge angling platform',u:12,start:60,end:70,width:12}
] as const;

export function onFishingDeck(u:number,v:number):boolean {
  return HARBOR.some(deck=>Math.abs(u-deck.u)<=deck.width/2-.48 &&
    v>=deck.start && v<=deck.end-(deck.name.endsWith('gangway')?0:.48));
}

export const ISLANDS = [
  { id: 'farm', name: 'FARM VILLAGE', x: 0, z: 205, theme: 'farm' },
  { id: 'fishing', name: 'FISHING VILLAGE', x: 176, z: 115, theme: 'fishing' },
  { id: 'market', name: 'MARKET VILLAGE', x: 176, z: -115, theme: 'market' },
  { id: 'forest', name: 'ENCHANTED FOREST', x: 100, z: -205, theme: 'forest' },
  { id: 'festival', name: 'FESTIVAL VILLAGE', x: -176, z: -115, theme: 'festival' },
  { id: 'fighting', name: 'FIGHTING VILLAGE', x: -176, z: 115, theme: 'fighting' }
] as const;

const radialGap = (a:number,b:number) => Math.hypot(a,b);

/** A shared geometric boundary: no invisible land between the archipelago's islands. */
export function combatDryLand(x:number,z:number):boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (Math.abs(x)<=88 && Math.abs(z)<=88) return true;
  // Follow the sculpted south headland, not a square sea-floor boundary.
  if(insideBasilicaHeadland(x,z))return true;
  for (const island of ISLANDS) {
    const localX=x-island.x,localZ=z-island.z;
    const radialDistance=radialGap(localX,localZ);
    // Festival's larger shore is a wavy coastline, not a perfect circle.
    // The old 92m circular collision allowance crossed into the sea wherever
    // the organic island narrows. Keep feet landward of the visible beach.
    if(island.id==='festival'){
      const a=Math.atan2(localX,localZ);
      const coastRadius=festivalCoastRadius(a);
      if(radialDistance<=Math.min(92,coastRadius-3.5))return true;
    }else if(radialDistance<=48)return true;
    if(island.id==='fishing'&&onFishingDeck(localX,localZ))return true;
    const len=radialGap(island.x,island.z);
    const along=(x*island.x+z*island.z)/len;
    const across=Math.abs(x*island.z-z*island.x)/len;
    // The bridge includes a little inland approach on both ends.
    if (along>=78 && along<=len-42 && across<=4.4) return true;
  }
  // Direct Farm–Fishing connection, independent of Bayanihan's radial bridges.
  const ax=0, az=205, bx=176, bz=115;
  const dx=bx-ax, dz=bz-az, length=Math.hypot(dx,dz);
  const t=((x-ax)*dx+(z-az)*dz)/(length*length);
  const cross=Math.abs((x-ax)*dz-(z-az)*dx)/length;
  if(t>=40/length && t<=1-40/length && cross<=4.2)return true;
  return false;
}
const phases = [0.62, 1.47, 2.53, 3.64, 4.52, 5.71];
const coasts = ISLANDS.map((site, i) => ({
  ...site,
  phase: phases[i],
  name: site.id === 'farm' ? 'Farm Island' : site.id + ' painted',
  approaches: [
    Math.atan2(-site.x, -site.z),
    ...(site.id === 'farm' ? [Math.atan2(176, -90)] : site.id === 'fishing' ? [Math.atan2(-176, 90), 0] : []),
  ],
}));
export const oceanEdge = 293;
export function combatShoreline(p: Point, dry = combatDryLand(p.x, p.z)) {
  const lake = lakeSurface(p);
  if (lake === 'stone') return 0.56;
  if (lake === 'lake') return null;
  if (dry) return 0.11;
  const { x, z } = p;
  if (Math.abs(x) < 137 && Math.abs(z) < 137) {
    const { t, sculpted } = coastHome(x, z);
    if (t < 1) {
      const shelf = clamp01((34 - Math.abs(x)) / 12) * clamp01((-z - 78) / 10) * clamp01((120 + z) / 12);
      const h = bridgeShoreHeight(x, z, sculpted * (1 - shelf) - 0.07 * shelf, ISLANDS);
      return h > SEA_LEVEL + 0.27 ? h : null;
    }
  }
  for (const site of coasts) {
    const r = distance(site, p);
    if (r > (site.id === 'festival' ? 118 : 69)) continue;
    const a = Math.atan2(x - site.x, z - site.z);
    const radius = villageCoastRadius(site.name, a, site.phase),
      extra = r - radius;
    if (extra > 8.05) continue;
    const walk = site.id === 'festival' ? Math.min(92, radius - 3.5) : 48;
    const peak = 0.095 + scenicCoastElevation(a, radius, walk, site.phase, site.approaches);
    if (extra < 0) return 0.095 + (peak - 0.095) * clamp01((r - walk) / (radius - walk));
    if (extra < 1.25) return peak + ((-0.14 - peak) * extra) / 1.25;
    if (extra < 6.7) return -0.14 - (0.13 * (extra - 1.25)) / 5.45;
    return -0.27 - (extra - 6.7) * 0.74;
  }
  return null;
}

export const aquaticEnemy=(def:EnemyDef)=>def.kind==='aquatic'||def.shape==='tide';
export function combatWalkAt(x:number,z:number,aquatic:boolean):boolean{
  if(!canSpawnAt(x,z))return false;
  const water=combatShoreline({x,z})===null;
  return aquatic?water:!water&&combatDryLand(x,z);
}
export function combatAnchor(def:EnemyDef):{x:number;z:number}|null{
  const aquatic=aquaticEnemy(def);
  if(combatWalkAt(def.x,def.z,aquatic))return {x:def.x,z:def.z};
  for(let r=2;r<=40;r+=2)for(let i=0;i<24;i++){
    const a=i*Math.PI/12,x=def.x+Math.cos(a)*r,z=def.z+Math.sin(a)*r;
    if(combatWalkAt(x,z,aquatic))return {x,z};
  }
  return null;
}
