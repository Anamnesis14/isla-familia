import './coin-rewards.css';

type CoinEconomy = {
  isSignedIn(): boolean;
    earn(source: string, key?: string): Promise<{ awarded: number; ok: boolean; error?: string; retryIn?: number; currency?: string }>;
    earnXp?(source: string, key?: string): Promise<{ ok: boolean; awarded: number; level: number; leveledUp: boolean }>; };

export type CoinRewards = {
  earn(source: string, opts: { key?: string; label: string }): Promise<{ ok: boolean; awarded: number }>;
  note(text: string): void;
};

export function createCoinRewards(economy: CoinEconomy): CoinRewards {
  const note = document.createElement('div');
  note.className = 'coin-note';
  note.hidden = true;
  note.setAttribute('aria-live', 'polite');
  document.body.appendChild(note);

  let hideTimer = 0;
  let currentClass = '';

  function show(text: string, kind: 'reward' | 'cooldown' | 'info' | 'claimed' = 'reward') {
    note.classList.remove('cooldown', 'claimed');
    if (kind === 'cooldown') note.classList.add('cooldown');
    if (kind === 'claimed') note.classList.add('claimed');
    note.textContent = text;
    note.hidden = false;
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => { note.hidden = true; }, 3200);
  }

  // Local gate to avoid spamming the server with rapid repeats (e.g. Arnis strikes).
  const nextAllowed: Record<string, number> = {};

  async function earn(source: string, opts: { key?: string; label: string }): Promise<{ ok: boolean; awarded: number }> {
    if (!economy.isSignedIn()) return { ok: false, awarded: 0 };
    const gateKey = opts.key ? source + ':' + opts.key : source;
    if (Date.now() < (nextAllowed[gateKey] || 0)) return { ok: false, awarded: 0 };

    const result = await economy.earn(source, opts.key);
    if (result.ok) {
      const currency = result.currency || 'coins';
      const symbol = currency === 'pearls' ? '✨' : '🪙';
      const unit = currency === 'pearls' ? 'pearls' : 'coins';
      show(symbol + ' +' + result.awarded + ' ' + unit + ' · ' + opts.label, 'reward');
      const xp = economy.earnXp ? await economy.earnXp(source, opts.key) : null;
      if (xp?.leveledUp) show('⭐ Level up! You are now level ' + xp.level + '.', 'reward');
      return { ok: true, awarded: result.awarded };
    }
    if (result.retryIn && result.retryIn > 0) {
      show(opts.label + ': come back in ' + result.retryIn + ' seconds.', 'cooldown');
      nextAllowed[gateKey] = Date.now() + result.retryIn * 1000;
      return { ok: false, awarded: 0 };
    }
    if (result.error === 'Already claimed.' || (result.error || '').toLowerCase().includes('claimed')) {
      show(opts.label + ': already claimed.', 'claimed');
      nextAllowed[gateKey] = Date.now() + 60000;
      return { ok: false, awarded: 0 };
    }
    if (result.error) {
      show(opts.label + ': ' + result.error, 'info');
    }
    return { ok: false, awarded: 0 };
  }

  function noteFn(text: string) { show(text, 'info'); }

  return { earn, note: noteFn };
}
