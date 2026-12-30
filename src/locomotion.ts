/** Cruise speeds in metres per second, shared by input and animation. */
export const WALK_SPEED = 2.4;
export const RUN_SPEED = 8.5;
export const DASH_SPEED = 12;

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
  constructor(side: number) { this.side = side; }
  set(x: number, y: number, z: number, yaw: number, planted: boolean) {
    this.x = this.fromX = x; this.y = this.fromY = y; this.z = this.fromZ = z;
    this.yaw = this.fromYaw = yaw;
    this.pitch = 0;
    this.planted = planted;
  }
  swing(x: number, y: number, z: number, yaw: number, t: number, lift: number) {
    this.planted = false;
    const u = smooth(t), arch = Math.sin(Math.PI*t);
    this.x = this.fromX + (x-this.fromX)*u;
    this.y = this.fromY + (y-this.fromY)*u + lift*arch*arch;
    this.z = this.fromZ + (z-this.fromZ)*u;
    this.yaw = this.fromYaw + arc(yaw-this.fromYaw)*u;
    this.pitch = Math.min(.26,lift*2) * Math.sin(2*Math.PI*t)*arch*arch;
  }
}

/** Track the planted ankle in world space. Each swing predicts its next contact from
 * the actual post-collision travel vector. Terrain queries run at touchdown only. */
export class GroundMotion {
  readonly feet = [new Sole(-1), new Sole(1)];
  phase = 0; pace = 0; air = 0; turn = 0;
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
    // Longer steps and a calmer cadence read as a real stride. The planted
    // foot stays within reach of the hip, so the boot rests on the ground.
    // A walk stays grounded. A run adds a flight phase for a bigger stride.
    const flight = Math.max(0, Math.min(1, (this.pace - .35) / .65));
    const step = .68 + .85*this.pace + .15*flight;
    const stance = .5 - .22*flight;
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
      const bx = x + foot.side*.173*fz, bz = z - foot.side*.173*fx;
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
        if (this.moving) foot.set(foot.x,foot.y,foot.z,foot.yaw,false);
        if (this.settle<1) foot.swing(bx,base,bz,yaw,this.settle,Math.min(.075,reach*.31));
        else if (!foot.planted || reach>.001 || Math.abs(foot.y-base)>.29)
          foot.set(bx,this.ground(bx,bz,base),bz,yaw,true);
      } else if (t < stance) {
        if (!foot.planted || reach > .60 || Math.abs(foot.y-base)>.31) {
          const advance = (stance-2*t)*step/d;
          const px = bx + dx*advance, pz = bz + dz*advance;
          if (!foot.planted) contact = foot;
          foot.set(px,this.ground(px,pz,base),pz,yaw,true);
        }
      } else {
        if (!this.moving) foot.set(bx,base,bz,yaw,false);
        const lead = (1-t+stance*.5)*2*step/d;
        foot.swing(bx+dx*lead,base,bz+dz*lead,yaw,(t-stance)/(1-stance),.09+.2*this.pace);
        // During sudden direction changes, keep the swinging leg within reach.
        const reach = Math.hypot(foot.x-bx, foot.z-bz);
        if (reach>.52) {
          foot.x = bx+(foot.x-bx)*.52/reach;
          foot.z = bz+(foot.z-bz)*.52/reach;
        }
      }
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
