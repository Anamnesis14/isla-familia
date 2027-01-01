/** Distance-synchronized gait and combat animation curves for heroes, enemies and companions. */
const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo);

/** Advance a gait phase by actual travel distance, so feet never slide. */
export function advanceGait(phase: number, distance: number, stride = 0.95): number {
  const d = Math.max(0, Number.isFinite(distance) ? distance : 0);
  const s = Math.max(0.2, stride);
  return (((phase + (d / s) * Math.PI) % TAU) + TAU) % TAU;
}

export type GaitPose = {
  leftLeg: number;
  rightLeg: number;
  leftArm: number;
  rightArm: number;
  kneeBend: number;
  bob: number;
  lean: number;
};

/** Walk/run cycle with knee flexion on the recovery pass and opposite arm swing. */
export function gaitPose(phase: number, pace: number): GaitPose {
  const p = clamp(pace, 0, 1);
  const swing = Math.sin(phase);
  const recoveryLeft = Math.max(0, Math.cos(phase));
  const recoveryRight = Math.max(0, -Math.cos(phase));
  return {
    leftLeg: swing * (0.35 + 0.45 * p),
    rightLeg: -swing * (0.35 + 0.45 * p),
    leftArm: -swing * (0.28 + 0.4 * p),
    rightArm: swing * (0.28 + 0.4 * p),
    kneeBend: (recoveryLeft + recoveryRight) * (0.25 + 0.55 * p),
    bob: Math.abs(Math.sin(phase)) * (0.03 + 0.05 * p),
    lean: p * 0.12,
  };
}

/** Footfall happens once per half cycle. */
export function footfall(prevPhase: number, nextPhase: number): boolean {
  const half = Math.PI;
  const crossed = Math.floor(nextPhase / half) !== Math.floor(prevPhase / half);
  return crossed || nextPhase < prevPhase;
}

export type AttackPose = { forward: number; lift: number; twist: number; armSwing: number };

/** Weighty melee lunge: quick extension, short hold, easy recovery. */
export function attackPose(progress: number): AttackPose {
  const t = clamp(progress, 0, 1);
  const strike = t < 0.35 ? t / 0.35 : t < 0.6 ? 1 : Math.max(0, 1 - (t - 0.6) / 0.4);
  return { forward: strike * 0.42, lift: Math.sin(strike * Math.PI) * 0.08, twist: strike * 0.36, armSwing: strike };
}

/** Casting: both hands rise, a soft glow peaks in the middle. */
export function castPose(progress: number): { raise: number; glow: number; stance: number } {
  const t = clamp(progress, 0, 1);
  const raise = Math.sin(Math.min(1, t * 1.25) * (Math.PI / 2));
  return { raise, glow: Math.sin(Math.PI * t), stance: 0.88 };
}

/** Blocking: braced arms and a slight crouch. */
export function blockPose(progress: number): { armRaise: number; crouch: number } {
  const t = clamp(progress, 0, 1);
  return { armRaise: Math.min(1, t * 3.5), crouch: Math.min(1, t * 3) * 0.18 };
}

/** Dodge roll: low tuck with a quick sideways lean. */
export function dodgePose(progress: number): { roll: number; lean: number; lift: number } {
  const t = clamp(progress, 0, 1);
  return { roll: Math.sin(Math.PI * t) * TAU * 0.5, lean: Math.sin(Math.PI * t) * 0.6, lift: Math.sin(Math.PI * t) * 0.12 };
}

/** Damage reaction: short recoil, never a long stun lock. */
export function hitPose(progress: number): { recoil: number; tilt: number } {
  const t = clamp(progress, 0, 1);
  const s = t < 0.25 ? t / 0.25 : Math.max(0, 1 - (t - 0.25) / 0.75);
  return { recoil: s * 0.24, tilt: s * 0.2 };
}

export function turnToward(current: number, target: number, dt: number, rate = 10): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  const k = 1 - Math.exp(-Math.max(0, rate) * Math.max(0, Math.min(0.1, dt)));
  return current + diff * k;
}

/** Cloth, hair and capes lag behind speed and turns, then settle. */
export function clothFollow(
  state: { pitch: number; roll: number },
  speed: number,
  turn: number,
  phase: number,
  dt: number,
): { pitch: number; roll: number } {
  const step = Math.max(0, Math.min(0.1, dt));
  const pace = clamp(speed / 8.5, 0, 1);
  const flutter = Math.sin(phase * 2) * 0.025 * pace;
  const targetPitch = 0.04 + 0.26 * pace + flutter;
  const targetRoll = -clamp(turn, -6, 6) * 0.045 + Math.cos(phase) * 0.03 * pace;
  const k = 1 - Math.exp(-8 * step);
  return {
    pitch: state.pitch + (targetPitch - state.pitch) * k,
    roll: state.roll + (targetRoll - state.roll) * k,
  };
}

/** Smooth weapon draw and stow between 0 (hip or back socket) and 1 (hand). */
export function weaponDraw(current: number, wanted: boolean, dt: number, drawTime = 0.13, returnTime = 0.24): number {
  const step = Math.max(0, Math.min(0.1, dt));
  const c = clamp(current, 0, 1);
  if (wanted) return clamp(c + step / Math.max(0.02, drawTime), 0, 1);
  return clamp(c - step / Math.max(0.02, returnTime), 0, 1);
}

/** Blade trail visibility only while the weapon is really drawn and swinging. */
export function trailStrength(draw: number, progress: number): number {
  const d = clamp(draw, 0, 1);
  const t = clamp(progress, 0, 1);
  return d * Math.sin(Math.PI * t);
}
