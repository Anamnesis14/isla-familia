/** Visual-only distance cycle for small ground creatures; no AI or rewards. */
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,Number.isFinite(n)?n:lo));
const unit=(n:number)=>((n%1)+1)%1;
export type PawProfile={stride:number;stance:number;reach:number;lift:number;pace:number};
export function companionGait(speed:number,scale=1,shell=false):PawProfile{
  const v=clamp(speed,0,10),pace=clamp(v/.6,0,1);
  const run=clamp((v-1.8)/5.4,0,1);
  // Longer bounds at speed, with shorter contact time. Small shell legs
  // alternate tripods and never use a dramatic airborne gait.
  const stride=scale*(shell?.38+.24*run:.48+1.10*run);
  const reach=scale*(shell?.12:.205);
  const stance=Math.min(shell?.56:.59-.30*run,2*reach/stride);
  return {stride,stance,reach:stride*stance*.5*pace,lift:scale*(shell?.045:.065+.09*run)*pace,pace};
}
export function companionPaw(phase:number,p:PawProfile){
  const u=unit(phase);
  if(u<p.stance)return {z:p.reach*(1-2*u/p.stance),y:0,planted:true};
  const t=(u-p.stance)/(1-p.stance),ease=t*t*(3-2*t);
  return {z:p.reach*(-1+2*ease),y:p.lift*Math.sin(Math.PI*t)**2,planted:false};
}
export class CompanionVisualMotion{
  phase=0;
  pace=0;
  profile=companionGait(0);
  private lastTime=NaN;
  update(time:number,travel:number,speed:number,onLand:boolean,scale=1,shell=false){
    const dt=Number.isFinite(this.lastTime)?clamp(time-this.lastTime,0,.1):1/60;
    this.lastTime=time;
    const v=onLand?clamp(speed,0,10):0;
    this.pace+=(v-this.pace)*(1-Math.exp(-14*dt));
    if(this.pace<.015&&!v)this.pace=0;
    this.profile=companionGait(this.pace,scale,shell);
    // Teleports and portrait updates add no travel. While standing, the
    // gait fades to each paw's rest position instead of skating in place.
    if(onLand)this.phase=unit(this.phase+clamp(travel,0,1)/this.profile.stride);
    return this.profile;
  }
}
