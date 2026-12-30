import { classRigKey, classes } from './hero-styles';
import './opening.css';
import { tryLandscape } from './orientation';
import {
  EXPRESSIONS, EYE_COLORS, HAIR_COLORS, SKIN_TONES, TOP_COLORS,
  lookFromArchetype, normalizeLook, type CharacterLook
} from './character-look';

export type Profile = { name: string; character: string; look?: CharacterLook; x?: number; z?: number };
export type CharacterOption = { key: string; label: string; gender: 'male' | 'female' };
export type OpeningPhase = 'welcome' | 'intro' | 'create' | 'confirm' | 'landing' | 'closed';
type Services = {
  characters: CharacterOption[];
  currentCharacter: () => string;
  chooseCharacter: (key: string) => void;
  characterReady: () => Promise<void>;
  resetPreview: () => void;
  rotatePreview: (deltaX: number) => void;
  look: () => CharacterLook;
  chooseLook: (look: CharacterLook) => void;
  zoomPreview: (delta: number) => void;
  previewAction?: (name: 'wave' | 'dance' | 'jump') => void;
  audio: { start: () => void; click: () => void; chime: () => void };
  onBegin: (profile: Profile) => void;
  onContinue: (profile: Profile) => void;
};

const PROFILE_KEY = 'isla-familia:profile-v1';
const INTRO_CARDS = [
  {
    title: 'A new morning in Bayanihan',
    body: 'The sun rises over the islands. The bells of Bayanihan ring out across the bay. Today, Isla Familia wakes for Family Day 2027.'
  },
  {
    title: 'A village getting ready',
    body: 'Flags go up along the plaza. The market opens its stalls. The farms and fishing piers fill with morning work. Every village has its own way to celebrate.'
  },
  {
    title: 'Your own explorer',
    body: 'Choose how you look and what you will be called. Your hero is ready to explore. Coins, tools and a home come later, through play.'
  },
  {
    title: 'A balikbayan box arrives',
    body: 'A mysterious box from home holds a golden key, a glowing fragment of a Philippine parol and a handwritten invitation. The seven lights of home are waiting to be restored.'
  }
];

export function validateExplorerName(value: string): string | null {
  const name = value.trim();
  if (name.length < 2) return 'Use at least 2 characters.';
  if (name.length > 16) return 'Use no more than 16 characters.';
  if (!/^[\p{L}][\p{L}' -]*$/u.test(name)) return 'Use letters, spaces, apostrophe or hyphen only.';
  if (!/\p{L}/u.test(name)) return 'The name needs at least one letter.';
  return null;
}

export function readProfile(): Profile | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null') as Partial<Profile> | null;
    if (!parsed || typeof parsed.name !== 'string' || typeof parsed.character !== 'string') return null;
    if (validateExplorerName(parsed.name)) return null;
    const x = typeof parsed.x === 'number' && Number.isFinite(parsed.x) ? parsed.x : undefined;
    const z = typeof parsed.z === 'number' && Number.isFinite(parsed.z) ? parsed.z : undefined;
    const look = parsed.look ? normalizeLook(parsed.look) : undefined;
    return { name: parsed.name.trim(), character: parsed.character, look, x, z };
  } catch { return null; }
}

export function saveProfile(profile: Profile): void {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch { /* private browsing */ }
}

const crest = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="32" r="30" fill="url(#isla-crest-sky)" stroke="#ffe6a8" stroke-width="1.6"/>
  <defs><linearGradient id="isla-crest-sky" x2="0.4" y2="1">
    <stop stop-color="#8fe7d4"/><stop offset="1" stop-color="#2f8fa3"/>
  </linearGradient></defs>
  <circle cx="43" cy="21" r="7.5" fill="#ffe39a"/>
  <path d="M6 45c7-5 11-11 18-13 4-1 6 4 10 4 5 0 8-5 12-4 5 1 8 7 12 13Z" fill="#3f9a6c"/>
  <path d="M6 45c8-2 14 1 21 0 8-1 16-4 31 0v6a28 28 0 0 1-52 0Z" fill="#2a7f8f"/>
  <path d="M8 47c6 1 11 0 17-1M34 46c7-1 14 1 22 1" stroke="#c9fff2" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <path d="M29 30c0-7 6-11 6-11s2 2 5 4c-4 1-6 4-6 8Z" fill="#1f6a5c"/>
  <rect x="30" y="29" width="3" height="8" rx="1" fill="#7a4f36"/>
</svg>`;

const sparks = Array.from({ length: 16 }, (_, i) => {
  const size = 4 + (i % 4) * 2;
  return `<i style="--x:${(i * 37) % 100}%;--y:${(i * 53 + 11) % 100}%;--s:${size}px;--d:${7 + (i % 5) * 2}s;--t:${-(i * 1.7)}s"></i>`;
}).join('');

export function createOpening(services: Services) {
  const root = document.createElement('div');
  root.className = 'isla-opening';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'isla-opening-title');
  root.innerHTML = `
    <div class="isla-opening-sparks" aria-hidden="true">${sparks}</div>
    <section class="isla-opening-card isla-opening-welcome" data-panel="welcome">
      <div class="isla-opening-crest">${crest}</div>
      <h1 id="isla-opening-title"><span>ISLA</span> FAMILIA</h1>
      <p class="isla-opening-subtitle">Family Day 2027</p>
      <p class="isla-opening-copy">Welcome, explorer. Warm islands, kind neighbors and new adventures wait for you.</p>
      <div class="isla-opening-actions">
        <button type="button" class="isla-opening-btn primary" data-act="start">Start</button>
        <button type="button" class="isla-opening-btn" data-act="continue" hidden>Continue</button>
        <button type="button" class="isla-opening-btn" data-act="settings">Settings</button>
        <button type="button" class="isla-opening-btn quiet" data-act="close">Close</button>
      </div>
    </section>
    <section class="isla-opening-card isla-opening-intro" data-panel="intro" hidden>
      <p class="isla-opening-kicker">PROLOGUE</p>
      <h2 class="isla-opening-heading"></h2>
      <p class="isla-opening-copy isla-opening-intro-body"></p>
      <div class="isla-opening-dots" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="isla-opening-actions">
        <button type="button" class="isla-opening-btn quiet" data-act="intro-back">Back</button>
        <button type="button" class="isla-opening-btn quiet" data-act="intro-skip">Skip</button>
        <button type="button" class="isla-opening-btn primary" data-act="intro-next">Next</button>
      </div>
    </section>
    <section class="isla-opening-card isla-opening-create" data-panel="create" hidden>
      <div class="hero-stage" aria-label="Drag the open area of the scene to turn your explorer">
        <div class="hero-tools">
          <button type="button" data-look-action="zoom-out" aria-label="Zoom out">−</button>
          <button type="button" data-look-action="zoom-in" aria-label="Zoom in">+</button>
        </div>
        <div class="hero-moves" role="group" aria-label="Preview animations">
          <button type="button" data-move="wave">Wave</button>
          <button type="button" data-move="dance">Dance</button>
          <button type="button" data-move="jump">Jump</button>
        </div>
        <div class="hero-caption"><strong></strong><span>↔ Drag to turn</span></div>
      </div>
      <div class="hero-sheet">
        <div class="hero-progress"></div>
        <h2 class="hero-title" aria-live="polite"></h2>
        <div class="hero-scroll">
          <div class="hero-tabs" hidden>
            <button type="button" data-gender="female"><img alt="" data-portrait="female:explorer">Female</button>
            <button type="button" data-gender="male"><img alt="" data-portrait="male:explorer">Male</button>
          </div>
          <div class="hero-options"></div>
          <div class="hero-name" hidden>
      <label class="isla-opening-label" for="isla-create-name">Name</label>
      <input class="isla-opening-input" id="isla-create-name" name="explorer-name" type="text" maxlength="16"
        autocomplete="off" placeholder="Your name" aria-describedby="isla-create-error isla-create-hint" />
      <p class="isla-opening-hint" id="isla-create-hint">2–16 letters. Spaces, apostrophe and hyphen are fine.</p>
      <p class="isla-opening-error" id="isla-create-error" role="alert" hidden></p>
          </div>
        </div>
      <div class="isla-opening-actions">
        <button type="button" class="isla-opening-btn quiet" data-act="create-back">Back</button>
        <button type="button" class="isla-opening-btn primary" data-act="create-next">Next</button>
      </div>
      </div>
    </section>
    <section class="isla-opening-card isla-opening-confirm" data-panel="confirm" hidden>
      <p class="isla-opening-kicker">READY TO ARRIVE</p>
      <h2 class="isla-opening-heading">Is this you?</h2>
      <dl class="isla-opening-summary">
        <dt>Name</dt><dd class="isla-opening-summary-name"></dd>
        <dt>Explorer</dt><dd class="isla-opening-summary-look"></dd>
      </dl>
      <p class="isla-opening-hint">You can go back to make changes before starting.</p>
      <div class="isla-opening-actions">
        <button type="button" class="isla-opening-btn quiet" data-act="confirm-back">Back</button>
        <button type="button" class="isla-opening-btn primary" data-act="confirm-begin">Begin adventure</button>
      </div>
    </section>
    <section class="isla-opening-card isla-opening-landing" data-panel="landing" hidden>
      <div class="isla-opening-crest">${crest}</div>
      <h2 class="isla-opening-heading">The island is resting</h2>
      <p class="isla-opening-copy">You closed the game window. Your progress is safe on this device.</p>
      <div class="isla-opening-actions">
        <button type="button" class="isla-opening-btn primary" data-act="return">Return to Isla Familia</button>
      </div>
    </section>`;

  const $ = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const panel = (name: OpeningPhase) => {
    root.dataset.phase = name;
    root.querySelectorAll<HTMLElement>('[data-panel]').forEach(el => { el.hidden = el.dataset.panel !== name; });
  };
  const button = (act: string) => $<HTMLButtonElement>(`[data-act="${act}"]`);
  const saved = readProfile();
  if (saved) button('continue').hidden = false;

  let phase: OpeningPhase = 'welcome';
  let introStep = 0;
  let gender: 'male' | 'female' = 'male';
  let selected = services.currentCharacter();
  let busy = false;
  let look: CharacterLook = normalizeLook(saved?.look ?? services.look());


  const steps=['Choose your gender','Choose your character','Skin tone','Face shape','Hairstyle','Hair color','Eye shape','Eye color','Expression','Dress color','Your name'];
  let step=0;
  const list=$('.hero-options'), tabs=$('.hero-tabs'), scroll=$('.hero-scroll');
  const input=$<HTMLInputElement>('#isla-create-name');
  const titleFor=(key:string)=>{
    const [,id,i]=key.split('-');
    const group=classes.find(c=>c[0]===id);
    return group ? group[gender==='female'?2:1]+' · '+(TOP_COLORS.find(c=>c.color===look.top)?.label ?? group[4+Number(i)]) : 'Explorer';
  };
  const paint=()=>{
    $('.hero-caption strong').textContent=titleFor(look.archetype);
    list.querySelectorAll('button').forEach(b=>{
      const field=b.dataset.field as keyof CharacterLook;
      b.setAttribute('aria-pressed',String(field==='archetype'?look.archetype.split('-')[1]===b.value.split('-')[1]:look[field]===b.value));
    });
    tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gender===gender)));
  };
  const applyLook=(next:CharacterLook)=>{
    look=normalizeLook(next);
    services.chooseLook(look);
    paint();
  };
  const renderStep=()=>{
    // The gender step always starts from the base Explorer, whatever class was
    // chosen before, so the preview matches the Explorer portrait on both cards.
    if(step===0&&look.archetype!=='hero-explorer-0'){
      look=lookFromArchetype('hero-explorer-0');
      services.chooseLook(look);
      chooseRig();
    }
    services.resetPreview();
    document.documentElement.dataset.heroGender=gender;
    $('.hero-title').textContent=steps[step];
    $('.hero-progress').innerHTML=steps.map((_,i)=>'<i class="'+(i<=step?'lit':'')+'"></i>').join('');
    tabs.hidden=step!==0;
    $('.hero-name').hidden=step!==10;
    list.replaceChildren();
    list.dataset.step=String(step);
    button('create-next').textContent=step===10?'Review':'Next →';
    scroll.scrollTop=0;
    scroll.scrollLeft=0;
    function card(field:keyof CharacterLook,value:string,label:string,art:string){
      const b=document.createElement('button');
      b.type='button';b.dataset.field=field;b.value=value;
      b.innerHTML=art+'<span>'+label+'</span>';
      b.onclick=()=>{
        services.audio.click();
        if(field==='archetype'){
          services.resetPreview();
          const preset=lookFromArchetype(value);
          if(look.archetype.split('-')[1]!==value.split('-')[1])
            applyLook({...look,archetype:value,accessory:preset.accessory,top:preset.top,bottom:preset.bottom});
          chooseClassRig(value.split('-')[1]);
        }else if(field==='top'){
          const id=look.archetype.split('-')[1];
          const group=classes.find(c=>c[0]===id)!;
          const index=group.slice(4).findIndex((_,i)=>lookFromArchetype('hero-'+id+'-'+i).top===value);
          const preset=lookFromArchetype('hero-'+id+'-'+Math.max(0,index));
          applyLook({...look,top:value,archetype:preset.archetype,bottom:preset.bottom});
        }else applyLook({...look,[field]:value});
      };
      list.append(b);
    }
    if(step===1){
      classes.forEach(([id,male,female])=>{
        const key='hero-'+id+'-0';
        card('archetype',key,gender==='female'?female:male,
          '<img alt="" data-portrait="'+gender+':'+id+'">');
      });
    }else if(step===9){
      const id=look.archetype.split('-')[1];
      const group=classes.find(c=>c[0]===id)!;
      const colors=new Map<string,string>();
      group.slice(4).forEach((label,i)=>colors.set(lookFromArchetype('hero-'+id+'-'+i).top,label));
      for(const c of TOP_COLORS)if(!colors.has(c.color!))colors.set(c.color!,c.label);
      for(const [value,label] of colors)card('top',value,label,'<i style="background:'+value+'"></i>');
    }else if(step===3 || step===4 || step===6){
      const field=step===3?'face':step===4?'cut':'eyeShape';
      const values=step===3?['round','soft','oval']:step===4?['swept','spikes','tail','waves']:['classic','wide','keen'];
      for(const value of values)card(field,value,value[0].toUpperCase()+value.slice(1),
        '<img alt="" data-portrait="'+gender+':'+look.archetype.split('-')[1]+':'+field+':'+value+'">');
    }else if(step===8){
      EXPRESSIONS.forEach(e=>card('expression',e.key,e.label,'<img alt="" data-portrait="'+gender+':'+look.archetype.split('-')[1]+':expression:'+e.key+'">'));
    }else if(step>0&&step!==10){
      const field=step===2?'skin':step===5?'hair':'eyes';
      const palette=step===2?SKIN_TONES:step===5?HAIR_COLORS:EYE_COLORS;
      for(const swatch of palette)card(field,swatch.color!,swatch.label,'<i style="background:'+swatch.color+'"></i>');
    }
    paint();
    list.querySelector<HTMLElement>('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'center'});
  };
  const chooseRig=()=>{
    selected=gender==='female'?'skater-female':'skater';
    services.chooseCharacter(selected);
  };
  // Classes with a KayKit motion rig load that rig; others keep the skater rig.
  const chooseClassRig=(className:string)=>{
    const rig=classRigKey(className,gender);
    if(!rig){chooseRig();return;}
    selected=rig;
    services.chooseCharacter(selected);
  };
  tabs.querySelectorAll('button').forEach(b=>b.onclick=()=>{
    gender=b.dataset.gender==='female'?'female':'male';
    chooseRig();renderStep();
  });
  $('.hero-tools').querySelectorAll('button').forEach(b=>b.onclick=()=>services.zoomPreview(b.dataset.lookAction==='zoom-in'?.55:-.55));
  root.querySelectorAll<HTMLButtonElement>('.hero-moves button').forEach(b=>b.onclick=()=>{
    services.audio.click();
    services.previewAction?.(b.dataset.move as 'wave'|'dance'|'jump');
  });
  const setPhase = (next: OpeningPhase) => {
    phase = next;
    panel(next);
    document.documentElement.classList.toggle('hero-preview',next==='create'||next==='confirm');
  };

  const renderIntro = () => {
    const card = INTRO_CARDS[introStep];
    $('.isla-opening-intro .isla-opening-heading').textContent = card.title;
    $('.isla-opening-intro-body').textContent = card.body;
    root.querySelectorAll<HTMLElement>('.isla-opening-dots i').forEach((dot, index) => {
      dot.classList.toggle('active', index <= introStep);
    });
    button('intro-back').hidden = introStep === 0;
    button('intro-next').textContent = introStep === INTRO_CARDS.length - 1 ? 'Create my explorer' : 'Next';
  };

  const enterCreate = () => {
    const option = services.characters.find(item => item.key === services.currentCharacter());
    if (option) { gender = option.gender; selected = option.key; }
    const input = $<HTMLInputElement>('#isla-create-name');
    if (saved && !input.value) input.value = saved.name;
    $('.isla-opening-error').hidden = true;
    step=0;
    chooseRig();
    if(!look.archetype.startsWith('hero-'))look=lookFromArchetype('hero-explorer-0');
    if(!saved && look.hair==='#2c2430')look={...look,hair:'#354267'};
    applyLook(look);
    setPhase('create');
    renderStep();
  };
  const enterConfirm = () => {
    const input = $<HTMLInputElement>('#isla-create-name');
    const error = validateExplorerName(input.value);
    const errorEl = $('.isla-opening-error');
    if (error) {
      errorEl.textContent = error;
      errorEl.hidden = false;
      input.focus({ preventScroll: true });
      return;
    }
    errorEl.hidden = true;
    $('.isla-opening-summary-name').textContent = input.value.trim();
    $('.isla-opening-summary-look').textContent=titleFor(look.archetype);
    setPhase('confirm');
  };

  const finish = (profile: Profile, mode: 'begin' | 'continue') => {
    services.audio.chime();
    saveProfile(profile);
    if (mode === 'begin') services.onBegin(profile);
    else services.onContinue(profile);
    close();
  };

  const askLandscape = () => { void tryLandscape().catch(() => undefined); };

  button('start').addEventListener('click', () => {
    services.audio.start();
    services.audio.click();
    askLandscape();
    introStep = 0;
    renderIntro();
    setPhase('intro');
  });
  button('continue').addEventListener('click', async () => {
    const profile = readProfile();
    if (!profile || busy) return;
    busy = true;
    services.audio.start();
    services.audio.click();
    askLandscape();
    services.chooseCharacter(profile.character);
    if (profile.look) { look = normalizeLook(profile.look); services.chooseLook(look); }
    try { await services.characterReady(); } catch { /* keep the current model */ }
    busy = false;
    finish(profile, 'continue');
  });
  button('settings').addEventListener('click', () => {
    services.audio.start();
    services.audio.click();
    document.querySelector<HTMLButtonElement>('.settings-toggle')?.click();
  });
  button('close').addEventListener('click', () => {
    services.audio.click();
    if (document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => undefined);
      setPhase('welcome');
    } else setPhase('landing');
  });
  button('return').addEventListener('click', () => {
    services.audio.start();
    services.audio.click();
    askLandscape();
    setPhase('welcome');
  });
  button('intro-back').addEventListener('click', () => {
    services.audio.click();
    if (introStep > 0) { introStep--; renderIntro(); }
  });
  button('intro-skip').addEventListener('click', () => {
    services.audio.click();
    enterCreate();
  });
  button('intro-next').addEventListener('click', () => {
    services.audio.click();
    if (introStep < INTRO_CARDS.length - 1) { introStep++; renderIntro(); }
    else enterCreate();
  });
  button('create-back').addEventListener('click', () => {
    services.audio.click();
    if(step>0){step--;renderStep();return;}
    introStep = INTRO_CARDS.length - 1;
    renderIntro();
    setPhase('intro');
  });
  input.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&!event.isComposing){ event.preventDefault();enterConfirm(); }
  });
  $<HTMLInputElement>('#isla-create-name').addEventListener('input', () => {
    if (!$('.isla-opening-error').hidden) {
      const message = validateExplorerName($<HTMLInputElement>('#isla-create-name').value);
      if (!message) $('.isla-opening-error').hidden = true;
    }
  });
  button('create-next').onclick=()=>{
    services.audio.click();
    if(step<10){step++;renderStep();}else enterConfirm();
  };
  button('confirm-back').addEventListener('click', () => {
    services.audio.click();
    setPhase('create');
    renderStep();
  });
  button('confirm-begin').addEventListener('click', async () => {
    if (busy) return;
    const name = validateExplorerName($<HTMLInputElement>('#isla-create-name').value);
    if (name) { enterConfirm(); return; }
    busy = true;
    services.audio.click();
    const begin = button('confirm-begin');
    begin.disabled = true;
    begin.textContent = 'Loading explorer…';
    // Make sure the chosen model is the one shown on the first gameplay frame.
    services.chooseCharacter(selected);
    try { await services.characterReady(); } catch { /* keep the current model */ }
    begin.disabled = false;
    begin.textContent = 'Begin adventure';
    busy = false;
    if(services.currentCharacter()!==selected){
      setPhase('create');step=10;renderStep();
      $('.hero-title').textContent='Character unavailable. Try again.';
      return;
    }
    finish({ name: $<HTMLInputElement>('#isla-create-name').value.trim(), character: selected, look }, 'begin');
  });
  // Drag on the open scene area to turn the live 3D character preview.
  const points=new Map<number,{x:number;y:number}>();
  const pinch=()=>{const [a,b]=Array.from(points.values());return Math.hypot(a.x-b.x,a.y-b.y);};
  let dragX: number | null = null;
  root.addEventListener('pointerdown', event => {
    if (phase !== 'create') return;
    const target=event.target as HTMLElement;
    if(!target.closest('.hero-stage')||target.closest('button'))return;
    points.set(event.pointerId,{x:event.clientX,y:event.clientY});
    root.setPointerCapture(event.pointerId);
    dragX = event.clientX;
  });
  root.addEventListener('pointermove', event => {
    if (phase !== 'create' || dragX === null) return;
    if(!points.has(event.pointerId))return;
    const before=points.size===2?pinch():0;
    points.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(before)services.zoomPreview((pinch()-before)*.012);
    else if(points.size===1)services.rotatePreview(event.clientX - dragX);
    dragX = event.clientX;
  });
  const stopDrag = (event:PointerEvent) => { points.delete(event.pointerId);dragX=Array.from(points.values())[0]?.x??null; };
  root.addEventListener('pointerup', stopDrag);
  root.addEventListener('pointercancel', stopDrag);

  document.body.appendChild(root);
  document.documentElement.classList.add('isla-opening-active');
  setPhase('welcome');

  function close() {
    document.documentElement.classList.remove('hero-preview');
    phase = 'closed';
    root.hidden = true;
    root.dataset.phase = 'closed';
    document.documentElement.classList.remove('isla-opening-active');
  }

  return {
    isOpen: () => phase !== 'closed',
    isBlocking: () => phase !== 'closed',
    get phase() { return phase; },
    close
  };
}
export type Opening = ReturnType<typeof createOpening>;

