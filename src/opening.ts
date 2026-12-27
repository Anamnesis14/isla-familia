import { classes } from './hero-styles';
import './opening.css';
import { tryLandscape } from './orientation';
import {
  ACCESSORIES, ARCHETYPES, BOTTOM_COLORS, EXPRESSIONS, EYE_COLORS, HAIR_COLORS, SKIN_TONES, TOP_COLORS,
  lookFromArchetype, lookSummary, normalizeLook, randomLook, type CharacterLook
} from './character-look';

export type Profile = { name: string; character: string; look?: CharacterLook; x?: number; z?: number };
export type CharacterOption = { key: string; label: string; gender: 'male' | 'female' };
export type OpeningPhase = 'welcome' | 'intro' | 'create' | 'confirm' | 'landing' | 'closed';
type Services = {
  characters: CharacterOption[];
  currentCharacter: () => string;
  chooseCharacter: (key: string) => void;
  characterReady: () => Promise<void>;
  rotatePreview: (deltaX: number) => void;
  look: () => CharacterLook;
  chooseLook: (look: CharacterLook) => void;
  zoomPreview: (delta: number) => void;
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
    body: 'Choose how you look and what you will be called. You start with simple clothes and an open road. Coins, tools and a home come later, through play.'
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
      <p class="isla-opening-kicker">CHARACTER CREATION</p>
      <h2 class="isla-opening-heading">Create your explorer</h2>
      <label class="isla-opening-label" for="isla-create-name">Name</label>
      <input class="isla-opening-input" id="isla-create-name" name="explorer-name" type="text" maxlength="16"
        autocomplete="off" placeholder="Your name" aria-describedby="isla-create-error isla-create-hint" />
      <p class="isla-opening-hint" id="isla-create-hint">2–16 letters. Spaces, apostrophe and hyphen are fine.</p>
      <p class="isla-opening-error" id="isla-create-error" role="alert" hidden></p>
      <p class="isla-opening-label">Look</p>
      <div class="isla-opening-gender" role="group" aria-label="Choose a look style">
        <button type="button" class="isla-opening-chip" data-gender="female" aria-pressed="false">Female</button>
        <button type="button" class="isla-opening-chip" data-gender="male" aria-pressed="false">Male</button>
      </div>
      <p class="isla-opening-label">Body</p>
      <div class="isla-opening-models" role="group" aria-label="Choose an explorer model"></div>
      <p class="isla-opening-label">Archetype</p>
      <p class="isla-opening-hint isla-opening-archetype-note"></p>
      <div class="hero-picker" role="group" aria-label="Hero styles">
        <select aria-label="Hero class"></select><select aria-label="Hero outfit"></select>
      </div>
      <div class="isla-opening-archetypes" role="group" aria-label="Choose an archetype"></div>
      <p class="isla-opening-label">Colors</p>
      <div class="isla-opening-swatches" role="group" aria-label="Character colors">
        <div class="isla-opening-swatch-row" data-look-group="skin"><span>Skin</span><div></div></div>
        <div class="isla-opening-swatch-row" data-look-group="hair"><span>Hair</span><div></div></div>
        <div class="isla-opening-swatch-row" data-look-group="eyes"><span>Eyes</span><div></div></div>
        <div class="isla-opening-swatch-row" data-look-group="top"><span>Top</span><div></div></div>
        <div class="isla-opening-swatch-row" data-look-group="bottom"><span>Bottom</span><div></div></div>
      </div>
      <p class="isla-opening-label">Expression</p>
      <div class="isla-opening-expressions" role="group" aria-label="Choose an expression"></div>
      <p class="isla-opening-label">Accessory</p>
      <div class="isla-opening-accessories" role="group" aria-label="Choose a cosmetic accessory"></div>
      <div class="isla-opening-tools">
        <button type="button" class="isla-opening-mini" data-look-action="random">Randomize</button>
        <button type="button" class="isla-opening-mini" data-look-action="reset">Reset look</button>
        <button type="button" class="isla-opening-mini" data-look-action="zoom-out" aria-label="Zoom out preview">−</button>
        <button type="button" class="isla-opening-mini" data-look-action="zoom-in" aria-label="Zoom in preview">+</button>
      </div>
      <p class="isla-opening-hint">Drag the open area of the scene to turn your explorer. Looks are cosmetic only.</p>
      <div class="isla-opening-actions">
        <button type="button" class="isla-opening-btn quiet" data-act="create-back">Back</button>
        <button type="button" class="isla-opening-btn primary" data-act="create-next">Next</button>
      </div>
    </section>
    <section class="isla-opening-card isla-opening-confirm" data-panel="confirm" hidden>
      <p class="isla-opening-kicker">READY TO ARRIVE</p>
      <h2 class="isla-opening-heading">Is this you?</h2>
      <dl class="isla-opening-summary">
        <dt>Name</dt><dd class="isla-opening-summary-name"></dd>
        <dt>Explorer</dt><dd class="isla-opening-summary-look"></dd>
      </dl>
      <p class="isla-opening-hint">You begin with basic clothes and an open road.</p>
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

  const swatchSets = [
    { key: 'skin', label: 'Skin tone', options: SKIN_TONES },
    { key: 'hair', label: 'Hair color', options: HAIR_COLORS },
    { key: 'eyes', label: 'Eye color', options: EYE_COLORS },
    { key: 'top', label: 'Top color', options: TOP_COLORS },
    { key: 'bottom', label: 'Bottom color', options: BOTTOM_COLORS }
  ] as const;

  const renderLookControls = () => {
    $('.isla-opening-archetypes').innerHTML = ARCHETYPES.filter(item=>!item.key.startsWith('hero-')).map(item =>
      `<button type="button" class="isla-opening-archetype" data-archetype="${item.key}" title="${item.tagline}">${item.label}</button>`).join('');
    for (const set of swatchSets) {
      const holder = root.querySelector<HTMLElement>(`.isla-opening-swatch-row[data-look-group="${set.key}"] > div`);
      if (!holder) continue;
      holder.innerHTML = set.options.map(option =>
        `<button type="button" class="isla-opening-swatch" data-look-group="${set.key}" data-look-value="${option.key}"
          style="--swatch:${option.color}" aria-label="${set.label}: ${option.label}" title="${option.label}"></button>`).join('');
    }
    $('.isla-opening-expressions').innerHTML = EXPRESSIONS.map(option =>
      `<button type="button" class="isla-opening-chip" data-look-group="expression" data-look-value="${option.key}">${option.label}</button>`).join('');
    $('.isla-opening-accessories').innerHTML = ACCESSORIES.map(option =>
      `<button type="button" class="isla-opening-accessory" data-look-group="accessory" data-look-value="${option.key}">${option.label}</button>`).join('');
  };

  const [role,outfit]=Array.from(root.querySelectorAll<HTMLSelectElement>('.hero-picker select'));
  const syncHero=()=>{
    const [,id,index]=look.archetype.split('-');
    const current=classes.find(c=>look.archetype.startsWith('hero-')&&c[0]===id);
    role.replaceChildren(new Option('Choose class',''),...classes.map(c=>new Option(c[gender==='female'?2:1],c[0])));
    role.value=current?.[0]??'';
    outfit.disabled=!current;
    outfit.replaceChildren(...(current?current.slice(4).map((label,i)=>new Option(label,String(i))):[new Option('Outfit','')]));
    if(current)outfit.value=index;
  };
  role.onchange=()=>applyLook(lookFromArchetype(role.value?'hero-'+role.value+'-0':'adventurer'));
  outfit.onchange=()=>applyLook(lookFromArchetype('hero-'+role.value+'-'+outfit.value));
  const syncLook = () => {
    syncHero();
    root.querySelectorAll<HTMLElement>('[data-archetype]').forEach(node => {
      node.setAttribute('aria-pressed', String(node.dataset.archetype === look.archetype));
    });
    root.querySelectorAll<HTMLElement>('[data-look-group]').forEach(node => {
      const group = node.dataset.lookGroup as keyof CharacterLook | undefined;
      const value = node.dataset.lookValue;
      if (!group || !value) return;
      const active = group === 'expression' || group === 'accessory'
        ? look[group] === value
        : (swatchSets.find(set => set.key === group)?.options.find(option => option.key === value)?.color === look[group]);
      node.setAttribute('aria-pressed', String(active));
    });
    const archetype = ARCHETYPES.find(item => item.key === look.archetype);
    $('.isla-opening-archetype-note').textContent = archetype ? archetype.tagline + '.' : '';
  };

  const applyLook = (next: CharacterLook) => {
    look = normalizeLook(next);
    services.chooseLook(look);
    syncLook();
  };

  const setPhase = (next: OpeningPhase) => {
    phase = next;
    panel(next);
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

  const renderModels = () => {
    syncHero();
    const list = $('.isla-opening-models');
    list.replaceChildren(...services.characters
      .filter(option => option.gender === gender)
      .map(option => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'isla-opening-model';
        item.textContent = option.label;
        item.dataset.character = option.key;
        item.setAttribute('aria-pressed', String(option.key === selected));
        item.addEventListener('click', () => {
          selected = option.key;
          services.audio.click();
          services.chooseCharacter(option.key);
          renderModels();
        });
        return item;
      }));
  };

  const enterCreate = () => {
    const option = services.characters.find(item => item.key === services.currentCharacter());
    if (option) { gender = option.gender; selected = option.key; }
    const input = $<HTMLInputElement>('#isla-create-name');
    if (saved && !input.value) input.value = saved.name;
    $('.isla-opening-error').hidden = true;
    if (!root.querySelector('.isla-opening-archetype')) renderLookControls();
    renderModels();
    syncLook();
    setPhase('create');
    if (!input.value) input.focus({ preventScroll: true });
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
    const option = services.characters.find(item => item.key === selected);
    const accessory = look.accessory !== 'none' ? ' · ' + (ACCESSORIES.find(item => item.key === look.accessory)?.label ?? '') : '';
    const model = option && option.label !== lookSummary(look) ? ' · ' + option.label : '';
    const label=role.value ? role.selectedOptions[0].text+' · '+outfit.selectedOptions[0].text : lookSummary(look);
    $('.isla-opening-summary-look').textContent = label + accessory + model;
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
    introStep = INTRO_CARDS.length - 1;
    renderIntro();
    setPhase('intro');
  });
  root.querySelector<HTMLFormElement>('.isla-opening-create')?.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); enterConfirm(); }
  });
  $<HTMLInputElement>('#isla-create-name').addEventListener('input', () => {
    if (!$('.isla-opening-error').hidden) {
      const message = validateExplorerName($<HTMLInputElement>('#isla-create-name').value);
      if (!message) $('.isla-opening-error').hidden = true;
    }
  });
  button('create-next').addEventListener('click', () => { services.audio.click(); enterConfirm(); });
  button('confirm-back').addEventListener('click', () => {
    services.audio.click();
    setPhase('create');
    renderModels();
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
    finish({ name: $<HTMLInputElement>('#isla-create-name').value.trim(), character: selected, look }, 'begin');
  });
  $('.isla-opening-create').addEventListener('click', event => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-archetype],[data-look-group],[data-look-action]');
    if (!target) return;
    if (target.dataset.archetype) {
      services.audio.click();
      applyLook(lookFromArchetype(target.dataset.archetype));
      return;
    }
    if (target.dataset.lookAction) {
      services.audio.click();
      const action = target.dataset.lookAction;
      if (action === 'random') applyLook(randomLook());
      else if (action === 'reset') applyLook(lookFromArchetype(look.archetype));
      else if (action === 'zoom-in') services.zoomPreview(1.6);
      else if (action === 'zoom-out') services.zoomPreview(-1.6);
      return;
    }
    const group = target.dataset.lookGroup;
    const value = target.dataset.lookValue;
    if (!group || !value) return;
    services.audio.click();
    if (group === 'expression' || group === 'accessory') {
      applyLook({ ...look, [group]: value });
    } else {
      const set = swatchSets.find(item => item.key === group);
      const option = set?.options.find(item => item.key === value);
      if (option?.color) applyLook({ ...look, [group]: option.color });
    }
  });
  root.querySelectorAll<HTMLButtonElement>('.isla-opening-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const next = chip.dataset.gender === 'female' ? 'female' : 'male';
      if (next === gender) return;
      services.audio.click();
      gender = next;
      root.querySelectorAll<HTMLButtonElement>('.isla-opening-chip').forEach(other => {
        other.setAttribute('aria-pressed', String(other.dataset.gender === gender));
      });
      const options = services.characters.filter(item => item.gender === gender);
      if (options.length && !options.some(item => item.key === selected)) {
        selected = options[0].key;
        services.chooseCharacter(selected);
      }
      renderModels();
    });
  });
  // Drag on the open scene area to turn the live 3D character preview.
  let dragX: number | null = null;
  root.addEventListener('pointerdown', event => {
    if (phase !== 'create') return;
    if ((event.target as HTMLElement).closest('.isla-opening-card')) return;
    dragX = event.clientX;
  });
  root.addEventListener('pointermove', event => {
    if (phase !== 'create' || dragX === null) return;
    services.rotatePreview(event.clientX - dragX);
    dragX = event.clientX;
  });
  const stopDrag = () => { dragX = null; };
  root.addEventListener('pointerup', stopDrag);
  root.addEventListener('pointercancel', stopDrag);

  document.body.appendChild(root);
  document.documentElement.classList.add('isla-opening-active');
  const syncGender = () => {
    const option = services.characters.find(item => item.key === selected);
    if (option) gender = option.gender;
    root.querySelectorAll<HTMLButtonElement>('.isla-opening-chip').forEach(chip => {
      chip.setAttribute('aria-pressed', String(chip.dataset.gender === gender));
    });
  };
  const option = services.characters.find(item => item.key === selected);
  if (option) gender = option.gender;
  renderModels();
  syncGender();
  setPhase('welcome');

  function close() {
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
