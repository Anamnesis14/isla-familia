import { resolveStick } from './joystick-math.ts';

/** One-pointer, two-ring mobile stick. Inside walks; beyond the outer rim runs. */
export class MobileControls {
  private axisX = 0;
  private axisY = 0;
  private running = false;
  private runIntensity = 0;
  private activePointer: number | null = null;
  private readonly knob: HTMLElement;
  private readonly base: HTMLElement;

  constructor() {
    const root = document.createElement('div');
    root.className = 'mobile-ui';
    root.innerHTML = [
      '<div class="stick-base" aria-label="Walk inside the circle; push beyond the outer rim to run">',
      '<div class="stick-run-ring" aria-hidden="true"><span>RUN</span></div>',
      '<div class="stick-move-zone" aria-hidden="true"></div>',
      '<div class="stick-knob"></div>',
      '</div>'
    ].join('');
    document.body.appendChild(root);
    const base = root.querySelector<HTMLElement>('.stick-base');
    const knob = root.querySelector<HTMLElement>('.stick-knob');
    if (!base || !knob) throw new Error('Movement joystick missing');
    this.base = base;
    this.knob = knob;

    const move = (event: PointerEvent) => {
      if (event.pointerId !== this.activePointer) return;
      const box = base.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const state = resolveStick(dx, dy, box.width, this.running);
      this.axisX = state.x;
      this.axisY = state.y;
      this.running = state.running;
      this.runIntensity = state.runIntensity;
      base.classList.toggle('running', this.running);
      this.knob.style.transform = 'translate(' + state.knobX + 'px,' + state.knobY + 'px)';
    };
    base.addEventListener('pointerdown', event => {
      if (this.activePointer !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
      event.preventDefault();
      this.activePointer = event.pointerId;
      // A canceled pointer can disappear before capture is established.
      // Never leave a stale movement state if the browser rejects capture.
      try { base.setPointerCapture(event.pointerId); }
      catch { this.reset(); return; }
      move(event);
    });
    base.addEventListener('pointermove', event => {
      if (this.activePointer !== event.pointerId) return;
      event.preventDefault();
      move(event);
    });
    const release = (event: PointerEvent) => {
      if (event.pointerId === this.activePointer) this.reset();
    };
    base.addEventListener('pointerup', release);
    base.addEventListener('pointercancel', release);
    base.addEventListener('lostpointercapture', release);
    window.addEventListener('blur', () => this.reset());
    window.addEventListener('resize', () => {
      // Releasing on a viewport change prevents a fixed thumb coordinate from
      // becoming an unintended run after rotation or browser UI resizing.
      if (this.activePointer !== null) this.reset();
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.reset(); });
  }

  getMovement(): { x: number; y: number } { return { x: this.axisX, y: this.axisY }; }
  isRunning(): boolean { return this.running; }
  getRunIntensity(): number { return this.runIntensity; }

  reset(): void {
    const pointer = this.activePointer;
    // Clear the owner before releasing: lostpointercapture may dispatch
    // synchronously. Modal opens, backgrounding and rotation share this path.
    this.activePointer = null;
    if (pointer !== null && this.base.hasPointerCapture(pointer)) {
      try { this.base.releasePointerCapture(pointer); } catch { /* canceled already */ }
    }
    this.axisX = 0;
    this.axisY = 0;
    this.running = false;
    this.runIntensity = 0;
    this.knob.style.transform = 'translate(0px,0px)';
    this.base.classList.remove('running');
  }
}
