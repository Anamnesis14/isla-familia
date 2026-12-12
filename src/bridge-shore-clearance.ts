/** Blends the high Bayanihan shoreline down to bridge height so it never
 * appears as a green wall through the footbridge or blocks the avatar view.
 * World coordinates are used, keeping the source independent of rendering.
 */
export function bridgeShoreHeight(
  x: number,
  z: number,
  originalHeight: number,
  targets: ReadonlyArray<Readonly<{ x: number; z: number }>>
): number {
  let flatten = 0;
  for (const target of targets) {
    const distance = Math.hypot(target.x, target.z);
    if (distance < 1) continue;
    const along = (x * target.x + z * target.z) / distance;
    // Avoid reshaping the developed central village and its buildings.
    if (along < 82) continue;
    const across = Math.abs((x * target.z - z * target.x) / distance);
    // All visible rails lie within 5m of the bridge centerline.
    // Feather the bank outside the rails, instead of a hard rectangular cut.
    const v = Math.max(0, Math.min(1, (14 - across) / 8));
    flatten = Math.max(flatten, v * v * (3 - 2 * v));
  }
  // Bridge top is about +0.1m; keep the earth safely underneath.
  if (flatten >= 1) return -0.16;
  return originalHeight + (-0.16 - originalHeight) * flatten;
}
