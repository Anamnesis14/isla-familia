import { portraits } from './pet-portraits';
import { STOPS, VILLAGE_CENTERS, type StopId } from './travel-routes';
import { docks, dojo, midway, targets, gateFrame, marketFront, onGateApproach, distance, type Point } from './expansion-layout';
import { GUIDE } from './bayanihan-guide-state';
import { MARKET_PRODUCTS, type createMarketVendors } from './market-vendors';
import { bearing, meals, type Meal, type practiceHealth } from './explorer-state';
import { icon } from './hud-art';
import { titleForLevel, xpForNextPlayerLevel } from './player-levels';
import { topScores, rankFor } from './leaderboard';
import { rewardForDay, nextStreak } from './daily-rewards';
import { weatherForDay, affectsFishing } from './weather-cycle';
import { addFriend, removeFriend, MAX_FRIENDS, type Friend } from './friends';
import { foundInGroup, groupProgress, type Entry } from './collections';
import { unreadCount, type Mail } from './mail-inbox';
import { canGift, sendGift, DAILY_GIFT_LIMIT, MIN_GIFT, giftsToday, type Gift } from './gifts';
import { cleanText, makeReport, setStatus, openCount, type Report } from './feedback';
import { canVisit, addGuest, removeGuest, type VisitRule } from './house-visitors';
import { takePhoto, hasPhoto, photoCount, type Snapshot } from './photo-spots';
import { ALL_PETS, PET_WINS_KEY, type PetDef } from './pet-catalog';
import { MAX_PET_LEVEL, LEVEL_GAIN } from './pet-progress';
import './adventure-hud.css';

type Services = {
  skills:ReturnType<typeof import('./field-skills').fieldSkills>;
  train:(wide:boolean)=>void;
  market:ReturnType<typeof createMarketVendors>|null;
  health:ReturnType<typeof practiceHealth>;
  discoveries:()=>ReadonlySet<StopId>;
  guideDone:()=>boolean;
  alpha:()=>number;
  reset:()=>void;
  playerName?:()=>string;
  currentCharacter?:()=>string;
  look?:()=>unknown;
  position?:()=>{x:number;z:number};
  action?:(name:string)=>void;
  parols?:Destination[];
  economy?:any;
  multiplayer?:any;
};
type Destination = Point & {name:string; done:()=>boolean};
const guideName='Meet Aling Nena';
export function createAdventureHud(toggleCameraMode:()=>boolean,activity:()=>import('./expedition').Activity|null,services:Services) {
  const {market,health,guideDone,discoveries}=services;
  const economy=services.economy;
  let pendingTrade:any=null;
  let activeTrade:any=null;
  const wallet=()=> (economy ? economy.wallet() : (market?.wallet ?? {coins:0,items:{}}));
  const inventoryItems=()=> (economy ? economy.inventory() : (market?.wallet?.items ?? {}));
  const root=document.createElement('div');
  root.className='isla-adventure-hud';
  root.innerHTML=`
    <div class="isla-status">
      <button type="button" class="isla-profile-badge" data-shortcut="profile" aria-label="Explorer profile">
        <span class="isla-portrait-face">${icon('player')}<b></b></span>
        <span class="isla-profile-copy">
          <span class="isla-nameplate"><strong></strong><small>Explorer</small></span>
          <span class="isla-health">${icon('heart')}<span><i></i></span><b></b></span>
          <span class="isla-explore-track"><span><i class="isla-explore-fill"></i></span><b></b></span>
        </span>
      </button>
      <button type="button" class="isla-wallet" data-shortcut="bag">${icon('coin')}<span></span>${icon('bag')}<span></span></button>
    </div>
    <button type="button" class="isla-location-ribbon" data-shortcut="routes">
      <span class="isla-ribbon-compass">${icon('compass')}</span>
      <span class="isla-destination"><span><strong class="isla-location-name"></strong></span>
      <span><small class="isla-location-distance"></small><b></b></span></span>
    </button>
    <button class="isla-camera isla-hud-action-look" aria-label="World camera, switch to Follow" aria-pressed="true">${icon('look')}</button>
    <button class="isla-camera" aria-label="Hide controls for a screenshot" title="Creator">${icon('camera')}</button>
    <nav class="isla-links" aria-label="Village shortcuts">
      <button data-shortcut="routes">${icon('routes')}<span>Routes</span></button>
      <button data-shortcut="catcher">${icon('catch')}Catcher</button>
      <button data-shortcut="grinder">${icon('slash')}Grinder</button>
      <button data-shortcut="market">${icon('market')}Market</button>
    </nav>
    <div class="isla-hud-actions">
      <button data-shortcut="catch">${icon('catch')}Catch</button>
      <button data-shortcut="menu">${icon('settings')}Menu</button>
      <button data-shortcut="recall">${icon('recall')}<span>Recall</span></button>
      <button data-shortcut="emote">${icon('use')}Emote</button>
      <button data-shortcut="activities">${icon('use')}Actions</button>
      <button type="button" class="isla-hud-interact" disabled aria-label="Interact with nearby activity">${icon('use')}<small>Use</small></button>
    </div>
    <nav class="isla-hud-menu" aria-label="Quick game menu">
      <button data-shortcut="slash">${icon('slash')}<small>Slash</small></button>
      <button data-shortcut="cleave">${icon('cleave')}<small>Cleave</small></button>
      <button data-shortcut="guard">${icon('guard')}<small>Guard</small></button>
      <button data-shortcut="dash">${icon('dash')}<small>Dash</small></button>
      <button data-shortcut="eat">${icon('eat')}<small>Eat</small></button>
      <button data-shortcut="pet">${icon('pet')}<small>Amikin</small></button>
      <button data-shortcut="bag">${icon('bag')}<small>Bag</small></button>
      <button class="isla-hud-action-map" data-shortcut="map" aria-label="Open world map">${icon('map')}<small>Map</small></button>

    </nav>
    <dialog class="isla-journal" aria-labelledby="isla-journal-title">
      <header><span class="isla-journal-icon"></span><strong id="isla-journal-title"></strong><button aria-label="Close panel">${icon('close')}</button></header>
      <section></section>
    </dialog>`;
  document.body.appendChild(root);
  const select=<T extends HTMLElement=HTMLElement>(query:string)=>root.querySelector<T>(query)!;
  const dialog=select<HTMLDialogElement>('dialog');
  const content=select('dialog section');
  const close=select<HTMLButtonElement>('dialog header button');
  close.onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>services.reset());
  const gates=VILLAGE_CENTERS.map(gateFrame);
  const cameraButton=select<HTMLButtonElement>('.isla-camera:not(.isla-hud-action-look)');
  // Babylon can suppress synthetic clicks on the canvas, especially on iOS.
  // Recognize a tap before camera input consumes it. Drags still orbit the view.
  let origin:PointerEvent|undefined;
  function startTap(e:PointerEvent){origin=e.isPrimary?e:undefined;}
  function finishTap(e:PointerEvent){
    if(origin?.pointerId===e.pointerId && Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)<10)restore();
    origin=undefined;
  }
  function cleanView(active:boolean) {
    services.reset();
    document.documentElement.classList.toggle('isla-clean-view',active);
    if(active){
      window.addEventListener('pointerdown',startTap,true);
      window.addEventListener('pointerup',finishTap,true);
      window.addEventListener('keydown',restore);
      document.addEventListener('visibilitychange',restore);
    }else{
      window.removeEventListener('pointerdown',startTap,true);
      window.removeEventListener('pointerup',finishTap,true);
      origin=undefined;
      window.removeEventListener('keydown',restore);
      document.removeEventListener('visibilitychange',restore);
    }
  }
  function restore(){cleanView(false);}
  cameraButton.onclick=()=>cleanView(true);
  const avatar=document.querySelector<HTMLSelectElement>('#avatar-choice');
  const name=select('.isla-profile-copy strong');
  const title=select('.isla-location-name');
  const hp=select('.isla-health b'),hpFill=select('.isla-health i');
  const progress=select('.isla-explore-track b'),progressFill=select('.isla-explore-fill');
  const coins=select('.isla-wallet span'),items=select('.isla-wallet span:last-of-type');
  const needle=select('.isla-ribbon-compass svg'),destination=select('.isla-location-distance');
  const metres=select('.isla-destination b');
  const levelLabel=select('.isla-portrait-face b');
  const badge=select('.isla-portrait-face');
  function setPortrait(src:string|null){
    badge.querySelector('img')?.remove();
    if(src){
      const img=new Image();
      img.alt='';img.src=src;badge.prepend(img);
    }
  }
  const compact=matchMedia('(max-width:760px)');
  const player={x:0,z:0};
  const objectives:Destination[]=[
    {...GUIDE,name:guideName,done:guideDone},
    ...STOPS.slice(1).map(s=>({...s,name:s.name+' stop',done:()=>discoveries().has(s.id)}))
  ];
  let pinned:Destination|undefined;
  function track(point?:Destination) { pinned=point; dialog.close(); lastUpdate=-Infinity; }
  const put=(node:HTMLElement,value:string)=>{if(node.textContent!==value)node.textContent=value;};
  const text=(copy:string)=>{
    const p=document.createElement('p');p.textContent=copy;content.append(p);
  };
  function row(label:string,detail:string,action?:()=>void) {
    const el=document.createElement(action?'button':'div');
    el.className='isla-entry';
    el.textContent=label;
    const right=document.createElement('b');right.textContent=detail;el.append(right);
    if(action)el.onclick=action;
    content.append(el);
  }
  const inventory=()=>Object.entries(inventoryItems()??{}).filter(([,n])=>(n as number)>0);
  const {skills}=services;
  let confirmPet:string|null=null;
  const petWins=()=>{try{return Number(localStorage.getItem(PET_WINS_KEY))||0;}catch{return 0;}};
  const studio=portraits();
  let mystic=true;
  let motionFilter:'all'|'walk'|'fly'='all';
  let browsing=false;
  let preview:PetDef|null=null;
  let shelfScroll=0;
  dialog.addEventListener('close',()=>{
    studio.dispose();browsing=false;preview=null;confirmPet=null;shelfScroll=0;
  });
  function portrait(pet:PetDef,large=false){
    const art=document.createElement('div');
    art.className='guardian-art';
    art.style.setProperty('--coat',pet.color);
    art.style.setProperty('--trim',pet.accent);
    art.dataset.initial=pet.name[0];
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=large?256:144;
    canvas.setAttribute('aria-hidden','true');
    art.append(canvas);
    return {art,canvas,pet};
  }
  function gallery(){
    const tabs=document.createElement('div');tabs.className='guardian-tabs';
    for(const group of [true,false]){
      const tab=document.createElement('button');
      tab.textContent=group?'Mystical animals':'Classic Amikin';
      tab.setAttribute('aria-pressed',String(mystic===group));
      tab.onclick=()=>{mystic=group;shelfScroll=0;show('pet');};
      tabs.append(tab);
    }
    for(const mode of ['all','walk','fly'] as const){
      const tab=document.createElement('button');
      tab.textContent=mode==='all'?'All':mode==='fly'?'Flying':'Walking';
      tab.setAttribute('aria-pressed',String(motionFilter===mode));
      tab.onclick=()=>{motionFilter=mode;shelfScroll=0;show('pet');};
      tabs.append(tab);
    }
    if(skills.pet){
      const back=document.createElement('button');
      back.textContent='‹ '+skills.pet.name;
      back.onclick=()=>{browsing=false;show('pet');};
      tabs.prepend(back);
    }
    const grid=document.createElement('div');grid.className='guardian-grid';
    const pictures=[];
    for(const pet of ALL_PETS){
      if(Boolean(pet.species)!==mystic || (motionFilter!=='all' && motionFilter!==pet.movement))continue;
      const button=document.createElement('button');
      const picture=portrait(pet);pictures.push(picture);
      button.dataset.guardian=pet.id;
      button.style.setProperty('--coat',pet.color);
      button.style.setProperty('--trim',pet.accent);
      button.setAttribute('aria-label',pet.name+' · '+(pet.movement==='fly'?'Flies':'Walks')+' · '+pet.kind);
      const label=document.createElement('small');
      label.textContent=pet.movement==='fly'?'Flies':'Walks';
      const name=document.createElement('strong');name.textContent=pet.name;
      button.append(picture.art,label,name);
      if(skills.pet?.id===pet.id)button.setAttribute('aria-current','true');
      button.onclick=()=>{shelfScroll=dialog.scrollTop;preview=pet;show('pet');};
      grid.append(button);
    }
    content.append(tabs,grid);
    studio.draw(pictures);
  }
  function petCard(pet:PetDef){
    const view=document.createElement('div');view.className='guardian-detail';
    const stage=document.createElement('div');stage.className='guardian-stage';
    const back=document.createElement('button');back.textContent='‹ All companions';
    back.onclick=()=>{preview=null;confirmPet=null;show('pet');};
    const picture=portrait(pet,true);
    stage.append(back,picture.art);
    view.append(stage);
    studio.draw([picture],true);
    const card=document.createElement('div');card.className='isla-pet-card';
    const title=document.createElement('div');title.className='isla-pet-title';
    const strong=document.createElement('strong');strong.textContent=pet.name+' · '+pet.kind;
    const element=document.createElement('span');element.textContent=pet.element;
    title.append(strong,element);
    card.append(title);
    const add=(label:string,value:string)=>{
      const line=document.createElement('p');line.className='isla-pet-line';
      const b=document.createElement('b');b.textContent=label+' ';
      line.append(b,document.createTextNode(value));card.append(line);
    };
    add(pet.movement==='fly'?'Flies beside you.':'Walks beside you.',pet.trait);
    add('Ability:',pet.ability.name+' — '+pet.ability.detail);
    add('Strength:',pet.strength.text);
    add('Weakness:',pet.weakness.text);
    add('Stats:','HP '+pet.stats.hp+' · Attack '+pet.stats.attack+' · Defense '+pet.stats.defense+' · Speed '+pet.stats.speed);
    if(skills.pet?.id===pet.id){
      const note=document.createElement('p');
      note.textContent='Your companion';
      note.className='isla-pet-warn';card.append(note);
    }else if(confirmPet===pet.id){
      const warn=document.createElement('p');warn.className='isla-pet-warn';
      warn.textContent='One pet travels with you at a time. Each keeps its own level.';
      card.insertBefore(warn,title.nextSibling);
      const buttons=document.createElement('div');buttons.className='isla-pet-buttons';
      const yes=document.createElement('button');yes.type='button';yes.className='isla-entry';yes.textContent='Confirm '+pet.name;
      yes.onclick=()=>{
        if(!skills.choose(pet.id))return;
        browsing=false;
        preview=null;confirmPet=null;shelfScroll=0;
        lastUpdate=-Infinity;show('pet');
      };
      const no=document.createElement('button');no.type='button';no.className='isla-entry';no.textContent='Cancel';
      no.onclick=()=>{confirmPet=null;show('pet');};
      buttons.append(yes,no);warn.after(buttons);
    }else{
      const pick=document.createElement('button');pick.type='button';pick.className='isla-entry';pick.textContent='Choose '+pet.name;
      pick.onclick=()=>{confirmPet=pet.id;show('pet');};
      stage.append(pick);
    }
    view.append(card);content.append(view);
  }
  function show(page:string) {
    const glyphs:Record<string,Parameters<typeof icon>[0]>={activities:'use',emote:'use',routes:'routes',bag:'bag',eat:'eat',market:'market',profile:'player',help:'help'};
    select('.isla-journal-icon').innerHTML=icon(glyphs[page]??(page==='pet'?'pet':'settings'));
    const portraitPhoto=badge.querySelector('img');
    if(page==='profile'&&portraitPhoto)select('.isla-journal-icon').replaceChildren(portraitPhoto.cloneNode());
    services.reset();
    const headings:Record<string,string>={activities:'Nearby activities',emote:'Actions and emotes',routes:'Exploration quests',bag:'My bag',eat:'Food & recovery',market:'Market directory',profile:'Explorer profile',account:'Account and family sync',trade:'Trade with players',help:'Island guide'};
    select('#isla-journal-title').textContent=headings[page]??(page==='pet'?(preview?'Companion preview':skills.pet&&!browsing?'Amikin · '+skills.pet.name:'Choose a companion'):'Menu');
    studio.stop();
    if(page!=='pet'){motionFilter='all';browsing=false;preview=null;confirmPet=null;studio.dispose();}
    dialog.classList.toggle('guardian-picker',page==='pet');
    content.replaceChildren();
    if(page==='menu'){
      for(const [label,id] of [['Homes','plots'],['Trade','trade'],['Account','account'],['Help','help'],['Settings','settings'],['Actions','activities']])
        row(label,'›',()=>{dialog.close();shortcut(id);});
      text('Creator hides the interface for photos. Tap the scenery to restore it.');
      text('Open Amikin to choose or switch companions. Each keeps its own level. Each Amikin has its own ability, strength and weakness. Grinder tracks Arnis targets. Guard reduces practice damage for 3 seconds. Dash moves in your travel direction or straight ahead.');
    }else if(page==='pet'){
      const chosen=skills.pet;
      if(chosen&&!browsing){
        const buddy=portrait(chosen,true);
        buddy.art.classList.add('guardian-buddy');
        const own=document.createElement('div');
        own.className='guardian-detail';
        const stage=document.createElement('div');stage.className='guardian-stage';
        const more=document.createElement('button');more.textContent='View companions';
        more.onclick=()=>{browsing=true;preview=null;shelfScroll=0;show('pet');};
        stage.append(buddy.art,more);
        const info=document.createElement('div');info.className='isla-pet-card';
        studio.draw([buddy],true);
        row(chosen.kind+' · '+chosen.element,skills.following?'Recall':'Summon',()=>{
          if(skills.following)skills.recall();else skills.summon();
          dialog.close();
        });
        const growth=skills.growth;
        if(growth){
          const maxed=growth.level>=MAX_PET_LEVEL;
          text('Level '+growth.level+(maxed?' · Max level':' · XP '+growth.xpIntoLevel+' / '+growth.xpForNext)+' · '+petWins()+' battle wins');
          const bar=document.createElement('progress');
          bar.max=maxed?1:growth.xpForNext;
          bar.value=maxed?1:growth.xpIntoLevel;
          bar.setAttribute('aria-label','Companion level progress');
          content.append(bar);
          const stats=document.createElement('div');stats.className='guardian-stats';
          for(const [label,value] of Object.entries({HP:growth.stats.hp,Attack:growth.stats.attack,Defense:growth.stats.defense,Speed:growth.stats.speed})){
            const stat=document.createElement('div'),number=document.createElement('strong');
            number.textContent=String(value);stat.append(label,number);stats.append(stat);
          }
          content.append(stats);
        }
        text(chosen.ability.name+' — '+chosen.ability.detail);
        const guide=document.createElement('details'),summary=document.createElement('summary');
        summary.textContent='Traits, battles and leveling';
        guide.append(summary);
        for(const copy of [
          chosen.trait,chosen.strength.text,chosen.weakness.text,
          'Base stats · HP '+chosen.stats.hp+' · Attack '+chosen.stats.attack+' · Defense '+chosen.stats.defense+' · Speed '+chosen.stats.speed,
          'Approach a wild animal at the Farm and tap Battle. Each win earns XP.',
          'Each level adds +'+LEVEL_GAIN.hp+' HP, +'+LEVEL_GAIN.attack+' Attack, +'+LEVEL_GAIN.defense+' Defense and +'+LEVEL_GAIN.speed+' Speed. Abilities improve at levels 4, 7 and 10. Cooldowns shorten at level 7.'
        ]){
          const line=document.createElement('p');line.textContent=copy;guide.append(line);
        }
        info.append(...Array.from(content.children),guide);
        own.append(stage,info);content.append(own);
      }else{
        if(preview)petCard(preview);
        else {
          if(!skills.pet)text(mystic?'Choose a companion to see it in motion.':'Tap a classic companion to see its abilities.');
          gallery();
        }
      }
    }else if(page==='profile'){
      row(name.textContent||'Explorer','Level '+discoveries().size);
      row('Villages discovered',discoveries().size+' of '+STOPS.length);
      row('Practice health',health.hp+' / 100 HP');
      text('Each new jeepney stop adds one level. Train at the Arnis targets in Fighting Village. Each strike uses 5 HP, or 2 while guarding or carrying a training shield.');
      row('Character & controls','Settings',()=>{dialog.close();shortcut('settings');});
    }else if(page==='emote'){
      text('Choose an action or emote. Your explorer returns to idle after the pose.');
      const actions:[string,string][]=[['jump','Jump'],['wave','Wave'],['dance','Dance'],['celebrate','Celebrate'],
        ['sit','Sit'],['attack','Attack'],['defend','Defend'],['cast','Cast'],['fish','Fish'],['ride','Ride pose'],
        ['interact','Interact'],['feedPet','Feed pet'],['turn','Turn']];
      for(const [key,label] of actions)row(label,'▶',()=>{services.action?.(key);services.multiplayer?.sendAnim?.(key);dialog.close();});
    }else if(page==='activities'){
      text('Choose an activity to follow the compass. When you arrive, tap its action here.');
      const places:[string,Point,number][]=[
        ['Meet Aling Nena',GUIDE,GUIDE.radius],['Arnis practice',targets[0],3.5],
        ['Visit the dojo',dojo,3.6],['Play can toss',midway,4],
        ['Summon a banca',docks[0].gate,4.3],['Visit the basilica',{x:0,z:-54},3],
      ];
      places.sort((a,b)=>distance(player,a[1])-distance(player,b[1]));
      for(const [label,point,radius] of places)row(label,Math.round(distance(player,point))+' m  ›',
        ()=>track({...point,name:label,done:()=>distance(player,point)<=radius}));
      if(pinned)row('Clear destination','Auto',()=>track());
    }else if(page==='routes'){
      const lights=services.parols;
      if(lights){
        const unlit=lights.filter(d=>!d.done()).sort((a,b)=>distance(player,a)-distance(player,b));
        const next=unlit[0];
        row('Parol Trail',String(lights.length-unlit.length)+' / '+lights.length+' lit');
        if(next){
          text('Light a star in each village to decorate the Bayanihan arch.');
          row(next.name,Math.round(distance(player,next))+' m  ›',()=>track(next));
        }else text('Your seven stars are shining above the Bayanihan arch.');
      }
      text('Tap a destination to follow the compass.');
      objectives.forEach(o=>row(o.name,o.done()?'✓ Done':Math.round(distance(player,o))+' m  ›',o.done()?undefined:()=>track(o)));
      if(pinned)row('Clear current destination','Auto',()=>track());
    }else if(page==='market'){
      text('Select an item to find the closer of its two shops. Enter the shop and talk to the vendor to buy.');
      MARKET_PRODUCTS.forEach((product,i)=>{
        const fronts=[marketFront(i),marketFront(i+10)];
        const front=fronts.sort((a,b)=>distance(player,a)-distance(player,b))[0];
        row(product.item,product.price+' coins · '+Math.round(distance(player,front))+' m  ›',
          ()=>track({...front,name:product.name,done:()=>distance(player,front)<=4.1}));
      });
    }else if(page==='eat'||page==='bag'){
      const food=page==='eat';
      text(food?health.hp+' / 100 HP · Rest on land for 5 seconds to restore 5 HP.':(wallet().coins??0)+' coins · '+(economy?'Purchases are saved to your account.':'Purchases are saved on this device.'));
      const entries=inventory().filter(([item])=>!food||Object.hasOwn(meals,item));
      if(!entries.length)text(food?'Find bibingka or herbal tea at the Market.':'Your bag is empty. Visit Market Village to buy supplies.');
      for(const [item,n] of entries) {
        if(economy && (economy.itemDef(item)?.sellPrice||0)>0){
          row('Sell '+item, (economy.itemDef(item).sellPrice)+' coins', ()=>{ void economy.sell(item,1).then(()=>{lastUpdate=-Infinity;show(page);}); });
        }
        if(Object.hasOwn(meals,item)){
          const meal=item as Meal;
          row(item+' × '+n,health.hp===100?'Full HP':'Use  +'+meals[meal]+' HP',health.hp===100?undefined:()=>{
            if(market&&health.eat(meal,market.consume)){lastUpdate=-Infinity;show(page);}
          });
        }else row(item+' × '+n,item==='Training shield'?'Equipped':'Owned');
      }
      row('Find a shop','Market  ›',()=>show('market'));
    }else if(page==='account'){
      const e=economy;
      const addBoard=()=>{
        const box=document.createElement('div');content.append(box);
        const h=document.createElement('p');h.textContent='Top explorers';box.append(h);
        void e?.leaderboard?.()?.then?.((entries:any[])=>{
          if(!Array.isArray(entries)||entries.length===0)return;
          const meId=e.state?.session?.player?.id||'';
          for(const row of topScores(entries,10)){ const el=document.createElement('div'); el.className='isla-entry'; el.textContent=row.name; const b=document.createElement('b'); b.textContent='Level '+row.at+' · '+row.score+' XP'; el.append(b); box.append(el); }
          const myRank=rankFor(entries,meId);
          if(myRank>0){ const p=document.createElement('p'); p.textContent='Your rank: #'+myRank+' of '+entries.length+'.'; box.append(p); }
        });
      };
      const addFriends=()=>{
        const box=document.createElement('div');content.append(box);
        const head=document.createElement('p');head.textContent='Friends';box.append(head);
        const form=document.createElement('div');form.style.cssText='display:flex;gap:8px;margin:6px 0';
        const input=document.createElement('input');input.placeholder='Player name';input.style.cssText='flex:1;padding:9px;border-radius:10px;border:1px solid #ffffff44;background:#ffffff14;color:white';
        const addBtn=document.createElement('button');addBtn.className='isla-entry';addBtn.textContent='Add friend';
        const status=document.createElement('p');status.style.cssText='min-height:18px;color:#ffe099';
        const listEl=document.createElement('div');
        let list:Friend[]=[];
        const render=()=>{
          listEl.textContent='';
          if(!list.length){ const p=document.createElement('p'); p.textContent='No friends yet.'; listEl.append(p); return; }
          for(const f of list){ const el=document.createElement('button'); el.className='isla-entry'; el.textContent=f.name; const b=document.createElement('b'); b.textContent='Remove'; el.append(b); el.onclick=()=>{ void e.setFriend(f.name,false).then((ok:boolean)=>{ if(!ok){status.textContent='Could not remove friend.';return;} list=removeFriend(list,f.id); render(); }); }; listEl.append(el); }
        };
        const load=()=>{ void e.friends?.()?.then?.((rows:any[])=>{ if(!Array.isArray(rows))return; let next:Friend[]=[]; for(const r of rows) next=addFriend(next,{id:r.id,name:r.name,lastSeenDay:-1}); list=next; render(); }); };
        addBtn.onclick=()=>{ const name=input.value.trim(); if(!name){ status.textContent='Type a player name.'; return; } if(list.length>=MAX_FRIENDS){ status.textContent='Friend list is full ('+MAX_FRIENDS+').'; return; } void e.setFriend(name,true).then((ok:boolean)=>{ status.textContent=ok?'Friend added.':'Could not add friend. Check the name.'; if(ok){ input.value=''; load(); } }); };
        form.append(input,addBtn); box.append(head,form,status,listEl); render(); load();
      };
      if(!e||!e.isSignedIn()){
        text('Sign in or create an account to save progress on any device.');
        const form=document.createElement('div');
        form.style.cssText='display:grid;gap:8px;margin:8px 0';
        const nameInput=document.createElement('input');nameInput.placeholder='Explorer name';nameInput.style.cssText='padding:9px;border-radius:10px;border:1px solid #ffffff44;background:#ffffff14;color:white';
        const passInput=document.createElement('input');passInput.type='password';passInput.placeholder='Password (6+ characters)';passInput.style.cssText=nameInput.style.cssText;
        const status=document.createElement('p');status.style.cssText='min-height:18px;color:#ffe099';
        const regBtn=document.createElement('button');regBtn.className='isla-entry';regBtn.textContent='Create account';
        const loginBtn=document.createElement('button');loginBtn.className='isla-entry';loginBtn.textContent='Sign in';
        regBtn.onclick=async()=>{
          status.textContent='Creating account...';
          try{ await e.register(nameInput.value,passInput.value,services.currentCharacter?.()??'skater',services.look?.()??null); status.textContent='Account created.'; show('account'); }
          catch(err){ status.textContent=err instanceof Error?err.message:'Failed.'; }
        };
        loginBtn.onclick=async()=>{
          status.textContent='Signing in...';
          try{ await e.login(nameInput.value,passInput.value); status.textContent='Signed in.'; show('account'); }
          catch(err){ status.textContent=err instanceof Error?err.message:'Failed.'; }
        };
        form.append(nameInput,passInput,regBtn,loginBtn,status);
        content.append(form);
        const restoreWrap=document.createElement('div');restoreWrap.style.cssText='display:grid;gap:8px;margin:8px 0';
        const codeInput=document.createElement('input');codeInput.placeholder='Save code';codeInput.style.cssText='padding:9px;border-radius:10px;border:1px solid #ffffff44;background:#ffffff14;color:white';
        const restoreBtn=document.createElement('button');restoreBtn.className='isla-entry';restoreBtn.textContent='Restore from save code';
        const restoreStatus=document.createElement('p');restoreStatus.style.cssText='min-height:18px;color:#ffe099;word-break:break-all';
        restoreBtn.onclick=async()=>{
          restoreStatus.textContent='Restoring...';
          try{ const ok=await e.restoreGuest(codeInput.value); if(ok){ restoreStatus.textContent='Profile restored.'; show('account'); } else restoreStatus.textContent='Restore failed.'; }
          catch(err){ restoreStatus.textContent=err instanceof Error?err.message:'Failed.'; }
        };
        restoreWrap.append(codeInput,restoreBtn,restoreStatus);
        content.append(restoreWrap);
      }else{
        const p=e.state.session.player;
        if(e.state.session.player.guest){
          const gToday=Math.floor(Date.now()/86400000);
          const gWeather=weatherForDay(gToday);
          row('Weather',gWeather[0].toUpperCase()+gWeather.slice(1)+(affectsFishing(gWeather)===1?'':' · fishing ×'+affectsFishing(gWeather)));
          row('Playing as',p.name);
          row('Coins',(e.wallet().coins??0)+' coins');
          row('Pearls',(e.wallet().currencies?.pearls??0)+' pearls');
          row('Items',Object.keys(e.inventory()||{}).length+' kinds');
          row('Save now','Sync',async()=>{ const pos=services.position?.()??{x:player.x,z:player.z}; await e.sync({character:services.currentCharacter?.()||p.character,look:services.look?.()||p.look,x:pos.x,z:pos.z}); text('Saved.'); });
          const codeStatus=document.createElement('p');codeStatus.style.cssText='min-height:18px;color:#ffe099;word-break:break-all';
          row('Create save code','Code',async()=>{ codeStatus.textContent='Creating save code...'; const code=await e.createGuestCode(); codeStatus.textContent=code?('Save code: '+code+'  (one-time use)'):'Could not create a save code.'; });
          content.append(codeStatus);
          text('Use this save code on another device to restore your guest profile.');
          text('No sign-in needed. Your home, coins and items stay on this device.');
          addBoard();
          return;
        }
        row('Signed in as',p.name);
        const lv=Math.max(1,Math.floor(p.level||1));
        const xpInfo=xpForNextPlayerLevel(p.xp||0);
        row('Level',String(lv));
        row('Title',titleForLevel(lv));
        row('XP',xpInfo.next>0 ? xpInfo.into+' / '+xpInfo.next+' to next level' : 'Max level');
        const today=Math.floor(Date.now()/86400000);
        const nextDay=nextStreak(p.dailyStreak||0,Number.isFinite(p.lastDailyDay)?Number(p.lastDailyDay):-1,today);
        row('Daily streak',String(p.dailyStreak||0)+' day'+(p.dailyStreak===1?'':'s')+' · next reward '+rewardForDay(nextDay)+' coins');
        const wToday=today;
        const weather=weatherForDay(wToday);
        row('Weather',weather[0].toUpperCase()+weather.slice(1)+(affectsFishing(weather)===1?'':' · fishing ×'+affectsFishing(weather)));
        row('Coins',(e.wallet().coins??0)+' coins');
        row('Pearls',(e.wallet().currencies?.pearls??0)+' pearls');
        row('Items',Object.keys(e.inventory()||{}).length+' kinds');
        row('Restore from server','Sync',async()=>{ await e.restore(); show('account'); });
        row('Save now','Sync',async()=>{ const pos=services.position?.()??{x:player.x,z:player.z}; await e.sync({character:services.currentCharacter?.()||p.character,look:services.look?.()||p.look,health:p.health,energy:p.energy,companions:p.companions,rides:p.rides,quests:p.quests,achievements:p.achievements,discovered:p.discovered,preferences:p.preferences,x:pos.x,z:pos.z}); status2.textContent='Saved.'; });
        const status2=document.createElement('p');status2.style.cssText='min-height:18px;color:#ffe099';content.append(status2);
        row('Claim daily reward','Coins',async()=>{ const r=await e.claimDaily(); status2.textContent=r.ok?('Daily reward: +'+r.coins+' coins. Streak '+r.streak+' day'+(r.streak===1?'':'s')+'.'):(r.error||'Daily reward not ready.'); });
        const extra=document.createElement('div');content.append(extra);
        const fillExtra=(data:any)=>{
          extra.textContent='';
          if(!data)return;
          const add=(label:string,detail:string,action?:()=>void)=>{ const el=document.createElement(action?'button':'div'); el.className='isla-entry'; el.textContent=label; const right=document.createElement('b'); right.textContent=detail; el.append(right); if(action)el.onclick=action; extra.append(el); };
          const head=(copy:string)=>{ const h=document.createElement('p'); h.textContent=copy; extra.append(h); };
          if(data.titles?.length){
            head('Titles you earned');
            for(const t of data.titles){
              const current=data.progression?.title===t.label||data.progression?.titleId===t.id;
              add(t.label,current?'Current':'Use',current?undefined:()=>{ void e.setTitle(t.id).then((r:any)=>{ status2.textContent=r.ok?('Title set to '+r.title+'.'):(r.error||'Title not set.'); lastUpdate=-Infinity; show('account'); }); });
            }
          }
          if(data.quests?.length){
            head('Daily quests (reset each day)');
            for(const q of data.quests){
              const canClaim=q.complete&&!q.claimed;
              add(q.name,q.progress+' / '+q.target+(q.claimed?' · Claimed':q.complete?' · Claim +'+q.rewardCoins+' coins':''),canClaim?()=>{ void e.claimQuest(q.id).then((r:any)=>{ status2.textContent=r.ok?('Quest reward: +'+r.coins+' coins.'):(r.error||'Quest reward not ready.'); lastUpdate=-Infinity; show('account'); }); }:undefined);
            }
          }
          if(data.achievements?.length){
            head('Achievements');
            for(const a of data.achievements) add(a.name,(a.unlocked?'✓ ':'')+a.description);
          }
          const slots=e.slots?e.slots():[];
          head('Device save slots (up to 3)');
          for(const s of slots) add(s.name,'Restore',()=>{ if(e.restoreSlot(s.id)) status2.textContent='Slot restored.'; });
          add('Save to slot',slots.length>=3?'Full':'Slot '+(slots.length+1),slots.length>=3?undefined:()=>{ const slot=e.saveSlot('Slot '+(slots.length+1)); status2.textContent=slot?('Saved to '+slot.name+'.'):'Save failed.'; lastUpdate=-Infinity; show('account'); });
        };
        void e.progressionInfo?.()?.then(fillExtra);
        row('Sign out','End session',()=>{ e.logout(); show('account'); });
        const collectionEntries: Entry[] = [];
        row('Collections', groupProgress(collectionEntries, [], 'all') + '% complete · ' + foundInGroup(collectionEntries, [], 'all') + ' found');
        const mailBox: Mail[] = [];
        row('Mail', unreadCount(mailBox) + ' unread');
        const sentGifts: Gift[] = [];
        row('Gifts today', giftsToday(sentGifts, p.name, today) + ' coins · limit ' + DAILY_GIFT_LIMIT);
        row('Send gift', 'Coins', () => {
          if (!canGift(sentGifts, p.name, today, MIN_GIFT)) { status2.textContent = 'Gift limit reached or invalid amount.'; return; }
          const next = sendGift(sentGifts, { from: p.name, to: 'friend', coins: MIN_GIFT, day: today });
          status2.textContent = next.length > sentGifts.length ? 'Gift sent.' : 'Could not send gift.';
        });
        const feedbackReports: Report[] = [];
        row('Feedback', openCount(feedbackReports) + ' open reports');
        row('Send feedback', 'Report', () => {
          const report = makeReport('feedback-1', cleanText('Thanks for playing', 400), today);
          if (report) { const next = setStatus(feedbackReports, report.id, 'read'); status2.textContent = 'Feedback ' + report.status + ' · ' + next.length + ' reports.'; }
          else status2.textContent = 'Feedback text is empty.';
        });
        const visitRule: VisitRule = { owner: p.name, allow: true, guests: [] };
        row('House visitors', (canVisit(visitRule, 'guest') ? 'Open' : 'Closed') + ' · ' + addGuest(visitRule, 'guest').guests.length + ' guests');
        row('Block guest', 'Remove', () => { const next = removeGuest(visitRule, 'guest'); status2.textContent = next.guests.includes('guest') ? 'Guest kept.' : 'Guest removed.'; });
        const photoList: Snapshot[] = [];
        row('Photo spots', photoCount(photoList, []) + ' collected');
        row('Take photo', 'Snap', () => { const next = takePhoto(photoList, 'spot-1', today); status2.textContent = hasPhoto(next, 'spot-1') ? 'Photo saved.' : 'Photo skipped.'; });
        addFriends();
        addBoard();
        text('Account data is private. Other players see only your name, level and look.');
      }
    }else if(page==='trade'){
      const mp=services.multiplayer;
      if(!mp||!economy?.isSignedIn()){ text('Sign in and connect to trade with nearby players.'); }
      else {
        if(pendingTrade){
          row('Trade request from',pendingTrade.from?.name||'player');
          row('Accept','Yes',()=>{ mp.acceptTrade(pendingTrade.tradeId); activeTrade={id:pendingTrade.tradeId,side:'b',myOffer:null,theirOffer:null,myConfirmed:false,theirConfirmed:false,otherName:pendingTrade.from?.name}; pendingTrade=null; lastUpdate=-Infinity; show('trade'); });
          row('Decline','No',()=>{ mp.declineTrade(pendingTrade.tradeId); pendingTrade=null; show('trade'); });
        }
        if(activeTrade){
          text('Trade with '+(activeTrade.otherName||'player')+' ('+activeTrade.id.slice(0,8)+')');
          if(activeTrade.myOffer){ text('Your offer: '+(activeTrade.myOffer.coins||0)+' coins'+(activeTrade.myOffer.items?.length? ' + '+activeTrade.myOffer.items.map((i:any)=>i.qty+'x '+(economy.itemDef(i.id)?.name||i.id)).join(', '):'')); }
          if(activeTrade.theirOffer){ text('Their offer: '+(activeTrade.theirOffer.coins||0)+' coins'+(activeTrade.theirOffer.items?.length? ' + '+activeTrade.theirOffer.items.map((i:any)=>i.qty+'x '+(economy.itemDef(i.id)?.name||i.id)).join(', '):'')); }
          text('Confirm: '+(activeTrade.myConfirmed?'you ✓':'you …')+' / '+(activeTrade.theirConfirmed?'them ✓':'them …'));
          const coinsInput=document.createElement('input');coinsInput.type='number';coinsInput.min='0';coinsInput.value='0';coinsInput.style.cssText='padding:9px;border-radius:10px;border:1px solid #ffffff44;background:#ffffff14;color:white';
          const itemSel=document.createElement('select');itemSel.style.cssText=coinsInput.style.cssText;
          const inv=Object.keys(economy.inventory()||{});
          for(const id of inv){const o=document.createElement('option');o.value=id;o.textContent=economy.itemDef(id)?.name||id;itemSel.appendChild(o);}
          const qtyInput=document.createElement('input');qtyInput.type='number';qtyInput.min='1';qtyInput.value='1';qtyInput.style.cssText=coinsInput.style.cssText;qtyInput.style.width='70px';
          const offerBtn=document.createElement('button');offerBtn.className='isla-entry';offerBtn.textContent='Send offer';
          offerBtn.onclick=()=>{ const items=itemSel.value?[{id:itemSel.value,qty:Math.max(1,Number(qtyInput.value)||1)}]:[]; const offer={items,coins:Number(coinsInput.value)||0}; activeTrade.myOffer=offer; activeTrade.myConfirmed=false; activeTrade.theirConfirmed=false; mp.offerTrade(activeTrade.id,offer); show('trade'); };
          const confirmBtn=document.createElement('button');confirmBtn.className='isla-entry';confirmBtn.textContent='Confirm trade';
          confirmBtn.onclick=()=>{ activeTrade.myConfirmed=true; mp.confirmTrade(activeTrade.id); show('trade'); };
          const cancelBtn=document.createElement('button');cancelBtn.className='isla-entry';cancelBtn.textContent='Cancel trade';
          cancelBtn.onclick=()=>{ mp.cancelTrade(activeTrade.id); activeTrade=null; show('trade'); };
          content.append(coinsInput,qtyInput,itemSel,offerBtn,confirmBtn,cancelBtn);
        } else {
          text('Online players:');
          const players=mp.getOnlinePlayers();
          if(players.length===0) text('No other players online right now.');
          for(const p of players) row(p.name,'Request trade',()=>{ mp.requestTrade(p.id); text('Trade request sent to '+p.name+'.'); });
        }
        void economy.tradeHistory().then((list:any[])=>{
          if(!Array.isArray(list)||list.length===0) return;
          text('Recent trades:');
          const fmt=(o:any)=>{ const items=(o?.items||[]).map((i:any)=>i.qty+'x '+(economy.itemDef(i.id)?.name||i.id)).join(', '); return (o?.coins||0)+' coins'+(items?' + '+items:''); };
          for(const h of list.slice(0,5)){
            const mine=h.mine==='a'?h.aOffer:h.bOffer, theirs=h.mine==='a'?h.bOffer:h.aOffer;
            text('You gave '+fmt(mine)+' · You got '+fmt(theirs));
          }
        });
      }
    }else{
      text('Walk with the inner joystick ring and run with the outer ring. Swipe the scenery to look around. Tap the icon left of Creator to switch between World and Follow camera modes.');
      text('Tap Creator to hide the controls for a screenshot. Tap the scenery to bring them back.');
      text('Approach a person or activity to reveal its action. Tap the location banner for quests. The arrow points toward your destination in camera view. Distances are straight-line metres.');
      text('Tap Map for jeepneys to discovered stops. Walk down a beach to swim. Summon a banca at a Fishing pier or swim northeast of the piers to dive.');
      text('Use Homes for plot directions. Tap your profile for level and training details.');
    }
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=page==='pet'&&!preview&&(!skills.pet||browsing)?shelfScroll:0;
    close.focus({preventScroll:true});
  }
  function shortcut(action:string){
    if(action==='pet'||action==='catch'||action==='catcher'){show('pet');return;}
    if(action==='recall'){if(skills.following)skills.recall();else if(!skills.summon())show('pet');lastUpdate=-Infinity;return;}
    if(action==='grinder'){
      track({...targets[0],name:'Arnis practice',done:()=>distance(player,targets[0])<3.5});
      return;
    }
    if(action==='dash'){skills.dash();return;}
    if(action==='guard'){skills.guard();return;}
    if(action==='slash'||action==='cleave'){
      if(!skills.ready)return;
      if(!targets.some(t=>distance(t,player)<(action==='slash'?3.6:6))){shortcut('grinder');return;}
      services.train(action==='cleave');return;
    }
    const lookup:Record<string,string>={map:'.jeepney-mini',plots:'.residential-open',settings:'.settings-toggle'};
    if(lookup[action]) {
      services.reset();
      document.querySelector<HTMLButtonElement>(lookup[action])?.click();
    } else show(action);
  }
  root.querySelectorAll<HTMLButtonElement>('[data-shortcut]').forEach(button=>{
    button.onclick=()=>shortcut(button.dataset.shortcut!);
  });
  const focus=select<HTMLButtonElement>('.isla-hud-action-look');
  focus.addEventListener('click',()=>{
    const openWorld=toggleCameraMode();
    focus.setAttribute('aria-label',openWorld?'World camera, switch to Follow':'Follow camera, switch to World');
    focus.setAttribute('aria-pressed',String(openWorld));
  });
  const interact=select<HTMLButtonElement>('.isla-hud-interact');
  const caption=select('.isla-hud-interact small');
  const activities=select('[data-shortcut="activities"]');
  const fallback=[
    ['.guide-talk','Talk'],['.garden-action','Garden'],['.basilica-pray','Pray'],
    ['.basilica-light-candle','Candle'],['.jeepney-board-nearby','Jeepney']
  ].map(([selector,label])=>({button:document.querySelector<HTMLButtonElement>(selector),label}));
  const usable=(node:HTMLButtonElement|null):node is HTMLButtonElement =>
    !!node&&!node.disabled&&!node.closest('[hidden]')&&getComputedStyle(node).display!=='none';
  let target:HTMLButtonElement|null=null;
  let lastUpdate=-Infinity;
  const mp=services.multiplayer;
  if(mp){
    mp.onTrade=(packet:any)=>{
      if(packet.action==='request'){ pendingTrade=packet; show('trade'); }
      else if(packet.action==='requested'){ activeTrade={id:packet.tradeId,side:'a',myOffer:null,theirOffer:null,myConfirmed:false,theirConfirmed:false,otherName:packet.to?.name}; show('trade'); }
      else if(packet.action==='complete'||packet.action==='failed'){ activeTrade=null; pendingTrade=null; void (economy?.restore?.() ?? Promise.resolve()).then(()=>show('trade')); }
      else if(packet.action==='cancelled'||packet.action==='declined'){ activeTrade=null; pendingTrade=null; show('trade'); }
      else if(activeTrade&&packet.tradeId===activeTrade.id){
        if(packet.action==='offer'&&packet.offer){
          if(packet.side===activeTrade.side) activeTrade.myOffer=packet.offer;
          else activeTrade.theirOffer=packet.offer;
          // A changed offer clears both confirmations.
          activeTrade.myConfirmed=false;
          activeTrade.theirConfirmed=false;
        }
        if(packet.action==='confirm'){ if(packet.side===activeTrade.side) activeTrade.myConfirmed=true; else activeTrade.theirConfirmed=true; }
        if(packet.action==='accepted'){ activeTrade.myConfirmed=false; activeTrade.theirConfirmed=false; }
        if(packet.action==='error'){ text('Trade error: '+(packet.error||'Unknown')); }
        show('trade');
      } else if(!activeTrade&&packet.tradeId){
        activeTrade={id:packet.tradeId,side:'b',myOffer:null,theirOffer:null,myConfirmed:false,theirConfirmed:false};
        if(packet.offer){ activeTrade.theirOffer=packet.offer; }
        show('trade');
      }
    };
  }
  interact.onclick=()=>{
    const action=activity();
    if(action&&action.title===caption.textContent)action.perform();
    else if(!action&&usable(target))target.click();
    lastUpdate=-Infinity;
  };
  return {setPortrait,isOpen:()=>dialog.open,open(page:string){services.reset();show(page);},update(x:number,z:number){
    const now=performance.now();
    if(now-lastUpdate<150)return;
    lastUpdate=now;
    player.x=x;player.z=z;
    for(const [id,on] of Object.entries({guard:skills.guarding,pet:skills.following})){
      select('[data-shortcut="'+id+'"]').setAttribute('aria-pressed',String(on));
    }
    select<HTMLButtonElement>('[data-shortcut="dash"]').disabled=skills.cooldown>0||!skills.ready;
    select<HTMLButtonElement>('[data-shortcut="guard"]').disabled=!skills.ready;
    put(select('[data-shortcut="recall"] span'),!skills.pet?'Pets':skills.following?'Recall':'Summon');
    const visited=discoveries();
    put(name,services.playerName?.()||avatar?.selectedOptions[0]?.textContent?.split(' · ')[0]||'Explorer');
    put(levelLabel,'Lv '+visited.size);
    put(hp,'HP  '+health.hp+' / 100');
    hpFill.style.width=health.hp+'%';
    progressFill.style.width=(visited.size/STOPS.length*100)+'%';
    put(progress,visited.size+' / '+STOPS.length+' villages');
    put(coins,(wallet().coins??0)+' coins');
    put(items,inventory().reduce((sum,[,n])=>sum+(n as number),0)+' in bag');
    let nearest=VILLAGE_CENTERS[0],best=Infinity;
    for(const center of VILLAGE_CENTERS){
      const d=distance(player,center);
      if(d<best){best=d;nearest=center;}
    }
    const basilica=Math.abs(x)<19&&z< -50&&z>=-108;
    root.classList.toggle('at-basilica',basilica);
    const approaching=gates.some(gate=>onGateApproach(gate,x,z));
    if(approaching!==root.classList.contains('at-gate')){
      const clock=root.querySelector('.isla-clock');
      if(clock)(approaching?name:title).after(clock);
      root.classList.toggle('at-gate',approaching);
    }
    const location=basilica?'Bayanihan Basilica':best<90?STOPS.find(s=>s.id===nearest.id)!.name:'Island Crossing';
    put(title,compact.matches?location.replace(' Village','').replace('Bayanihan Basilica','Basilica'):location);
    if(pinned?.done())pinned=undefined;
    const goal=pinned??objectives.find(o=>!o.done())??services.parols?.find(o=>!o.done());
    const range=goal?Math.round(distance(player,goal))+' m':'✓';
    put(destination,goal?.name??'All quests complete');
    put(metres,range);

    needle.style.transform='rotate('+(goal?bearing(goal.x-x,goal.z-z,services.alpha()):0)+'deg)';
    const action=activity();
    const nearby=action?undefined:fallback.find(item=>usable(item.button));
    target=nearby?.button??null;
    if(action)interact.disabled=false;
    else interact.disabled=!target;
    activities.hidden=!interact.disabled;
    put(caption,action?.title??nearby?.label??'Use');
    const detail=action?.caption??target?.textContent?.replace(/^▰ /,'')??'';
    if(detail)interact.dataset.caption=detail;
    else delete interact.dataset.caption;
    interact.setAttribute('aria-label',caption.textContent+' '+detail);
  }};
}
