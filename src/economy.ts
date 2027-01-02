import { ITEMS, ITEM_BY_ID, HOUSE_DESIGNS, HOUSE_BY_ID, validateExplorerName, validatePassword, normalizeQuantity, nameKey, type ItemDef, type HouseDesign } from './item-catalog';
import { addSlot, touchSlot, type Slot } from './save-slots';
import type { ScoreEntry } from './leaderboard';
import { createAdventuresClient } from './adventures';
import { createRecoveryClient } from './recovery';

export type Wallet = { coins: number; currencies: Record<string, number> };
export type Equipment = { weapon?: string; armor?: string; tool?: string; accessory?: string };
export type PlayerProfile = {
  id: string; name: string; character: string; look?: unknown;
  level: number; xp: number; health: number; energy: number;
  companions: string[]; rides: string[]; quests: Record<string, unknown>;
  achievements: string[]; discovered: string[]; preferences: Record<string, unknown>;
  x?: number; z?: number; lot?: number | null; house?: string | null;
  furniture?: Array<{ id: string; item: string; x: number; z: number; rot: number }>;
  friends?: string[]; invites?: string[]; guest?: boolean;
  dailyStreak?: number; lastDailyDay?: number; lastXp?: Record<string, number>;
  title?: string; dailyQuests?: { day: number; counts: Record<string, number>; claimed: string[] };
};
type StoredSlot = Slot & { snapshot: { session: Session | null; wallet: Wallet; inventory: Inventory } };

export type Session = { token: string; player: PlayerProfile };
export type Inventory = Record<string, number>;
export type EconomyState = {
  session: Session | null; wallet: Wallet; inventory: Inventory; equipment: Equipment;
  status: 'offline' | 'ready' | 'error'; message: string;
};

const SESSION_KEY = 'isla-familia:session-v1';
const WALLET_KEY = 'isla-familia:wallet-v1';
const INVENTORY_KEY = 'isla-familia:inventory-v1';
const SLOTS_KEY = 'isla-familia:save-slots-v1';

function readJson<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
}
function writeJson(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private browsing */ }
}
function authHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token) headers.authorization = 'Bearer ' + token;
  return headers;
}
async function api<T>(path: string, method = 'GET', body?: unknown, token?: string | null): Promise<T> {
  const response = await fetch(path, { method, headers: authHeaders(token ?? null), body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json().catch(() => ({})) as T & { error?: string; retryIn?: number };
  if (!response.ok) {
    const error = new Error((data as { error?: string }).error || ('HTTP ' + response.status)) as Error & { status?: number; data?: unknown };
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export function createEconomy() {
  const state: EconomyState = {
    session: readJson<Session | null>(SESSION_KEY, null),
    wallet: readJson<Wallet>(WALLET_KEY, { coins: 0, currencies: { coins: 0 } }),
    inventory: readJson<Inventory>(INVENTORY_KEY, {}),
    equipment: {},
    status: 'offline',
    message: ''
  };
  const listeners: Array<() => void> = [];
  let adventures!: ReturnType<typeof createAdventuresClient>;
  let recovery!: ReturnType<typeof createRecoveryClient>;
  const notify = () => listeners.forEach(fn => fn());
  const persist = () => {
    writeJson(WALLET_KEY, state.wallet);
    writeJson(INVENTORY_KEY, state.inventory);
    if (state.session) writeJson(SESSION_KEY, state.session);
  };
  const setSession = (session: Session | null) => {
    state.session = session;
    if (session) {
      state.wallet = { coins: (session.player as PlayerProfile & { coins?: number }).coins ?? state.wallet.coins, currencies: { coins: (session.player as PlayerProfile & { coins?: number }).coins ?? state.wallet.coins } };
      state.inventory = (session.player as PlayerProfile & { inventory?: Inventory }).inventory ?? state.inventory;
      state.equipment = (session.player as PlayerProfile & { equipment?: Equipment }).equipment ?? state.equipment;
    }
    persist();
    notify();
  };

  const service = {
    state,
    onChange: (fn: () => void) => listeners.push(fn),
    items: ITEMS, itemById: ITEM_BY_ID, houses: HOUSE_DESIGNS, houseById: HOUSE_BY_ID,
    isSignedIn: () => !!state.session,
    isGuest: () => !!(state.session?.player as (PlayerProfile & { guest?: boolean }))?.guest,
    wallet: () => state.wallet,
    inventory: () => state.inventory,
    totalItems: () => Object.values(state.inventory).reduce((a, b) => a + (b > 0 ? b : 0), 0),
    itemDef: (id: string) => ITEM_BY_ID[id],
    async register(name: string, password: string, character: string, look: unknown): Promise<Session> {
      const nErr = validateExplorerName(name); if (nErr) throw new Error(nErr);
      const pErr = validatePassword(password); if (pErr) throw new Error(pErr);
      const data = await api<{ token: string; player: PlayerProfile }>('/api/account/register', 'POST', { name: name.trim(), password, character, look });
      const session = { token: data.token, player: data.player };
      setSession(session);
      state.status = 'ready'; state.message = 'Account created.';
      return session;
    },
    async login(name: string, password: string): Promise<Session> {
      const data = await api<{ token: string; player: PlayerProfile }>('/api/account/login', 'POST', { name: name.trim(), password });
      const session = { token: data.token, player: data.player };
      setSession(session);
      state.status = 'ready'; state.message = 'Signed in.';
      return session;
    },
    logout() {
      const oldToken = state.session?.token;
      if (oldToken) void fetch('/api/account/logout', { method: 'POST', headers: { authorization: 'Bearer ' + oldToken, 'content-type': 'application/json' }, body: '{}' }).catch(() => {});
      state.session = null;
      state.wallet = { coins: 0, currencies: { coins: 0 } };
      state.inventory = {};
      state.equipment = {};
      try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
      notify();
    },
    async guest(name: string, character: string, look: unknown): Promise<Session> {
      if (state.session) return state.session;
      const data = await api<{ token: string; player: PlayerProfile }>('/api/account/guest', 'POST', {
        name, character, look,
        coins: state.wallet.coins || 0,
        inventory: state.inventory,
        equipment: state.equipment
      });
      const session = { token: data.token, player: data.player };
      setSession(session);
      state.status = 'ready'; state.message = 'Guest profile ready.';
      return session;
    },
    // Open play: the device gets its own profile with no sign-in step.
    async ensureGuest(name: string, character: string, look: unknown): Promise<boolean> {
      if (state.session) return true;
      try { await service.guest(name, character, look); return true; }
      catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Guest profile failed.'; notify(); return false; }
    },
    async createGuestCode(): Promise<string | null> {
      if (!state.session) return null;
      try {
        const data = await api<{ code: string; saveCode?: string }>('/api/account/guest-code', 'POST', {}, state.session.token);
        const code = data.code || data.saveCode || '';
        state.status = 'ready'; state.message = code ? 'Save code created.' : 'Save code failed.';
        notify();
        return code || null;
      } catch (error) {
        state.status = 'error'; state.message = error instanceof Error ? error.message : 'Save code failed.'; notify();
        return null;
      }
    },
    async generateGuestCode(): Promise<string | null> { return service.createGuestCode(); },
    async getGuestCode(): Promise<string | null> { return service.createGuestCode(); },
    async saveCode(): Promise<string | null> { return service.createGuestCode(); },
    async backupCode(): Promise<string | null> { return service.createGuestCode(); },
    async restoreGuest(code: string): Promise<boolean> {
      const raw = String(code || '').trim();
      if (!raw) return false;
      try {
        const data = await api<{ token: string; player: PlayerProfile }>('/api/account/guest-restore', 'POST', { code: raw });
        const session = { token: data.token, player: data.player };
        setSession(session);
        state.status = 'ready'; state.message = 'Profile restored.'; notify();
        return true;
      } catch (error) {
        state.status = 'error'; state.message = error instanceof Error ? error.message : 'Restore failed.'; notify();
        return false;
      }
    },
    async restoreFromCode(code: string): Promise<boolean> { return service.restoreGuest(code); },
    async restoreGuestCode(code: string): Promise<boolean> { return service.restoreGuest(code); },
    async restoreGuestProfile(code: string): Promise<boolean> { return service.restoreGuest(code); },
    async restoreFromSaveCode(code: string): Promise<boolean> { return service.restoreGuest(code); },
    async restore(): Promise<boolean> {
      if (!state.session) return false;
      try {
        const data = await api<{ player: PlayerProfile; wallet: Wallet; inventory: Inventory; equipment: Equipment }>('/api/me', 'GET', undefined, state.session.token);
        state.session.player = data.player;
        state.wallet = data.wallet ?? state.wallet;
        state.inventory = data.inventory ?? state.inventory;
        state.equipment = data.equipment ?? state.equipment;
        persist(); state.status = 'ready'; state.message = 'Session restored.';
        notify();
        return true;
      } catch (error) {
        state.status = 'error'; state.message = error instanceof Error ? error.message : 'Restore failed.';
        notify();
        return false;
      }
    },
    async sync(profilePatch: Partial<PlayerProfile>): Promise<void> {
      if (!state.session) return;
      try {
        const data = await api<{ player: PlayerProfile }>('/api/me', 'POST', profilePatch, state.session.token);
        state.session.player = data.player;
        persist(); notify();
      } catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Sync failed.'; notify(); }
    },
    async earnXp(source: string, key?: string): Promise<{ ok: boolean; awarded: number; level: number; leveledUp: boolean; error?: string }> {
      if (!state.session) return { ok: false, awarded: 0, level: 1, leveledUp: false };
      try {
        const data = await api<{ awarded: number; leveledUp: boolean; player: PlayerProfile }>('/api/progression/earn', 'POST', { source, key }, state.session.token);
        if (data.player) state.session.player = data.player;
        persist(); notify();
        return { ok: true, awarded: data.awarded || 0, level: data.player?.level ?? 1, leveledUp: !!data.leveledUp };
      } catch (error) {
        const data = (error as { data?: { error?: string } }).data;
        return { ok: false, awarded: 0, level: state.session.player.level || 1, leveledUp: false, error: data?.error || (error instanceof Error ? error.message : 'XP not added.') };
      }
    },
    applyServerState(result: { player?: PlayerProfile; wallet?: Wallet; inventory?: Inventory; equipment?: Equipment }) {
      if (!state.session) return;
      if (result.player && result.player.id === state.session.player.id) state.session.player = result.player;
      if (result.wallet) state.wallet = result.wallet;
      if (result.inventory) state.inventory = result.inventory;
      if (result.equipment) state.equipment = result.equipment;
      persist(); notify();
    },
    applyAdventureResult(result: { player?: PlayerProfile }) {
      if (!state.session || !result.player || result.player.id !== state.session.player.id) return;
      state.session.player = result.player;
      persist(); notify();
    },
    applyCombatResult(result:{wallet?:Wallet;player?:PlayerProfile}) {
      if(!state.session||!result.player||result.player.id!==state.session.player.id)return;
      if(result.wallet)state.wallet=result.wallet;
      state.session.player=result.player;
      persist();notify();
    },
    applyFarmResult(result:{wallet?:Wallet;inventory?:Inventory;player?:PlayerProfile}) {
      if(!state.session)return;
      if(result.player&&result.player.id===state.session.player.id)state.session.player=result.player;
      if(result.wallet)state.wallet=result.wallet;
      if(result.inventory)state.inventory=result.inventory;
      persist();notify();
    },
    async pvpAction(body: { action: string; [key: string]: unknown }): Promise<{ ok: boolean; error?: string; [key: string]: unknown }> {
      if (!state.session) return { ok: false, error: 'Sign in required.' };
      try {
        const data = await api<{ ok?: boolean; error?: string; [key: string]: unknown }>('/api/combat/pvp', 'POST', body, state.session.token);
        return { ...data, ok: data.ok !== false };
      } catch (error) {
        const data = (error as { data?: { error?: string } }).data;
        return { ok: false, error: data?.error || (error instanceof Error ? error.message : 'Duel failed.') };
      }
    },
    async claimDaily(): Promise<{ ok: boolean; coins: number; streak: number; error?: string }> {
      if (!state.session) return { ok: false, coins: 0, streak: 0, error: 'Not signed in.' };
      try {
        const data = await api<{ coins: number; streak: number; wallet: Wallet; player: PlayerProfile }>('/api/progression/daily', 'POST', {}, state.session.token);
        if (data.player) state.session.player = data.player;
        if (data.wallet) state.wallet = data.wallet;
        persist(); notify();
        return { ok: true, coins: data.coins || 0, streak: data.streak || 0 };
      } catch (error) {
        const data = (error as { data?: { error?: string } }).data;
        return { ok: false, coins: 0, streak: state.session.player.dailyStreak || 0, error: data?.error || (error instanceof Error ? error.message : 'Daily reward not ready.') };
      }
    },
    // Server progression summary: chosen title, earned titles, achievements and daily quests.
    async progressionInfo(): Promise<{ progression: { level: number; xp: number; title: string; titleId?: string; nextXp: number; streak: number }; titles: Array<{ id: string; label: string; needLevel: number }>; achievements: Array<{ id: string; name: string; description: string; rewardCoins: number; rewardXp: number; unlocked: boolean }>; quests: Array<{ id: string; name: string; progress: number; target: number; rewardCoins: number; complete: boolean; claimed: boolean }>; adventures?: any } | null> {
      if (!state.session) return null;
      try {
        const data = await api<{ progression: any; player: PlayerProfile; titles?: any[]; achievements?: any[]; quests?: any[]; adventures?: any }>('/api/progression', 'GET', undefined, state.session.token);
        if (data.player) state.session.player = data.player;
        persist(); notify();
        return { progression: data.progression, titles: data.titles || [], achievements: data.achievements || [], quests: data.quests || [], adventures: data.adventures };
      } catch { return null; }
    },
    async adventureInfo() { return adventures.load(); },
    async selectAdventureCompanion(petId: string) { return adventures.selectCompanion(petId); },
    async recordCompanionWin(petId: string, wildId: string) { return adventures.companionWin(petId, wildId); },
    async recordRide(rideId: string) { return adventures.recordRide(rideId); },
    async serverSlots() { return recovery.list(); },
    async saveServerSlot(name: string) { const result = await recovery.save(name); return result.ok ? (result.slot ?? true) : false; },
    async restoreServerSlot(id: string) { const result = await recovery.restore(id); return result.ok ? result : false; },
    async setTitle(titleId: string): Promise<{ ok: boolean; title?: string; error?: string }> {
      if (!state.session) return { ok: false, error: 'Not signed in.' };
      try {
        const data = await api<{ title: string; player: PlayerProfile }>('/api/progression/title', 'POST', { titleId }, state.session.token);
        if (data.player) state.session.player = data.player;
        persist(); notify();
        return { ok: true, title: data.title };
      } catch (error) {
        const data = (error as { data?: { error?: string } }).data;
        return { ok: false, error: data?.error || (error instanceof Error ? error.message : 'Title not set.') };
      }
    },
    async claimQuest(id: string): Promise<{ ok: boolean; coins: number; error?: string }> {
      if (!state.session) return { ok: false, coins: 0, error: 'Not signed in.' };
      try {
        const data = await api<{ coins: number; wallet: Wallet; player: PlayerProfile }>('/api/progression/quests/claim', 'POST', { id }, state.session.token);
        if (data.player) state.session.player = data.player;
        if (data.wallet) state.wallet = data.wallet;
        persist(); notify();
        return { ok: true, coins: data.coins || 0 };
      } catch (error) {
        const data = (error as { data?: { error?: string } }).data;
        return { ok: false, coins: 0, error: data?.error || (error instanceof Error ? error.message : 'Quest reward not ready.') };
      }
    },
    async campaignInfo(): Promise<{ campaign: any } | null> {
      if (!state.session) return null;
      try {
        const data = await api<{ campaign: any; player?: PlayerProfile }>('/api/campaign', 'GET', undefined, state.session.token);
        if (data.player) state.session.player = data.player;
        persist(); notify();
        return { campaign: data.campaign };
      } catch { return null; }
    },
    async claimCampaign(objectiveId: string): Promise<{ ok: boolean; coins?: number; xp?: number; error?: string }> {
      if (!state.session) return { ok: false, error: 'Not signed in.' };
      try {
        const data = await api<{ coins: number; xp: number; player?: PlayerProfile; wallet?: Wallet }>('/api/campaign/claim', 'POST', { objectiveId }, state.session.token);
        if (data.player) state.session.player = data.player;
        if (data.wallet) state.wallet = data.wallet;
        persist(); notify();
        return { ok: true, coins: data.coins || 0, xp: data.xp || 0 };
      } catch (error) {
        const data = (error as { data?: { error?: string } }).data;
        return { ok: false, error: data?.error || (error instanceof Error ? error.message : 'Story reward not ready.') };
      }
    },
    // Device save slots: up to 3 local profile snapshots on this browser.
    slots(): Slot[] {
      return readJson<StoredSlot[]>(SLOTS_KEY, []).map(({ id, name, updatedDay }) => ({ id, name, updatedDay }));
    },
    saveSlot(name: string): Slot | null {
      const clean = String(name || '').trim().slice(0, 24) || 'Slot';
      const stored = readJson<StoredSlot[]>(SLOTS_KEY, []);
      const today = Math.floor(Date.now() / 86400000);
      const snapshot = { session: state.session, wallet: state.wallet, inventory: state.inventory };
      const existing = stored.find((s) => s.name.toLowerCase() === clean.toLowerCase());
      if (existing) {
        const touched = touchSlot([{ id: existing.id, name: existing.name, updatedDay: existing.updatedDay }], existing.id, today)[0];
        const slot: StoredSlot = { ...touched, snapshot };
        writeJson(SLOTS_KEY, stored.map((s) => (s.id === existing.id ? slot : s)));
        return touched;
      }
      const id = globalThis.crypto?.randomUUID?.() || String(Date.now());
      const base: Slot = { id, name: clean, updatedDay: today };
      const slots = addSlot(stored, base);
      if (!slots.some((s) => s.id === id)) return null;
      writeJson(SLOTS_KEY, [...stored, { ...base, snapshot }]);
      return base;
    },
    restoreSlot(id: string): boolean {
      const stored = readJson<StoredSlot[]>(SLOTS_KEY, []);
      const slot = stored.find((s) => s.id === id);
      if (!slot) return false;
      writeJson(SESSION_KEY, slot.snapshot?.session ?? null);
      writeJson(WALLET_KEY, slot.snapshot?.wallet ?? { coins: 0, currencies: { coins: 0 } });
      writeJson(INVENTORY_KEY, slot.snapshot?.inventory ?? {});
      state.session = slot.snapshot?.session ?? null;
      state.wallet = slot.snapshot?.wallet ?? { coins: 0, currencies: { coins: 0 } };
      state.inventory = slot.snapshot?.inventory ?? {};
      state.equipment = {};
      notify();
      try { if (typeof location !== 'undefined' && typeof location.reload === 'function') location.reload(); } catch { /* ignore */ }
      return true;
    },
    async buy(itemId: string, qty = 1): Promise<boolean> {
      const def = ITEM_BY_ID[itemId]; if (!def) return false;
      const q = normalizeQuantity(qty);
      const total = def.price * q;
      if (!state.session) {
        if (state.wallet.coins < total) return false;
        state.wallet.coins -= total;
        state.wallet.currencies.coins = state.wallet.coins;
        state.inventory[itemId] = (state.inventory[itemId] || 0) + q;
        persist(); notify(); return true;
      }
      try {
        const data = await api<{ wallet: Wallet; inventory: Inventory }>('/api/economy/buy', 'POST', { itemId, qty: q }, state.session.token);
        state.wallet = data.wallet; state.inventory = data.inventory;
        persist(); notify(); return true;
      } catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Buy failed.'; notify(); return false; }
    },
    async sell(itemId: string, qty = 1): Promise<boolean> {
      const def = ITEM_BY_ID[itemId]; if (!def || def.sellPrice <= 0) return false;
      const q = normalizeQuantity(qty);
      if (!state.session) {
        if ((state.inventory[itemId] || 0) < q) return false;
        state.inventory[itemId] -= q; if (state.inventory[itemId] <= 0) delete state.inventory[itemId];
        state.wallet.coins += def.sellPrice * q; state.wallet.currencies.coins = state.wallet.coins;
        persist(); notify(); return true;
      }
      try {
        const data = await api<{ wallet: Wallet; inventory: Inventory }>('/api/economy/sell', 'POST', { itemId, qty: q }, state.session.token);
        state.wallet = data.wallet; state.inventory = data.inventory;
        persist(); notify(); return true;
      } catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Sell failed.'; notify(); return false; }
    },
    async earn(source: string, key?: string): Promise<{ awarded: number; ok: boolean; error?: string; retryIn?: number; currency?: string }> {
      if (!state.session) return { awarded: 0, ok: false };
      try {
        const data = await api<{ awarded: number; currency?: string; wallet: Wallet }>('/api/economy/earn', 'POST', { source, key }, state.session.token);
        state.wallet = data.wallet; persist(); notify();
        return { awarded: data.awarded, ok: true, currency: data.currency };
      } catch (error) {
        const status = (error as { status?: number }).status;
        const data = (error as { data?: { error?: string; retryIn?: number } }).data;
        if (status === 429 || status === 409) {
          return { awarded: 0, ok: false,
            error: data?.error || (error instanceof Error ? error.message : 'Coins not ready.'),
            retryIn: data?.retryIn };
        }
        state.status = 'error'; state.message = error instanceof Error ? error.message : 'Earn failed.'; notify();
        return { awarded: 0, ok: false, error: 'Coins are not available right now.' };
      }
    },
    async equip(itemId: string): Promise<boolean> {
      const def = ITEM_BY_ID[itemId]; if (!def?.equipSlot) return false;
      if ((state.inventory[itemId] || 0) < 1) return false;
      if (!state.session) { state.equipment[def.equipSlot] = itemId; persist(); notify(); return true; }
      try {
        const data = await api<{ equipment: Equipment }>('/api/economy/equip', 'POST', { itemId }, state.session.token);
        state.equipment = data.equipment; persist(); notify(); return true;
      } catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Equip failed.'; notify(); return false; }
    },
    async unequip(slot: string): Promise<boolean> {
      if (!state.equipment[slot as keyof Equipment]) return false;
      if (!state.session) { delete state.equipment[slot as keyof Equipment]; persist(); notify(); return true; }
      try {
        const data = await api<{ equipment: Equipment }>('/api/economy/unequip', 'POST', { slot }, state.session.token);
        state.equipment = data.equipment; persist(); notify(); return true;
      } catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Unequip failed.'; notify(); return false; }
    },
    async use(itemId: string): Promise<boolean> {
      const def = ITEM_BY_ID[itemId]; if (!def?.heal) return false;
      if ((state.inventory[itemId] || 0) < 1) return false;
      if (!state.session) {
        state.inventory[itemId]--; if (state.inventory[itemId] <= 0) delete state.inventory[itemId];
        persist(); notify(); return true;
      }
      try {
        const data = await api<{ inventory: Inventory; health: number }>('/api/economy/use', 'POST', { itemId }, state.session.token);
        state.inventory = data.inventory; if (state.session) state.session.player.health = data.health;
        persist(); notify(); return true;
      } catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Use failed.'; notify(); return false; }
    },
    async getLots(): Promise<Array<{ plotId: number; ownerId: string | null; ownerName: string | null; houseId: string | null; rotation: number; visitor: string; canVisit?: boolean; invites?: string[]; offsetX?: number; offsetZ?: number }>> {
      const data = await api<{ plots: any[] }>('/api/housing/plots', 'GET', undefined, state.session?.token);
      return Array.isArray(data?.plots) ? data.plots : [];
    },
    async claimLot(plotId: number): Promise<boolean> {
      if (!state.session) {
        state.status = 'error'; state.message = 'Not connected yet. Try again in a moment.';
        notify(); return false;
      }
      try { await api('/api/housing/claim', 'POST', { plotId }, state.session.token); return true; }
      catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Claim failed.'; notify(); return false; }
    },
    async buyHouse(houseId: string): Promise<boolean> {
      if (!state.session) {
        state.status = 'error'; state.message = 'Not connected yet. Try again in a moment.';
        notify(); return false;
      }
      try { await api('/api/housing/house', 'POST', { houseId }, state.session.token); return true; }
      catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Buy house failed.'; notify(); return false; }
    },
    async placeHouse(plotId: number, rotation: number, offsetX: number, offsetZ: number, houseId?: string): Promise<boolean> {
      if (!state.session) {
        state.status = 'error'; state.message = 'Not connected yet. Try again in a moment.';
        notify(); return false;
      }
      try { await api('/api/housing/place', 'POST', { plotId, rotation, offsetX, offsetZ, ...(houseId ? { houseId } : {}) }, state.session.token); return true; }
      catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Place failed.'; notify(); return false; }
    },
    async releaseLot(plotId: number): Promise<boolean> {
      if (!state.session) {
        state.status = 'error'; state.message = 'Not connected yet. Try again in a moment.';
        notify(); return false;
      }
      try { await api('/api/housing/release', 'POST', { plotId }, state.session.token); return true; }
      catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Leave lot failed.'; notify(); return false; }
    },
    async setVisitor(mode: string): Promise<boolean> {
      if (!state.session) {
        state.status = 'error'; state.message = 'Not connected yet. Try again in a moment.';
        notify(); return false;
      }
      try { await api('/api/housing/visitor', 'POST', { mode }, state.session.token); return true; }
      catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Visitor update failed.'; notify(); return false; }
    },
    async invite(plotId: number, targetName: string, allow = true): Promise<boolean> {
      if (!state.session) {
        state.status = 'error'; state.message = 'Not connected yet. Try again in a moment.';
        notify(); return false;
      }
      try { await api('/api/housing/invite', 'POST', { plotId, targetName, allow }, state.session.token); return true; }
      catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Invite failed.'; notify(); return false; }
    },
    async friends(): Promise<Array<{ id: string; name: string }>> {
      if (!state.session) return [];
      try {
        const data = await api<{ friends: Array<{ id: string; name: string }> }>('/api/social/friends', 'GET', undefined, state.session.token);
        return Array.isArray(data?.friends) ? data.friends : [];
      } catch { return []; }
    },
    async setFriend(name: string, allow = true): Promise<boolean> {
      if (!state.session) {
        state.status = 'error'; state.message = 'Not connected yet. Try again in a moment.';
        notify(); return false;
      }
      try { await api('/api/social/friends', 'POST', { name, allow }, state.session.token); return true; }
      catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Friend update failed.'; notify(); return false; }
    },
    async listFurniture(plotId: number): Promise<Array<{ id: string; itemId: string; x: number; z: number; rot: number }>> {
      if (!state.session) return [];
      try {
        const data = await api<{ furniture: any[] }>('/api/furniture?plotId=' + plotId, 'GET', undefined, state.session.token);
        return Array.isArray(data?.furniture) ? data.furniture : [];
      } catch { return []; }
    },
    async furniture(action: string, payload: Record<string, unknown>): Promise<boolean> {
      if (!state.session) {
        state.status = 'error'; state.message = 'Not connected yet. Try again in a moment.';
        notify(); return false;
      }
      try { await api('/api/furniture', 'POST', { action, ...payload }, state.session.token); return true; }
      catch (error) { state.status = 'error'; state.message = error instanceof Error ? error.message : 'Furniture update failed.'; notify(); return false; }
    },
    async tradeHistory(): Promise<unknown[]> {
      if (!state.session) return [];
      try { const data = await api<{ history: unknown[] }>('/api/trades/history', 'GET', undefined, state.session.token); return data.history; }
      catch { return []; }
    },
    // Public leaderboard entries: playerId, name, score (XP) and at (level).
    async leaderboard(): Promise<ScoreEntry[]> {
      try {
        const data = await api<{ entries: ScoreEntry[] }>('/api/leaderboard', 'GET', undefined, state.session?.token ?? null);
        return Array.isArray(data?.entries) ? data.entries : [];
      } catch { return []; }
    },
    nameKey,
  };
  adventures = createAdventuresClient(service);
  recovery = createRecoveryClient(service);
  return service;
}

export function itemIconSvg(id: string): string {
  const def = ITEM_BY_ID[id];
  const color = def ? ({ common: '#9ed8c8', uncommon: '#ffe099', rare: '#b9a6e6', epic: '#ff9ecf' }[def.rarity]) : '#9ed8c8';
  const glyph = def ? def.icon.slice(0, 2).toUpperCase() : '??';
  return `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="3" width="26" height="26" rx="7" fill="${color}" fill-opacity=".22" stroke="${color}" stroke-width="1.6"/><text x="16" y="20" text-anchor="middle" font-size="11" font-weight="800" fill="#f5fbff">${glyph}</text></svg>`;
}
export { ITEMS, ITEM_BY_ID, HOUSE_DESIGNS, HOUSE_BY_ID };
export type { ItemDef, HouseDesign };
