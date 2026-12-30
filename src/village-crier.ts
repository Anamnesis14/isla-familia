/** Village crier helpers. The crier tells players about village news. */

export type NewsItem = { id: string; text: string; day: number; pinned?: boolean };

export function postNews(list: NewsItem[], item: NewsItem): NewsItem[] {
  if (list.some((n) => n.id === item.id)) return list;
  return [...list, { ...item }];
}

export function latestNews(list: NewsItem[], limit = 3): NewsItem[] {
  const sorted = list.slice().sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return b.day - a.day;
  });
  return sorted.slice(0, Math.max(0, limit));
}

export function newsOnDay(list: NewsItem[], day: number): NewsItem[] {
  return list.filter((n) => n.day === day);
}
