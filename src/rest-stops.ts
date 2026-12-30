/** Rest stop helpers. Sitting on a bench restores stamina. */

export type RestState = { stamina: number; resting: boolean };

export const MAX_STAMINA = 100;

export function rest(state: RestState, seconds: number): RestState {
  const gain = Math.max(0, seconds) * 5;
  return { stamina: Math.min(MAX_STAMINA, state.stamina + gain), resting: true };
}

export function wake(state: RestState): RestState {
  return { ...state, resting: false };
}

export function canRun(state: RestState): boolean {
  return state.stamina > 0;
}
