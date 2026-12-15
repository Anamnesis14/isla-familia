import {
  AbstractMesh, Color3, DynamicTexture, MeshBuilder, Scene, StandardMaterial
} from '@babylonjs/core';
import {
  STOPS, STORAGE_KEY, TRAVEL_DURATION_MS, safeUnlocks, discoverStops,
  canTravel, closestStop, routePosition, toMapPoint, type Stop, type StopId
} from './travel-routes';

import { isNearJeepneyBoardingPoint } from './bayanihan-landscape-layout';

const NS = 'http://www.w3.org/2000/svg';
type Journey = { start: { x: number; z: number }; destination: Stop; elapsed: number };

/** In-game circular map and guest-friendly discovered-station jeepney rides. */
export function createJeepneyMap(
  scene: Scene, player: AbstractMesh, onArrival: (x: number, z: number) => void
): { update: (dt: number) => void; isTraveling: () => boolean; isOpen: () => boolean } {
  let unlocked = safeUnlocks(null);
  try {
    unlocked = safeUnlocks(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
    const prior: unknown = JSON.parse(localStorage.getItem('isla-familia:welcome-walk-v1') || '[]');
    if (Array.isArray(prior)) {
      const mapping: Record<string, StopId> = {
        fountain: 'town-plaza', barangay: 'barangay',
        jeepney: 'jeepney-stop', dubai: 'dubai-creek'
      };
      for (const id of prior) if (typeof id === 'string' && mapping[id] && STOPS.some(stop => stop.id === mapping[id])) unlocked.add(mapping[id]);
    }
  } catch { /* local storage may be blocked */ }

  // Visible 3D boarding posts so each map station exists in the playable world.
  const teal = new StandardMaterial('jeepney station teal', scene);
  teal.diffuseColor = Color3.FromHexString('#27888b');
  const sun = new StandardMaterial('jeepney station gold', scene);
  sun.diffuseColor = Color3.FromHexString('#edc75f');
  for (const stop of STOPS) {
    // Keep map stops discoverable, but remove the two tall T-poles that clutter
    // the central fountain and residential avenue sightlines.
    if (stop.id === 'residences' || stop.id === 'town-plaza') continue;
    const x = stop.x + 2.7, z = stop.z + 2.5;
    const pole = MeshBuilder.CreateCylinder('Jeepney stop ' + stop.name, {
      diameter: .17, height: 2.5, tessellation: 8
    }, scene);
    pole.position.set(x, 1.25, z);
    pole.material = teal;
    const shade = MeshBuilder.CreateBox('Jeepney shade ' + stop.name, {
      width: 2.5, height: .18, depth: 1.0
    }, scene);
    shade.position.set(x, 2.67, z);
    shade.material = sun;
    const texture = new DynamicTexture('Jeepney text ' + stop.name, { width: 512, height: 96 }, scene, false);
    texture.hasAlpha = true;
    texture.drawText('JEEPNEY • ' + stop.name.toUpperCase().slice(0, 19),
      null, 65, 'bold 30px Arial', '#ffffff', 'transparent', true);
    const material = new StandardMaterial('Jeepney board ' + stop.name, scene);
    material.diffuseTexture = texture;
    material.emissiveColor = new Color3(.3, .3, .3);
    material.backFaceCulling = false;
    const sign = MeshBuilder.CreatePlane('Station board ' + stop.name, {
      width: 2.65, height: .55
    }, scene);
    sign.position.set(x, 2.12, z + .1);
    sign.material = material;
    sign.isPickable = false;
  }

  const root = document.createElement('div');
  root.className = 'jeepney-ui';
  root.innerHTML = [
    '<button class="jeepney-mini" type="button" aria-label="Open circular island map" aria-expanded="false">',
      '<svg viewBox="0 0 100 100" aria-hidden="true">',
        '<defs><clipPath id="isla-mini-clip"><circle cx="50" cy="50" r="43"/></clipPath></defs>',
        '<circle cx="50" cy="50" r="47" fill="#ffe2a0" stroke="#fff" stroke-width="2"/>',
        '<g clip-path="url(#isla-mini-clip)">',
          '<rect width="100" height="100" fill="#8cd7d9"/>',
          '<ellipse cx="50" cy="50" rx="44" ry="37" fill="#91c680"/>',
          '<path d="M50 12V88M20 25H80M20 75H80M20 25V75M80 25V75" stroke="#e9dab5" stroke-width="3.2" fill="none"/>',
          '<circle cx="50" cy="50" r="6" fill="#48adcb" stroke="#f7ead2" stroke-width="3"/>',
          '<g id="isla-mini-stops"></g>',
          '<circle id="isla-mini-player" cx="50" cy="60" r="4" fill="white" stroke="#1d5270" stroke-width="2"/>',
        '</g>',
      '</svg><span>MAP</span>',
    '</button>',
    '<button type="button" class="jeepney-board-nearby" aria-label="Open jeepney boarding destinations" hidden>▰ Board jeepney</button>',
    '<section class="jeepney-card" aria-label="Jeepney travel map" hidden>',
      '<header class="jeepney-header">',
        '<div><small>ISLA FAMILIA · FAST TRAVEL</small><strong>🚌 Jeepney Station Map</strong></div>',
        '<button class="jeepney-close" type="button" aria-label="Close map">×</button>',
      '</header>',
      '<p class="jeepney-instructions">Discover a stop by visiting it. Ride to stops you have already visited.</p>',
      '<svg class="jeepney-route-map" viewBox="0 0 320 190" role="img" aria-label="Bayanihan Village map">',
        '<rect width="320" height="190" rx="15" fill="#83d9df"/>',
        '<path d="M30 39Q75 11 135 26Q200 5 264 40Q315 66 295 129Q269 181 216 174Q149 193 85 167Q18 170 20 111Z" fill="#9bc993" stroke="#eee4bd" stroke-width="5"/>',
        '<path d="M160 23V168M53 42H267M53 148H267M53 42V148M267 42V148" fill="none" stroke="#f1dfbd" stroke-width="7"/>',
        '<path d="M61 50H139M181 50H259M61 68H139M181 68H259M61 86H139M181 86H259M61 104H139M181 104H259M61 122H139M181 122H259M61 140H139M181 140H259" fill="none" stroke="#e7d5a6" stroke-width="2.2"/>',
        '<rect x="187" y="148" width="7" height="12" rx="2" fill="#427f7b" stroke="#fff3cb" stroke-width="1.2"/>',
        '<circle cx="160" cy="95" r="11" fill="#64bdd8" stroke="#fff3d6" stroke-width="5"/>',
        '<g id="jeepney-route-pins"></g>',
        '<path id="jeepney-route-line" d="" fill="none" stroke="#bd5b41" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="6 5" hidden/>',
        '<g id="jeepney-route-bus" hidden>',
          '<rect x="-10" y="-5" width="20" height="11" rx="2" fill="#ffd364" stroke="#21596f" stroke-width="1.4"/>',
          '<path d="M-7-3h4m5 0h4" stroke="#42bbcb" stroke-width="3" stroke-linecap="round"/>',
          '<circle cx="-5" cy="6" r="2" fill="#29394a"/><circle cx="5" cy="6" r="2" fill="#29394a"/>',
        '</g>',
        '<g id="jeepney-map-you"><circle r="5" fill="white" stroke="#20546e" stroke-width="2.5"/></g>',
        '<text x="12" y="14" font-size="10" fill="#27546a" font-weight="bold">N ↑ · BUILT WORLD</text>',
      '</svg>',
      '<div class="jeepney-message" aria-live="polite">Walk around to unlock stations.</div>',
      '<div class="jeepney-stop-list"></div>',
      '<div class="jeepney-arrival" hidden>',
        '<strong class="jeepney-arrival-title"></strong>',
        '<span>Welcome! Your character is now at this station.</span>',
        '<button type="button" class="jeepney-continue">Continue exploring</button>',
      '</div>',
      '<footer>🔒 More island locations will be added as we build them.</footer>',
    '</section>'
  ].join('');
  document.body.appendChild(root);
  const $ = <T extends Element>(selector: string): T => {
    const node = root.querySelector<T>(selector);
    if (!node) throw new Error('Jeepney map element missing: ' + selector);
    return node;
  };
  const mini = $<HTMLButtonElement>('.jeepney-mini');
  const card = $<HTMLElement>('.jeepney-card');
  const nearbyBoard = $<HTMLButtonElement>('.jeepney-board-nearby');
  const close = $<HTMLButtonElement>('.jeepney-close');
  const listing = $<HTMLDivElement>('.jeepney-stop-list');
  const messageEl = $<HTMLDivElement>('.jeepney-message');
  const arrival = $<HTMLDivElement>('.jeepney-arrival');
  const arrivalName = $<HTMLElement>('.jeepney-arrival-title');
  const resume = $<HTMLButtonElement>('.jeepney-continue');
  const route = $<SVGPathElement>('#jeepney-route-line');
  const bus = $<SVGGElement>('#jeepney-route-bus');
  const mapYou = $<SVGGElement>('#jeepney-map-you');
  const miniYou = $<SVGCircleElement>('#isla-mini-player');
  const pins = $<SVGGElement>('#jeepney-route-pins');
  const miniPins = $<SVGGElement>('#isla-mini-stops');

  function svg<T extends SVGElement>(tag: string, attrs: Record<string, string>): T {
    const result = document.createElementNS(NS, tag) as T;
    for (const [key, value] of Object.entries(attrs)) result.setAttribute(key, value);
    return result;
  }
  const circles = new Map<StopId, { large: SVGCircleElement; small: SVGCircleElement }>();
  for (const stop of STOPS) {
    const xy = toMapPoint(stop.x, stop.z);
    const marker = svg<SVGGElement>('g', { role: 'button', tabindex: '0', 'aria-label': stop.name });
    const circle = svg<SVGCircleElement>('circle', {
      cx: String(xy.x), cy: String(xy.y), r: '9', fill: '#78847e', stroke: '#fff', 'stroke-width': '2'
    });
    const text = svg<SVGTextElement>('text', {
      x: String(xy.x), y: String(xy.y + 3), 'text-anchor': 'middle',
      'font-size': '10', 'font-weight': 'bold', fill: 'white'
    });
    text.textContent = stop.icon;
    const title = svg<SVGTitleElement>('title', {});
    title.textContent = stop.name;
    marker.append(circle, text, title);
    marker.addEventListener('click', () => choose(stop));
    marker.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(stop); }
    });
    pins.appendChild(marker);
    const small = svg<SVGCircleElement>('circle', {
      cx: String(50 + stop.x * .43), cy: String(50 + stop.z * .43),
      r: '3', fill: '#70837d', stroke: '#fff9db', 'stroke-width': '1'
    });
    miniPins.appendChild(small);
    circles.set(stop.id, { large: circle, small });
  }

  const save = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...unlocked])); } catch { /* no storage */ }
  };
  let journey: Journey | null = null;
  let message = 'Walk to discover stations. Ride to previously visited stops.';
  function setMessage(value: string) { message = value; messageEl.textContent = value; }
  function renderStops() {
    listing.replaceChildren();
    for (const stop of STOPS) {
      const visited = unlocked.has(stop.id);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'jeepney-stop' + (visited ? ' unlocked' : ' locked');
      button.disabled = Boolean(journey);
      const icon = document.createElement('span');
      icon.className = 'jeepney-stop-icon';
      icon.textContent = visited ? stop.icon : '🔒';
      const labels = document.createElement('span');
      labels.className = 'jeepney-stop-label';
      const strong = document.createElement('strong');
      strong.textContent = stop.name;
      const small = document.createElement('small');
      small.textContent = visited ? stop.subtitle : 'Visit this place on foot';
      labels.append(strong, small);
      const action = document.createElement('span');
      action.className = 'jeepney-stop-action';
      action.textContent = visited ? 'RIDE' : 'LOCKED';
      button.append(icon, labels, action);
      button.addEventListener('click', () => choose(stop));
      listing.appendChild(button);
      const marker = circles.get(stop.id);
      if (marker) {
        marker.large.setAttribute('fill', visited ? '#257d7b' : '#78847e');
        marker.small.setAttribute('fill', visited ? '#ffe175' : '#6b8784');
      }
    }
  }
  function open(value: boolean) {
    card.hidden = !value;
    if(value)nearbyBoard.hidden=true;
    mini.setAttribute('aria-expanded', String(value));
    mini.classList.toggle('opened', value);
    if (value) { renderStops(); setMessage(message); }
  }
  mini.addEventListener('click', () => open(card.hidden));
  nearbyBoard.addEventListener('click', () => { nearbyBoard.hidden=true;open(true); });
  close.addEventListener('click', () => { if (!journey) open(false); });
  resume.addEventListener('click', () => open(false));
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !journey) open(false);
  });

  function choose(stop: Stop) {
    if (journey) return;
    if (!unlocked.has(stop.id)) {
      setMessage('🔒 Visit ' + stop.name + ' first to unlock this stop.');
      return;
    }
    const nearest = closestStop(player.position.x, player.position.z);
    const atDestination = nearest.id === stop.id &&
      Math.hypot(player.position.x - stop.x, player.position.z - stop.z) <= stop.radius;
    if (atDestination || !canTravel(atDestination ? nearest.id : null, stop.id, unlocked)) {
      setMessage('You are already at ' + stop.name + '.');
      return;
    }
    const start = { x: player.position.x, z: player.position.z };
    journey = { start, destination: stop, elapsed: 0 };
    const a = toMapPoint(start.x, start.z), b = toMapPoint(stop.x, stop.z);
    route.setAttribute('d', 'M' + a.x + ' ' + a.y + ' L' + b.x + ' ' + b.y);
    route.removeAttribute('hidden');
    bus.removeAttribute('hidden');
    arrival.hidden = true;
    open(true);
    setMessage('🚌 Jeepney traveling to ' + stop.name + '…');
  }

  for (const id of discoverStops(player.position.x, player.position.z, unlocked)) unlocked.add(id);
  save();
  renderStops();

  let elapsed = 0;
  return {
    isTraveling: () => journey !== null,
    isOpen: () => !card.hidden || journey !== null,
    update(dt: number) {
      const riding = journey;
      if (riding) {
        riding.elapsed = Math.min(TRAVEL_DURATION_MS, riding.elapsed + dt * 1000);
        const progress = riding.elapsed / TRAVEL_DURATION_MS;
        const p = routePosition(riding.start, riding.destination, progress);
        bus.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
        if (progress >= 1) {
          const destination = riding.destination;
          journey = null;
          onArrival(destination.x, destination.z);
          route.setAttribute('hidden', '');
          bus.setAttribute('hidden', '');
          arrival.hidden = false;
          arrivalName.textContent = '📍 Arrived at ' + destination.name;
          renderStops();
          setMessage('✓ Jeepney arrived. You can explore this area now.');
        }
      }
      elapsed += dt;
      if (elapsed < .2) return;
      elapsed = 0;
      nearbyBoard.hidden = Boolean(journey) || !card.hidden || !isNearJeepneyBoardingPoint(player.position.x,player.position.z);
      const point = toMapPoint(player.position.x, player.position.z);
      mapYou.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
      miniYou.setAttribute('cx', String(50 + player.position.x * .43));
      miniYou.setAttribute('cy', String(50 + player.position.z * .43));
      const unlockedNow = discoverStops(player.position.x, player.position.z, unlocked);
      if (unlockedNow.length) {
        for (const id of unlockedNow) unlocked.add(id);
        save();
        renderStops();
        if (!journey) {
          const stop = STOPS.find(s => s.id === unlockedNow[0]);
          if (stop) setMessage('🚏 Station unlocked: ' + stop.name);
        }
      }
    }
  };
}

