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
    // Fade the bridge landing cut in gradually; an abrupt full-strength
    // flatten at 82m creates a visible straight trench across the coast.
    const approach = Math.max(0, Math.min(1, (along - 82) / 6));
    const approachBlend = approach * approach * (3 - 2 * approach);
    const across = Math.abs((x * target.z - z * target.x) / distance);
    // All visible rails lie within 5m of the bridge centerline.
    // Feather the bank outside the rails, instead of a hard rectangular cut.
    const v = Math.max(0, Math.min(1, (14 - across) / 8));
    flatten = Math.max(flatten, approachBlend * v * v * (3 - 2 * v));
  }
  // Bridge top is about +0.1m; keep the earth safely underneath.
  // Carve raised banks only. Raising the underwater rim here leaves a
  // floating tongue of land at the end of each bridge approach.
  if (originalHeight <= -.16) return originalHeight;
  if (flatten >= 1) return -0.16;
  return originalHeight + (-0.16 - originalHeight) * flatten;
}
