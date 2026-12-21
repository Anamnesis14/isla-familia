/** The enlarged basilica sits beyond the north perimeter lane; housing stays south. */
export const CHURCH = {name:'Bayanihan Basilica',x:0,front:-63,back:-98,halfWidth:15,doorHalfWidth:2.5,altarZ:-80.5} as const;
export const SIDE_DOORS = [-67.0,-76.5] as const;
export const SIDE_DOOR_WIDTH=3.6;
export const FRONT_SIDE_DOORS=[-8.5,8.5] as const;
export const FRONT_SIDE_DOOR_WIDTH=3.4;
/** Produce solid intervals, leaving the full doorway apertures clear. */
export function wallSpans(start:number,end:number,doors:readonly number[],width:number){
 const spans:{center:number;length:number}[]=[];let cursor=start;
 for(const door of [...doors].sort((a,b)=>a-b)){
  const edge=door-width/2;
  if(edge>cursor)spans.push({center:(edge+cursor)/2,length:edge-cursor});
  cursor=door+width/2;
 }
 if(end>cursor)spans.push({center:(end+cursor)/2,length:end-cursor});
 return spans;
}
export const CHURCH_PRAYER = 'Lord, thank You for the gift of family. Bless our village, guide us in kindness, and grant us peace. Amen.';
export function isInsideChurch(x:number,z:number):boolean {
 return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<CHURCH.halfWidth-.4&&z<CHURCH.front-.4&&z>CHURCH.back+.4;
}
export function canPrayAtChurch(x:number,z:number):boolean {
 return isInsideChurch(x,z)&&Math.abs(x)<4.2&&z<=-75&&z>=-94;
}

export function canLightCandle(x:number,z:number):boolean {return isInsideChurch(x,z)&&Math.hypot(x-8.15,z+78.7)<3.0;}

/** The basilica's rear wall is solid. Suppress altar details only when
 * both the player and camera are behind it, below the roof, inside its
 * projected width. The extra margin avoids a pop when turning a corner. */
export function rearWallHidesAltar(x:number,z:number,eye:{x:number,y:number,z:number}){
  return z<CHURCH.back-.8 && eye.z<CHURCH.back-.8 && eye.y<10 &&
    Math.abs(x)<CHURCH.halfWidth-1 && Math.abs(eye.x)<CHURCH.halfWidth-1;
}
