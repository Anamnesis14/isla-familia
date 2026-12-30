/** Player feedback helpers. Keep short reports with a simple status. */

export type Report = { id: string; text: string; day: number; status: 'new' | 'read' | 'closed' };

export function cleanText(text: string, max = 400): string {
  return text.trim().slice(0, max);
}

export function makeReport(id: string, text: string, day: number): Report | null {
  const clean = cleanText(text);
  if (!clean) return null;
  return { id, text: clean, day, status: 'new' };
}

export function setStatus(reports: Report[], id: string, status: Report['status']): Report[] {
  return reports.map((r) => (r.id === id ? { ...r, status } : r));
}

export function openCount(reports: Report[]): number {
  return reports.filter((r) => r.status === 'new').length;
}
