/** Collection codex helpers. Track found items by group. */

export type Entry = { id: string; group: string };

export function discover(found: string[], id: string): string[] {
  if (found.includes(id)) return found;
  return [...found, id];
}

export function foundInGroup(entries: Entry[], found: string[], group: string): number {
  return entries.filter((e) => e.group === group && found.includes(e.id)).length;
}

export function groupProgress(entries: Entry[], found: string[], group: string): number {
  const total = entries.filter((e) => e.group === group).length;
  if (total === 0) return 0;
  return Math.round((foundInGroup(entries, found, group) / total) * 100);
}
