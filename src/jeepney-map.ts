import {
  AbstractMesh, Color3, DynamicTexture, MeshBuilder, Scene, StandardMaterial
} from '@babylonjs/core';
import {
  STOPS, STORAGE_KEY, TRAVEL_DURATION_MS, safeUnlocks, discoverStops,
  canTravel, closestStop, routePosition, toMapPoint, toMiniPoint, VILLAGE_CENTERS, type Stop, type StopId
} from './travel-routes';

import { keepPlayerVisible } from './clear-view';
import { villageCoastRadius } from './organic-islands';
import { CHURCH } from './bayanihan-church-state';
import { marketHouses, routes, lake, lighthouse, dojo, midway, treehouses } from './expansion-layout';
import { HOME_PLOTS, TREE_PLAN, isNearJeepneyBoardingPoint } from './bayanihan-landscape-layout';

const NS = 'http://www.w3.org/2000/svg';
type Journey = { start: { x: number; z: number }; destination: Stop; elapsed: number };

/** In-game circular map and guest-friendly discovered-station jeepney rides. */
export function createJeepneyMap(
  scene: Scene, player: AbstractMesh, onArrival: (x: number, z: number) => void,
  onDeparture?: (destinationX:number,destinationZ:number)=>void,
  onDiscover?: (stopId: StopId) => void
): { update: (dt: number) => void; discoveries: () => ReadonlySet<StopId>; mergeServerDiscoveries:(ids:unknown)=>void; isTraveling: () => boolean; isOpen: () => boolean } {
  let unlocked = safeUnlocks(null);
  try {
    // The legacy four-town-stop save is intentionally not interpreted as
    // discoveries of the new outer islands.
    unlocked = safeUnlocks(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
  } catch { /* local storage may be blocked */ }

  // Seven original roadside jeepney stops; the dark wooden nameboard is
  // actually mounted on two posts, not a floating transparent white label.
  // All trim shares a few materials and remains non-colliding beside the road.
  const teak=new StandardMaterial('jeepney stop local carved teak',scene);
  teak.diffuseColor=Color3.FromHexString('#936345');
  teak.specularColor=Color3.Black();
  const pine=new StandardMaterial('jeepney stop colorful sea-green support',scene);
  pine.diffuseColor=Color3.FromHexString('#3f817a');
  pine.specularColor=Color3.Black();
  const nipa=new StandardMaterial('jeepney stop hand-painted terracotta awning',scene);
  nipa.diffuseColor=Color3.FromHexString('#bf7856');
  nipa.specularColor=Color3.Black();
  const trim=new StandardMaterial('jeepney stop brass-painted roof trim',scene);
  trim.diffuseColor=Color3.FromHexString('#ebbd75');
  trim.specularColor=Color3.Black();
  let shelter:AbstractMesh[]=[];
  const shelters:{x:number,z:number,parts:AbstractMesh[],visible:boolean}[]=[];
  const add=(name:string,w:number,h:number,d:number,x:number,y:number,z:number,material:StandardMaterial,rz=0)=>{
    const mesh=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);
    mesh.position.set(x,y,z);
    mesh.rotation.z=rz;
    mesh.material=material;mesh.isPickable=false;mesh.checkCollisions=false;
    shelter.push(mesh);
    return mesh;
  };
  for(const stop of STOPS){
    // Home already has a full-size signed depot. Keep the boarding point, omit the duplicate sign.
    if(stop.id==="bayanihan")continue;
    shelter=[];
    // Offset from center of approach road so the boarding area stays clear.
    // Offset along the road normal. A fixed (+2.7,+2.5) placed several
    // shelters directly across the diagonal arrival lanes.
    const village=VILLAGE_CENTERS.find(v=>v.id===stop.id);
    const len=village?Math.hypot(village.x,village.z):0;
    const x=stop.x+(village&&len?7.65*village.z/len:2.7);
    const z=stop.z+(village&&len?-7.65*village.x/len:2.5);
    for(const side of [-1,1]){
      add('Jeepney '+stop.name+' cedar upright',.22,3.27,.22,
        x+side*1.75,1.64,z,pine);
      add('Jeepney '+stop.name+' brass foot',.47,.23,.47,
        x+side*1.75,.12,z,trim);
      add('Jeepney '+stop.name+' veranda roof slope',2.16,.19,stop.id==='market'?6.3:2.15,
        x+side*.94,3.57,z,nipa,-side*.18);
      add('Jeepney '+stop.name+' painted roof edge',.16,.15,2.22,
        x+side*1.99,3.37,z,teak);
    }
    add('Jeepney '+stop.name+' roof crest',.24,.18,2.23,
      x,3.82,z,trim);
    add('Jeepney '+stop.name+' carved boarding panel',3.47,1.14,.24,
      x,2.29,z,teak);
    add('Jeepney '+stop.name+' upper fascia',3.6,.12,.30,
      x,2.92,z,trim);
    add('Jeepney '+stop.name+' lower fascia',3.6,.12,.30,
      x,1.66,z,trim);
    const texture=new DynamicTexture('Jeepney stop lettering '+stop.name,
      {width:512,height:192},scene,false);
    const ctx=texture.getContext() as CanvasRenderingContext2D;
    ctx.fillStyle='#254f50';ctx.fillRect(0,0,512,192);
    ctx.strokeStyle='#e3bc7e';ctx.lineWidth=5;
    ctx.strokeRect(8,9,496,174);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#fff0c8';ctx.font='bold 48px Arial';
    ctx.fillText('JEEPNEY STOP',256,58,468);
    ctx.fillStyle='#bfe5ce';
    ctx.font='bold '+(stop.name.length>16?30:stop.name.length>12?36:42)+'px Arial';
    ctx.fillText(stop.name.toUpperCase(),256,132,472);
    texture.update();
    const board=new StandardMaterial('Jeepney mounted sign '+stop.name,scene);
    board.diffuseTexture=texture;
    board.specularColor=Color3.Black();
    board.emissiveColor=new Color3(.17,.17,.16);
    board.backFaceCulling=true;
    for(const side of [-1,1]){
      // Separate textured front and rear faces keep text legible, not mirrored.
      const face=MeshBuilder.CreatePlane('Jeepney '+stop.name+' readable mounted face',
        {width:3.29,height:1.03},scene);
      face.position.set(x,2.29,z+side*.131);
      face.rotation.y=side===1?Math.PI:0;
      face.material=board;face.isPickable=false;face.checkCollisions=false;
      shelter.push(face);
    }
    // The market stop has a longer covered bay and two waiting benches.
    const terminal=stop.id==='market';
    if(terminal){
      for(const side of [-1,1]){
        for(const end of [-1,1]){
          add('Palengke waiting bay post',.22,3.27,.22,x+side*1.75,1.64,z+end*2.85,pine);
          add('Palengke bench leg',.15,.59,.48,x+side*1.26,.32,z+end*1.77,teak);
        }
      }
      for(const end of [-1,1])add('Palengke waiting bench',3.15,.16,.63,x,.68,z+end*1.77,teak);
    }
    shelters.push({x,z,parts:shelter,visible:true});
    keepPlayerVisible(scene,shelter,{x,z,halfWidth:2.1,halfDepth:terminal?3.15:1.1,bottom:1.58,top:3.91});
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
    // Build once per map. Only the camera transform changes while walking.
    const big=root===mapWorld;
    const phase={farm:.62,fishing:1.47,market:2.53,forest:3.64,festival:4.52,fighting:5.71};
    const xy=(x:number,z:number)=>{
      const p=project(x,z);
      return p.x.toFixed(2)+','+p.y.toFixed(2);
    };
    function line(d:string,stroke:string,width:number,fill='none'){
      root.appendChild(svg<SVGPathElement>('path',{d,stroke,fill,'stroke-width':String(width),
        'stroke-linejoin':'round','stroke-linecap':'round','pointer-events':'none'}));
    }
    for(const {id,x,z} of VILLAGE_CENTERS){
      const coast=Array.from({length:96},(_,i)=>{
        const a=i*Math.PI/48,dx=Math.sin(a),dz=Math.cos(a);
        // Bayanihan has a rounded square shelf and the extended basilica headland.
        const r=id==='bayanihan'
          ? .55*89/Math.max(Math.abs(dx),Math.abs(dz))+
            .45*(106/(Math.abs(dx)**5+Math.abs(dz)**5)**.2+20*Math.max(0,-dz)**12)
          : villageCoastRadius(id==='farm'?'Farm Island':id+' painted',a,phase[id]);
        return xy(x+r*dx,z+r*dz);
      });
      const d='M'+coast.join('L')+'Z';
      line(d,'#72c7c7',big?5:1.7);
      line(d,'#ffe3aa',big?2.4:.85,fills[id]);
    }
    const ring=Array.from({length:64},(_,i)=>xy(48*Math.sin(i*Math.PI/32),48*Math.cos(i*Math.PI/32)));
    line('M'+ring.join('L')+'Z M'+xy(0,89)+'L'+xy(0,CHURCH.front),'#fae1ac',big?2.3:.93);
    for(const route of routes)line('M'+route.path.map(p=>xy(p.x,p.z)).join('L'),'#ffedc4',big?1:.4);
    const box=(x:number,z:number,w:number,h:number,color:string)=>{
      line('M'+[xy(x-w,z-h),xy(x+w,z-h),xy(x+w,z+h),xy(x-w,z+h)].join('L')+'Z',
        '#554731',big?.35:.12,color);
    };
    if(big) for(const p of marketHouses) box(p.x,p.z,3,3,'#b76541');
    if(big) for(const plot of HOME_PLOTS)box(plot.x,plot.z,3,3,'#f5dca3');
    if(big) for(const tree of [...TREE_PLAN,...treehouses])box(tree.x,tree.z,2,2,'#347759');
    box(CHURCH.x,(CHURCH.front+CHURCH.back)/2,CHURCH.halfWidth,(CHURCH.front-CHURCH.back)/2,'#c57754');
    line('M'+xy(0,-69)+'L'+xy(0,-92)+'M'+xy(-6,-78)+'L'+xy(6,-78),'#fff7df',big?1.6:.6);
    for(const p of [lighthouse,dojo,midway])box(p.x,p.z,5,5,'#b96449');
    const pond=project(lake.x,lake.z);
    root.appendChild(svg<SVGCircleElement>('circle',{cx:String(pond.x),cy:String(pond.y),r:big?'4':'1.5',fill:'#69bccc'}));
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

  const firstDiscoveries = discoverStops(player.position.x, player.position.z, unlocked);
  for (const id of firstDiscoveries) unlocked.add(id);
  save();
  renderStops();
  for (const id of firstDiscoveries) onDiscover?.(id);

  let elapsed = 0;
  return {
    isTraveling: () => journey !== null,
    discoveries: () => unlocked,
    mergeServerDiscoveries(ids:unknown){
      let changed=false;
      for(const id of safeUnlocks(ids))if(!unlocked.has(id)){unlocked.add(id);changed=true;}
      if(changed){save();renderStops();}
    },
    isOpen: () => !card.hidden || journey !== null,
    update(dt: number) {
      for(const bay of shelters){
        const visible=Math.hypot(player.position.x-bay.x,player.position.z-bay.z)<(bay.visible?108:98);
        if(visible===bay.visible)continue;
        bay.visible=visible;
        for(const part of bay.parts)part.setEnabled(visible);
      }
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
        for (const id of unlockedNow) onDiscover?.(id);
        if (!journey) {
          const stop = STOPS.find(s => s.id === unlockedNow[0]);
          if (stop) setMessage('🚏 Station unlocked: ' + stop.name);
        }
      }
    }
  };
}

