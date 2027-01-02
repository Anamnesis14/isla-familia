/** Cruise speeds in metres per second, shared by input and animation. */
export const WALK_SPEED = 3;
export const RUN_SPEED = 8.5;
export const DASH_SPEED = 12;

/** Dimensions of the sculpted fantasy hero, in metres. Never scale limb bones. */
export const HERO_HIP_HEIGHT = .811;
export const HERO_ANKLE_HEIGHT = .145;
export const HERO_LEG_LENGTH = HERO_HIP_HEIGHT-HERO_ANKLE_HEIGHT;
export const HERO_HALF_STANCE = .173;
export const HERO_REACH = .37;

/** Rotation about the contacting heel/toe, not about the centre of the boot.
 * Keep the lowest edge on the ground as the ankle rolls through a step. */
export function ankleOffset(pitch: number) {
  const edge = pitch >= 0 ? .235 : -.12;
  const sin = Math.sin(pitch), cos = Math.cos(pitch);
  return {y:HERO_ANKLE_HEIGHT*cos+edge*sin,
    z:HERO_ANKLE_HEIGHT*sin+edge*(1-cos)};
}
/** Correct the tiny remaining reach error after the actual torso banks. */
export function hipReachCorrection(x:number,y:number,z:number,sole:Sole) {
  const a=ankleOffset(sole.pitch);
  const horizontal=Math.hypot(sole.x+Math.sin(sole.yaw)*a.z-x,
    sole.z+Math.cos(sole.yaw)*a.z-z);
  const allowed=Math.sqrt(Math.max(0,(HERO_LEG_LENGTH-.002)**2-horizontal*horizontal));
  return Math.min(0,sole.y+a.y+allowed-y);
}
export function fixedLegDistance(distance:number) {
  return Math.max(.012, Math.min(HERO_LEG_LENGTH, distance));
}
/** The same speed mapping drives movement and the gait. Walk reaches its
 * brisk cruise before the rim, then run is proportional to outside travel. */
export function groundCruise(runIntensity:number) {
  return WALK_SPEED+(RUN_SPEED-WALK_SPEED)*Math.max(0,Math.min(1,runIntensity));
}
export function gaitProfile(pace:number) {
  const speed=Math.max(0,Math.min(RUN_SPEED,pace*RUN_SPEED));
  const walk=Math.min(1,speed/WALK_SPEED);
  const run=Math.max(0,(speed-WALK_SPEED)/(RUN_SPEED-WALK_SPEED));
  // Longer, less frantic steps for a fast run; keep contact excursion inside
  // the fixed-leg envelope instead of stretching limbs or shuffling.
  const step=.52+.09*walk+1.45*run;
  const stance=run===0?.55-.045*walk:Math.min(.505-.32*run,.335/step);
  const lift=.025+.01*walk+.075*run;
  return {step,stance,lift};
}
export function stancePitch(t:number) {
  return t < .22 ? -.15*(1-smooth(t/.22)) :
    t>.68 ? .24*smooth((t-.68)/.32) : 0;
}

/** World coordinates are in metres. The avatar and its collision capsule share one jump. */
export class Leap {
  elapsed = -1;
  height = 0;
  compression = 0;
  private peak = 0;
  private duration = 1;
  get active() { return this.elapsed >= 0; }
  start(trail = false) {
    if (this.active) return false;
    this.peak = trail ? 1.74 : .81;
    this.duration = Math.sqrt(8 * this.peak / 21);
    this.elapsed = 0;
    return true;
  }
  reset() { this.elapsed = -1; this.height = this.compression = 0; }
  step(dt: number) {
    if (!this.active) return;
    this.elapsed += dt;
    const t = this.elapsed - .095;
    const u = t / this.duration;
    this.height = u <= 0 || u >= 1 ? 0 : 4 * this.peak * u * (1 - u);
    const recovery = (t - this.duration) / .16;
    if (recovery >= 1) this.reset();
    else this.compression = t < 0 ? .085 * Math.sin(Math.PI * this.elapsed / .095)
      : recovery > 0 ? .105 * Math.sin(Math.PI * recovery) : 0;
  }
}

export function arc(angle: number) { return Math.atan2(Math.sin(angle), Math.cos(angle)); }
function smooth(t: number) { return t * t * (3 - 2 * t); }

/** Integrate velocity in short steps, so a low frame rate does not change the stopping distance. */
export class Drive {
  vx = 0; vz = 0; dx = 0; dz = 0;
  reset() { this.vx = this.vz = this.dx = this.dz = 0; }
  advance(dt: number, targetX: number, targetZ: number, airborne: boolean) {
    this.dx = this.dz = 0;
    const count = Math.max(1, Math.ceil(dt * 120));
    const h = dt / count;
    const desired = Math.hypot(targetX, targetZ);
    for (let i = 0; i < count; i++) {
      const x = targetX - this.vx, z = targetZ - this.vz;
      const reversing = targetX * this.vx + targetZ * this.vz < 0;
      const accel = airborne ? (desired ? 9 : 3) : reversing ? 49 : !desired ? 39 : desired > 10 ? 61 : 32;
      const fraction = Math.min(1, h * accel / (Math.hypot(x, z) || 1));
      this.dx += h * (this.vx + .5 * fraction * x);
      this.dz += h * (this.vz + .5 * fraction * z);
      this.vx += fraction * x;
      this.vz += fraction * z;
    }
  }
  // Remove the velocity into an obstruction and keep the tangential component.
  resolve(dx: number, dz: number) {
    const x = this.dx - dx, z = this.dz - dz;
    const length2 = x*x + z*z;
    if (length2 < 1e-7) return;
    const push = Math.max(0, (x*this.vx + z*this.vz) / length2);
    this.vx -= push*x;
    this.vz -= push*z;
  }
}

export type GroundProbe = (x: number, z: number, base: number) => number;
export class Sole {
  side: number;
  x = 0; y = 0; z = 0; yaw = 0; pitch = 0;
  planted = false;
  private fromX = 0; private fromY = 0; private fromZ = 0;
  private fromYaw = 0;
  private fromPitch = 0;
  recovery = 0;
  constructor(side: number) { this.side = side; }
  set(x: number, y: number, z: number, yaw: number, planted: boolean) {
    this.x = this.fromX = x; this.y = this.fromY = y; this.z = this.fromZ = z;
    this.yaw = this.fromYaw = yaw;
    this.pitch = this.fromPitch = 0;
    this.planted = planted;
    this.recovery = 0;
  }
  release() {
    this.fromX=this.x; this.fromY=this.y; this.fromZ=this.z;
    this.fromYaw=this.yaw; this.fromPitch=this.pitch;
    this.planted=false;
  }
  swing(x: number, y: number, z: number, yaw: number, t: number, lift: number, landingPitch=-.15) {
    if(this.planted)this.release();
    const u = smooth(t), arch = Math.sin(Math.PI*t);
    this.x = this.fromX + (x-this.fromX)*u;
    this.y = this.fromY + (y-this.fromY)*u + lift*arch*arch;
    this.z = this.fromZ + (z-this.fromZ)*u;
    this.yaw = this.fromYaw + arc(yaw-this.fromYaw)*u;
    this.pitch = this.fromPitch+(landingPitch-this.fromPitch)*smooth(t);
  }
}

/** Track the planted ankle in world space. Each swing predicts its next contact from
 * the actual post-collision travel vector. Ground height is verified at each contact. */
export class GroundMotion {
  readonly feet = [new Sole(-1), new Sole(1)];
  phase = 0; pace = 0; air = 0; turn = 0;
  bodyOffset = 0;
  enabled = false;
  private lastX = NaN; private lastZ = NaN;
  private moving = false;
  private settle = 1;
  sample: GroundProbe = (_x, _z, base) => base;
  private ground(x: number,z: number,base: number) {
    const y = this.sample(x,z,base);
    return Math.abs(y-base) < .29 ? y : base;
  }
  advance(dt: number, x: number, base: number, z: number, yaw: number,
          enabled: boolean, height: number, turn: number): Sole | undefined {
    const dx = x-this.lastX, dz = z-this.lastZ;
    const d = Math.hypot(dx,dz);
    const reset = !this.enabled || !Number.isFinite(d) || d > Math.max(.85,dt*18);
    this.enabled = enabled;
    this.lastX = x; this.lastZ = z; this.turn = turn;
    const landed = this.air > 0 && height === 0;
    this.air = Math.min(1, height/.81);
    const moving = !reset && enabled && d > Math.max(.0001, .12*dt);
    const speed = moving ? d/dt : 0;
    this.pace += (Math.min(1,speed/RUN_SPEED)-this.pace)*(1-Math.exp(-15*dt));
    // Ground travel drives cadence; contact span is bounded by leg length.
    // Walk has double support; sprint has a short flight interval.
    const {step,stance,lift} = gaitProfile(this.pace);
    if (!enabled || reset || height) this.phase = 0;
    else if (moving) {
      // From rest the support foot starts under the hip, halfway through stance.
      if (!this.moving) this.phase=stance*.5;
      this.phase=(this.phase+d/(2*step))%1;
    }
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    let contact: Sole | undefined;
    if (reset || landed || !enabled || height) this.settle = 1;
    else if (this.moving && !moving) this.settle = 0;
    this.settle = Math.min(1,this.settle+dt/.135);
    for (const foot of this.feet) {
      const bx = x + foot.side*HERO_HALF_STANCE*fz, bz = z - foot.side*HERO_HALF_STANCE*fx;
      const t = (this.phase+(foot.side<0 ? .5 : 0))%1;
      const reach = Math.hypot(foot.x-bx,foot.z-bz);
      if (height > 0) {
        const curl = this.air*(foot.side<0 ? .13 : .235);
        foot.set(bx-fx*curl,base+height+curl*.72,bz-fz*curl,yaw,false);
        foot.pitch = .48*this.air;
      } else if (!enabled || reset || landed) {
        foot.set(bx,enabled?this.ground(bx,bz,base):base,bz,yaw,true);
        if (landed && enabled && !reset) contact=foot;
      } else if (!moving) {
        if (this.moving){foot.release();foot.recovery=0;}
        if (this.settle<1) {
          foot.swing(bx,this.ground(bx,bz,base),bz,yaw,this.settle,Math.min(.043,reach*.23),0);
        } else if(foot.recovery>0) {
          foot.recovery=Math.min(1,foot.recovery+dt/.14);
          const py=this.ground(bx,bz,base);
          if(foot.recovery>=1)foot.set(bx,py,bz,yaw,true);
          else foot.swing(bx,py,bz,yaw,foot.recovery,.035,0);
        } else if(!foot.planted) {
          foot.set(bx,this.ground(bx,bz,base),bz,yaw,true);
        } else if ((reach>.035 || Math.abs(arc(yaw-foot.yaw))>.20 || Math.abs(foot.y-base)>.29)
          &&this.feet[foot.side<0?1:0].planted) {
          // A stationary pivot steps one boot at a time instead of spinning
          // both planted soles over the pavement.
          foot.release();foot.recovery=.001;
        }
      } else if (foot.recovery>0) {
        // A sharp turn can make a planted foot unreachable. Lift/replant it
        // rather than teleporting or dragging a still-planted foot.
        foot.recovery=Math.min(1,foot.recovery+dt/.105);
        const lead=Math.min(.14,step*stance*.5);
        const px=bx+dx/d*lead,pz=bz+dz/d*lead;
        const py=this.ground(px,pz,base);
        if(foot.recovery>=1){
          foot.set(px,py,pz,yaw,true);
          foot.pitch=-.08;contact=foot;
        }else foot.swing(px,py,pz,yaw,foot.recovery,lift,-.08);
      } else if (t < stance) {
        if (foot.planted && (reach>HERO_REACH || Math.abs(foot.y-base)>.29)) {
          foot.release();foot.recovery=.001;
        } else {
          if (!foot.planted) {
            const advance = (stance-2*t)*step/d;
            const px = bx + dx*advance, pz = bz + dz*advance;
            contact=foot;
            foot.set(px,this.ground(px,pz,base),pz,yaw,true);
          }
          foot.pitch=stancePitch(t/stance);
        }
      } else {
        const lead = (1-t+stance*.5)*2*step/d;
        const px=bx+dx*lead,pz=bz+dz*lead;
        foot.swing(px,this.ground(px,pz,base),pz,yaw,(t-stance)/(1-stance),lift);
        // Keep the swing inside the leg's envelope even during reversals.
        const reach = Math.hypot(foot.x-bx, foot.z-bz);
        if (reach>HERO_REACH) {
          foot.x = bx+(foot.x-bx)*HERO_REACH/reach;
          foot.z = bz+(foot.z-bz)*HERO_REACH/reach;
        }
      }
    }
    // Only lower the pelvis as far as the current feet require. At midstance
    // and at rest it returns to full height; there is no permanent crouch.
    this.bodyOffset=0;
    if(enabled && height===0){
      const length=HERO_LEG_LENGTH-.004;
      for(const foot of this.feet){
        const bx=x+foot.side*HERO_HALF_STANCE*fz,bz=z-foot.side*HERO_HALF_STANCE*fx;
        const ankle=ankleOffset(foot.pitch);
        const reach=Math.hypot(foot.x+Math.sin(foot.yaw)*ankle.z-bx,
          foot.z+Math.cos(foot.yaw)*ankle.z-bz);
        const allowed=Math.sqrt(Math.max(0,length*length-reach*reach));
        this.bodyOffset=Math.min(this.bodyOffset,foot.y+ankle.y+allowed-base-HERO_HIP_HEIGHT);
      }
      this.bodyOffset=Math.max(-.12,this.bodyOffset);
    }
    this.moving = moving;
    return contact;
  }
}


/**
 * Frame-rate-independent secondary rider animation. Keeps the pelvis seated
 * while the torso reacts to acceleration and bends into a mount's turns.
 * This is local visual motion only; the carrier remains the source of truth.
 */
export class RideSway {
  seat=0; pitch=0; roll=0; bob=0;
  private phase=0;
  update(dt:number,active:boolean,speed:number,turn:number){
    const t=Math.min(.05,Math.max(0,dt));
    if(!t)return;
    const settle=1-Math.exp(-11*t);
    this.seat+=(Number(active)-this.seat)*settle;
    const pace=active?Math.max(0,Math.min(1,Math.abs(speed)/RUN_SPEED)):0;
    const targetPitch=active?.055+.095*pace:0;
    const targetRoll=active?Math.max(-.17,Math.min(.17,-turn*.045)):0;
    this.pitch+=(targetPitch-this.pitch)*(1-Math.exp(-7*t));
    this.roll+=(targetRoll-this.roll)*(1-Math.exp(-9*t));
    if(active&&pace>.01)this.phase+=t*(2.8+pace*5.5);
    this.bob=Math.sin(this.phase*2)*.022*pace*this.seat;
  }
  reset(){this.seat=this.pitch=this.roll=this.bob=this.phase=0;}
}
