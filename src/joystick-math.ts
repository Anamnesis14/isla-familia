/**
 * Two-zone analogue mobile stick.
 * Inner ring = walking; crossing the visible outer rim = running.
 * Hysteresis prevents flicker when a finger straddles the boundary.
 */
export type StickMotion = {
  x: number; y: number; knobX: number; knobY: number; running: boolean;
};

export function resolveStick(dx: number, dy: number, width: number, wasRunning = false): StickMotion {
  if (![dx, dy, width].every(Number.isFinite) || width <= 0)
    return { x: 0, y: 0, knobX: 0, knobY: 0, running: false };
  const maxTravel = width * 0.385;
  const walkTravel = maxTravel * 0.72;
  const distance = Math.hypot(dx, dy);
  const clamped = Math.min(distance, maxTravel);
  const factor = distance > 0 ? clamped / distance : 0;
  const maxAxis = Math.min(1, distance / walkTravel);
  const normalizer = distance > 0 ? maxAxis / distance : 0;
  const runBoundary = wasRunning ? maxTravel * 0.75 : maxTravel * 0.85;
  return {
    x: dx * normalizer,
    y: dy * normalizer,
    knobX: dx * factor,
    knobY: dy * factor,
    running: distance >= runBoundary
  };
}
