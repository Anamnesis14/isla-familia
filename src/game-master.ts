/** Game Master helpers (§30). Audit and control. */

export type GmAction = { actor: string; action: string; target?: string; note?: string; at: number };

export const GM_ACTIONS: string[] = [
  'open-activity', 'close-activity', 'schedule', 'pause', 'run-contest',
  'announce', 'countdown', 'freeze', 'finalize', 'export', 'recover-player',
];

export function makeGmAction(actor: string, action: string, target?: string, note?: string, nowMs = Date.now()): GmAction {
  return { actor, action, target, note, at: nowMs };
}

export function isValidGmAction(action: string): boolean {
  return GM_ACTIONS.includes(action);
}

export function appendGmLog(log: GmAction[], entry: GmAction, limit = 1000): GmAction[] {
  const next = [...log, entry];
  if (next.length > limit) next.splice(0, next.length - limit);
  return next;
}
