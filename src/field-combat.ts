/** Shared hero profile and beat timing for a solo explorer and one companion. */
export type HeroAction = 'attack'|'cast'|'defend';
export type FieldAction = 'hero'|'guard'|'strike'|'ability'|'run';
export type HeroProfile = { name:string; hp:number; maxHp:number; atk:number; def:number; action:HeroAction; label:string };
export function heroProfile(archetype:string, hp:number):HeroProfile {
  const key=archetype.split('-')[1] || 'explorer';
  const stats:Record<string,[number,number,HeroAction,string]> = {
    wizard:[25,8,'cast','Cast spell'], archer:[23,10,'cast','Shoot arrow'],
    sword:[23,15,'attack','Sword strike'], ninja:[24,9,'attack','Quick strike'],
    brawler:[26,10,'attack','Punch'], prince:[21,13,'attack','Royal strike'],
    king:[21,15,'attack','Royal strike'], explorer:[20,12,'attack','Attack'],
  };
  const [atk,def,action,label]=stats[key]??stats.explorer;
  return {name:'You',hp:Math.max(0,Math.min(100,Math.round(hp))),maxHp:100,atk,def,action,label};
}
/** Timing measured in simulation seconds, independent of refresh rate. */
export const CONTACT_TIME=.48;
export const COUNTER_TIME=.82;
export const TURN_TIME=1.18;
export function pulse(t:number, duration:number):number {
  return Math.sin(Math.PI*Math.max(0,Math.min(1,t/duration)));
}
