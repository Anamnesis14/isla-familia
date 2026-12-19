import { DurableObject } from "cloudflare:workers";

// Guest multiplayer preview. Accounts and progress are not authenticated or persistent.
const DEFAULT_CAPACITY = 30;
const WORLD_LIMIT = 260;
function roomCapacity(value) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 1 && n <= 200 ? n : DEFAULT_CAPACITY;
}
const ROOM_NAME = "main-island-v0.2";
const MAX_UPDATE_LENGTH = 300;
const STATIONS = [[13,74],[0,179],[154,101],[155,-101],[89,-182],[-154,-101],[-154,101]];

export class WorldRoom extends DurableObject {
  active() {
    return this.ctx.getWebSockets()
      .filter(ws => ws.readyState === 1)
      .map(ws => ({ ws, player: ws.deserializeAttachment() }))
      .filter(item => item.player);
  }

  send(ws, data) {
    if (ws.readyState === 1) ws.send(JSON.stringify(data));
  }

  broadcast(data, except) {
    const message = JSON.stringify(data);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except || ws.readyState !== 1) continue;
      try { ws.send(message); } catch { /* closed peers are removed by close events */ }
    }
  }

  async fetch(request) {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket")
      return new Response("WebSocket upgrade required", { status: 426 });
    const capacity = roomCapacity(this.env.WORLD_CAPACITY);
    const existing = this.active();
    if (existing.length >= capacity)
      return new Response(`Island is full (${capacity} players)`, { status: 503 });

    const url = new URL(request.url);
    const name = (url.searchParams.get("name") || "Guest")
      .replace(/[^a-zA-Z0-9 _-]/g, "").trim().slice(0, 18) || "Guest";
    const player = { id: crypto.randomUUID(), name, x: 0, z: 55, rot: 0, last: 0, discovered: [0], lastTravel: 0 };
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(player);
    this.send(server, {
      t: "welcome", id: player.id, limit: capacity,
      players: existing.map(({ player: p }) => ({
        id: p.id, name: p.name, x: p.x, z: p.z, rot: p.rot
      }))
    });
    this.broadcast({ t: "join", player: {
      id: player.id, name: player.name, x: player.x, z: player.z, rot: 0
    } }, server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    if (typeof message !== "string" || message.length > MAX_UPDATE_LENGTH) return;
    const previous = ws.deserializeAttachment();
    if (!previous) return;
    let data;
    try { data = JSON.parse(message); } catch { return; }
    if (!data || !["move", "travel"].includes(data.t)) return;
    const { x, z, rot } = data;
    if (![x, z, rot].every(n => typeof n === "number" && Number.isFinite(n))) return;
    if (Math.abs(x) > WORLD_LIMIT || Math.abs(z) > WORLD_LIMIT || Math.abs(rot) > 100) return;
    const now = Date.now();
    if (now - previous.last < 180) return;
    // Sanity check anti-teleport rule. Full server authority comes in a later phase.
    const elapsed = Math.max(.18, Math.min(1.5, (now - previous.last) / 1000));
    const distance = Math.hypot(x - previous.x, z - previous.z);
    const discovered = new Set(previous.discovered || [0]);
    let lastTravel = previous.lastTravel || 0;
    if (data.t === "travel") {
      const station = STATIONS.findIndex(([sx,sz]) => Math.hypot(x-sx,z-sz) < 0.5);
      if (!previous.last || station < 0 || !discovered.has(station) || now-lastTravel < 2200) return;
      lastTravel = now;
    } else {
      if (distance > elapsed * 10.5 + (previous.last ? 1 : 3)) return;
      STATIONS.forEach(([sx,sz],i) => { if (Math.hypot(x-sx,z-sz) <= (i===0?10:12)) discovered.add(i); });
    }
    const next = {
      ...previous, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100,
      rot: Math.round(rot * 1000) / 1000, last: now, discovered: [...discovered], lastTravel
    };
    ws.serializeAttachment(next);
    this.broadcast({ t: "move", id: next.id, x: next.x, z: next.z, rot: next.rot }, ws);
  }

  async webSocketClose(ws, code, reason) {
    const player = ws.deserializeAttachment();
    try { ws.close(code, reason); } catch { /* already closed */ }
    if (player) this.broadcast({ t: "leave", id: player.id }, ws);
  }

  async webSocketError(ws) {
    const player = ws.deserializeAttachment();
    try { ws.close(1011, "Connection error"); } catch { /* already closed */ }
    if (player) this.broadcast({ t: "leave", id: player.id }, ws);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Explicit deployment flag keeps guest multiplayer disabled by default.
    if (url.pathname === "/api/world") {
      if (env.ENABLE_GUEST_MULTIPLAYER !== "1")
        return new Response("Multiplayer preview disabled", {status:503, headers:{"Cache-Control":"no-store"}});
      if (request.headers.get("Origin") !== url.origin)
        return new Response("Forbidden origin", {status:403});
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket")
        return new Response("WebSocket upgrade required", {status:426});
      return env.WORLD_ROOM.get(env.WORLD_ROOM.idFromName(ROOM_NAME)).fetch(request);
    }
    if (url.pathname.startsWith("/api/")) return new Response("Not Found", { status: 404 });
    return env.ASSETS.fetch(request);
  }
};