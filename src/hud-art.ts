// The same stroke weight and soft fills keep the dock legible over moving scenery.
const art = {
  slash:'<path d="M7 14 17 3l4-1-1 5L10 17Z" fill="#cbefff"/><path d="m5 12 7 7M3 21l5-5" stroke="#ffd581" stroke-width="3"/>',
  cleave:'<path d="M4 20 18 4M20 20 6 4" stroke="#ffca8b" stroke-width="3"/><path d="M3 9 2 2l7 1-3 5ZM21 9l1-7-7 1 3 5Z" fill="#ffc19d"/>',
  guard:'<path d="M12 2 3 6q0 12 9 16 9-4 9-16Z" fill="#cd862d" stroke="#ffe794"/><path d="M12 6v11M8 10h8"/>',
  dash:'<path d="M4 3h15L9 13h10L5 22l5-7H4l8-9H4Z" fill="#68e3ff"/><path d="M2 10h4m-5 8h3"/>',
  pet:'<path d="m4 10 1-7 5 4h4l5-4 1 7a9 8 0 1 1-16 0Z" fill="#f9af67"/><path d="M8 12v2m8-2v2m-5 2h2" stroke="#492819"/>',
  catch:'<path d="M8 8V6a4 4 0 0 1 8 0v2M5 8h14l-2 12H7Z" fill="#eda539"/><path d="M12 11v6m-3-3h6"/>',
  recall:'<path d="m9 4-6 6 6 6m-5-6h10q7 0 7 6t-10 5"/>',
  camera:'<path d="m8 6 2-3h4l2 3h3.5A2.5 2.5 0 0 1 22 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 17.5v-9A2.5 2.5 0 0 1 4.5 6Z" fill="currentColor" fill-opacity=".18"/><circle cx="12" cy="13" r="4"/>',
  routes: '<path d="M5 6v15M5 6c4-6 9 4 15-2v10c-6 6-11-4-15 2Z" fill="currentColor" fill-opacity=".2"/><path d="M2.5 21h5"/>',
  plots: '<path d="m3 10 7.7-6.4a2 2 0 0 1 2.6 0L21 10v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Z" fill="currentColor" fill-opacity=".15"/><path d="M9 21v-5a3 3 0 0 1 6 0v5"/>',
  market: '<path d="M4 12v6a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-6M9 21v-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4"/><path d="M2 9 4.5 3h15L22 9a3.35 3.35 0 0 1-6.67 0 3.34 3.34 0 0 1-6.66 0A3.35 3.35 0 0 1 2 9ZM9.5 3l-.83 6M14.5 3l.83 6" fill="currentColor" fill-opacity=".2"/>',
  bag: '<path d="M9 6V5a3 3 0 0 1 6 0v1M4 18v-6a8 7 0 0 1 16 0v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3Z" fill="currentColor" fill-opacity=".13"/><path d="M7.5 21v-5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v5m-6-12h3"/>',
  eat: '<path d="M2 11h20c-.4 5-4.6 9-10 9S2.4 16 2 11Z" fill="currentColor" fill-opacity=".2"/><path d="M8 21h8M5 11a3 3 0 0 1 4-3c.8-3 4.5-3 5.7-.3A3.7 3.7 0 0 1 19 11m-5-4.5 5-4m-1.5 6 4.5-3"/>',
  map: '<path d="m2.5 6 6-3v15l-6 3Zm13 0 6-3v15l-6 3Z" fill="currentColor" fill-opacity=".19"/><path d="m8.5 3 7 3m-7 12 7 3"/>',
  look: '<path d="M2 12c2-4.5 5.6-7 10-7s8 2.5 10 7c-2 4.5-5.6 7-10 7S4 16.5 2 12Z" fill="currentColor" fill-opacity=".12"/><circle cx="12" cy="12" r="3.5"/>',
  help: '<circle cx="12" cy="12" r="9.3" fill="currentColor" fill-opacity=".11"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/>',
  settings: '<path d="m9.6 4 .8-2h3.2l.8 2 2.7 1.6 2.2-.3 1.6 2.8-1.3 1.8v4.2l1.3 1.8-1.6 2.8-2.2-.3-2.7 1.6-.8 2h-3.2l-.8-2-2.7-1.6-2.2.3-1.6-2.8 1.3-1.8V9.9L3.1 8.1l1.6-2.8 2.2.3Z" fill="currentColor" fill-opacity=".12"/><circle cx="12" cy="12" r="3.3"/>',
  use: '<path d="M10 3c1.1 6.5 2.4 7.9 9 9-6.6 1.1-7.9 2.4-9 9-1.1-6.6-2.4-7.9-9-9 6.6-1.1 7.9-2.5 9-9Z" fill="currentColor"/><path d="M19 2v6m-3-3h6m-3 12v4m-2-2h4"/>',
  compass: '<path d="M12 2 20 21 12 17 4 21Z" fill="currentColor" stroke-width="1.3"/><path d="M12 4v12L6 19Z" fill="#157f85" fill-opacity=".48" stroke="none"/>',
  heart: '<path d="M12 21C-8 7 7-2 12 7c5-9 20 0 0 14Z" fill="currentColor"/>',
  coin: '<circle cx="12" cy="12" r="9.5" fill="currentColor" fill-opacity=".4"/><path d="m12 7 3.7 5-3.7 5-3.7-5Z" fill="currentColor" stroke="none"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>'
};

const portrait = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <defs><linearGradient id="isla-sky" x2=".8" y2="1"><stop stop-color="#c1ffea"/><stop offset="1" stop-color="#50b7ce"/></linearGradient></defs>
  <circle cx="24" cy="24" r="24" fill="url(#isla-sky)"/>
  <path fill="#ec6954" d="M5 49c2-15 34-15 38 0"/><path fill="#a83837" d="M16 39q8 9 16 0l-8-3Z"/>
  <path fill="#e7a276" d="M19 31h10v7q-5 7-10 0Z"/>
  <path fill="#ffca95" d="M10 23C2 20 5 32 12 30c2 11 22 12 25-1 8 1 8-10 1-7l-3-11H13Z"/>
  <path fill="#432d32" d="M9 25Q2 15 10 10L8 7l6 1Q22 1 30 6q13 0 9 18l-3 2-2-10-6-2q-3 5-13 6l3-4-5 3-1 8Z"/>
  <path fill="#71413b" d="M11 15Q14 3 30 9q-12 0-19 6"/>
  <g fill="#3c2931"><ellipse cx="18" cy="25" rx="1.6" ry="2.5"/><ellipse cx="31" cy="25" rx="1.6" ry="2.5"/></g>
  <path stroke="#a55247" fill="none" stroke-linecap="round" stroke-width="1.5" d="M22 31q2.5 2.5 5 0"/>
  <path stroke="#f29b7d" stroke-width="2.4" stroke-linecap="round" d="M14 29h3m15 0h2"/>
</svg>`;
export function icon(name:keyof typeof art|'player') {
  if(name==='player')return portrait;
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${art[name]}</svg>`;
}
