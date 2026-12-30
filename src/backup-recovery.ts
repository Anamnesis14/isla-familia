/** Backup and recovery helpers. */

export type Snapshot = { id: string; at: number; data: string };

export function makeSnapshot(id: string, data: string, nowMs = Date.now()): Snapshot {
  return { id, at: nowMs, data };
}

export function latest(snapshots: Snapshot[]): Snapshot | null {
  if (snapshots.length === 0) return null;
  return [...snapshots].sort((a, b) => b.at - a.at)[0];
}

export function restore(snapshots: Snapshot[], id: string): string | null {
  const s = snapshots.find((x) => x.id === id);
  return s ? s.data : null;
}
