/**
 * Shared locomotion tuning for the explorer. Pure math so Node tests can
 * verify the jump arc, buffering and frame-rate independence.
 */
export type LocomotionState = {
  /** Height above the walk surface in metres. */
  y: number;
  /** Vertical speed in metres per second (positive is up). */
  vy: number;
  grounded: boolean;
  /** Seconds left in the jump input buffer. */
  buffer: number;
  /** 0..1 strength of the landing event from the last step. */
  landImpact: number;
};

/** Jump speed (m/s), gravity (m/s²) and input buffer (s). Apex is about 1.07 m. */
export const JUMP = { speed: 5.35, gravity: 13.4, buffer: 0.14 };
/** Ground speed thresholds (m/s) that choose the walk and run gait. */
export const GAIT_SPEED = { walk: 0.35, run: 4.2 };

export function createLocomotion(): LocomotionState {
  return { y: 0, vy: 0, grounded: true, buffer: 0, landImpact: 0 };
}

/**
 * Advance the jump state by one frame. The vertical step uses the
 * constant-acceleration formula, so the same arc plays at any frame rate.
 * A jump pressed shortly before landing is remembered and fires on landing.
 */
export function stepLocomotion(state: LocomotionState, dt: number, wantJump: boolean) {
  const step = Math.max(0, Math.min(0.05, dt));
  let launched = false;
  let landed = 0;
  if (wantJump) state.buffer = JUMP.buffer;
  else state.buffer = Math.max(0, state.buffer - step);
  const launch = () => {
    state.vy = JUMP.speed;
    state.grounded = false;
    state.buffer = 0;
    launched = true;
  };
  if (state.grounded && state.buffer > 0) launch();
  if (!state.grounded) {
    state.y += state.vy * step - 0.5 * JUMP.gravity * step * step;
    state.vy -= JUMP.gravity * step;
    if (state.y <= 0) {
      landed = Math.min(1, Math.max(0, -state.vy / JUMP.speed));
      state.y = 0;
      state.vy = 0;
      state.grounded = true;
      if (state.buffer > 0) launch();
    }
  }
  state.landImpact = landed;
  return { launched, landed };
}
