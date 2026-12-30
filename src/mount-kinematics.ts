/** Pure, frame-rate-independent steering used by all ground animal mounts. */
export const FARM_HORSE_STABLE = Object.freeze({ x: 15.5, z: 187.5 });
export const MOUNT_WALK_SPEED = 3.3;
export const MOUNT_RUN_SPEED = 7.2;
export const MOUNT_SEAT_HEIGHT = 2.38;
export const MOUNT_TURN_RATE = 2.7;
const arc=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle));

/** An animal must pivot into its direction before accelerating, not strafe. */
export function steerMount(yaw:number,x:number,z:number,dt:number,speed:number):
  {yaw:number;targetX:number;targetZ:number;turn:number} {
  const strength=Math.min(1,Math.hypot(x,z));
  if(strength<.04||dt<=0)return {yaw,targetX:0,targetZ:0,turn:0};
  const desired=Math.atan2(x,z),difference=arc(desired-yaw);
  const maxStep=MOUNT_TURN_RATE*Math.min(.05,dt);
  const step=Math.max(-maxStep,Math.min(maxStep,difference));
  const next=arc(yaw+step);
  const alignment=Math.max(.12,Math.pow(Math.max(0,Math.cos(difference*.5)),2));
  const target=strength*speed*alignment;
  return {yaw:next,targetX:Math.sin(next)*target,targetZ:Math.cos(next)*target,
    turn:step/Math.max(.001,dt)};
}
