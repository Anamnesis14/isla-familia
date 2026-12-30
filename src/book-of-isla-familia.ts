/** Book of Isla Familia helpers (§26). Entries unlock progressively. */

export type BookEntry = {
  id: string;
  category: string;
  title: string;
  discovered: boolean;
  newFlag: boolean;
};

export const BOOK_CATEGORIES: string[] = [
  'characters', 'stats', 'levels', 'magic', 'skills', 'companions', 'monsters',
  'wildlife', 'bosses', 'weapons', 'gear', 'islands', 'transport', 'farming',
  'fishing', 'crafting', 'cooking', 'housing', 'trade', 'combat', 'pvp', 'lp',
  'rankings', 'achievements',
];

export function unlockEntry(entries: BookEntry[], id: string): BookEntry[] {
  return entries.map((e) => (e.id === id ? { ...e, discovered: true, newFlag: true } : e));
}

export function markSeen(entries: BookEntry[], id: string): BookEntry[] {
  return entries.map((e) => (e.id === id ? { ...e, newFlag: false } : e));
}

export function searchEntries(entries: BookEntry[], query: string): BookEntry[] {
  const q = (query || '').trim().toLowerCase();
  if (!q) return entries;
  return entries.filter((e) => e.title.toLowerCase().includes(q) || e.category.toLowerCase().includes(q));
}

export function newEntriesCount(entries: BookEntry[]): number {
  return entries.filter((e) => e.discovered && e.newFlag).length;
}

export function entriesByCategory(entries: BookEntry[], category: string): BookEntry[] {
  return entries.filter((e) => e.category === category);
}

export function completionPercent(entries: BookEntry[]): number {
  if (!entries.length) return 0;
  const discovered = entries.filter((e) => e.discovered).length;
  return Math.round((discovered / entries.length) * 100);
}
