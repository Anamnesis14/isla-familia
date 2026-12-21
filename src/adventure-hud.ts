import { STOPS, STORAGE_KEY, safeUnlocks, VILLAGE_CENTERS } from './travel-routes';
import { gateFrame, onGateApproach } from './expansion-layout';
import './adventure-hud.css';

/**
 * Screenshot-inspired landscape HUD using original Isla Familia art.
 * All shortcuts delegate to existing gameplay controls rather than creating
 * parallel map, housing, interaction or movement systems.
 */
export function createAdventureHud(toggleCameraMode:()=>boolean,activity:()=>import('./expedition').Activity|null): { update(x:number,z:number):void } {
  const root=document.createElement('div');
  root.className='isla-adventure-hud';
  root.innerHTML=`
    <div class="isla-profile-badge" aria-label="Isla Familia explorer profile">
      <span class="isla-profile-portrait" aria-hidden="true"><span class="isla-portrait-face"><i class="isla-portrait-fringe"></i><i class="isla-portrait-eyes"></i></span></span>
      <span class="isla-profile-copy"><strong>ISLA FAMILIA</strong><small>Family Day Explorer</small><span class="isla-explore-track"><i class="isla-explore-fill"></i></span><small class="isla-explore-count">1 / 7 villages</small></span>
    </div>
    <div class="isla-discovery-strip" aria-label="Exploration progress">
      <span class="isla-discovery-emblem" aria-hidden="true">✦</span>
      <strong class="isla-discovery-total">1 / 7</strong>
      <span>VILLAGES FOUND</span>
    </div>
    <div class="isla-location-ribbon" aria-live="off">
      <span class="isla-ribbon-compass" aria-hidden="true">✧</span>
      <span><strong class="isla-location-name">Bayanihan Village</strong><small class="isla-location-distance">Home · 0 m from center</small></span>
    </div>
    <div class="isla-hud-actions" aria-label="Explorer actions">
      <button type="button" class="isla-hud-action-map" aria-label="Open world map" title="World map">
        <span aria-hidden="true">◇</span><small>Map</small>
      </button>
      <button type="button" class="isla-hud-action-look" aria-label="Switch between follow and open-world camera">
        <span aria-hidden="true">◎</span><small>World</small>
      </button>
      <button type="button" class="isla-hud-interact" disabled aria-label="Interact with nearby activity">
        <span aria-hidden="true">✦</span><small>Explore</small>
      </button>
    </div>
    <nav class="isla-hud-menu" aria-label="Quick game menu">
      <button type="button" data-shortcut="map" aria-label="Open village map"><span aria-hidden="true">◈</span><small>Map</small></button>
      <button type="button" data-shortcut="plots" aria-label="Open home plot directory"><span aria-hidden="true">⌂</span><small>Homes</small></button>
      <button type="button" data-shortcut="help" aria-label="Open game help"><span aria-hidden="true">?</span><small>Help</small></button>
      <button type="button" data-shortcut="settings" aria-label="Open game settings"><span aria-hidden="true">⚙</span><small>More</small></button>
    </nav>
    <section class="isla-hud-help" role="dialog" aria-modal="true" aria-label="Isla Familia controls" hidden>
      <div><button type="button" class="isla-hud-help-close" aria-label="Close controls">×</button>
        <strong>Explore Isla Familia</strong>
        <p>Use the inner joystick ring to walk and the outer ring to run. Swipe the scenery to look around. Tap Interact when nearby activities appear.</p>
        <p>Walk down the beach to swim. Call a banca at the end of either Fishing pier. Swim northeast of the piers and tap Dive to see the wreck. Use Map to travel to discovered stops.</p>
      </div>
    </section>`;
  document.body.appendChild(root);
  const select=(query:string)=>root.querySelector<HTMLElement>(query)!;
  const interact=select('.isla-hud-interact') as HTMLButtonElement;
  const focus=select('.isla-hud-action-look') as HTMLButtonElement;
  const title=select('.isla-location-name');
  const gates=VILLAGE_CENTERS.map(gateFrame);
  const profileTitle=select('.isla-profile-copy strong');
  const progressFill=select('.isla-explore-fill');
  const progressCount=select('.isla-explore-count');
  const discoveryTotal=select('.isla-discovery-total');
  const distanceLabel=select('.isla-location-distance');
  const help=select('.isla-hud-help');
  const helpClose=select('.isla-hud-help-close') as HTMLButtonElement;
  const actionSelectors=[
    '.guide-talk','.garden-action','.basilica-pray',
    '.basilica-light-candle','.jeepney-board-nearby'
  ];
  const usable=(node:HTMLElement|null):node is HTMLButtonElement =>
    !!node && node instanceof HTMLButtonElement && !node.hidden &&
    !node.disabled && getComputedStyle(node).display!=='none' &&
    !node.closest('[hidden]');
  let target:HTMLButtonElement|null=null;
  const closeHelp=()=>{help.hidden=true;};
  helpClose.addEventListener('click',closeHelp);
  help.addEventListener('click',event=>{if(event.target===help)closeHelp();});
  root.querySelectorAll<HTMLButtonElement>('[data-shortcut]').forEach(button=>{
    button.addEventListener('click',()=>{
      const action=button.dataset.shortcut;
      if(action==='help'){help.hidden=false;helpClose.focus();return;}
      const lookup:Record<string,string>={
        map:'.jeepney-mini',plots:'.residential-open',settings:'.settings-toggle'
      };
      const selector=lookup[action||''];
      if(!selector)return;
      const el=document.querySelector<HTMLButtonElement>(selector);
      if(el&&!el.disabled)el.click();
    });
  });
  root.querySelector<HTMLButtonElement>('.isla-hud-action-map')!
    .addEventListener('click',()=>root.querySelector<HTMLButtonElement>('[data-shortcut="map"]')?.click());
  interact.addEventListener('click',()=>{
    const action=activity();
    if(action)action.perform();else if(usable(target))target.click();
    lastUpdate=-Infinity;
  });
  focus.addEventListener('click',()=>{
    const openWorld=toggleCameraMode();
    const label=focus.querySelector('small');
    if(label)label.textContent=openWorld?'World':'Follow';
    focus.setAttribute('aria-pressed',String(openWorld));
    focus.setAttribute('title',openWorld?'Open-world camera; tap for Follow':'Follow camera; tap for Open World');
  });
  let lastUpdate=-Infinity;
  let lastProgress=-Infinity;
  return { update(x,z){
    const now=performance.now();
    if(now-lastUpdate<180)return;
    lastUpdate=now;
    if(now-lastProgress>1200){
      lastProgress=now;
      let visited=safeUnlocks(null);
      try{visited=safeUnlocks(JSON.parse(localStorage.getItem(STORAGE_KEY)||'null'));}catch{}
      progressFill.style.width=(visited.size/STOPS.length*100)+'%';
      progressCount.textContent=visited.size+' / '+STOPS.length+' villages';
      discoveryTotal.textContent=visited.size+' / '+STOPS.length;
    }
    let nearest=VILLAGE_CENTERS[0],best=Infinity;
    for(const center of VILLAGE_CENTERS){
      const d=Math.hypot(x-center.x,z-center.z);
      if(d<best){best=d;nearest=center;}
    }
    const village=STOPS.find(stop=>stop.id===nearest.id);
    // The south headland is more than 90 m from the center but still belongs
    // to Bayanihan. Give the church a single label out of the altar sight line.
    const basilica=Math.abs(x)<19&&z< -50&&z>=-108;
    root.classList.toggle('at-basilica',basilica);
    // Each arch already names the village. Keep the time in the profile
    // until the player walks underneath, without covering the sign.
    const approaching=gates.some(gate=>onGateApproach(gate,x,z));
    if(approaching!==root.classList.contains('at-gate')){
      const clock=root.querySelector('.isla-clock');
      if(clock)(approaching?profileTitle:title).after(clock);
      root.classList.toggle('at-gate',approaching);
    }
    title.textContent=basilica?'Bayanihan Basilica':best<90 ? (village?.name||'Bayanihan Village') : 'Island Crossing';
    distanceLabel.textContent=basilica?'Little Vatican':best<90
      ? (nearest.id==='bayanihan'?'Home village':'Explore the village')
      : 'Near '+(village?.name||'Bayanihan Village');
    target=null;
    for(const query of actionSelectors){
      const candidate=document.querySelector<HTMLElement>(query);
      if(usable(candidate)){target=candidate;break;}
    }
    const action=activity();
    if(action){
      interact.disabled=false;
      interact.dataset.caption=action.caption;
      interact.setAttribute('aria-label',action.title+' '+action.caption);
      interact.querySelector('small')!.textContent=action.title;
      return;
    }
    delete interact.dataset.caption;
    interact.disabled=!target;
    interact.setAttribute('aria-label',target ? 'Use nearby activity' : 'No nearby interaction');
    if(target){
      const caption=interact.querySelector('small');
      if(caption)caption.textContent=target.classList.contains('basilica-pray')?'Pray':
        target.classList.contains('basilica-light-candle')?'Candle':
        target.classList.contains('garden-action')?'Garden':
        target.classList.contains('guide-talk')?'Talk':'Jeepney';
    } else {
      const caption=interact.querySelector('small');
      if(caption)caption.textContent='Explore';
    }
  }};
}
