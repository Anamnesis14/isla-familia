import { ArcRotateCamera, AbstractMesh, Vector3 } from '@babylonjs/core';

/** Smooth, frame-rate independent camera target; teleport safely resets tracking. */
export function createCozyCamera(camera: ArcRotateCamera, player: AbstractMesh) {
  const offset = new Vector3(0, 1.03, 0);
  let snapNext = false;
  let lastX = player.position.x, lastZ = player.position.z;
  const update = (dt: number) => {
    const dx = player.position.x - lastX, dz = player.position.z - lastZ;
    if (dx*dx+dz*dz > 100) snapNext = true;
    const desired = player.position.add(offset);
    const alpha = snapNext ? 1 : 1 - Math.exp(-7.5 * Math.max(0,dt));
    camera.target.copyFrom(Vector3.Lerp(camera.target, desired, alpha));
    lastX=player.position.x;lastZ=player.position.z;snapNext=false;
  };
  const snap = () => { snapNext=true; update(0); };
  return {update,snap};
}
