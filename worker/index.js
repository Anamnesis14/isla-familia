import { DurableObject } from "cloudflare:workers";

// Guest multiplayer preview. Accounts and progress are not authenticated or persistent.
const CAPACITY = 30;
const ROOM_NAME = "main-island-v0.2";
const MAX_UPDATE_LENGTH = 300;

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
    const existing = this.active();
    if (existing.length >= CAPACITY)
      return new Response("Island is full (30 players)", { status: 503 });

    const url = new URL(request.url);
    const name = (url.searchParams.get("name") || "Guest")
      .replace(/[^a-zA-Z0-9 _-]/g, "").trim().slice(0, 18) || "Guest";
    const player = { id: crypto.randomUUID(), name, x: 0, z: 18, rot: 0, last: 0 };
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(player);
    this.send(server, {
      t: "welcome", id: player.id, limit: CAPACITY,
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
    if (!data || data.t !== "move") return;
    const { x, z, rot } = data;
    if (![x, z, rot].every(n => typeof n === "number" && Number.isFinite(n))) return;
    if (Math.abs(x) > 85 || Math.abs(z) > 85 || Math.abs(rot) > 100) return;
    const now = Date.now();
    if (now - previous.last < 180) return;
    // Sanity check anti-teleport rule. Full server authority comes in a later phase.
    const elapsed = Math.max(.18, Math.min(1.5, (now - previous.last) / 1000));
    const distance = Math.hypot(x - previous.x, z - previous.z);
    if (previous.last && distance > elapsed * 8.5 + 1) return;
    const next = {
      ...previous, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100,
      rot: Math.round(rot * 1000) / 1000, last: now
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
    if (url.pathname === "/api/world") {
      if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });
      const origin = request.headers.get("Origin");
      if (!origin || origin !== url.origin) return new Response("Same-origin required", { status: 403 });
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket")
        return new Response("WebSocket upgrade required", { status: 426 });
      return env.WORLD_ROOM.getByName(ROOM_NAME).fetch(request);
    }
    if (url.pathname.startsWith("/api/")) return new Response("Not Found", { status: 404 });
    return env.ASSETS.fetch(request);
  }
};