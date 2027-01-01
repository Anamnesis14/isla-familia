import { combatFocusOffset } from './realtime-combat';
import { ArcRotateCamera, AbstractMesh, Vector3 } from '@babylonjs/core';

/** Smooth, frame-rate independent camera target; teleport safely resets tracking. */
export function createCozyCamera(camera: ArcRotateCamera, player: AbstractMesh) {
  const desired = new Vector3(), lead = new Vector3();
  let snapNext = false;
  let lastX = player.position.x, lastZ = player.position.z;
  const update = (dt: number, encounter?:{x:number;z:number}|null) => {
    const dx = player.position.x - lastX, dz = player.position.z - lastZ;
    if (dx*dx+dz*dz > 100) snapNext = true;
    // Anticipate travel just enough to keep the hero and companion above the dock.
    // Leave the orbit radius, zoom and player-selected camera angles alone.
    if (snapNext) lead.setAll(0);
    else {
      const k = 1-Math.exp(-6*dt);
      const scale = Math.min(.085/Math.max(dt,.001),.72/Math.max(Math.hypot(dx,dz),.001));
      lead.x += (dx*scale-lead.x)*k;
      lead.z += (dz*scale-lead.z)*k;
    }
    desired.copyFrom(player.position).addInPlace(lead);
    if(encounter){const bias=combatFocusOffset(player.position.x,player.position.z,encounter.x,encounter.z);desired.x+=bias.x;desired.z+=bias.z;}
    desired.y+=Math.min(.97,.39+.073*Math.max(0,camera.radius-4));
    const alpha = snapNext ? 1 : 1 - Math.exp(-7.5 * Math.max(0,dt));
    Vector3.LerpToRef(camera.target,desired,alpha,camera.target);
    lastX=player.position.x;lastZ=player.position.z;snapNext=false;
  };
  const snap = () => { snapNext=true; update(0); };
  return {update,snap};
}

