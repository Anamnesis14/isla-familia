import {
  AbstractMesh, Color3, MeshBuilder, Scene, StandardMaterial, Vector3
} from '@babylonjs/core';

type Landmark = {
  id: string; title: string; x: number; z: number; radius: number;
};

const LANDMARKS: Landmark[] = [
  { id: 'fountain', title: 'Town Fountain', x: 0, z: -10, radius: 7 },
  { id: 'barangay', title: 'Barangay Bayanihan', x: -50, z: -12, radius: 11 },
  { id: 'jeepney', title: 'Jeepney Stop', x: -18, z: 55, radius: 9 },
  { id: 'dubai', title: 'Dubai Creek Quarter', x: 63, z: -18, radius: 11 }
];
const SAVE_KEY = 'isla-familia:welcome-walk-v1';

/** First standalone activity. Visits save locally, not to server accounts. */
export function createWelcomeWalk(scene: Scene, player: AbstractMesh): { update: (dt: number) => void } {
  const visited = new Set<string>();
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(SAVE_KEY) || '[]');
    if (Array.isArray(saved))
      for (const id of saved) if (typeof id === 'string' && LANDMARKS.some(l => l.id === id)) visited.add(id);
  } catch { /* private browsing may disable storage */ }

  const hud = document.createElement('div');
  hud.className = 'exploration-hud';
  const heading = document.createElement('strong');
  heading.textContent = '✦  WELCOME WALK';
  const progress = document.createElement('div');
  progress.className = 'exploration-progress';
  const hint = document.createElement('div');
  hint.className = 'exploration-hint';
  hud.append(heading, progress, hint);
  document.body.appendChild(hud);

  const toast = document.createElement('div');
  toast.className = 'exploration-toast';
  toast.setAttribute('aria-live', 'polite');
  toast.hidden = true;
  document.body.appendChild(toast);
  let toastUntil = 0;

  const glow = new StandardMaterial('walk golden waypoint', scene);
  glow.diffuseColor = Color3.FromHexString('#f6d479');
  glow.emissiveColor = Color3.FromHexString('#b57f35').scale(.65);
  const sky = new StandardMaterial('walk blue waypoint', scene);
  sky.diffuseColor = Color3.FromHexString('#55e5df');
  sky.emissiveColor = Color3.FromHexString('#29a6ac').scale(.55);

  const markers = LANDMARKS.map((landmark, index) => {
    const ring = MeshBuilder.CreateTorus('welcome walk: ' + landmark.title,
      { diameter: 3.0, thickness: .2, tessellation: 20 }, scene);
    ring.position.set(landmark.x, .35, landmark.z);
    ring.material = index % 2 ? sky : glow;
    ring.isPickable = false;
    const beacon = MeshBuilder.CreateSphere(landmark.title + ' waypoint',
      { diameter: .64, segments: 8 }, scene);
    beacon.position.set(landmark.x, 2.0, landmark.z);
    beacon.material = index % 2 ? sky : glow;
    beacon.isPickable = false;
    const active = !visited.has(landmark.id);
    ring.setEnabled(active);
    beacon.setEnabled(active);
    return { landmark, ring, beacon, index };
  });

  const renderHud = () => {
    hud.classList.toggle('is-complete', visited.size === LANDMARKS.length);
    progress.textContent = visited.size === LANDMARKS.length
      ? '★ Island Explorer · 4/4' : visited.size + ' / ' + LANDMARKS.length + ' places discovered';
    if (visited.size === LANDMARKS.length) {
      hint.textContent = '✓ Explorer badge unlocked! Explore freely.';
    } else {
      const unfinished = LANDMARKS.filter(l => !visited.has(l.id));
      const closest = unfinished.reduce((best, item) => {
        const distance = Vector3.DistanceSquared(player.position, new Vector3(item.x, 1, item.z));
        return distance < best.distance ? { item, distance } : best;
      }, { item: unfinished[0], distance: Number.POSITIVE_INFINITY });
      hint.textContent = 'Next: ' + closest.item.title + ' · ' + Math.round(Math.sqrt(closest.distance)) + 'm';
    }
  };
  renderHud();

  let accumulated = 0;
  let elapsed = 0;
  return {
    update(dt: number) {
      elapsed += dt;
      for (const marker of markers) {
        if (visited.has(marker.landmark.id)) continue;
        marker.ring.rotation.y += dt * .3;
        marker.beacon.position.y = 2 + Math.sin(elapsed * 2 + marker.index) * .2;
      }
      if (toastUntil && elapsed > toastUntil) {
        toast.hidden = true;
        toastUntil = 0;
      }
      accumulated += dt;
      if (accumulated < .25) return;
      accumulated = 0;
      for (const marker of markers) {
        const { landmark } = marker;
        if (visited.has(landmark.id)) continue;
        if (Math.hypot(player.position.x - landmark.x, player.position.z - landmark.z) > landmark.radius)
          continue;
        visited.add(landmark.id);
        marker.ring.setEnabled(false);
        marker.beacon.setEnabled(false);
        try { localStorage.setItem(SAVE_KEY, JSON.stringify([...visited])); } catch { /* unavailable */ }
        toast.textContent = visited.size === LANDMARKS.length
          ? '★ Island Explorer — Welcome Walk completed!'
          : '✦ Discovered: ' + landmark.title;
        toast.hidden = false;
        toastUntil = elapsed + 4;
      }
      renderHud();
    }
  };
}
