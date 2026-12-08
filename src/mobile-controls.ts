/** Landscape-phone joystick and press-to-run controls; no external assets or licenses. */
export class MobileControls {
  private axisX = 0;
  private axisY = 0;
  private running = false;
  private activePointer: number | null = null;
  private readonly knob: HTMLElement;
  private readonly runButton: HTMLButtonElement;

  constructor() {
    const root = document.createElement('div');
    root.className = 'mobile-ui';
    root.innerHTML = '<div class="stick-base" aria-label="Move character with virtual joystick"><div class="stick-knob"></div></div><button class="run-button" type="button" aria-label="Hold to run">RUN</button>';
    document.body.appendChild(root);
    const base = root.querySelector<HTMLElement>('.stick-base');
    const knob = root.querySelector<HTMLElement>('.stick-knob');
    const run = root.querySelector<HTMLButtonElement>('.run-button');
    if (!base || !knob || !run) throw new Error('Mobile controls missing');
    this.knob = knob;
    this.runButton = run;

    const move = (event: PointerEvent) => {
      if (event.pointerId !== this.activePointer) return;
      const bounds = base.getBoundingClientRect();
      const radius = bounds.width * 0.34;
      const dx = event.clientX - (bounds.left + bounds.width / 2);
      const dy = event.clientY - (bounds.top + bounds.height / 2);
      const distance = Math.hypot(dx, dy);
      const scale = distance > radius ? radius / distance : 1;
      this.axisX = radius ? (dx * scale) / radius : 0;
      this.axisY = radius ? (dy * scale) / radius : 0;
      this.knob.style.transform = 'translate(' + (this.axisX * radius) + 'px,' + (this.axisY * radius) + 'px)';
    };
    base.addEventListener('pointerdown', event => {
      if (this.activePointer !== null) return;
      event.preventDefault();
      this.activePointer = event.pointerId;
      base.setPointerCapture(event.pointerId);
      move(event);
    });
    base.addEventListener('pointermove', event => { if (this.activePointer === event.pointerId) { event.preventDefault(); move(event); } });
    const release = (event: PointerEvent) => {
      if (this.activePointer !== event.pointerId) return;
      this.activePointer = null;
      this.axisX = 0;
      this.axisY = 0;
      this.knob.style.transform = 'translate(0px,0px)';
    };
    base.addEventListener('pointerup', release);
    base.addEventListener('pointercancel', release);
    base.addEventListener('lostpointercapture', release);

    run.addEventListener('pointerdown', event => {
      event.preventDefault();
      run.setPointerCapture(event.pointerId);
      this.running = true;
      run.classList.add('pressed');
    });
    const releaseRun = () => { this.running = false; run.classList.remove('pressed'); };
    run.addEventListener('pointerup', releaseRun);
    run.addEventListener('pointercancel', releaseRun);
    run.addEventListener('lostpointercapture', releaseRun);
    window.addEventListener('blur', () => this.reset());
  }

  getMovement(): { x: number; y: number } { return { x: this.axisX, y: this.axisY }; }
  isRunning(): boolean { return this.running; }

  reset(): void {
    this.axisX = 0;
    this.axisY = 0;
    this.running = false;
    this.activePointer = null;
    this.knob.style.transform = 'translate(0px,0px)';
    this.runButton.classList.remove('pressed');
  }
}
