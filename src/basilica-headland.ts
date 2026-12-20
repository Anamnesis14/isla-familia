/** Walkable south headland around the basilica, without invisible sea-floor corners. */
export function insideBasilicaHeadland(x:number,z:number):boolean {
  if(!Number.isFinite(x)||!Number.isFinite(z)||z< -112||z>= -88)return false;
  const t=Math.max(0,Math.min(1,(-z-100)/12));
  const halfWidth=33-13*t*t*(3-2*t);
  return Math.abs(x)<=halfWidth;
}
