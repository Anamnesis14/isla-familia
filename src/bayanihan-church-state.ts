/** The basilica sits beyond the north perimeter lane; all housing stays south. */
export const CHURCH = {name:'Bayanihan Basilica',x:0,front:-63,back:-84,halfWidth:11,doorHalfWidth:2.5,altarZ:-80.5} as const;
export const CHURCH_PRAYER = 'Lord, thank You for the gift of family. Bless our village, guide us in kindness, and grant us peace. Amen.';
export function isInsideChurch(x:number,z:number):boolean {
 return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<10.6&&z<CHURCH.front-.4&&z>CHURCH.back+.4;
}
export function canPrayAtChurch(x:number,z:number):boolean {
 return isInsideChurch(x,z)&&Math.abs(x)<4.2&&z<=-75&&z>=-79;
}
