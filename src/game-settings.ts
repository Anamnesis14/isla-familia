import type { ArcRotateCamera, ArcRotateCameraPointersInput, Engine } from '@babylonjs/core';
import { DEFAULT_A11Y, updateA11y, clampTextScale, type A11ySettings } from './accessibility.ts';

export type Quality = 'battery' | 'balanced' | 'sharp';
export type CameraMode = 'world' | 'follow';
export type Options = {
  quality: Quality;
  invertX: boolean; invertY: boolean; invertMoveX: boolean; invertMoveY: boolean;
  joystickSide: 'right' | 'left';
  musicVolume: number; effectsVolume: number; audioVolume: number; muted: boolean; sensitivity: number;
  cameraMode: CameraMode; reducedEffects: boolean;
  reducedMotion: boolean; highContrast: boolean; textScale: number;
};
const STORAGE_KEY = 'isla-familia:graphics-v2';
const LEGACY_STORAGE_KEY = 'isla-familia:graphics-v1';
const defaults: Options = {
  quality: 'balanced', invertX: false, invertY: false, invertMoveX: false, invertMoveY: false,
  musicVolume: 60, effectsVolume: 70, audioVolume: 100, muted: false, sensitivity: 1,
  cameraMode: 'world', reducedEffects: false,
  reducedMotion: DEFAULT_A11Y.reducedMotion, highContrast: DEFAULT_A11Y.highContrast,
  textScale: DEFAULT_A11Y.textScale, joystickSide: 'right' };
const multipliers: Record<Quality, number> = { battery: 0.85, balanced: 1.4, sharp: 1.85 };
const MAX_RENDER_PIXELS: Record<Quality, number> = { battery: 650_000, balanced: 1_000_000, sharp: 1_750_000 };
const MIN_RENDER_SCALE = 0.65;
const clampPercent = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : fallback;
const clampSensitivity = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(0.4, Math.min(2, value)) : defaults.sensitivity;

function readOptions(): Options {
  try {
    // Landscape gameplay defaults to the RIGHT movement joystick and LEFT
    // actions. Preserve an explicitly saved left-side player preference.
    const current = window.localStorage.getItem(STORAGE_KEY);
    const stored = JSON.parse(current || window.localStorage.getItem(LEGACY_STORAGE_KEY) || '{}') as Partial<Options>;
    return {
      quality: stored.quality === 'battery' || stored.quality === 'sharp' || stored.quality === 'balanced' ? stored.quality : defaults.quality,
      invertX: stored.invertX === true,
      invertY: stored.invertY === true,
      invertMoveX: stored.invertMoveX === true,
      invertMoveY: stored.invertMoveY === true,
      joystickSide: stored.joystickSide === 'left' || stored.joystickSide === 'right' ? stored.joystickSide : defaults.joystickSide,
      musicVolume: clampPercent(stored.musicVolume, defaults.musicVolume),
      effectsVolume: clampPercent(stored.effectsVolume, defaults.effectsVolume),
      audioVolume: clampPercent(stored.audioVolume, defaults.audioVolume),
      muted: stored.muted === true,
      sensitivity: clampSensitivity(stored.sensitivity),
      cameraMode: stored.cameraMode === 'follow' ? 'follow' : 'world',
      reducedEffects: stored.reducedEffects === true,
      reducedMotion: stored.reducedMotion === true,
      highContrast: stored.highContrast === true,
      textScale: clampTextScale(typeof stored.textScale === 'number' ? stored.textScale : DEFAULT_A11Y.textScale)
    };
  } catch { return { ...defaults }; }
}

/** Phone-first graphics and touch-camera preferences, without third-party UI dependencies. */
export function createGameSettings(engine: Engine, camera: ArcRotateCamera): {
  resetSampling: () => void; updateResolution: () => void; adaptiveResolution: () => void; getQuality: () => Quality;
  mapMovement: (axis: {x: number; y: number}) => {x: number; y: number};
  getOptions: () => Readonly<Options>; isReducedEffects: () => boolean;
  onChange: (listener: () => void) => void
} {
  const options = readOptions();
  let renderQuality = options.quality;
  const listeners: (() => void)[] = [];
  const pointers = camera.inputs.attached.pointers as ArcRotateCameraPointersInput | undefined;
  const baseX = Math.abs(pointers?.angularSensibilityX || 1000);
  const baseY = Math.abs(pointers?.angularSensibilityY || 1000);
  const updateResolution = () => {
    // Babylon's hardwareScalingLevel is inverse pixel density.
    // Previous value exceeded 1 on high-DPI phones, producing fuzzy output.
    const density = Math.max(1, window.devicePixelRatio || 1);
    const desiredScale = Math.min(density, multipliers[renderQuality]);
    // Bound framebuffer pixels: very high-DPI phones can otherwise exhaust GPU memory.
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const pixelCapScale = Math.sqrt(MAX_RENDER_PIXELS[renderQuality] / (width * height));
    const scale = Math.max(MIN_RENDER_SCALE, Math.min(desiredScale, pixelCapScale));
    engine.setHardwareScalingLevel(1 / scale);
    engine.resize();
  };
  let lastFrameTime = 0;
  let frames = 0;
  let slowIntervals = 0;
  let fastIntervals = 0;
  const resetSampling = () => {
    frames = slowIntervals = fastIntervals = lastFrameTime = 0;
  };
  document.addEventListener('visibilitychange', resetSampling);
  const adaptiveResolution = () => {
    if (document.hidden) return;
    if (!lastFrameTime) { lastFrameTime = performance.now(); return; }
    // Adjust only after sustained low FPS, never oscillate quality every frame.
    frames++;
    const now = performance.now();
    if (now - lastFrameTime < 4000) return;
    const fps = frames * 1000 / (now - lastFrameTime);
    frames = 0;
    lastFrameTime = now;
    if (fps < 24) slowIntervals++;
    else slowIntervals = 0;
    fastIntervals = fps >= 45 ? fastIntervals + 1 : 0;
    // Lower after 8 slow seconds. Restore one step after 20 seconds of headroom.
    // Runtime adjustments never overwrite the player's chosen ceiling.
    if (slowIntervals >= 2 && renderQuality !== 'battery') {
      renderQuality = renderQuality === 'sharp' ? 'balanced' : 'battery';
    } else if (fastIntervals >= 5 && renderQuality !== options.quality) {
      renderQuality = renderQuality === 'battery' ? 'balanced' : 'sharp';
    } else return;
    resetSampling();
    updateResolution();
  };
  const apply = () => {
    document.documentElement.dataset.joystickSide = options.joystickSide;
    document.documentElement.classList.toggle('isla-reduced-effects', options.reducedEffects);
    document.documentElement.classList.toggle('isla-reduced-motion', options.reducedMotion);
    document.documentElement.classList.toggle('isla-high-contrast', options.highContrast);
    document.documentElement.style.setProperty('--isla-text-scale', String(options.textScale));
    if (pointers) {
      // Higher sensitivity lowers the pointer resistance value.
      pointers.angularSensibilityX = (options.invertX ? -1 : 1) * baseX / options.sensitivity;
      pointers.angularSensibilityY = (options.invertY ? -1 : 1) * baseY / options.sensitivity;
    }
    updateResolution();
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(options)); } catch { /* Private browsing may disable storage. */ }
    for (const listener of listeners) listener();
  };

  const root = document.createElement('div');
  root.className = 'game-settings';
  root.innerHTML = `
    <button type="button" class="settings-toggle" aria-label="Open game settings" aria-expanded="false" aria-controls="isla-settings-panel">⚙</button>
    <div id="isla-settings-panel" class="settings-panel" hidden>
      <div class="settings-heading">Game Settings</div>
      <label for="graphics-quality">Graphics quality</label>
      <select id="graphics-quality">
        <option value="battery">Battery saver</option>
        <option value="balanced">Balanced</option>
        <option value="sharp">Sharp</option>
      </select>
      <label class="settings-check"><input type="checkbox" id="show-performance"> Show FPS</label>
      <label class="settings-check"><input type="checkbox" id="reduced-effects"> Reduced effects</label>
      <div class="settings-heading">Sound</div>
      <label class="settings-check"><input type="checkbox" id="mute-audio"> Mute audio</label>
      <label for="audio-volume">Audio volume</label>
      <input type="range" id="audio-volume" min="0" max="100" step="5" />
      <label for="music-volume">Music volume</label>
      <input type="range" id="music-volume" min="0" max="100" step="5" />
      <label for="effects-volume">Effects volume</label>
      <input type="range" id="effects-volume" min="0" max="100" step="5" />
      <div class="settings-heading">Camera</div>
      <label for="camera-mode">Camera mode</label>
      <select id="camera-mode"><option value="world">World camera</option><option value="follow">Follow camera</option></select>
      <label for="camera-sensitivity">Camera sensitivity</label>
      <input type="range" id="camera-sensitivity" min="0.4" max="2" step="0.1" />
      <label class="settings-check"><input type="checkbox" id="invert-horizontal"> Invert horizontal camera</label>
      <label class="settings-check"><input type="checkbox" id="invert-vertical"> Invert vertical camera</label>
      <div class="settings-heading">Movement Joystick</div>
      <label for="joystick-side">Joystick side</label>
      <select id="joystick-side"><option value="right">Right</option><option value="left">Left</option></select>
      <label class="settings-check"><input type="checkbox" id="invert-move-horizontal"> Reverse joystick left/right</label>
      <label class="settings-check"><input type="checkbox" id="invert-move-vertical"> Reverse joystick forward/back</label>
      <p>Swipe outside the joystick to look around. Use the joystick to move.</p>
      <div class="settings-heading">Accessibility</div>
      <label class="settings-check"><input type="checkbox" id="reduced-motion"> Reduce motion</label>
      <label class="settings-check"><input type="checkbox" id="high-contrast"> High contrast</label>
      <label for="text-scale">Text size</label>
      <select id="text-scale"><option value="1">Normal</option><option value="1.15">Large</option><option value="1.3">Extra large</option></select>
      <button type="button" class="settings-close">Close</button>
    </div>
  `;
  document.body.appendChild(root);
  const toggle = root.querySelector<HTMLButtonElement>('.settings-toggle');
  const panel = root.querySelector<HTMLDivElement>('.settings-panel');
  const quality = root.querySelector<HTMLSelectElement>('#graphics-quality');
  const reduced = root.querySelector<HTMLInputElement>('#reduced-effects');
  const mute = root.querySelector<HTMLInputElement>('#mute-audio');
  const audioVolume = root.querySelector<HTMLInputElement>('#audio-volume');
  const music = root.querySelector<HTMLInputElement>('#music-volume');
  const effects = root.querySelector<HTMLInputElement>('#effects-volume');
  const cameraMode = root.querySelector<HTMLSelectElement>('#camera-mode');
  const sensitivity = root.querySelector<HTMLInputElement>('#camera-sensitivity');
  const x = root.querySelector<HTMLInputElement>('#invert-horizontal');
  const y = root.querySelector<HTMLInputElement>('#invert-vertical');
  const mx = root.querySelector<HTMLInputElement>('#invert-move-horizontal');
  const my = root.querySelector<HTMLInputElement>('#invert-move-vertical');
  const side = root.querySelector<HTMLSelectElement>('#joystick-side');
  const close = root.querySelector<HTMLButtonElement>('.settings-close');
  const reducedMotion = root.querySelector<HTMLInputElement>('#reduced-motion');
  const highContrast = root.querySelector<HTMLInputElement>('#high-contrast');
  const textScale = root.querySelector<HTMLSelectElement>('#text-scale');
  if (!toggle || !panel || !quality || !reduced || !mute || !audioVolume || !music || !effects || !cameraMode || !sensitivity ||
      !x || !y || !mx || !my || !side || !close || !reducedMotion || !highContrast || !textScale) throw new Error('Settings UI missing');
  quality.value = options.quality;
  reduced.checked = options.reducedEffects;
  mute.checked = options.muted;
  audioVolume.value = String(options.audioVolume);
  music.value = String(options.musicVolume);
  effects.value = String(options.effectsVolume);
  cameraMode.value = options.cameraMode;
  sensitivity.value = String(options.sensitivity);
  x.checked = options.invertX;
  y.checked = options.invertY;
  mx.checked = options.invertMoveX;
  my.checked = options.invertMoveY;
  side.value = options.joystickSide;
  reducedMotion.checked = options.reducedMotion;
  highContrast.checked = options.highContrast;
  textScale.value = String(options.textScale);
  quality.addEventListener('change', () => {
    renderQuality = options.quality = quality.value as Quality;
    resetSampling();
    apply();
  });
  reduced.addEventListener('change', () => { options.reducedEffects = reduced.checked; apply(); });
  mute.addEventListener('change', () => { options.muted = mute.checked; apply(); });
  audioVolume.addEventListener('input', () => { options.audioVolume = clampPercent(Number(audioVolume.value), defaults.audioVolume); apply(); });
  music.addEventListener('input', () => { options.musicVolume = clampPercent(Number(music.value), defaults.musicVolume); apply(); });
  effects.addEventListener('input', () => { options.effectsVolume = clampPercent(Number(effects.value), defaults.effectsVolume); apply(); });
  cameraMode.addEventListener('change', () => { options.cameraMode = cameraMode.value === 'follow' ? 'follow' : 'world'; apply(); });
  sensitivity.addEventListener('input', () => { options.sensitivity = clampSensitivity(Number(sensitivity.value)); apply(); });
  x.addEventListener('change', () => { options.invertX = x.checked; apply(); });
  y.addEventListener('change', () => { options.invertY = y.checked; apply(); });
  mx.addEventListener('change', () => { options.invertMoveX = mx.checked; apply(); });
  my.addEventListener('change', () => { options.invertMoveY = my.checked; apply(); });
  side.addEventListener('change', () => { options.joystickSide = side.value === 'left' ? 'left' : 'right'; apply(); });
  const syncA11y = (patch: Partial<A11ySettings>) => {
    const next = updateA11y({ reducedMotion: options.reducedMotion, highContrast: options.highContrast, textScale: options.textScale, joystickLeft: options.joystickSide === 'left' }, patch);
    options.reducedMotion = next.reducedMotion;
    options.highContrast = next.highContrast;
    options.textScale = next.textScale;
    apply();
  };
  reducedMotion.addEventListener('change', () => syncA11y({ reducedMotion: reducedMotion.checked }));
  highContrast.addEventListener('change', () => syncA11y({ highContrast: highContrast.checked }));
  textScale.addEventListener('change', () => syncA11y({ textScale: clampTextScale(Number(textScale.value)) }));
  const setOpen = (open: boolean) => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(panel.hidden));
  close.addEventListener('click', () => setOpen(false));
  window.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  apply();
  return {
    updateResolution,
    adaptiveResolution,
    getQuality: () => renderQuality,
    resetSampling,
    getOptions: () => options,
    isReducedEffects: () => options.reducedEffects,
    onChange: listener => { listeners.push(listener); },
    mapMovement: axis => ({
      x: axis.x * (options.invertMoveX ? -1 : 1),
      y: axis.y * (options.invertMoveY ? -1 : 1)
    })
  };
}

