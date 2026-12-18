import {
  AbstractMesh, Color3, DynamicTexture, MeshBuilder, Scene, StandardMaterial
} from '@babylonjs/core';
import {
  STOPS, STORAGE_KEY, TRAVEL_DURATION_MS, safeUnlocks, discoverStops,
  canTravel, closestStop, routePosition, toMapPoint, toMiniPoint, VILLAGE_CENTERS, type Stop, type StopId
} from './travel-routes';

import { isNearJeepneyBoardingPoint } from './bayanihan-landscape-layout';

const NS = 'http://www.w3.org/2000/svg';
type Journey = { start: { x: number; z: number }; destination: Stop; elapsed: number };

/** In-game circular map and guest-friendly discovered-station jeepney rides. */
export function createJeepneyMap(
  scene: Scene, player: AbstractMesh, onArrival: (x: number, z: number) => void,
  onDeparture?: (destinationX:number,destinationZ:number)=>void
): { update: (dt: number) => void; isTraveling: () => boolean; isOpen: () => boolean } {
  let unlocked = safeUnlocks(null);
  try {
    // The legacy four-town-stop save is intentionally not interpreted as
    // discoveries of the new outer islands.
    unlocked = safeUnlocks(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
  } catch { /* local storage may be blocked */ }

  // Visible 3D boarding posts so each map station exists in the playable world.
  const teal = new StandardMaterial('jeepney station teal', scene);
  teal.diffuseColor = Color3.FromHexString('#27888b');
  const sun = new StandardMaterial('jeepney station gold', scene);
  sun.diffuseColor = Color3.FromHexString('#edc75f');
  for (const stop of STOPS) {
    // All seven stops are on accessible public village approach roads.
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
    material.backFaceCulling = true;
    for(const side of [-1,1]){
      // Babylon plane normals point along -Z. Two planes keep text readable
      // from each direction, never mirrored through a shared double-sided face.
      const sign=MeshBuilder.CreatePlane('Station board '+stop.name,{width:2.65,height:.55},scene);
      sign.position.set(x,2.12,z+side*.15);
      sign.rotation.y=side===1?Math.PI:0;
      sign.material=material;sign.isPickable=false;
    }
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
          '<g id="isla-mini-camera">',
            '<g id="isla-mini-world"></g>',
            '<g id="isla-mini-stops"></g>',
          '</g>',
          '<circle id="isla-mini-player" cx="50" cy="50" r="4.5" fill="#fff8db" stroke="#123749" stroke-width="1.5"/>',
          '<path id="isla-mini-heading" d="M 0 -6 L 4.5 5 L 0 2.5 L -4.5 5 Z" fill="#fffdf1" stroke="#17394c" stroke-width="1.6" stroke-linejoin="round"/>',
        '</g>',
        '<text x="50" y="11" font-size="9" font-weight="900" fill="#fcf4db" stroke="#244558" stroke-width=".5" text-anchor="middle">N</text>',
      '</svg><span>MAP</span>',
    '</button>',
    '<button type="button" class="jeepney-board-nearby" aria-label="Open jeepney boarding destinations" hidden>▰ Board jeepney</button>',
    '<section class="jeepney-card" aria-label="Jeepney travel map" hidden>',
      '<header class="jeepney-header">',
        '<div><small>ISLA FAMILIA · FAST TRAVEL</small><strong>🚌 Jeepney Station Map</strong></div>',
        '<button class="jeepney-close" type="button" aria-label="Close map">×</button>',
      '</header>',
      '<p class="jeepney-instructions">Discover a stop by visiting it. Ride to stops you have already visited.</p>',
      '<svg class="jeepney-route-map" viewBox="0 0 320 190" role="img" aria-label="Seven-village Isla Familia world map">',
        '<rect width="320" height="190" rx="15" fill="#83d9df"/>',
        '<g id="jeepney-world-land"></g>',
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
      '<footer>Seven villages · travel only to discovered stations</footer>',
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
  const miniCamera = $<SVGGElement>('#isla-mini-camera');
  const miniHeading = $<SVGPathElement>('#isla-mini-heading');
  const pins = $<SVGGElement>('#jeepney-route-pins');
  const miniPins = $<SVGGElement>('#isla-mini-stops');

  function svg<T extends SVGElement>(tag: string, attrs: Record<string, string>): T {
    const result = document.createElementNS(NS, tag) as T;
    for (const [key, value] of Object.entries(attrs)) result.setAttribute(key, value);
    return result;
  }
  // Generate all seven island silhouettes from actual world coordinates.
  // +Z is north and therefore points UP in both the large and small map.
  const mapWorld=$<SVGGElement>('#jeepney-world-land');
  const miniWorld=$<SVGGElement>('#isla-mini-world');
  const fills:Record<StopId,string>={
    bayanihan:'#96c889',farm:'#9bca77',fishing:'#9bc9a0',
    market:'#d5c088',forest:'#62ae84',festival:'#e5b5a0',fighting:'#c8af81'
  };
  const home=VILLAGE_CENTERS[0];
  // Bridges drawn under all island shapes, including the Farm-Fishing link.
  const bridges=VILLAGE_CENTERS.slice(1).map(v=>[home,v] as const);
  const farm=VILLAGE_CENTERS.find(v=>v.id==='farm')!;
  const fishing=VILLAGE_CENTERS.find(v=>v.id==='fishing')!;
  bridges.push([farm,fishing]);
  for(const [root,project] of [[mapWorld,toMapPoint],[miniWorld,toMiniPoint]] as const){
    for(const [from,to] of bridges){
      const a=project(from.x,from.z),b=project(to.x,to.z);
      root.appendChild(svg<SVGLineElement>('line',{
        x1:String(a.x),y1:String(a.y),x2:String(b.x),y2:String(b.y),
        stroke:'#e9d39e','stroke-width':root===mapWorld?'5':'2'
      }));
    }
    for(const island of VILLAGE_CENTERS){
      const p=project(island.x,island.z);
      const big=root===mapWorld,homeIsland=island.id==='bayanihan';
      root.appendChild(svg<SVGEllipseElement>('ellipse',{
        cx:String(p.x),cy:String(p.y),
        rx:String(big?(homeIsland?46:25):(homeIsland?14:8)),
        ry:String(big?(homeIsland?31:18):(homeIsland?14:8)),
        fill:fills[island.id],stroke:'#f6edcf','stroke-width':big?'2.6':'1'
      }));
    }
    const plaza=project(0,0);
    root.appendChild(svg<SVGCircleElement>('circle',{
      cx:String(plaza.x),cy:String(plaza.y),r:root===mapWorld?'6':'3',
      fill:'#76c4d8',stroke:'#fff0bd','stroke-width':'1.7'
    }));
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
      cx: String(toMiniPoint(stop.x,stop.z).x), cy: String(toMiniPoint(stop.x,stop.z).y),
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
    // Stage remote village scenery during this 2.2-second ride to avoid
    // empty destinations or a one-frame rendering freeze after teleport.
    try{onDeparture?.(stop.x,stop.z);}catch(error){console.warn('Destination preview unavailable',error);}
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
      const nearStation=STOPS.some(stop=>Math.hypot(player.position.x-stop.x,player.position.z-stop.z)<=stop.radius);
      nearbyBoard.hidden = Boolean(journey) || !card.hidden ||
        !(nearStation || isNearJeepneyBoardingPoint(player.position.x,player.position.z));
      const point = toMapPoint(player.position.x, player.position.z);
      mapYou.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
      const miniPoint=toMiniPoint(player.position.x,player.position.z);
      // Zoom the actual terrain and jeepney network around the player,
      // not the whole seven-island outline squeezed into a tiny circle.
      // Keep the cursor centered so it is legible on narrow phone screens.
      const zoom=2.25;
      miniCamera.setAttribute('transform', 'translate(50 50) scale('+zoom+') translate('+
        (-miniPoint.x)+' '+(-miniPoint.y)+')');
      miniYou.setAttribute('cx','50');
      miniYou.setAttribute('cy','50');
      // Original north-up direction cursor follows the actual player bearing.
      const headingDegrees=player.rotation.y*180/Math.PI;
      miniHeading.setAttribute('transform',
        'translate(50 50) rotate('+headingDegrees+')');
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

