/**
 * First traversable animal mount. Reuses the already bundled CC0 Quaternius
 * White Horse (no additional model download). All collision/motion stays local
 * until the eventual server-authoritative mount ownership feature is ready.
 */
import { MeshBuilder, Quaternion, Scene, SceneLoader, TransformNode, Vector3,
  type AbstractMesh, type AnimationGroup } from '@babylonjs/core';
import { Drive, arc } from './locomotion';
import { elevation, type Waypoint } from './expansion-layout';
import { shoreline } from './sea-travel';
import { canExploreArchipelago } from './outer-islands';

export const FARM_HORSE_STABLE = Object.freeze({ x: 15.5, z: 187.5 });
export const MOUNT_WALK_SPEED = 3.3;
export const MOUNT_RUN_SPEED = 7.2;
export const MOUNT_SEAT_HEIGHT = 2.38;
export const MOUNT_TURN_RATE = 2.7;

export function mountGround(x:number,z:number,from=.11):number|null {
  if(!Number.isFinite(x)||!Number.isFinite(z)||!canExploreArchipelago(x,z))return null;
  const p={x,z};
  return elevation(p as Waypoint,from) ?? shoreline(p as Waypoint);
}

/** No strafe or instant reversals: mount turns before it builds forward speed. */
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

export type MountMotion={seat:Vector3;yaw:number;speed:number;turn:number};
export function createFarmHorse(scene:Scene) {
  const root=new TransformNode('Farm rideable white horse',scene);
  root.position.set(FARM_HORSE_STABLE.x,.11,FARM_HORSE_STABLE.z);
  root.setEnabled(false);
  const capsule=MeshBuilder.CreateCapsule('Farm horse travel capsule',
    {height:2.35,radius:.67,tessellation:12},scene);
  capsule.isVisible=false;
  capsule.isPickable=false;
  capsule.checkCollisions=true;
  capsule.ellipsoid=new Vector3(.7,1.10,.7);
  capsule.position.set(root.position.x,1.22,root.position.z);
  capsule.setEnabled(false);
  let groups:AnimationGroup[]=[];
  let active:AnimationGroup|null=null;
  let ready=false, loading:Promise<boolean>|null=null, mounted=false;
  let yaw=0, speed=0, turn=0;
  const drive=new Drive();

  function animate(name:'Idle'|'Walk'|'Gallop',pace=1){
    // The current web-optimized asset retains Idle, Eating, Walk only.
    // Use the native walk with speed-based playback, never claim a
    // missing gallop animation exists.
    const wanted=name==='Gallop'?'Walk':name;
    const next=groups.find(g=>g.name.toLowerCase().endsWith('|'+wanted.toLowerCase()));
    if(!next)return;
    if(active!==next){
      active?.stop();
      next.start(true);
      active=next;
    }
    next.speedRatio=name==='Gallop'?Math.min(2,1.35+.12*speed):
      name==='Walk'?Math.min(1.5,.65+speed*.12):1;
  }
  async function prepare():Promise<boolean> {
    if(ready)return true;
    if(loading)return loading;
    loading=SceneLoader.ImportMeshAsync('','/models/','Horse_White.glb',scene)
      .then(result=>{
        const mesh=result.meshes[0];
        if(!mesh)throw Error('White horse mesh is missing');
        const bounds=mesh.getHierarchyBoundingVectors();
        const height=Math.max(.15,bounds.max.y-bounds.min.y);
        const scale=2.48/height;
        mesh.scaling.scaleInPlace(scale);
        mesh.position.y=-bounds.min.y*scale;
        mesh.parent=root;
        // The imported animal faces local -Z. Its root +Z is our travel
        // direction; flip only the asset, not the controller.
        mesh.rotationQuaternion ??= Quaternion.Identity();
        mesh.rotationQuaternion.multiplyInPlace(Quaternion.RotationYawPitchRoll(Math.PI,0,0));
        for(const part of result.meshes){
          part.checkCollisions=false;
          part.isPickable=false;
        }
        groups=result.animationGroups;
        groups.forEach(g=>g.stop());
        root.setEnabled(true);
        ready=true;animate('Idle');
        return true;
      })
      .catch(error=>{
        console.warn('Mounted horse could not load',error);
        root.setEnabled(false);
        return false;
      })
      .finally(()=>{loading=null;});
    return loading;
  }
  function board():MountMotion|null {
    if(!ready||mounted)return null;
    mounted=true;
    yaw=root.rotation.y;
    speed=turn=0;
    drive.reset();
    capsule.position.set(root.position.x,root.position.y+1.1,root.position.z);
    capsule.computeWorldMatrix(true);
    capsule.setEnabled(true);
    const ground=mountGround(root.position.x,root.position.z)??.11;
    root.position.y=ground;
    animate('Idle');
    return {seat:new Vector3(root.position.x,ground+MOUNT_SEAT_HEIGHT,root.position.z),
      yaw,speed,turn};
  }
  function update(dt:number,input:Vector3,running:boolean):MountMotion {
    if(!mounted)return {seat:new Vector3(root.position.x,root.position.y+MOUNT_SEAT_HEIGHT,root.position.z),
      yaw,speed:0,turn:0};
    const from=root.position.clone();
    const steering=steerMount(yaw,input.x,input.z,dt,
      running?MOUNT_RUN_SPEED:MOUNT_WALK_SPEED);
    yaw=steering.yaw;
    turn=steering.turn;
    root.rotation.y=yaw;
    drive.advance(dt,steering.targetX,steering.targetZ,false);
    capsule.position.set(from.x,from.y+1.10,from.z);
    capsule.computeWorldMatrix(true);
    capsule.moveWithCollisions(new Vector3(drive.dx,0,drive.dz));
    const x=capsule.position.x,z=capsule.position.z;
    const ground=mountGround(x,z,from.y);
    if(ground===null||Math.abs(ground-from.y)>.55){
      capsule.position.set(from.x,from.y+1.10,from.z);
      drive.resolve(0,0);
      speed=0;
    }else{
      root.position.set(x,ground,z);
      drive.resolve(x-from.x,z-from.z);
      speed=Math.hypot(x-from.x,z-from.z)/Math.max(dt,.001);
    }
    root.position.y=mountGround(root.position.x,root.position.z,from.y)??from.y;
    if(speed<.12)animate('Idle');
    else animate(speed>MOUNT_WALK_SPEED*1.45?'Gallop':'Walk');
    return {seat:new Vector3(root.position.x,root.position.y+MOUNT_SEAT_HEIGHT,root.position.z),
      yaw,speed,turn};
  }
  function dismount():Vector3 {
    mounted=false;
    drive.reset();
    animate('Idle');
    capsule.setEnabled(false);
    speed=turn=0;
    const side={x:Math.cos(yaw),z:-Math.sin(yaw)};
    let x=root.position.x+side.x*2.2,z=root.position.z+side.z*2.2;
    let floor=mountGround(x,z,root.position.y);
    if(floor===null){
      x=root.position.x-side.x*2.2;
      z=root.position.z-side.z*2.2;
      floor=mountGround(x,z,root.position.y);
    }
    if(floor===null){
      x=FARM_HORSE_STABLE.x;
      z=FARM_HORSE_STABLE.z-3;
      floor=mountGround(x,z)??.11;
    }
    return new Vector3(x,floor+1.01,z);
  }
  return {
    root, prepare, board, update, dismount,
    get ready(){return ready},
    get mounted(){return mounted},
    get speed(){return speed},
    get turn(){return turn},
  };
}
