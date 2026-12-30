/**
 * First traversable animal mount. Reuses the already bundled CC0 Quaternius
 * White Horse (no additional model download). All collision/motion stays local
 * until the eventual server-authoritative mount ownership feature is ready.
 */
import { MeshBuilder, Quaternion, Scene, SceneLoader, TransformNode, Vector3,
  type AnimationGroup } from '@babylonjs/core';
import { Drive } from './locomotion';
import {steerMount, FARM_HORSE_STABLE, MOUNT_WALK_SPEED, MOUNT_RUN_SPEED, MOUNT_SEAT_HEIGHT} from './mount-kinematics';
import { elevation, type Waypoint } from './expansion-layout';
import { shoreline } from './sea-travel';
import { canExploreArchipelago } from './outer-islands';

/**
 * Keep mounts on dry, walkable terrain, not in the sea or outside the world.
 * Sample the same terrain elevation used by the on-foot controller.
 */
export function mountGround(x:number,z:number,from=.11):number|null {
  if(!Number.isFinite(x)||!Number.isFinite(z)||!canExploreArchipelago(x,z))return null;
  const p={x,z};
  return elevation(p as Waypoint,from) ?? shoreline(p as Waypoint);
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
  let idleClip:AnimationGroup|null=null,walkClip:AnimationGroup|null=null;
  let gaitBlend=0,loadFailed=false;
  let ready=false, loading:Promise<boolean>|null=null, mounted=false;
  let yaw=0, speed=0, turn=0;
  const drive=new Drive();

  function animate(name:'Idle'|'Walk'|'Gallop',dt=1/30){
    // Both clips stay alive and cross-fade their weights. Stopping the idle
    // group abruptly at every first step caused a visible pose snap.
    // The optimized asset does not contain a distinct Gallop clip.
    if(!idleClip||!walkClip)return;
    const target=name==='Idle'?0:1;
    gaitBlend+=(target-gaitBlend)*(1-Math.exp(-11*Math.max(0,dt)));
    idleClip.setWeightForAllAnimatables(1-gaitBlend);
    walkClip.setWeightForAllAnimatables(gaitBlend);
    walkClip.speedRatio=name==='Gallop'?Math.min(2,1.35+.12*speed):
      Math.min(1.5,.65+speed*.12);
  }
  async function prepare():Promise<boolean> {
    if(ready)return true;
    if(loadFailed)return false; // Avoid retrying a missing model every frame.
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
        idleClip=groups.find(g=>g.name.toLowerCase().endsWith('|idle'))??null;
        walkClip=groups.find(g=>g.name.toLowerCase().endsWith('|walk'))??null;
        if(!idleClip||!walkClip)throw Error('The mount lacks idle or walk clips');
        idleClip.start(true);walkClip.start(true);
        gaitBlend=0;
        idleClip.setWeightForAllAnimatables(1);
        walkClip.setWeightForAllAnimatables(0);
        root.setEnabled(true);
        ready=true;
        return true;
      })
      .catch(error=>{
        console.warn('Mounted horse could not load',error);
        loadFailed=true;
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
    if(speed<.12)animate('Idle',dt);
    else animate(speed>MOUNT_WALK_SPEED*1.45?'Gallop':'Walk',dt);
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
