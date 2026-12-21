// Small vector illustrations share a single palette and scale without texture downloads.
const art = {
  player:'<circle cx="16" cy="16" r="16" fill="#55928d"/><path d="M4 33Q5 23 16 23T28 33" fill="#ffae52"/><path d="M6 14q0-11 10-11t10 11v4q0 9-10 9T6 18Z" fill="#f6bd8c"/><path d="M5 17Q1 3 15 4q14-3 12 13l-5-5-14 1Z" fill="#443237"/><path d="M4 11Q4 2 16 2T28 12L5 14Z" fill="#329594"/><path d="M4 11Q22 9 31 12Q28 15 4 14Z" fill="#ffd16a"/><path d="M14 5h4v4h-4z" fill="#fff4c7"/><path d="M12 17v2m9-2v2m-7 3q2 2 5 0" fill="none" stroke="#492f32" stroke-width="1.7"/>',
  routes:'<path d="M7 25C21 27 27 22 16 18S6 12 20 8" stroke="#fff0ba" stroke-width="2.3" stroke-dasharray="2 4" fill="none"/><circle cx="7" cy="25" r="4" fill="#55dec1"/><path d="M24 18S17 11 17 7a7 7 0 1114 0q0 4-7 11" fill="#fb9965"/><circle cx="24" cy="7" r="3" fill="#fff4c8"/>',
  plots:'<path fill="#f2cf8f" d="M5 14h22v14H5Z"/><path d="M1 15 16 3l15 12-3 3-12-9L4 18Z" fill="#fb8662"/><path fill="#925232" d="M12 19h8v10h-8z"/><path d="M2 29h28" stroke="#96ce82" stroke-width="3"/>',
  market:'<path fill="#ffd28b" d="M4 10h24v18H4Z"/><path fill="#884c37" d="M7 14h18v9H7Z"/><path fill="#ff8365" d="M6 4h20l4 9a4 4 0 01-7 1q-4 4-7 0-4 4-7 0-4 3-7-1Z"/><path d="m11 4-2 10q3 4 7 0V4m5 0 2 10q3 4 7-1l-4-9" fill="#ffedbb"/><path d="M3 23h26" stroke="#63cfaa" stroke-width="3"/>',
  bag:'<path d="M11 9V6q0-6 10 0v3" stroke="#ffd779" stroke-width="3" fill="none"/><rect x="5" y="7" width="22" height="22" rx="5" fill="#b4663c"/><path d="M5 9q10-8 22 0v5l-11 5-11-5" fill="#f3ab56"/><path d="M9 16v9m14-9v9" stroke="#ffe694" stroke-width="2.7"/><rect x="14" y="15" width="4" height="5" fill="#58d4bd"/>',
  eat:'<path d="M5 17q-1-8 6-8 4-8 11 0 7 0 6 8" fill="#fff2c8"/><path d="m2 16 28 0q-4 15-14 13T2 16" fill="#59c5b2"/><path d="M4 19h24m-16 10h8" stroke="#ffdb81" stroke-width="2"/><path d="M14 12Q11 2 25 3q-3 9-11 9" fill="#76ba47"/>',
  map:'<path d="M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4Z" fill="#f6d397"/><path d="M11 3 21 7v22l-10-4" fill="#75c5ae"/><path d="m5 22 9-10 5 7 7-9" stroke="#a65838" stroke-width="2" stroke-dasharray="3 3" fill="none"/><circle cx="25" cy="10" r="3" fill="#db6349"/>',
  look:'<path d="M2 16Q16-4 30 16 16 36 2 16" fill="#ffefbe"/><circle cx="16" cy="16" r="8" fill="#50cdbd"/><circle cx="16" cy="16" r="4.5" fill="#19364a"/><circle cx="18" cy="14" r="2" fill="white"/>',
  help:'<path d="M3 6q7-3 13 2 6-5 13-2v21q-6-3-13 1-7-4-13-1Z" fill="#f8cf85"/><path d="M16 8v19m-9-15 5 1m-5 4 5 1m8-5 5-1m-5 6 5-1" fill="none" stroke="#86502f" stroke-width="2"/>',
  settings:'<path d="M16 4v24M4 16h24M7 7l18 18M7 25 25 7" stroke="#f5ca76" stroke-width="5"/><circle cx="16" cy="16" r="10" fill="#ffe7a9"/><circle cx="16" cy="16" r="6" fill="#26747d"/><circle cx="16" cy="16" r="3" fill="#82e1d2"/>',
  use:'<path d="m16 1 4 11 11 4-11 4-4 11-4-11-11-4 11-4Z" fill="#fff5cb"/><circle cx="16" cy="16" r="4" fill="#de863e"/>',
  compass:'<path d="M16 1 23 21 16 17 9 21Z" fill="#ffdf86"/><path d="M16 31 9 21l7-4 7 4Z" fill="#63d0bb"/>'
};
export function icon(name:keyof typeof art) {
  return `<svg viewBox="0 0 32 32" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${art[name]}</svg>`;
}
