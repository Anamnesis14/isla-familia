/** Deterministic landscape plan. Housing remains reserved, never decorated. */
export type GardenPoint = Readonly<{x:number; z:number; r:number}>;
export type VillageTree = GardenPoint & Readonly<{kind:'mango'|'flower'|'palm'; scale:number}>;
export const HOME_PLOTS = Array.from({length:30},(_,i)=> ({
  id:i+1,x:(i<15?-1:1)*(23+(i%3)*16),z:-40+Math.floor((i%15)/3)*20,w:12,d:14
}));
export const TREE_PLAN: readonly VillageTree[] = [
  ...[-1,1].flatMap(s=>[-42,-24,24,41].map((z,i)=>({x:s*(9.7+(i%2)*.6),z,r:3.3,kind:(i===1||i===3?'flower':'mango') as VillageTree['kind'],scale:.78+(i%3)*.08}))),
  ...[-1,1].flatMap(s=>[-79,-65,65,79].flatMap(z=>[26,47,73].map((x,i)=>({x:s*x,z,r:3.1,kind:(z>0&&i!==1?'palm':i===1?'flower':'mango') as VillageTree['kind'],scale:.8+(i%3)*.13})))),
  ...[-1,1].flatMap(s=>[-42,-19,19,42].map((z,i)=>({x:s*77,z,r:3.2,kind:(i===1?'flower':'mango') as VillageTree['kind'],scale:.9+(i%2)*.15}))),
];
export const GARDEN_PLAN: readonly GardenPoint[] = [
  ...[-1,1].flatMap(s=>[-1,1].map(t=>({x:s*10.4,z:t*6.9,r:2.1}))),
  ...[-1,1].flatMap(s=>[18,32,44,-18,-33].map(z=>({x:s*7.5,z,r:1.7}))),
  ...[-1,1].map(s=>({x:s*22.5,z:73,r:2.4}))
];
export const BENCH_PLAN = [-1,1].flatMap(s=>[-1,1].map(t=>({x:s*8.6,z:t*10.3,r:1.8,angle:t>0?Math.PI:0})));
export function overlapsHome(point:GardenPoint):boolean {
  return HOME_PLOTS.some(p=> Math.hypot(Math.max(0,Math.abs(point.x-p.x)-p.w/2),Math.max(0,Math.abs(point.z-p.z)-p.d/2))<point.r);
}
export function landscapeRand(seed:number) {
  let n=seed>>>0;
  return () => ((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
