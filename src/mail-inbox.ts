/** Mail inbox helpers. Stores notices and gift claims. */

export type Mail = { id: string; to: string; subject: string; body: string; day: number; claimed: boolean };

export function addMail(box: Mail[], mail: Mail): Mail[] {
  if (box.some((m) => m.id === mail.id)) return box;
  return [...box, mail];
}

export function unreadCount(box: Mail[]): number {
  return box.filter((m) => !m.claimed).length;
}

export function claimMail(box: Mail[], id: string): Mail[] {
  return box.map((m) => (m.id === id && !m.claimed ? { ...m, claimed: true } : m));
}

export function recentMail(box: Mail[], limit = 20): Mail[] {
  return [...box].sort((a, b) => b.day - a.day).slice(0, Math.max(0, limit));
}
