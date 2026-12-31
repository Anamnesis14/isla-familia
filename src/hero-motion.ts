/** Cheap deterministic secondary animation. No physics engine or mesh allocation.
 *  The controller supplies post-collision speed; cosmetics cannot move the player. */
export type MotionMode='land'|'swim'|'dive'|'ride';
export type MotionAction={kind:string;progress:number};
export type MotionInput={speed:number;turn:number;air:number;seat:number;phase:number;mode:MotionMode;action?:MotionAction};
export type HeroMotionFrame=MotionInput & {
  pace:number; trail:number; sway:number; hairPitch:number; hairRoll:number;
  equipment:number; equipmentActive:boolean;
};
const clamp=(v:number,lo:number,hi:number)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):0;
export const actionPulse=(t:number)=>Math.sin(Math.PI*clamp(t,0,1));
class Spring {
  value=0;private velocity=0;
  advance(dt:number,target:number,stiffness:number,damping:number,lo:number,hi:number){
    // Substep the spring so a slow phone has the same settling behaviour.
    const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;
    for(let i=0;i<n;i++){
      this.velocity+=(target-this.value)*stiffness*h;
      this.velocity*=Math.exp(-damping*h);
      const next=this.value+this.velocity*h;
      this.value=clamp(next,lo,hi);
      if(this.value!==next)this.velocity=0;
    }
    return this.value;
  }
}
export class HeroSecondaryMotion {
  readonly frame:HeroMotionFrame={speed:0,turn:0,air:0,seat:0,phase:0,mode:'land',pace:0,trail:0,sway:0,hairPitch:0,hairRoll:0,equipment:0,equipmentActive:false};
  private trail=new Spring();private sway=new Spring();
  private hairPitch=new Spring();private hairRoll=new Spring();
  private equipmentHold=0;
  update(delta:number,input:MotionInput){
    const dt=clamp(delta,0,.1),f=this.frame;
    const speed=clamp(input.speed,0,12),turn=clamp(input.turn,-6,6);
    const air=clamp(input.air,0,1),seat=clamp(input.seat,0,1);
    const pace=clamp(speed/8.5,0,1);
    // Use measured speed also when a carrier moves the player. Gait phase is
    // strictly non-locomotive in a saddle, in water or in a stationary action.
    const flow=input.mode==='ride'?.85:input.mode==='land'?1:.52;
    const brake=clamp((f.pace-pace)*.36,-.06,.14);
    f.pace+=(pace-f.pace)*(1-Math.exp(-12*dt));
    f.trail=this.trail.advance(dt,flow*(.34*f.pace+.12*air-.06*brake),70,13,0,.46);
    f.sway=this.sway.advance(dt,-turn*.046,64,12,-.28,.28);
    f.hairPitch=this.hairPitch.advance(dt,.04+.23*f.pace+.10*air,90,15,0,.38);
    f.hairRoll=this.hairRoll.advance(dt,-turn*.043,78,13,-.28,.28);
    f.speed=speed;f.turn=turn;f.air=air;f.seat=seat;
    f.phase=Number.isFinite(input.phase)?input.phase:0;f.mode=input.mode;f.action=input.action;
    // Combat draws equipment; noncombat emotes and movement never do.
    // A brief recovery keeps consecutive attacks from repeatedly holstering.
    const available=input.mode==='land' && air<.18;
    const wants=available && ['attack','defend','cast'].includes(input.action?.kind??'');
    this.equipmentHold=wants?.20:available?Math.max(0,this.equipmentHold-dt):0;
    f.equipmentActive=available && (wants||this.equipmentHold>0);
    f.equipment=clamp(f.equipment+(f.equipmentActive?dt/.13:-dt/(available?.24:.12)),0,1);
    return f;
  }
}
type ArmPose={x:number;y:number;z:number;bend:number;blend:number};
/** The action layer overrides the carrying arm, while ordinary locomotion retains
 * the pre-existing retargeted animation. Both genders use their selected hand. */
export function heroArmPose(role:string,side:number,held:boolean,f:HeroMotionFrame):ArmPose|null{
  const kind=f.action?.kind, t=clamp(f.action?.progress??0,0,1), e=actionPulse(t);
  const blend=clamp(Math.min(t,1-t)*8,0,1);
  if(kind==='attack'){
    if(held||role==='brawler'||(!['wizard','archer','sword','king'].includes(role)&&side===1))
      return {x:side*(.26+.30*e),y:-.72+.55*e,z:.20+1.03*e,bend:.78-.45*e,blend};
    return {x:side*.55,y:-.79,z:-.29*e,bend:.38,blend};
  }
  if(kind==='defend')return {x:side*.47,y:-.58,z:.57,bend:1.25,blend};
  if(kind==='cast')return {x:side*(held?.35:.56),y:held?-.71+1.05*e:-.82+.35*e,z:.28+.48*e,bend:.48+.24*e,blend};
  if(f.mode==='ride'){
    // Keep hands clear of the hips and thighs; no walk or run cycle in saddle.
    return {x:side*(held?.69:.36),y:-.78,z:held?.36:.63,bend:held?.89:1.14,blend:f.seat};
  }
  if(f.mode!=='land'||kind)return null;
  if(held){
    const swing=-side*Math.cos(f.phase*Math.PI*2-.85);
    return {x:side*(.68+.15*f.air),y:-.91+.25*f.air,z:.12+swing*.22*f.pace+.18*f.air,bend:.55+.19*f.pace+.21*f.air,blend:1};
  }
  return null;
}
/** Local back sockets: the long gear lies diagonally, above the knees,
 * outside of the mantle. Quivers remain mounted separately. Twin ninja
 * blades cross, with a shallow depth stagger so their meshes cannot overlap. */
/** A right-hip socket for both genders (the hero's anatomical right is -X).
 * The grip sits just above the belt, and the scabbard falls behind the thigh. */
export function swordHipPose(female:boolean){
  return {x:female?-.225:-.251,y:1.18,z:-.045,pitch:.53,yaw:0,roll:-.13};
}
/** Free arms use measured gait pace, with visibly folded elbows while jogging
 * and running. They still swing in opposition to the legs. */
export function freeArmPose(pace:number,swing:number,air:number,side:number){
  const p=clamp(pace,0,1),a=clamp(air,0,1),s=clamp(swing,-1,1);
  const walk=clamp(p/(3/8.5),0,1),r=clamp((p-3/8.5)/(1-3/8.5),0,1);
  const run=r*r*(3-2*r);
  return {x:side*(.29+.06*run+.43*a),y:-.94+.14*run+.34*a,
    z:.035+.12*run+s*(.22+.12*walk+.49*run)+.21*a,
    bend:.17+.24*walk+.40*run+.11*s*run+.24*a};
}
export function equipmentBackPose(role:string,side:number,female:boolean,trail=0){
  const s=side<0?-1:1;
  const cloth=clamp(trail,0,.46);
  if(role==='ninja')return {x:s*.07,y:1.10,z:-.31-(s>0?.055:0),pitch:0,yaw:0,roll:-s*.86};
  if(role==='archer')return {x:s*.13,y:1.06,z:-.49-cloth*.38,pitch:.03,yaw:0,roll:-s*.94};
  if(role==='prince'||role==='king'&&female)
    return {x:s*.13,y:1.10,z:-.43-cloth*.35,pitch:.05,yaw:0,roll:-s*.45};
  return {x:s*.11,y:1.07,z:-.48-cloth*.41,pitch:.04,yaw:0,roll:-s*1.0};
}
export function equipmentDrawBlend(progress:number){
  const t=clamp(progress,0,1);
  return t*t*(3-2*t);
}
/** Grip location follows the rig; rotation remains limited to a plausible wrist
 * range. Long downward tips cant outwards when the hand approaches the floor. */
export function equipmentPose(role:string,side:number,f:HeroMotionFrame,gripHeight:number){
  const kind=f.action?.kind,t=clamp(f.action?.progress??0,0,1),e=actionPulse(t);
  const length=role==='sword'?.87:role==='ninja'?.78:role==='archer'?.87:role==='wizard'||role==='king'?.86:.24;
  const stride=Math.sin(f.phase*Math.PI*2);
  const floorPitch=Math.acos(clamp((gripHeight-.025)/length,0,1));
  let pitch=.05+f.pace*.18+f.air*.14,roll=side*(.07+.10*f.pace),yaw=side*(.08+f.pace*.06*stride);
  if(f.mode==='ride'){pitch=.69;roll=side*.44;yaw=side*.2;}
  const base={pitch,roll,yaw};
  if(kind==='attack'){pitch=.20+e*1.04;roll=side*(.14+.32*e);yaw=side*(-.42+1.30*e);}
  else if(kind==='defend'){pitch=.69;roll=-side*.38;yaw=-side*.50;}
  else if(kind==='cast'){pitch=.05+e*.16;roll=side*.14;yaw=side*(.1+.22*e);}
  else if(kind==='dance'||kind==='celebrate'){pitch=.32;roll=side*(.1+.2*e);yaw=side*.52*e;}
  const weight=kind?clamp(Math.min(t,1-t)*8,0,1):0;
  if(kind){
    pitch=base.pitch+(pitch-base.pitch)*weight;
    roll=base.roll+(roll-base.roll)*weight;
    yaw=base.yaw+(yaw-base.yaw)*weight;
  }
  return {pitch:clamp(Math.max(pitch,f.mode==='land'?floorPitch:0),0,Math.PI/2),roll:clamp(roll,-.6,.6),yaw:clamp(yaw,-1.25,1.25)};
}
/** Only idle and walk are present in the licensed horse asset. Ease the walk
 * weight to zero even after dismount; never advertise an absent gallop clip. */
export function mountGait(weight:number,speed:number,delta:number){
  const dt=clamp(delta,0,.1),v=clamp(speed,0,9),target=v<.12?0:1;
  let blend=clamp(weight,0,1)+(target-clamp(weight,0,1))*(1-Math.exp(-11*dt));
  if(Math.abs(target-blend)<.001)blend=target;
  return {blend,ratio:v<.12?0:clamp(.55+v*.19,.6,1.9)};
}

