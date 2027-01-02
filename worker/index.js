import { reserveBoat } from "./harbor.js";
import { createPvpDuelState, acceptPvpDuelState, applyPvpHit } from "./combat.js";
import { initialPresence, movePresence, travelPresence, duelRange, MAX_PLAYERS, ORIGIN } from "../src/world-protocol.ts";
import { CLASS_KITS, roleFromArchetype } from "../src/combat-system.ts";
import { fieldHp } from "./field-combat.js";
import { SharedFieldRoom } from "./shared-field-room.js";
import { leaderboardEntries } from "./leaderboard.js";
import { awardXp, claimDaily, progressionView, chooseTitle, earnedTitles, achievementsView, syncAchievements, dailyQuestsView, claimQuest } from "./progression.js";
import { campaignView, syncCampaign, recordCampaignEvent, claimCampaignReward } from "./campaign.js";
import { farmView, applyFarmAction } from "./farming.js";
import { DurableObject } from "cloudflare:workers";
import {
  ITEMS, ITEM_BY_ID, HOUSE_DESIGNS, HOUSE_BY_ID, EARNINGS, ENABLED_CURRENCIES,
  validateExplorerName, validatePassword, nameKey, normalizeQuantity,
  canClaimLot, canBuyHouse, canPlaceHouse, canTrade, exchangeTrade
} from "./catalog.js";

const CAPACITY = MAX_PLAYERS;
const MAX_UPDATE_LENGTH = 300;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function json(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
function err(message, status = 400) { return json({ error: message }, status); }
function b64(bytes) { return btoa(String.fromCharCode(...bytes)); }
function fromB64(s) { return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return b64(new Uint8Array(buf));
}
async function pbkdf2(password, saltBytes) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: saltBytes, iterations: 100000, hash: "SHA-256" }, key, 256);
  return b64(new Uint8Array(bits));
}
function randomToken() { return crypto.randomUUID() + "-" + crypto.randomUUID(); }
function now() { return Date.now(); }
function generateGuestCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let code = '';
  for (let i = 0; i < 16; i++) code += alphabet[bytes[i] % alphabet.length];
  return code.match(/.{4}/g).join('-');
}

function sanitizeName(value) {
  const name = String(value || "").trim();
  return validateExplorerName(name) ? null : name;
}

function defaultPlayer(id, name, character, look) {
  return {
    id, name, character: character || "skater", look: look || null,
    level: 1, xp: 0, health: 100, energy: 100,
    coins: 0, currencies: { coins: 0, pearls: 0 },
    inventory: {}, equipment: {}, companions: [], rides: [],
    quests: {}, achievements: [], discovered: [], preferences: {},
    x: ORIGIN.x, y: ORIGIN.y, z: ORIGIN.z, lot: null, house: null, ownedHouses: [],
    furniture: [], friends: [], invites: [], visitor: "public",
    lastErrands: {}, lastHarvestAt: 0,
    dailyStreak: 0, lastDailyDay: -1, lastXp: {}, title: "",
    dailyQuests: { day: -1, counts: {}, claimed: [] },
    campaign: { completed: [], claimed: [], counters: {}, startedAt: 0 },
    farmingStarterGranted: false, garden: null
  };
}

export class WorldRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx = ctx;
    this.env = env;
    this.players = new Map(); // playerId -> { ws, profile, name, publicProfile }
    this.trades = new Map();
    this.duels = new Map();
    this.ensureSchema();
    const savedField=[...this.sql().exec("SELECT id,data FROM field_room")].flatMap(row=>{
      try{return [{id:row.id,data:JSON.parse(row.data)}];}catch{return [];}
    });
    this.field=new SharedFieldRoom(savedField,Date.now());
    for(const {ws,player} of this.active())if(!player.guest){this.players.set(player.id,{ws,profile:player,name:player.name});this.field.setHp(player.id,fieldHp(this.getPlayer(player.id)));}
    this.timeTimer = setInterval(() => {
      try { this.broadcast({ t: "time", now: Date.now() }); } catch { /* ignore */ }
    }, 30000);
  }

  ensureSchema() {
    const sql = this.ctx.storage.sql;
    sql.exec(`CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, name TEXT NOT NULL, name_key TEXT NOT NULL UNIQUE, pass_salt TEXT NOT NULL, pass_hash TEXT NOT NULL, created INTEGER NOT NULL)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, player_id TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS lots (plot_id INTEGER PRIMARY KEY, owner_id TEXT, house_id TEXT, rotation REAL NOT NULL DEFAULT 0, offset_x REAL NOT NULL DEFAULT 0, offset_z REAL NOT NULL DEFAULT 0, visitor TEXT NOT NULL DEFAULT 'public', invites TEXT NOT NULL DEFAULT '[]', updated INTEGER NOT NULL)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS furniture (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, plot_id INTEGER NOT NULL, item_id TEXT NOT NULL, x REAL NOT NULL, z REAL NOT NULL, rot INTEGER NOT NULL, updated INTEGER NOT NULL)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS trade_history (id TEXT PRIMARY KEY, a_id TEXT NOT NULL, a_name TEXT NOT NULL, b_id TEXT NOT NULL, b_name TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS guest_codes (code_hash TEXT PRIMARY KEY, player_id TEXT NOT NULL, created INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS field_room (id TEXT PRIMARY KEY, data TEXT NOT NULL)`);
    // seed lots
    const count = [...sql.exec("SELECT COUNT(*) AS c FROM lots")][0]?.c || 0;
    if (count === 0) {
      for (let i = 1; i <= 30; i++) sql.exec("INSERT INTO lots (plot_id, rotation, offset_x, offset_z, updated) VALUES (?,?,?,?,?)", i, 0, 0, 0, now());
    }
  }

  sql() { return this.ctx.storage.sql; }
  get dayMinutes(){return Number(this.env.ISLAND_DAY_MINUTES)||40;}
  persistField(e){this.sql().exec("INSERT INTO field_room (id,data) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data",e.ai.def.id,JSON.stringify(this.field.serialize(e)));}
  advanceField(at=Date.now()){
    if(at-this.field.lastTick<240)return;
    this.field.advance(this.active(),at,this.dayMinutes,{
      read:id=>this.getPlayer(id),write:record=>this.savePlayer(record),
      persist:e=>this.persistField(e),
      snapshot:(peer,view)=>this.send(peer.ws,view),
      vital:(peer,vital)=>{
        if(vital.defeated){
          // The defeat is server-originated; bypass ordinary travel cooldown
          // so the last protected checkpoint is restored immediately.
          const recall=travelPresence({...peer.player,lastTravel:undefined},undefined,at,true);
          if(recall.ok)this.acceptPresence(peer.ws,peer.player,recall.state,true,true);
        }
        this.send(peer.ws,{t:"field-vital",...vital});
      },
    });
  }

  active() {
    return this.ctx.getWebSockets()
      .filter(ws => ws.readyState === 1)
      .map(ws => ({ ws, player: ws.deserializeAttachment() }))
      .filter(item => item.player);
  }

  presenceView(p) {
    return {id:p.id,name:p.name,x:p.x,y:p.y??1.12,z:p.z,rot:p.rot,mode:p.mode??"land",hidden:!!p.hidden,level:p.level,character:p.character,look:p.look};
  }
  online(id){return this.active().find(item=>item.player.id===id);}
  savePresence(p,force=false){
    if(p.guest)return;
    if(!force&&Date.now()-(p.lastSaved||0)<4000)return;
    const record=this.getPlayer(p.id);
    if(!record)return;
    Object.assign(record,{x:p.x,y:p.y,z:p.z,rot:p.rot,worldDiscovered:p.discovered,worldSafe:p.safe});
    p.lastSaved=Date.now();this.savePlayer(record);
  }
  acceptPresence(ws,prior,state,force=false,teleport=false){
    const next={...prior,...state};
    const newDiscovery=(next.discovered?.length??0)!==(prior.discovered?.length??0);
    this.savePresence(next,force||newDiscovery);
    ws.serializeAttachment(next);
    if(!next.guest)this.players.set(next.id,{ws,profile:next,name:next.name});
    this.broadcast({t:"move",id:next.id,x:next.x,y:next.y,z:next.z,rot:next.rot,mode:next.mode,hidden:!!next.hidden,teleport},ws);
    if(teleport||newDiscovery)this.send(ws,{t:"position",...this.presenceView(next),discovered:next.discovered,teleport});
  }
  send(ws, data) {
    if (ws.readyState === 1) ws.send(JSON.stringify(data));
  }
  broadcast(data, except) {
    const message = JSON.stringify(data);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except || ws.readyState !== 1) continue;
      try { ws.send(message); } catch { /* closed peers removed by close events */ }
    }
  }

  getPlayer(id) {
    const rows = [...this.sql().exec("SELECT data FROM players WHERE id=?", id)];
    if (!rows.length) return null;
    try { return JSON.parse(rows[0].data); } catch { return null; }
  }
  // Find any player by name, including guests who have no account row.
  findPlayerByName(name) {
    const key = nameKey(name);
    if (!key) return null;
    const rows = [...this.sql().exec("SELECT data FROM players")];
    for (const r of rows) {
      try {
        const p = JSON.parse(r.data);
        if (p && nameKey(p.name) === key) return p;
      } catch { /* skip bad row */ }
    }
    return null;
  }
  savePlayer(p) {
    this.sql().exec("INSERT INTO players (id,data,updated) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data, updated=excluded.updated", p.id, JSON.stringify(p), now());
  }
  getSession(token) {
    if (!token) return null;
    const hash = null; // filled below sync; we store hash
    return null;
  }
  async getSessionAsync(token) {
    if (!token || typeof token !== "string") return null;
    const tokenHash = await sha256(token);
    const rows = [...this.sql().exec("SELECT player_id, expires FROM sessions WHERE token_hash=?", tokenHash)];
    if (!rows.length) return null;
    if (rows[0].expires < now()) { this.sql().exec("DELETE FROM sessions WHERE token_hash=?", tokenHash); return null; }
    return rows[0].player_id;
  }
  async createSession(playerId) {
    const token = randomToken();
    const tokenHash = await sha256(token);
    this.sql().exec("INSERT INTO sessions (token_hash,player_id,created,expires) VALUES (?,?,?,?)", tokenHash, playerId, now(), now() + SESSION_TTL_MS);
    return token;
  }
  async authFromRequest(request) {
    const header = request.headers.get("authorization") || "";
    let token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!token) {
      const url = new URL(request.url);
      token = url.searchParams.get("token") || "";
    }
    const playerId = await this.getSessionAsync(token);
    if (!playerId) return { token: null, player: null };
    return { token, player: this.getPlayer(playerId) };
  }

  sanitizePlayerPatch(player, patch) {
    // level and xp are server-owned; /api/me POST cannot set them.
    const allowed = ["character", "look", "health", "energy", "companions", "rides", "quests", "achievements", "discovered", "preferences"];
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(patch, key)) {
        let v = patch[key];
        if (key === "level") v = Math.max(1, Math.min(99, Math.floor(Number(v) || 1)));
        if (key === "xp") v = Math.max(0, Math.min(1e9, Math.floor(Number(v) || 0)));
        if (key === "health") v = Math.max(0, Math.min(100, Math.floor(Number(v) || 0)));
        if (key === "energy") v = Math.max(0, Math.min(100, Math.floor(Number(v) || 0)));
        if (key === "character" && typeof v !== "string") v = player.character;
        if (key === "look" && (v === null || typeof v === "object")) v = v;
        player[key] = v;
      }
    }
    // merge preferences shallow
    if (patch.preferences && typeof patch.preferences === "object") player.preferences = { ...player.preferences, ...patch.preferences };
    if (patch.quests && typeof patch.quests === "object") player.quests = { ...player.quests, ...patch.quests };
    if (Array.isArray(patch.companions)) player.companions = patch.companions.filter(s => typeof s === "string").slice(0, 20);
    if (Array.isArray(patch.rides)) player.rides = patch.rides.filter(s => typeof s === "string").slice(0, 20);
    if (Array.isArray(patch.achievements)) player.achievements = [...new Set(patch.achievements.filter(s => typeof s === "string"))].slice(0, 100);
    if (Array.isArray(patch.discovered)) player.discovered = [...new Set(patch.discovered.filter(s => typeof s === "string"))].slice(0, 100);
    player.updated = now();
    this.savePlayer(player);
    return player;
  }

  publicProfile(p) {
    return { id: p.id, name: p.name, level: p.level, character: p.character, look: p.look, achievements: (p.achievements || []).slice(0, 10) };
  }

  async fetch(request) {
    this.ensureSchema();
    const url = new URL(request.url);
    // clock
    if (url.pathname === "/api/clock") {
      const dayMinutes = Number(this.env.ISLAND_DAY_MINUTES);
      return json({ now: Date.now(), dayMinutes: dayMinutes > 0 ? dayMinutes : 60 });
    }
    // harbor
    if (url.pathname === "/api/harbor") {
      // delegate not needed; handle here using harbor logic? Reuse module
      if (request.method !== "POST" || !request.headers.get("content-type")?.startsWith("application/json"))
        return new Response("Expected JSON", { status: 400 });
      const body = await request.text();
      if (body.length > 250) return new Response("Too large", { status: 413 });
      let action; try { action = JSON.parse(body); } catch { return new Response("Invalid JSON", { status: 400 }); }
      if (!action || typeof action !== "object") return new Response("Invalid request", { status: 400 });
      const result = await this.ctx.storage.transaction(async tx => {
        const fleet = await tx.get("fleet") || {};
        const change = reserveBoat(fleet, action, Date.now(), () => crypto.randomUUID());
        await tx.put("fleet", fleet);
        return change;
      });
      return json(result, result.error ? 409 : 200);
    }
    // websocket upgrade
    if (url.pathname === "/api/world") {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket")
        return new Response("WebSocket upgrade required", { status: 426 });
      const token = url.searchParams.get("token") || "";
      const { player } = await this.authFromRequest(new Request(request.url, {headers:{authorization:token?"Bearer "+token:""}}));
      if(token&&!player)return new Response("Session expired",{status:401});
      // Reconnect replaces a previous socket for the same identity, not a second slot.
      const current=this.active(),prior=player?current.find(item=>item.player.id===player.id):null;
      const existing=current.filter(item=>item.player.id!==player?.id);
      if(existing.length>=CAPACITY)return new Response("Island is full (30 players)",{status:503});
      if(prior){
        this.savePresence(prior.player,true);
        try{prior.ws.close(1000,"Reconnected on another tab");}catch{}
      }
      const record=player?(this.getPlayer(player.id)??player):null;
      let identity;
      if(record){
        identity={...initialPresence(record),id:record.id,name:record.name,level:record.level,character:record.character,look:record.look,guest:false};
      }else{
        const name=(url.searchParams.get("name")||"Guest").replace(/[^a-zA-Z0-9 _-]/g,"").trim().slice(0,18)||"Guest";
        identity={...initialPresence(null),id:crypto.randomUUID(),name,level:1,character:"skater",look:null,guest:true};
      }
      const pair=new WebSocketPair();
      const [client,server]=Object.values(pair);
      this.ctx.acceptWebSocket(server);
      this.savePresence(identity,true);
      server.serializeAttachment(identity);
      if(!identity.guest)this.players.set(identity.id,{ws:server,profile:identity,name:identity.name});
      this.send(server,{t:"welcome",id:identity.id,authenticated:!identity.guest,limit:CAPACITY,
        self:this.presenceView(identity),discovered:identity.discovered,players:existing.map(({player:p})=>this.presenceView(p)),serverTime:Date.now(),fieldAuthority:!!record,fieldHp:fieldHp(record)});
      if(record){this.field.setHp(record.id,fieldHp(record));this.send(server,this.field.view(identity,Date.now(),this.dayMinutes));}
      this.broadcast({t:"join",player:this.presenceView(identity)},server);
      return new Response(null, { status: 101, webSocket: client });
    }

    // Account register
    if (url.pathname === "/api/account/register" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const name = sanitizeName(body?.name);
      if (!name) return err(validateExplorerName(body?.name) || "Invalid name");
      const pErr = validatePassword(body?.password); if (pErr) return err(pErr);
      const nameK = nameKey(name);
      const exists = [...this.sql().exec("SELECT id FROM accounts WHERE name_key=?", nameK)];
      if (exists.length) return err("That name is already used.", 409);
      const id = crypto.randomUUID();
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const hash = await pbkdf2(body.password, salt);
      this.sql().exec("INSERT INTO accounts (id,name,name_key,pass_salt,pass_hash,created) VALUES (?,?,?,?,?,?)", id, name, nameK, b64(salt), hash, now());
      const player = defaultPlayer(id, name, body.character, body.look);
      this.savePlayer(player);
      const token = await this.createSession(id);
      return json({ token, player });
    }
    if (url.pathname === "/api/account/login" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const name = String(body?.name || "").trim();
      const rows = [...this.sql().exec("SELECT id,pass_salt,pass_hash FROM accounts WHERE name_key=?", nameKey(name))];
      if (!rows.length) return err("Unknown account.", 401);
      const hash = await pbkdf2(body?.password || "", fromB64(rows[0].pass_salt));
      if (hash !== rows[0].pass_hash) return err("Wrong password.", 401);
      const player = this.getPlayer(rows[0].id);
      if (!player) return err("Profile missing.", 500);
      const token = await this.createSession(rows[0].id);
      return json({ token, player });
    }

    // Device guest profile: no password, no sign-in. Carries over local progress.
    if (url.pathname === "/api/account/guest" && request.method === "POST") {
      let body = {}; try { body = await request.json(); } catch { body = {}; }
      if (!body || typeof body !== "object") body = {};
      let name = String(body.name || "").trim().replace(/[^a-zA-Z0-9 _-]/g, "").slice(0, 18);
      if (!/^[a-zA-Z0-9 _-]{2,18}$/.test(name)) name = "Guest-" + Math.floor(1000 + Math.random() * 9000);
      const id = crypto.randomUUID();
      const player = defaultPlayer(id, name, typeof body.character === "string" ? body.character.slice(0, 32) : "skater", body.look ?? null);
      player.guest = true;
      const seedCoins = Math.floor(Number(body.coins));
      if (Number.isFinite(seedCoins) && seedCoins > 0) { player.coins = Math.min(1000000, seedCoins); player.currencies.coins = player.coins; }
      const seedPearls = Math.floor(Number(body.pearls));
      if (Number.isFinite(seedPearls) && seedPearls > 0) { player.currencies.pearls = Math.min(1000000, seedPearls); }
      if (body.inventory && typeof body.inventory === "object") {
        for (const [itemId, qty] of Object.entries(body.inventory)) {
          const def = ITEM_BY_ID[itemId]; const n = Math.floor(Number(qty));
          if (def && Number.isFinite(n) && n > 0) player.inventory[itemId] = Math.min(999, n);
        }
      }
      if (body.equipment && typeof body.equipment === "object") {
        for (const [slot, itemId] of Object.entries(body.equipment)) {
          const def = ITEM_BY_ID[String(itemId)];
          if (def && def.equipSlot === slot && (player.inventory[def.id] || 0) > 0) player.equipment[slot] = def.id;
        }
      }
      this.savePlayer(player);
      const token = await this.createSession(id);
      return json({ token, player });
    }

    // Restore a guest profile from a one-time save code (no auth).
    if (url.pathname === "/api/account/guest-restore" && request.method === "POST") {
      let body = {}; try { body = await request.json(); } catch { body = {}; }
      if (!body || typeof body !== "object") body = {};
      const raw = String(body.code ?? body.saveCode ?? body.save_code ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (raw.length < 8) return err("Invalid save code.");
      const codeHash = await sha256(raw);
      const rows = [...this.sql().exec("SELECT player_id, used, expires FROM guest_codes WHERE code_hash=?", codeHash)];
      if (!rows.length) return err("Unknown save code.", 404);
      if (Number(rows[0].used) === 1) return err("This save code was already used.", 409);
      if (Number(rows[0].expires) < now()) return err("This save code expired.", 410);
      const restoredPlayer = this.getPlayer(rows[0].player_id);
      if (!restoredPlayer) return err("Profile missing.", 500);
      this.sql().exec("UPDATE guest_codes SET used=1 WHERE code_hash=?", codeHash);
      const newToken = await this.createSession(restoredPlayer.id);
      return json({ token: newToken, player: restoredPlayer });
    }

    // Public leaderboard: top explorers by XP. Names, levels and XP only.
    if (url.pathname === "/api/leaderboard" && request.method === "GET") {
      const rows = [...this.sql().exec("SELECT data FROM players")];
      const list = [];
      for (const r of rows) {
        try { list.push(JSON.parse(r.data)); } catch { /* skip bad row */ }
      }
      return json({ entries: leaderboardEntries(list) });
    }

    const { token, player } = await this.authFromRequest(request);
    if (!player) {
      // allow unauthenticated lots list
      if (url.pathname === "/api/housing/plots" && request.method === "GET") {
        return json({ plots: this.listLots(null) });
      }
      return err("Sign in required.", 401);
    }

    // Rewards are now issued by the verified socket encounter, not by client victory claims.
    if(url.pathname==="/api/combat/reward"&&request.method==="POST")return err("Combat rewards require a verified live encounter. Refresh the game.",409);
    // Optional PvP: both players must accept. Safe areas block PvP.
    if (url.pathname === "/api/combat/pvp" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const action = String(body?.action || "");
      if (action === "request") {
        const targetId = String(body?.targetId || "");
        const target = this.online(targetId);
        const self=this.online(player.id);
        if (!target || targetId === player.id) return err("Player is not online.", 409);
        const id = crypto.randomUUID();
        if(!duelRange(self?.player??null,target.player))return err("Duels require both explorers nearby, outside safe areas.",409);
        const duel = createPvpDuelState(id, player.id, targetId, now(), false);
        this.duels.set(id, duel);
        this.send(target.ws, { t: "combat-pvp", action: "request", duelId: id, from: { id: player.id, name: player.name } });
        return json({ ok: true, duelId: id, safeZone: duel.safeZone });
      }
      const duel = this.duels.get(String(body?.duelId || ""));
      if (!duel) return err("Unknown duel.", 404);
      if (player.id !== duel.a && player.id !== duel.b) return err("Not your duel.",403);
      if (action==="accept"||action==="hit"){
        if(!duelRange(this.online(duel.a)?.player??null,this.online(duel.b)?.player??null))return err("Duel participants must stay nearby outside safe areas.",409);
      }
      if (action === "accept") {
        const res = acceptPvpDuelState(duel, player.id, now());
        if (!res.ok) return err(res.error, 409);
        for (const pid of [duel.a, duel.b]) {
          const p = this.players.get(pid);
          if (p) this.send(p.ws, { t: "combat-pvp", action: "accepted", duelId: duel.id, hp: duel.hp });
        }
        return json({ ok: true, duelId: duel.id });
      }
      if (action === "hit") {
        const kit=CLASS_KITS[roleFromArchetype(player.look?.archetype||player.character)];
        if(now()-(duel.lastHitAt[player.id]||0)<kit.attack.cooldown*1000)return err("Attack is on cooldown.",409);
        const res = applyPvpHit(duel, player.id, String(body?.targetId || ""), kit.attack.damage, now());
        if (!res.ok) return err(res.error, 409);
        const otherId = duel.a === player.id ? duel.b : duel.a;
        const other = this.players.get(otherId);
        if (other) this.send(other.ws, { t: "combat-pvp", action: "hit", duelId: duel.id, from: { id: player.id, name: player.name }, damage: res.damage, hp: res.targetHp, over: res.over });
        if (res.over) {
          const at = now(), winner = this.getPlayer(player.id);
          if (winner) { recordCampaignEvent(winner, 'duel-win', 1, at); syncCampaign(winner, at); this.savePlayer(winner); }
          this.duels.delete(duel.id);
        }
        return json({ ok: true, damage: res.damage, targetHp: res.targetHp, over: res.over });
      }
      if (action === "end") {
        this.duels.delete(duel.id);
        return json({ ok: true });
      }
      return err("Unknown action.");
    }

    // One-time save code for a guest profile (authed, guest only).
    if (url.pathname === "/api/account/guest-code" && request.method === "POST") {
      if (!player.guest) return err("Guest accounts only.", 403);
      // Revoke any unused codes for this player before issuing a new one.
      this.sql().exec("DELETE FROM guest_codes WHERE player_id=? AND used=0", player.id);
      const code = generateGuestCode();
      const codeHash = await sha256(code.replace(/-/g, ""));
      this.sql().exec("INSERT INTO guest_codes (code_hash,player_id,created,used,expires) VALUES (?,?,?,?,?)", codeHash, player.id, now(), 0, now() + 30 * 24 * 60 * 60 * 1000);
      return json({ code, saveCode: code });
    }

    // /api/me
    if (url.pathname === "/api/me") {
      if (request.method === "GET") {
        return json({ player, wallet: { coins: player.coins, currencies: player.currencies }, inventory: player.inventory, equipment: player.equipment });
      }
      if (request.method === "POST") {
        let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
        const updated = this.sanitizePlayerPatch(player, body || {});
        return json({ player: updated });
      }
    }

    // progression: server decides XP, level, titles, achievements, daily quests and the daily reward
    if (url.pathname === "/api/progression" && request.method === "GET") {
      const unlocked = syncAchievements(player);
      if (unlocked.length) this.savePlayer(player);
      return json({ progression: progressionView(player), player, titles: earnedTitles(player.level), achievements: achievementsView(player), quests: dailyQuestsView(player, now()) });
    }
    if (url.pathname === "/api/progression/earn" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const source = String(body?.source || "");
      if (source === "garden-harvest") return err("Garden XP is awarded by the server harvest.", 409);
      const record = this.getPlayer(player.id);
      if (!record) return err("Profile missing.", 404);
      const at = now();
      const result = awardXp(record, source, body?.key, at);
      if (!result.ok) return result.retry ? json({ error: result.error }, 429) : err(result.error, 409);
      recordCampaignEvent(record, source, 1, at);
      this.savePlayer(record);
      return json({ ok: true, awarded: result.xp, leveledUp: result.leveledUp, unlocked: result.unlocked || [], progression: progressionView(record), quests: dailyQuestsView(record, at), achievements: achievementsView(record), player: record });
    }
    if (url.pathname === "/api/progression/daily" && request.method === "POST") {
      const result = claimDaily(player, now());
      if (!result.ok) return err(result.error, 409);
      this.savePlayer(player);
      return json({ ok: true, coins: result.coins, streak: result.streak, wallet: { coins: player.coins, currencies: player.currencies }, progression: progressionView(player), player });
    }
    if (url.pathname === "/api/progression/title" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const result = chooseTitle(player, String(body?.titleId || ""));
      if (!result.ok) return err(result.error, 409);
      this.savePlayer(player);
      return json({ ok: true, title: result.title, progression: progressionView(player), player });
    }
    if (url.pathname === "/api/progression/quests/claim" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const result = claimQuest(player, String(body?.id || ""), now());
      if (!result.ok) return err(result.error, 409);
      this.savePlayer(player);
      return json({ ok: true, coins: result.coins, wallet: { coins: player.coins, currencies: player.currencies }, quests: dailyQuestsView(player, now()), progression: progressionView(player), player });
    }

    // economy buy
    // Server-owned family garden. Seeds and produce live in the shared inventory.
    if (url.pathname === "/api/farming" && request.method === "GET") {
      const at = now();
      const before = JSON.stringify({ garden: player.garden ?? null, inventory: player.inventory ?? null, granted: player.farmingStarterGranted ?? false });
      const view = farmView(player, at);
      const after = JSON.stringify({ garden: player.garden ?? null, inventory: player.inventory ?? null, granted: player.farmingStarterGranted ?? false });
      if (before !== after) this.savePlayer(player);
      return json({ ok: true, ...view, player, wallet: { coins: player.coins, currencies: player.currencies }, inventory: player.inventory });
    }
    if (url.pathname === "/api/farming/action" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      // Re-read after the body await so two quick requests cannot spend the same seed or crop twice.
      const record = this.getPlayer(player.id);
      if (!record) return err("Profile missing.", 404);
      const at = now();
      const result = applyFarmAction(record, { plot: body?.plot, action: String(body?.action || "") }, String(body?.requestId || ""), at);
      if (!result.ok) {
        this.savePlayer(record);
        return json({ error: result.error, code: result.code, event: result.event, retryIn: result.retryIn }, result.status || 409);
      }
      let progression = null;
      if (result.event === "harvest" && !result.duplicate) {
        const xp = awardXp(record, "garden-harvest", undefined, at);
        recordCampaignEvent(record, "garden-harvest", 1, at);
        progression = { ok: xp.ok, xp: xp.ok ? xp.xp : 0, leveledUp: !!xp.leveledUp, level: xp.level ?? record.level, unlocked: xp.unlocked || [], error: xp.ok ? undefined : xp.error };
        if (xp.ok && result.reward) result.reward.xp = xp.xp;
      }
      this.ctx.storage.transactionSync(() => { this.savePlayer(record); });
      const view = farmView(record, at);
      return json({ ok: true, ...result, progression, ...view, player: record, wallet: { coins: record.coins, currencies: record.currencies }, inventory: record.inventory });
    }

    // Main story campaign: server-owned progress, catch-up and one-time rewards.
    if (url.pathname === "/api/campaign" && request.method === "GET") {
      const at = now();
      const unlocked = syncAchievements(player);
      const before = JSON.stringify(player.campaign ?? null);
      const result = syncCampaign(player, at);
      if (unlocked.length || JSON.stringify(player.campaign ?? null) !== before) this.savePlayer(player);
      return json({ campaign: result.view, completed: result.completed, unlocked, player, achievements: achievementsView(player) });
    }
    if (url.pathname === "/api/campaign/claim" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const record = this.getPlayer(player.id);
      if (!record) return err("Profile missing.", 404);
      const at = now();
      const result = claimCampaignReward(record, String(body?.objectiveId || ""), at);
      if (!result.ok) return err(result.error, 409);
      const unlocked = syncAchievements(record);
      syncCampaign(record, at);
      this.savePlayer(record);
      return json({ ok: true, coins: result.coins, xp: result.xp, leveledUp: result.leveledUp, unlocked, campaign: campaignView(record, at), progression: progressionView(record), wallet: { coins: record.coins, currencies: record.currencies }, player: record });
    }

    // economy buy
    if (url.pathname === "/api/economy/buy" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const itemId = String(body?.itemId || "");
      const def = ITEM_BY_ID[itemId];
      if (!def) return err("Unknown item.");
      const qty = normalizeQuantity(body?.qty);
      const coinCost = (def.price || 0) * qty;
      const pearlCost = (def.pearlPrice || 0) * qty;
      if (coinCost > 0 && player.coins < coinCost) return err("Not enough coins.", 409);
      if (pearlCost > 0 && (player.currencies.pearls || 0) < pearlCost) return err("Not enough pearls.", 409);
      player.coins -= coinCost; player.currencies.coins = player.coins;
      player.currencies.pearls = (player.currencies.pearls || 0) - pearlCost;
      player.inventory[itemId] = (player.inventory[itemId] || 0) + qty;
      this.savePlayer(player);
      return json({ wallet: { coins: player.coins, currencies: player.currencies }, inventory: player.inventory });
    }
    if (url.pathname === "/api/economy/sell" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const itemId = String(body?.itemId || "");
      const def = ITEM_BY_ID[itemId];
      if (!def || def.sellPrice <= 0) return err("Cannot sell this item.");
      const qty = normalizeQuantity(body?.qty);
      if ((player.inventory[itemId] || 0) < qty) return err("Not enough items.", 409);
      // cannot sell equipped
      const equipped = Object.values(player.equipment || {}).includes(itemId);
      if (equipped) return err("Unequip before selling.", 409);
      player.inventory[itemId] -= qty; if (player.inventory[itemId] <= 0) delete player.inventory[itemId];
      player.coins += def.sellPrice * qty; player.currencies.coins = player.coins;
      this.savePlayer(player);
      return json({ wallet: { coins: player.coins, currencies: player.currencies }, inventory: player.inventory });
    }
    if (url.pathname === "/api/economy/earn" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const source = String(body?.source || "");
      if (source === "garden-harvest" || source === "garden-first-harvest") return err("Garden rewards are paid by the server harvest.", 409);
      const rule = EARNINGS[source];
      if (!rule) return err("Unknown earning source.");
      const key = body?.key ? String(body.key) : "";
      const storeKey = rule.perKey ? source + ":" + key : source;
      const last = player.lastErrands[storeKey] || 0;
      if (rule.once && last > 0) return err("Already claimed.", 409);
      if (rule.perKey && !key) return err("Missing key.");
      if (rule.perKey && last > 0) return err("Already claimed.", 409);
      const waitMs = last ? rule.cooldownMs - (now() - last) : 0;
      if (waitMs > 0) {
        const secs = Math.max(1, Math.ceil(waitMs / 1000));
        return json({ error: "Come back in " + secs + " second" + (secs === 1 ? "" : "s") + ".", retryIn: secs }, 429);
      }
      player.lastErrands[storeKey] = now();
      player.coins += rule.coins || 0; player.currencies.coins = player.coins;
      player.currencies.pearls = (player.currencies.pearls || 0) + (rule.pearls || 0);
      this.savePlayer(player);
      const awarded = (rule.pearls || 0) > 0 ? (rule.pearls || 0) : (rule.coins || 0);
      const currency = (rule.pearls || 0) > 0 ? 'pearls' : 'coins';
      return json({ awarded, currency, wallet: { coins: player.coins, currencies: player.currencies } });
    }
    if (url.pathname === "/api/economy/equip" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const itemId = String(body?.itemId || "");
      const def = ITEM_BY_ID[itemId];
      if (!def?.equipSlot) return err("Not equippable.");
      if ((player.inventory[itemId] || 0) < 1) return err("You do not own this item.", 409);
      player.equipment = player.equipment || {};
      player.equipment[def.equipSlot] = itemId;
      this.savePlayer(player);
      return json({ equipment: player.equipment });
    }
    if (url.pathname === "/api/economy/unequip" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const slot = String(body?.slot || "");
      if (!player.equipment || !player.equipment[slot]) return err("Nothing equipped.", 409);
      delete player.equipment[slot];
      this.savePlayer(player);
      return json({ equipment: player.equipment });
    }
    if (url.pathname === "/api/economy/use" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const itemId = String(body?.itemId || "");
      const def = ITEM_BY_ID[itemId];
      if (!def?.heal) return err("Not usable.");
      if ((player.inventory[itemId] || 0) < 1) return err("You do not own this item.", 409);
      player.inventory[itemId]--; if (player.inventory[itemId] <= 0) delete player.inventory[itemId];
      player.health = Math.min(100, player.health + def.heal);
      this.savePlayer(player);
      return json({ inventory: player.inventory, health: player.health });
    }

    // housing
    if (url.pathname === "/api/housing/plots" && request.method === "GET") {
      return json({ plots: this.listLots(player.id) });
    }
    if (url.pathname === "/api/housing/claim" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const plotId = Number(body?.plotId);
      const check = canClaimLot(player, plotId, this.getLot(plotId));
      if (!check.ok) return err(check.error, 409);
      const lot = this.getLot(plotId);
      this.sql().exec("UPDATE lots SET owner_id=?, updated=? WHERE plot_id=?", player.id, now(), plotId);
      player.lot = plotId;
      if (!player.house) player.house = null;
      syncCampaign(player, now());
      this.savePlayer(player);
      return json({ ok: true, plot: this.getLot(plotId) });
    }
    if (url.pathname === "/api/housing/house" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const houseId = String(body?.houseId || "");
      const check = canBuyHouse(player, houseId, { coins: player.coins });
      if (!check.ok) return err(check.error, 409);
      const house = HOUSE_BY_ID[houseId];
      player.coins -= house.price; player.currencies.coins = player.coins;
      if (!Array.isArray(player.ownedHouses)) player.ownedHouses = [];
      if (!player.ownedHouses.includes(houseId)) player.ownedHouses.push(houseId);
      player.house = houseId;
      syncCampaign(player, now());
      this.savePlayer(player);
      return json({ ok: true, house: houseId, wallet: { coins: player.coins, currencies: player.currencies } });
    }
    if (url.pathname === "/api/housing/place" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const plotId = Number(body?.plotId);
      const lot = this.getLot(plotId);
      const check = canPlaceHouse(lot, player.id, body?.rotation, body?.offsetX, body?.offsetZ);
      if (!check.ok) return err(check.error, 409);
      const houseId = String(body?.houseId || player.house || "");
      if (!player.ownedHouses?.includes(houseId)) return err("You do not own this house design.", 409);
      this.sql().exec("UPDATE lots SET house_id=?, rotation=?, offset_x=?, offset_z=?, updated=? WHERE plot_id=?", houseId, check.rotation, body.offsetX, body.offsetZ, now(), plotId);
      player.lot = plotId; player.house = houseId;
      this.savePlayer(player);
      return json({ ok: true });
    }
    if (url.pathname === "/api/housing/release" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const plotId = Number(body?.plotId ?? player.lot);
      const lot = this.getLot(plotId);
      if (!lot || lot.ownerId !== player.id) return err("You do not own this lot.", 403);
      // Give placed furniture back to the owner before the lot is cleared.
      for (const f of this.listFurniture(plotId)) {
        if (!ITEM_BY_ID[f.itemId]) continue;
        player.inventory[f.itemId] = (player.inventory[f.itemId] || 0) + 1;
      }
      this.sql().exec("DELETE FROM furniture WHERE plot_id=?", plotId);
      this.sql().exec("UPDATE lots SET owner_id=NULL, house_id=NULL, rotation=0, offset_x=0, offset_z=0, visitor='public', invites='[]', updated=? WHERE plot_id=?", now(), plotId);
      player.lot = null; player.house = null;
      this.savePlayer(player);
      return json({ ok: true, plot: this.getLot(plotId) });
    }
    if (url.pathname === "/api/housing/visitor" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const mode = String(body?.mode || "public");
      if (!["owner", "friends", "invitees", "public"].includes(mode)) return err("Invalid visitor mode.");
      if (!player.lot) return err("Claim a lot first.", 409);
      this.sql().exec("UPDATE lots SET visitor=?, updated=? WHERE plot_id=?", mode, now(), player.lot);
      return json({ ok: true });
    }
    if (url.pathname === "/api/housing/invite" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const plotId = Number(body?.plotId);
      const lot = this.getLot(plotId);
      if (!lot || lot.ownerId !== player.id) return err("You do not own this lot.", 403);
      const targetName = String(body?.targetName || "").trim();
      const target = this.findPlayerByName(targetName);
      if (!target) return err("Unknown player.", 404);
      const targetId = target.id;
      const invites = Array.isArray(lot.invites) ? lot.invites : [];
      const allow = body?.allow !== false;
      const next = allow ? [...new Set([...invites, targetId])] : invites.filter(id => id !== targetId);
      this.sql().exec("UPDATE lots SET invites=?, updated=? WHERE plot_id=?", JSON.stringify(next), now(), plotId);
      return json({ ok: true, invites: next });
    }

    if (url.pathname === "/api/social/friends" && request.method === "GET") {
      const ids = Array.isArray(player.friends) ? player.friends : [];
      const friends = ids.map(id => { const p = this.getPlayer(id); return p ? { id, name: p.name } : null; }).filter(Boolean);
      return json({ friends });
    }
    if (url.pathname === "/api/social/friends" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const targetName = String(body?.name || "").trim();
      if (!targetName) return err("Type a player name.");
      const target = this.findPlayerByName(targetName);
      if (!target) return err("Unknown player.", 404);
      const targetId = target.id;
      if (targetId === player.id) return err("You cannot add yourself.");
      if (!Array.isArray(player.friends)) player.friends = [];
      const allow = body?.allow !== false;
      player.friends = allow
        ? [...new Set([...player.friends, targetId])].slice(0, 100)
        : player.friends.filter(id => id !== targetId);
      syncCampaign(player, now());
      this.savePlayer(player);
      return json({ ok: true, friends: player.friends });
    }

    if (url.pathname === "/api/furniture" && request.method === "GET") {
      const plotId = Number(url.searchParams.get("plotId"));
      if (!Number.isInteger(plotId) || plotId < 1 || plotId > 30) return err("Unknown plot.");
      if (!this.canVisitPlot(plotId, player.id)) return err("This home is private.", 403);
      return json({ furniture: this.listFurniture(plotId) });
    }
    if (url.pathname === "/api/furniture" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return err("Invalid JSON"); }
      const action = String(body?.action || "");
      const plotId = Number(body?.plotId);
      const lot = this.getLot(plotId);
      if (!lot || lot.ownerId !== player.id) return err("You do not own this lot.", 403);
      if (action === "place") {
        const itemId = String(body?.itemId || "");
        const def = ITEM_BY_ID[itemId];
        if (!def || def.category !== "furniture") return err("Not furniture.");
        if ((player.inventory[itemId] || 0) < 1) return err("You do not own this item.", 409);
        const x = Number(body?.x); const z = Number(body?.z); const rot = Number(body?.rot ?? 0);
        if (!Number.isFinite(x) || !Number.isFinite(z)) return err("Invalid position.");
        if (Math.abs(x) > 5 || Math.abs(z) > 4) return err("Placement out of bounds.");
        const existing = this.listFurniture(plotId);
        if (existing.some(f => Math.hypot(f.x - x, f.z - z) < 1.4)) return err("Too close to another item.", 409);
        const id = crypto.randomUUID();
        this.sql().exec("INSERT INTO furniture (id,owner_id,plot_id,item_id,x,z,rot,updated) VALUES (?,?,?,?,?,?,?,?)", id, player.id, plotId, itemId, x, z, Math.round(rot / 90) * 90, now());
        player.inventory[itemId]--; if (player.inventory[itemId] <= 0) delete player.inventory[itemId];
        this.savePlayer(player);
        return json({ ok: true, id });
      }
      if (action === "move" || action === "rotate") {
        const id = String(body?.id || "");
        const rows = [...this.sql().exec("SELECT * FROM furniture WHERE id=? AND owner_id=?", id, player.id)];
        if (!rows.length) return err("Unknown furniture.", 404);
        const x = body?.x !== undefined ? Number(body.x) : rows[0].x;
        const z = body?.z !== undefined ? Number(body.z) : rows[0].z;
        const rot = body?.rot !== undefined ? Number(body.rot) : rows[0].rot;
        if (!Number.isFinite(x) || !Number.isFinite(z)) return err("Invalid position.");
        if (Math.abs(x) > 5 || Math.abs(z) > 4) return err("Placement out of bounds.");
        const existing = this.listFurniture(plotId).filter(f => f.id !== id);
        if (existing.some(f => Math.hypot(f.x - x, f.z - z) < 1.4)) return err("Too close to another item.", 409);
        this.sql().exec("UPDATE furniture SET x=?,z=?,rot=?,updated=? WHERE id=?", x, z, Math.round(rot / 90) * 90, now(), id);
        return json({ ok: true });
      }
      if (action === "remove") {
        const id = String(body?.id || "");
        const rows = [...this.sql().exec("SELECT item_id FROM furniture WHERE id=? AND owner_id=?", id, player.id)];
        if (!rows.length) return err("Unknown furniture.", 404);
        this.sql().exec("DELETE FROM furniture WHERE id=?", id);
        const itemId = rows[0].item_id;
        player.inventory[itemId] = (player.inventory[itemId] || 0) + 1;
        this.savePlayer(player);
        return json({ ok: true });
      }
      return err("Unknown action.");
    }

    if (url.pathname === "/api/trades/history" && request.method === "GET") {
      const rows = [...this.sql().exec("SELECT a_id,data,at FROM trade_history WHERE a_id=? OR b_id=? ORDER BY at DESC LIMIT 50", player.id, player.id)];
      return json({ history: rows.map(r => ({ ...JSON.parse(r.data), at: r.at, mine: r.a_id === player.id ? "a" : "b" })) });
    }

    return err("Not Found", 404);
  }

  canVisitLot(row, viewerId) {
    if (!row) return false;
    if (!row.owner_id) return true;
    if (viewerId && row.owner_id === viewerId) return true;
    const mode = row.visitor || "public";
    if (mode === "public") return true;
    if (!viewerId) return false;
    if (mode === "friends") {
      const owner = this.getPlayer(row.owner_id);
      return !!(owner && Array.isArray(owner.friends) && owner.friends.includes(viewerId));
    }
    if (mode === "invitees") {
      let invites = []; try { invites = JSON.parse(row.invites || "[]"); } catch { invites = []; }
      return Array.isArray(invites) && invites.includes(viewerId);
    }
    return false;
  }
  canVisitPlot(plotId, viewerId) {
    const rows = [...this.sql().exec("SELECT * FROM lots WHERE plot_id=?", plotId)];
    return rows.length ? this.canVisitLot(rows[0], viewerId) : false;
  }
  getLot(plotId) {
    const rows = [...this.sql().exec("SELECT * FROM lots WHERE plot_id=?", plotId)];
    if (!rows.length) return null;
    const r = rows[0];
    let invites = []; try { invites = JSON.parse(r.invites || "[]"); } catch { invites = []; }
    // owner name
    let ownerName = null;
    if (r.owner_id) {
      const p = this.getPlayer(r.owner_id);
      ownerName = p ? p.name : null;
    }
    return { plotId: r.plot_id, ownerId: r.owner_id, ownerName, houseId: r.house_id, rotation: r.rotation, offsetX: r.offset_x, offsetZ: r.offset_z, visitor: r.visitor, invites };
  }
  listLots(viewerId) {
    const rows = [...this.sql().exec("SELECT * FROM lots")];
    return rows.map(r => {
      let invites = []; try { invites = JSON.parse(r.invites || "[]"); } catch { invites = []; }
      let ownerName = null;
      if (r.owner_id) { const p = this.getPlayer(r.owner_id); ownerName = p ? p.name : null; }
      // Invitee ids stay private. Each viewer gets only a yes/no access answer.
      return {
        plotId: r.plot_id, ownerId: r.owner_id, ownerName, houseId: r.house_id, rotation: r.rotation,
        offsetX: r.offset_x, offsetZ: r.offset_z, visitor: r.visitor,
        canVisit: this.canVisitLot(r, viewerId),
        invites: viewerId && r.owner_id === viewerId ? invites : undefined
      };
    });
  }
  listFurniture(plotId) {
    const rows = [...this.sql().exec("SELECT * FROM furniture WHERE plot_id=?", plotId)];
    return rows.map(r => ({ id: r.id, ownerId: r.owner_id, itemId: r.item_id, x: r.x, z: r.z, rot: r.rot }));
  }

  // ---- websocket handlers ----
  async webSocketMessage(ws, message) {
    if (typeof message !== "string" || message.length > MAX_UPDATE_LENGTH) return;
    const player = ws.deserializeAttachment();
    if (!player) return;
    let data; try { data = JSON.parse(message); } catch { return; }
    if (!data || typeof data !== "object") return;

    if(!player.guest && this.players.get(player.id)?.ws!==ws)return;
    if(data.t==="move"){
      const at=Date.now(),change=movePresence(player,data,at);
      if(change.ok){this.acceptPresence(ws,player,change.state);this.advanceField(at);}
      else if(change.reason!=="Rate limited")this.send(ws,{t:"correction",...this.presenceView(player),reason:change.reason});
      return;
    }
    if(data.t==="field-watch"){
      if(!player.guest)this.advanceField();
      return;
    }
    if(data.t==="travel"||data.t==="recover"){
      const at=Date.now(),change=travelPresence(player,data.destination,at,data.t==="recover");
      if(change.ok){this.acceptPresence(ws,player,change.state,true,true);this.advanceField(at);}
      else this.send(ws,{t:"correction",...this.presenceView(player),reason:change.reason});
      return;
    }
    if(data.t==="combat-defense"){
      const record=player.guest?null:this.getPlayer(player.id);
      if(!record)return;
      const at=Date.now();
      // Apply validated defense before the next simulation step, so a guard
      // reaching the server on time protects the next strike.
      const result=this.field.defend(record,player,data,at);
      if(result.ok){this.savePlayer(record);const e=this.field.ownedBy(player.id);if(e)this.persistField(e);this.send(ws,{t:"field-vital",hp:result.hp});}
      else if(data.action==="guard"||data.action==="dodge")this.send(ws,{t:"field-vital",hp:fieldHp(record),error:result.error});
      this.advanceField(at);return;
    }
    if(data.t==="combat-hit"){
      const id=String(data.id||"").slice(0,48),record=player.guest?null:this.getPlayer(player.id);
      if(!record){this.send(ws,{t:"combat-result",id,ok:false,error:"Sign in to earn combat rewards."});return;}
      const at=Date.now(),result=this.field.hit(record,player,data,at,this.dayMinutes);
      if(result.ok){
        const enemy=this.field.enemies.get(data.enemyId);
        if(result.hp===0){
          recordCampaignEvent(record,'field-kill',1,at);
          if(enemy?.ai?.def?.boss)recordCampaignEvent(record,'boss-kill',1,at);
          syncCampaign(record,at);
        }
        // Reward and shared life commit in the same durable transaction.
        this.ctx.storage.transactionSync(()=>{this.savePlayer(record);if(enemy)this.persistField(enemy);});
      }
      this.send(ws,{t:"combat-result",id,...result,...(result.reward?{wallet:{coins:record.coins,currencies:record.currencies},player:record}: {})});
      this.advanceField(at);return;
    }
    if (data.t === "anim") {
      const name = String(data.name || "").slice(0, 32);
      this.broadcast({ t: "anim", id: player.id, name }, ws);
      return;
    }
    if (data.t === "profile-req") {
      const targetId = String(data.id || "");
      const target = this.players.get(targetId);
      if (target && target.profile) {
        const p = target.guest ? null : this.getPlayer(targetId);
        this.send(ws, { t: "profile", player: p ? this.publicProfile(p) : { id: targetId, name: target.name, level: target.profile.level } });
      }
      return;
    }
    if (data.t === "trade") {
      await this.handleTrade(ws, player, data);
      return;
    }
  }

  async handleTrade(ws, player, data) {
    const action = String(data.a || "");
    if (action === "request") {
      const toId = String(data.to || "");
      const target = this.players.get(toId);
      if (!target) { this.send(ws, { t: "trade", action: "error", error: "Player not online." }); return; }
      const tradeId = crypto.randomUUID();
      const trade = { id: tradeId, a: player.id, b: toId, status: "requested", aOffer: { items: [], coins: 0 }, bOffer: { items: [], coins: 0 }, aConfirmed: false, bConfirmed: false, updatedAt: Date.now() };
      this.trades.set(tradeId, trade);
      this.send(ws, { t: "trade", action: "requested", tradeId, to: { id: toId, name: target.name } });
      this.send(target.ws, { t: "trade", action: "request", tradeId, from: { id: player.id, name: player.name } });
      return;
    }
    const tradeId = String(data.tradeId || "");
    const trade = this.trades.get(tradeId);
    if (!trade) { this.send(ws, { t: "trade", action: "error", error: "Unknown trade." }); return; }
    const isA = trade.a === player.id;
    const isB = trade.b === player.id;
    if (!isA && !isB) { this.send(ws, { t: "trade", action: "error", error: "Not your trade." }); return; }
    const otherId = isA ? trade.b : trade.a;
    const other = this.players.get(otherId);

    if (action === "accept") {
      trade.status = "active";
      trade.updatedAt = Date.now();
      this.send(ws, { t: "trade", action: "accepted", tradeId });
      if (other) this.send(other.ws, { t: "trade", action: "accepted", tradeId });
      return;
    }
    if (action === "decline" || action === "cancel") {
      trade.status = "cancelled";
      this.trades.delete(tradeId);
      this.send(ws, { t: "trade", action: "cancelled", tradeId });
      if (other) this.send(other.ws, { t: "trade", action: "cancelled", tradeId });
      return;
    }
    if (action === "offer") {
      const offer = data.offer || { items: [], coins: 0 };
      const check = canTrade(player, offer);
      if (!check.ok) { this.send(ws, { t: "trade", action: "error", error: check.error }); return; }
      if (isA) { trade.aOffer = offer; trade.aConfirmed = false; trade.bConfirmed = false; }
      else { trade.bOffer = offer; trade.aConfirmed = false; trade.bConfirmed = false; }
      // Any changed offer invalidates both confirmations, so both sides must confirm again.
      trade.updatedAt = Date.now();
      const payload = { t: "trade", action: "offer", tradeId, side: isA ? "a" : "b", offer };
      this.send(ws, payload);
      if (other) this.send(other.ws, payload);
      return;
    }
    if (action === "confirm") {
      if (isA) trade.aConfirmed = true; else trade.bConfirmed = true;
      trade.updatedAt = Date.now();
      if (trade.aConfirmed && trade.bConfirmed) {
        const aPlayer = (isA ? player : (other ? other.profile && this.getPlayer(trade.a) : null));
        // load both profiles
        const pA = this.getPlayer(trade.a);
        const pB = this.getPlayer(trade.b);
        if (!pA || !pB) { this.send(ws, { t: "trade", action: "error", error: "Profile missing." }); return; }
        const aCoins = pA.coins; const bCoins = pB.coins;
        const result = exchangeTrade(
          { id: pA.id, name: pA.name, coins: aCoins, inventory: pA.inventory },
          { id: pB.id, name: pB.name, coins: bCoins, inventory: pB.inventory },
          trade.aOffer, trade.bOffer
        );
        if (!result.ok) {
          if (isA) trade.aConfirmed = false; else trade.bConfirmed = false;
          const payload = { t: "trade", action: "failed", tradeId, error: result.error };
          this.send(ws, payload); if (other) this.send(other.ws, payload);
          return;
        }
        const oldACoins = pA.coins; const oldAInv = pA.inventory;
        const oldBCoins = pB.coins; const oldBInv = pB.inventory;
        pA.coins = result.nextA.coins; pA.currencies.coins = pA.coins; pA.inventory = result.nextA.inventory;
        pB.coins = result.nextB.coins; pB.currencies.coins = pB.coins; pB.inventory = result.nextB.inventory;
        const tradeAt = Date.now();
        recordCampaignEvent(pA, 'trade', 1, tradeAt);
        recordCampaignEvent(pB, 'trade', 1, tradeAt);
        const histId = crypto.randomUUID();
        // Persist both sides and the history row as one atomic unit so an
        // interruption (crash/restart) cannot leave one player saved and the
        // other not. The trade is only cleared once the commit succeeds.
        try {
          this.ctx.storage.transactionSync(() => {
            this.savePlayer(pA);
            this.savePlayer(pB);
            this.sql().exec("INSERT INTO trade_history (id,a_id,a_name,b_id,b_name,data,at) VALUES (?,?,?,?,?,?,?)", histId, pA.id, pA.name, pB.id, pB.name, JSON.stringify({ aOffer: trade.aOffer, bOffer: trade.bOffer }), Date.now());
          });
        } catch (e) {
          pA.coins = oldACoins; pA.currencies.coins = oldACoins; pA.inventory = oldAInv;
          pB.coins = oldBCoins; pB.currencies.coins = oldBCoins; pB.inventory = oldBInv;
          trade.aConfirmed = false; trade.bConfirmed = false;
          const payload = { t: "trade", action: "failed", tradeId, error: "Save failed." };
          this.send(ws, payload); if (other) this.send(other.ws, payload);
          return;
        }
        this.trades.delete(tradeId);
        const payload = { t: "trade", action: "complete", tradeId };
        this.send(ws, payload); if (other) this.send(other.ws, payload);
      } else {
        const payload = { t: "trade", action: "confirm", tradeId, side: isA ? "a" : "b" };
        this.send(ws, payload); if (other) this.send(other.ws, payload);
      }
      return;
    }
  }

  webSocketClose(ws, code, reason) {
    const player = ws.deserializeAttachment();
    try { ws.close(code, reason); } catch { /* already closed */ }
    if (player) {
      if(!player.guest&&this.players.get(player.id)?.ws!==ws)return;
      this.savePresence(player,true);
      this.broadcast({ t: "leave", id: player.id }, ws);
      if (!player.guest) {this.players.delete(player.id);this.field.forget(player.id);}
    }
  }
  webSocketError(ws) {
    const player = ws.deserializeAttachment();
    try { ws.close(1011, "Connection error"); } catch { /* already closed */ }
    if (player) {
      if(!player.guest&&this.players.get(player.id)?.ws!==ws)return;
      this.savePresence(player,true);
      this.broadcast({ t: "leave", id: player.id }, ws);
      if (!player.guest) {this.players.delete(player.id);this.field.forget(player.id);}
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/clock") {
      // handled in DO but shortcut
    }
    if (url.pathname === "/api/harbor") {
      const room = env.WORLD_ROOM.idFromName("fishing-harbor-v1");
      return env.WORLD_ROOM.get(room).fetch(request);
    }
    const room = env.WORLD_ROOM.idFromName("isla-world-v1");
    return env.WORLD_ROOM.get(room).fetch(request);
  }
};
