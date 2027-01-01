import {STOPS, type StopId} from './travel-routes.ts';
import type {WildDef} from './pet-catalog.ts';

export type WorldPhase='sunrise'|'day'|'sunset'|'night';
export type WorldCycle={phase:WorldPhase;hour:number;day:number;sunset:number;hostile:boolean};
const smooth=(v:number)=>v*v*(3-2*v);
const modulo=(v:number,m:number)=>((v%m)+m)%m;
/** One shared clock. Each phase occupies a fixed fraction of the configured
 * day (production 40 minutes). No per-login reset or local sunset timer. */
export function worldCycle(epochMs:number,dayMinutes=40):WorldCycle{
 const duration=(Number.isFinite(dayMinutes)&&dayMinutes>0?dayMinutes:40)*60000;
 const minute=modulo(Number.isFinite(epochMs)?epochMs:0,duration)/duration*40;
 if(minute<5){const t=minute/5;return {phase:'sunrise',hour:6+2*t,day:smooth(t),sunset:Math.sin(t*Math.PI)*.75,hostile:false};}
 if(minute<25)return {phase:'day',hour:8+(minute-5)*9/20,day:1,sunset:0,hostile:false};
 if(minute<30){const t=(minute-25)/5;return {phase:'sunset',hour:17+2*t,day:1-smooth(t),sunset:Math.sin(t*Math.PI),hostile:false};}
 return {phase:'night',hour:modulo(19+(minute-30)*11/10,24),day:0,sunset:0,hostile:true};
}
/** Local browser fixture uses game hours, not a second clock or hidden server setting. */
export function worldCycleAtHour(hour:number):WorldCycle{
 const h=modulo(Number.isFinite(hour)?hour:12,24);
 const minute=h>=6&&h<8?(h-6)*2.5:h>=8&&h<17?5+(h-8)*20/9:h>=17&&h<19?25+(h-17)*2.5:30+modulo(h-19,24)*10/11;
 return worldCycle(minute*60000);
}
type Point={x:number;z:number};
export type NightSite=WildDef & {village:StopId;territory:number};
export const NIGHT_SITES:readonly NightSite[]=[
 {id:'mist-walker',name:'Anino ng Bukid',village:'farm',shape:'wraith',element:'Shadow',color:'#46516a',accent:'#a5ffe4',hp:72,attack:17,defense:7,speed:11,x:0,z:219,r:2.1,territory:11,intro:'A wandering mist spirit emerges after dark.'},
 {id:'moon-shade',name:'Aninong Bantay',village:'forest',shape:'wraith',element:'Shadow',color:'#493661',accent:'#f4c4ff',hp:92,attack:21,defense:10,speed:13,x:105,z:-216,r:2.4,territory:11,intro:'A silent guardian lost in the Forgotten Mist.'},
 {id:'mist-crow',name:'Uwak ng Hamog',village:'forest',shape:'crow',element:'Wind',color:'#32304e',accent:'#b9f5fa',hp:82,attack:19,defense:9,speed:15,x:127,z:-212,r:2.2,territory:10,intro:'A night-wing hunts beyond the sanctuary trail.'},
 {id:'mist-boar',name:'Baboy-Hamog',village:'fighting',shape:'boar',element:'Shadow',color:'#433754',accent:'#8de4f4',hp:115,attack:21,defense:14,speed:10,x:-181,z:128,r:2.6,territory:11,intro:'A wild mist beast wanders the open training ground.'},
];
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
export function nightTerritory(site:NightSite,p:Point){
 return Number.isFinite(p.x)&&Number.isFinite(p.z)&&dist(site,p)<=site.territory&&
  STOPS.every(s=>dist(s,p)>s.radius+3);
}
type Context={night:boolean;allowed:boolean;hasPartner:boolean;heroHp:number;clear:boolean;grounded:boolean;grace:number};
export function nightEncounterAllowed(site:NightSite,p:Point,c:Context){
 return c.night&&c.allowed&&c.hasPartner&&c.heroHp>0&&c.grounded&&nightTerritory(site,p);
}
/** Roaming creatures emit a warning, approach and start combat only inside
 * their small wilderness pocket. No ambush at stations, on boats or at homes. */
export function nightDisposition(site:NightSite,foe:Point,p:Point,c:Context):'hidden'|'patrol'|'approach'|'engage'{
 if(!c.night||dist(site,p)>36)return 'hidden';
 if(!nightEncounterAllowed(site,p,c)||c.grace>0||!c.clear)return 'patrol';
 const d=dist(foe,p);
 return d<=2.8?'engage':d<=7?'approach':'patrol';
}
