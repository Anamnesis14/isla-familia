/** Combat camera helpers. Keep both fighters visible, avoid enemy occlusion and
 * preserve the player's chosen rotation and zoom whenever possible. */
export type Vec3 = { x: number; y: number; z: number };
export type CameraView = { alpha: number; beta: number; radius: number; target: Vec3 };
export type CameraLimits = { lowerRadius: number; upperRadius: number; lowerBeta: number; upperBeta: number };

export function midpoint(a: Vec3, b: Vec3, bias = 0.55, y = 1.3): Vec3 {
  return {
    x: a.x + (b.x - a.x) * bias,
    y: y,
    z: a.z + (b.z - a.z) * bias,
  };
}

/** True when the enemy sits near the sight line between camera and player. */
export function enemyObstructs(camera: Vec3, target: Vec3, enemy: Vec3, clearance = 1.1): boolean {
  const dx = target.x - camera.x, dz = target.z - camera.z;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-4) return false;
  const t = ((enemy.x - camera.x) * dx + (enemy.z - camera.z) * dz) / len2;
  if (t <= 0.02 || t >= 0.98) return false;
  const px = camera.x + dx * t, pz = camera.z + dz * t;
  const gap = Math.hypot(enemy.x - px, enemy.z - pz);
  const heightOk = enemy.y === undefined || enemy.y < Math.max(camera.y, target.y) + 1.6;
  return gap < clearance && heightOk;
}

export function clampView(view: CameraView, limits: CameraLimits): CameraView {
  return {
    alpha: view.alpha,
    beta: Math.max(limits.lowerBeta, Math.min(limits.upperBeta, view.beta)),
    radius: Math.max(limits.lowerRadius, Math.min(limits.upperRadius, view.radius)),
    target: { ...view.target },
  };
}

/** Frame player and enemy together without resetting the user's orbit angle. */
export function combatView(
  player: Vec3,
  enemy: Vec3,
  current: CameraView,
  limits: CameraLimits,
  enemyRadius = 1,
  cameraPos?: Vec3,
): { view: CameraView; obstructed: boolean } {
  const sep = Math.hypot(player.x - enemy.x, player.z - enemy.z);
  const target = midpoint(player, enemy, 0.55, 1.3);
  const needed = Math.max(7, sep * 1.15 + 3.4 + enemyRadius * 0.4);
  let radius = Math.max(current.radius, needed);
  let beta = current.beta;
  let alpha = current.alpha;
  // Keep a comfortable angle: not top-down and not hidden below the ground.
  if (beta < 0.95) beta = 0.95;
  let obstructed = false;
  if (cameraPos) {
    obstructed = enemyObstructs(cameraPos, player, enemy, Math.max(1.1, enemyRadius + 0.4));
    if (obstructed) alpha += 0.3;
  }
  radius = Math.max(limits.lowerRadius, Math.min(limits.upperRadius, radius));
  const view = clampView({ alpha, beta, radius, target }, limits);
  return { view, obstructed };
}

export function blendCamera(current: CameraView, desired: CameraView, dt: number, rate = 6): CameraView {
  const k = 1 - Math.exp(-Math.max(0, rate) * Math.max(0, Math.min(0.1, dt)));
  const lerp = (a: number, b: number) => a + (b - a) * k;
  return {
    alpha: current.alpha + shortestArc(current.alpha, desired.alpha) * k,
    beta: lerp(current.beta, desired.beta),
    radius: lerp(current.radius, desired.radius),
    target: {
      x: lerp(current.target.x, desired.target.x),
      y: lerp(current.target.y, desired.target.y),
      z: lerp(current.target.z, desired.target.z),
    },
  };
}

export function shortestArc(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/** Distance from the camera to an enemy, helpful for simple occlusion checks. */
export function cameraClearance(camera: Vec3, enemy: Vec3): number {
  return Math.hypot(camera.x - enemy.x, camera.z - enemy.z);
}
