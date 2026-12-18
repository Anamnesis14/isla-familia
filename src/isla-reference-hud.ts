import { ArcRotateCamera, AbstractMesh } from '@babylonjs/core';
import { STOPS, STORAGE_KEY, VILLAGE_CENTERS } from './travel-routes';
import './isla-reference-hud.css';

/**
 * Original mobile HUD composition inspired by cozy exploration games:
 * compact profile, a top-center location ribbon, large circular world map,
 * bottom-left compass stick, bottom menu and working right-side actions.
 * Never impersonates combat, inventory or currency systems we have not built.
 */
export function createIslaReferenceHud(
  player: AbstractMesh,
  camera: ArcRotateCamera,
  recenter: () => void
): { update: (dt: number) => void } {
  const root = document.createElement('div');
  root.className = 'isla-reference-hud';
  root.setAttribute('aria-label', 'Isla Familia exploration controls');
  root.innerHTML = `
    <section class="if-profile" aria-label="Character status">
      <div class="if-avatar-portrait" aria-hidden="true">
        <div class="if-face"><span class="if-hair"></span><span class="if-eyes">● ●</span></div>
      </div>
      <div class="if-profile-text">
        <strong>ISLA EXPLORER</strong>
        <small>Family Day 2027</small>
        <div class="if-progress-track"><span class="if-progress-fill"></span></div>
        <small class="if-stops">1 / 7 jeepney stops</small>
      </div>
    </section>
    <section class="if-location" aria-live="off">
      <span class="if-compass" aria-hidden="true">✧</span>
      <div><strong class="if-location-name">Bayanihan Village</strong>
        <small class="if-location-hint">Fountain, church and homes</small></div>
    </section>
    <nav class="if-dock" aria-label="Game menu">
      <button type="button" data-if-action="map"><span>🗺</span>Map</button>
      <button type="button" data-if-action="character"><span>☺</span>Character</button>
      <button type="button" data-if-action="view"><span>◉</span>View</button>
      <button type="button" data-if-action="settings"><span>⚙</span>Settings</button>
    </nav>
    <div class="if-actions" aria-label="Explore and interact">
      <button type="button" class="if-action-view" data-if-action="zoom" aria-label="Change camera zoom"><span>⊕</span>Zoom</button>
      <button type="button" class="if-action-focus" data-if-action="focus" aria-label="Recenter camera"><span>⌖</span>Focus</button>
      <button type="button" class="if-action-interact" data-if-action="interact" disabled aria-label="Interact with nearby object"><span>✦</span>Interact</button>
    </div>
  `;
  document.body.appendChild(root);

  const locationName = root.querySelector<HTMLElement>('.if-location-name')!;
  const locationHint = root.querySelector<HTMLElement>('.if-location-hint')!;
  const progressFill = root.querySelector<HTMLElement>('.if-progress-fill')!;
  const stopsLabel = root.querySelector<HTMLElement>('.if-stops')!;
  const interact = root.querySelector<HTMLButtonElement>('.if-action-interact')!;
  let previousStop = '';
  let lastUiRefresh = 1;
  let betaTarget: number | null = null;
  let zoomTarget: number | null = null;

  function eligibleInteraction(): HTMLButtonElement | undefined {
    return [...document.querySelectorAll<HTMLButtonElement>(
      '.garden-action, .guide-talk, .jeepney-board-nearby'
    )].find(button => !button.hidden && !button.disabled);
  }

  function showSettings(character = false) {
    const toggle = document.querySelector<HTMLButtonElement>('.settings-toggle');
    const panel = document.querySelector<HTMLElement>('#isla-settings-panel');
    if (panel?.hidden) toggle?.click();
    if (character) document.querySelector<HTMLSelectElement>('#avatar-choice')?.focus();
  }

  root.addEventListener('click', event => {
    const target = event.target as HTMLElement;
    const button = target.closest<HTMLButtonElement>('button[data-if-action]');
    if (!button || button.disabled) return;
    switch (button.dataset.ifAction) {
      case 'map':
        document.querySelector<HTMLButtonElement>('.jeepney-mini')?.click();
        break;
      case 'character':
        showSettings(true);
        break;
      case 'settings':
        showSettings();
        break;
      case 'view':
        betaTarget = camera.beta < .94 ? 1.15 : .72;
        break;
      case 'focus':
        recenter();
        break;
      case 'zoom':
        zoomTarget = camera.radius < 11.5 ? 15 : 9.5;
        break;
      case 'interact':
        eligibleInteraction()?.click();
        break;
    }
  });

  return {
    update(dt: number) {
      if (betaTarget !== null) {
        camera.beta += (betaTarget - camera.beta) * Math.min(1, dt * 7);
        if (Math.abs(camera.beta - betaTarget) < .005) betaTarget = null;
      }
      if (zoomTarget !== null) {
        camera.radius += (zoomTarget - camera.radius) * Math.min(1, dt * 7);
        if (Math.abs(camera.radius - zoomTarget) < .02) zoomTarget = null;
      }
      // Update text/progress only a few times per second on mobile.
      lastUiRefresh += dt;
      if (lastUiRefresh < .33) return;
      lastUiRefresh = 0;
      const nearest = VILLAGE_CENTERS.reduce((best, candidate) =>
        Math.hypot(player.position.x-candidate.x,player.position.z-candidate.z) <
        Math.hypot(player.position.x-best.x,player.position.z-best.z) ? candidate : best
      );
      if (nearest.id !== previousStop) {
        const stop = STOPS.find(value => value.id === nearest.id)!;
        locationName.textContent = stop.name;
        locationHint.textContent = stop.subtitle;
        previousStop = nearest.id;
      }
      let discoveries = 1;
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (Array.isArray(saved)) discoveries = Math.max(1, saved.filter(
          value => STOPS.some(stop => stop.id === value)
        ).length);
      } catch { /* private browsing */ }
      progressFill.style.width = (discoveries / STOPS.length * 100) + '%';
      stopsLabel.textContent = discoveries + ' / ' + STOPS.length + ' jeepney stops';
      const action = eligibleInteraction();
      interact.disabled = !action;
      interact.title = action?.textContent?.trim() || 'Approach a garden, jeepney stop or guide';
    }
  };
}
