/** Bilingual guidance helpers (§25). */

export type GuidanceLine = { en: string; tl: string };

export function line(en: string, tl: string): GuidanceLine {
  return { en, tl };
}

export function pick(line: GuidanceLine, lang: 'en' | 'tl'): string {
  return lang === 'tl' ? line.tl : line.en;
}

export function both(line: GuidanceLine): string {
  return line.en + ' / ' + line.tl;
}
