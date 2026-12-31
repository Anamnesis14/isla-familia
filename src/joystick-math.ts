/**
 * Analogue movement: walk anywhere inside the visible circle.
 * Deliberately push past its outer rim to jog/run. Pointer capture allows
 * the thumb to travel outside the base, without moving the UI itself.
 */
export type StickMotion = {
  x: number; y: number; knobX: number; knobY: number; running: boolean; runIntensity: number;
};

export function resolveStick(dx: number, dy: number, width: number, wasRunning = false): StickMotion {
  if (![dx, dy, width].every(Number.isFinite) || width <= 0)
    return { x: 0, y: 0, knobX: 0, knobY: 0, running: false, runIntensity: 0 };
  const maxTravel = width * 0.43;
  const distance = Math.hypot(dx, dy);
  const clamped = Math.min(distance, maxTravel);
  const factor = distance > 0 ? clamped / distance : 0;
  const dead = width * .035, fullWalk = width * .29;
  const walk = Math.max(0, Math.min(1, (distance-dead)/(fullWalk-dead)));
  const strength = Math.pow(walk,.78);
  const normalizer = distance > 0 ? strength / distance : 0;
  // The DOM box radius is width/2. The run gate is outside that visible rim,
  // independent of the maximum knob travel or responsive joystick size.
  const running=distance >= width*(wasRunning?.47:.50);
  const t=running?Math.max(0,Math.min(1,(distance/width-.47)/.12)):0;
  const runIntensity=t*t*(3-2*t);
  return {
    x:dx*normalizer,y:dy*normalizer,knobX:dx*factor,knobY:dy*factor,
    running,runIntensity
  };
}
