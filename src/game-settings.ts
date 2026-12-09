import { ArcRotateCamera, ArcRotateCameraPointersInput, Engine } from '@babylonjs/core';

type Quality = 'battery' | 'balanced' | 'sharp';
type Options = { quality: Quality; invertX: boolean; invertY: boolean; invertMoveX: boolean; invertMoveY: boolean; joystickSide: 'right' | 'left' };
const STORAGE_KEY = 'isla-familia:graphics-v1';
const defaults: Options = { quality: 'balanced', invertX: false, invertY: false, invertMoveX: false, invertMoveY: false, joystickSide: 'right' };
const multipliers: Record<Quality, number> = { battery: 0.85, balanced: 1.4, sharp: 1.85 };

function readOptions(): Options {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') as Partial<Options>;
    return {
      quality: stored.quality === 'battery' || stored.quality === 'sharp' || stored.quality === 'balanced' ? stored.quality : defaults.quality,
      invertX: stored.invertX === true,
      invertY: stored.invertY === true,
      invertMoveX: stored.invertMoveX === true,
      invertMoveY: stored.invertMoveY === true,
      joystickSide: stored.joystickSide === 'left' ? 'left' : 'right'
    };
  } catch { return { ...defaults }; }
}

/** Phone-first graphics and touch-camera preferences, without third-party UI dependencies. */
export function createGameSettings(engine: Engine, camera: ArcRotateCamera): { updateResolution: () => void; mapMovement: (axis: {x: number; y: number}) => {x: number; y: number} } {
  const options = readOptions();
  const pointers = camera.inputs.attached.pointers as ArcRotateCameraPointersInput | undefined;
  const baseX = Math.abs(pointers?.angularSensibilityX || 1000);
  const baseY = Math.abs(pointers?.angularSensibilityY || 1000);
  const updateResolution = () => {
    // Babylon's hardwareScalingLevel is inverse pixel density.
    // Previous value exceeded 1 on high-DPI phones, producing fuzzy output.
    const density = Math.max(1, window.devicePixelRatio || 1);
    const scale = Math.min(density, multipliers[options.quality]);
    engine.setHardwareScalingLevel(1 / scale);
    engine.resize();
  };
  const apply = () => {
    document.documentElement.dataset.joystickSide = options.joystickSide;
    if (pointers) {
      pointers.angularSensibilityX = (options.invertX ? -1 : 1) * baseX;
      pointers.angularSensibilityY = (options.invertY ? -1 : 1) * baseY;
    }
    updateResolution();
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(options)); } catch { /* Private browsing may disable storage. */ }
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
      <label class="settings-check"><input type="checkbox" id="invert-horizontal"> Invert horizontal camera</label>
      <label class="settings-check"><input type="checkbox" id="invert-vertical"> Invert vertical camera</label>
      <div class="settings-heading">Movement Joystick</div>
      <label for="joystick-side">Joystick side</label>
      <select id="joystick-side"><option value="right">Right (default)</option><option value="left">Left</option></select>
      <label class="settings-check"><input type="checkbox" id="invert-move-horizontal"> Reverse joystick left/right</label>
      <label class="settings-check"><input type="checkbox" id="invert-move-vertical"> Reverse joystick forward/back</label>
      <p>Swipe the right side of the screen to look around. Use the left joystick to move.</p>
      <button type="button" class="settings-close">Close</button>
    </div>
  `;
  document.body.appendChild(root);
  const toggle = root.querySelector<HTMLButtonElement>('.settings-toggle');
  const panel = root.querySelector<HTMLDivElement>('.settings-panel');
  const quality = root.querySelector<HTMLSelectElement>('#graphics-quality');
  const x = root.querySelector<HTMLInputElement>('#invert-horizontal');
  const y = root.querySelector<HTMLInputElement>('#invert-vertical');
  const mx = root.querySelector<HTMLInputElement>('#invert-move-horizontal');
  const my = root.querySelector<HTMLInputElement>('#invert-move-vertical');
  const side = root.querySelector<HTMLSelectElement>('#joystick-side');
  const close = root.querySelector<HTMLButtonElement>('.settings-close');
  if (!toggle || !panel || !quality || !x || !y || !mx || !my || !side || !close) throw new Error('Settings UI missing');
  quality.value = options.quality;
  x.checked = options.invertX;
  y.checked = options.invertY;
  mx.checked = options.invertMoveX;
  my.checked = options.invertMoveY;
  side.value = options.joystickSide;
  quality.addEventListener('change', () => {
    options.quality = quality.value as Quality;
    apply();
  });
  x.addEventListener('change', () => { options.invertX = x.checked; apply(); });
  y.addEventListener('change', () => { options.invertY = y.checked; apply(); });
  mx.addEventListener('change', () => { options.invertMoveX = mx.checked; apply(); });
  my.addEventListener('change', () => { options.invertMoveY = my.checked; apply(); });
  side.addEventListener('change', () => { options.joystickSide = side.value === 'left' ? 'left' : 'right'; apply(); });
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
    mapMovement: axis => ({
      x: axis.x * (options.invertMoveX ? -1 : 1),
      y: axis.y * (options.invertMoveY ? -1 : 1)
    })
  };
}
