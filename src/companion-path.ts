/** Breadcrumbs are spaced by distance, so a pet can follow a tight turn at any frame rate.
 * The oldest point is replaced in place. Leave swimming and boat elevation to the caller. */
export class CompanionPath {
  private readonly trail = Array.from({length:24},()=>({x:0,z:0}));
  private at = 0;
  private count = 0;
  private width = 1;
  private clearance = 1;
  private refresh = 0;
  x = 0; z = 0;
  update(dt:number,x:number,z:number,yaw:number,pace:number,warp:boolean,
         clear:(fromX:number,fromZ:number,toX:number,toZ:number)=>boolean,extraWidth=0) {
    const last = this.trail[this.at];
    const distance = Math.hypot(x-last.x,z-last.z);
    if (warp || !this.count || distance>4) {
      this.count=1;
      last.x=x; last.z=z;
      this.refresh=0;
    } else if (distance>.105) {
      this.at=(this.at+1)%this.trail.length;
      this.count=Math.min(this.trail.length,this.count+1);
      this.trail[this.at].x=x; this.trail[this.at].z=z;
    }

    const fx=Math.sin(yaw), fz=Math.cos(yaw);
    let bx=x,bz=z;
    let remaining=.66+.34*pace;
    for(let j=0;j<this.count && remaining>0;j++){
      const point=this.trail[(this.at+this.trail.length-j)%this.trail.length];
      const dx=point.x-bx,dz=point.z-bz;
      const span=Math.hypot(dx,dz);
      if(span<.00001)continue;
      const u=Math.min(1,remaining/span);
      bx+=dx*u; bz+=dz*u;
      remaining-=span*u;
    }
    bx-=remaining*fx; bz-=remaining*fz;
    // Keep sweeping wings and paired animals clear of the player's head and legs.
    const side=1.07-.38*pace+extraWidth*(1+.5*pace);
    // Probe the shoulder formation periodically. In narrow doorways, fall in line.
    this.refresh-=dt;
    if (this.refresh<=0) {
      this.refresh=.17;
      this.clearance=clear(x,z,bx+side*fz,bz-side*fx)?1:0;
    }
    this.width=warp?this.clearance:this.width+(this.clearance-this.width)*(1-Math.exp(-dt*(this.clearance?5:19)));
    this.x=bx+side*fz*this.width;
    this.z=bz-side*fx*this.width;
  }
}
