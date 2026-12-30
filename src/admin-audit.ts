/** Admin audit log helpers (§§35-53). */

export type AuditEntry = {
  id: string;
  actor: string;
  action: string;
  target?: string;
  at: number;
  note?: string;
};

export function makeAuditEntry(actor: string, action: string, target?: string, note?: string, nowMs = Date.now()): AuditEntry {
  return { id: actor + ':' + action + ':' + nowMs, actor, action, target, at: nowMs, note };
}

export function appendAudit(log: AuditEntry[], entry: AuditEntry, limit = 500): AuditEntry[] {
  const next = [...log, entry];
  if (next.length > limit) return next.slice(next.length - limit);
  return next;
}
