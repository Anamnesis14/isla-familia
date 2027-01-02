import { Bone, Matrix, Mesh, Quaternion, Skeleton, TransformNode, Vector3, VertexBuffer } from '@babylonjs/core';
import { hipHeight } from './hero-tailoring';
import { ankleOffset, fixedLegDistance, HERO_ANKLE_HEIGHT, type Sole } from './locomotion';

const ankle = HERO_ANKLE_HEIGHT;
const down = Vector3.Down();
const identity = Quaternion.Identity();

export function heroSkeleton(root: TransformNode) {
  const rig = new Skeleton('Isla limbs', String(root.uniqueId), root.getScene());
  // Ten joint transforms fit in vertex uniforms even on the mobile path.
  rig.useTextureToStoreBoneMatrices = false;
  root.onDisposeObservable.addOnce(() => rig.dispose());
  return rig;
}

/** Each sculpt is in its own shoulder or hip space. The four chains share one
 * palette. Blend across hinge rings, leaving soles, palms and trim rigid. */
export function bindLimb(mesh: Mesh, arm: boolean, rig: Skeleton) {
  const offset = rig.bones.length;
  const side = Math.sign(mesh.position.x);
  const half = arm ? .246 : (hipHeight-ankle)/2;
  const pivot = arm ? 0 : side*.062;
  const upper = new Bone(mesh.name+' upper',rig,null,Matrix.Translation(pivot,0,0));
  const lower = new Bone(mesh.name+(arm?' elbow':' knee'),rig,upper,Matrix.Translation(0,-half,0));
  const foot = arm ? null : new Bone(mesh.name+' ankle',rig,lower,Matrix.Translation(0,-half,0));
  const count = mesh.getTotalVertices();
  const positions = mesh.getVerticesData(VertexBuffer.PositionKind)!;
  const indices = new Float32Array(count*4), weights = new Float32Array(count*4);
  for (let i=0;i<count;i++) {
    const depth = -positions[3*i+1];
    const boot = !arm && depth > .49;
    // Shin armour follows the shin; only the ankle seam blends into
    // the boot. Previously the ankle animated half of the shin guard.
    const region = boot ? hipHeight-ankle : half;
    const spread = arm ? .059 : boot ? .048 : .076;
    const t = Math.max(0,Math.min(1,.5+(depth-region)/(2*spread)));
    const w = t*t*(3-2*t);
    indices[i*4] = offset + Number(boot);
    indices[i*4+1] = indices[i*4]+1;
    weights[i*4] = 1-w;
    weights[i*4+1] = w;
  }
  mesh.setVerticesData(VertexBuffer.MatricesIndicesKind, indices, false, 4);
  mesh.setVerticesData(VertexBuffer.MatricesWeightsKind, weights, false, 4);
  mesh.skeleton = rig;
  mesh.numBoneInfluencers = 2;
  mesh.rotation.setAll(0);

  // Reuse scratch vectors. The solver runs before rendering, including on phones.
  const end = new Vector3(), knee = new Vector3(), axis = new Vector3();
  const a = new Quaternion(), b = new Quaternion(), local = new Quaternion(), delta = new Quaternion();
  const link = new Vector3(0,-half,0);
  // The palm center is offset forward from the end of the forearm. Solve
  // against that actual grip point, not an approximate wrist or mesh origin.
  const palm = new Vector3(0,-.492+half,.041);
  const palmLength = palm.length();
  const palmDown=palm.normalizeToNew();
  const targetAxis=new Vector3(), elbow=new Vector3(), forearm=new Vector3(), pole=new Vector3();
  function aimGrip(target:Vector3,grip:Vector3){
    if(!arm)return;
    const requested=target.length();
    if(requested<1e-6)targetAxis.copyFrom(down);
    else target.scaleToRef(1/requested,targetAxis);
    const distance=Math.max(.045,Math.min(half+palmLength-.0001,requested));
    // Plane of flexion: keep the elbow on the anatomical outside, away
    // from the body during reach and retraction.
    pole.set(side*.85,-.15,.35);
    targetAxis.scaleToRef(Vector3.Dot(pole,targetAxis),end);pole.subtractInPlace(end);
    if(pole.lengthSquared()<1e-6)pole.set(0,0,1);
    pole.normalize();
    const forward=(distance*distance+half*half-palmLength*palmLength)/(2*distance);
    targetAxis.scaleToRef(forward,elbow);
    pole.scaleToRef(Math.sqrt(Math.max(0,half*half-forward*forward)),end);elbow.addInPlace(end);
    targetAxis.scaleToRef(distance,grip);
    grip.subtractToRef(elbow,forearm);
    Quaternion.FromUnitVectorsToRef(down,elbow.normalize(),a);
    Quaternion.FromUnitVectorsToRef(palmDown,forearm.normalize(),b);
    upper.setRotationQuaternion(a);
    a.conjugateToRef(delta);
    delta.multiplyToRef(b,local);
    lower.setRotationQuaternion(local);
    lower.setPosition(link.set(0,-half,0));
  }
  function aim(direction: Vector3, bend: number, grip?: Vector3) {
    Quaternion.FromUnitVectorsToRef(down,direction,a);
    Quaternion.RotationYawPitchRollToRef(0,bend*.5,0,b);
    a.multiplyToRef(b,local);
    upper.setRotationQuaternion(local);
    Quaternion.RotationYawPitchRollToRef(0,-bend,0,b);
    lower.setRotationQuaternion(b);
    lower.setPosition(link.set(0,-half,0));
    foot?.setPosition(link);
    foot?.setRotationQuaternion(identity);
    if (grip) {
      // Identical transform to the wrist vertices, including elbow flexion.
      end.set(0,-.492+half,.041);
      end.rotateByQuaternionToRef(b,knee);
      knee.y -= half;
      knee.rotateByQuaternionToRef(local,grip);
    }
  }
  function plant(sole: Sole, inverse: Matrix, inverseRotation: Quaternion) {
    if (!foot) return;
    const offset=ankleOffset(sole.pitch);
    end.set(sole.x+Math.sin(sole.yaw)*offset.z,sole.y+offset.y,
      sole.z+Math.cos(sole.yaw)*offset.z);
    Vector3.TransformCoordinatesToRef(end,inverse,end);
    end.subtractInPlace(mesh.position);
    end.x -= pivot;
    const requested = end.length();
    if(requested<1e-6)axis.copyFrom(down);
    else end.scaleToRef(1/requested,axis);
    const distance=fixedLegDistance(requested);
    axis.scaleToRef(distance,end);
    // Analytic two-link IK. Project the forward knee pole into the bend plane.
    knee.set(-axis.x*axis.z,-axis.y*axis.z,1-axis.z*axis.z);
    if (knee.lengthSquared()<1e-6) knee.set(0,1,0);
    const rise = Math.sqrt(Math.max(0,half*half-.25*distance*distance));
    knee.normalize().scaleInPlace(rise);
    end.scaleToRef(.5,axis);
    knee.addInPlace(axis);
    end.subtractInPlace(knee);
    Quaternion.FromUnitVectorsToRef(down,knee.normalize(),a);
    Quaternion.FromUnitVectorsToRef(down,end.normalize(),b);
    upper.setRotationQuaternion(a);
    lower.setPosition(link.set(0,-half,0));
    a.conjugateToRef(delta);
    delta.multiplyToRef(b,local);
    lower.setRotationQuaternion(local);
    foot.setPosition(link);
    Quaternion.RotationYawPitchRollToRef(sole.yaw,sole.pitch,0,a);
    inverseRotation.multiplyToRef(a,local);
    b.conjugateToRef(delta);
    delta.multiplyToRef(local,a);
    foot.setRotationQuaternion(a);
  }
  return {arm,side,aim,aimGrip,plant};
}
