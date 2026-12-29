import {
  AbstractMesh, Color3, DynamicTexture, MeshBuilder, Scene, StandardMaterial,
  TransformNode, Vector3
} from '@babylonjs/core';
import { buildRemoteFigure, type RemoteFigure } from './remote-avatar';

type PlayerState = { id: string; name: string; x: number; z: number; rot: number; level?: number; character?: string; look?: unknown };
type Remote = { root: TransformNode; target: Vector3; yaw: number; figure: RemoteFigure; time: number };
type Packet =
  | { t: 'welcome'; id: string; limit: number; players: PlayerState[] }
  | { t: 'join'; player: PlayerState }
  | { t: 'move'; id: string; x: number; z: number; rot: number }
  | { t: 'leave'; id: string }
  | { t: 'profile'; player: any }
  | { t: 'anim'; id: string; name: string }
  | { t: 'time'; now: number }
  | { t: 'trade'; [key: string]: any };

export function getGuestName(): string {
  const key = 'isla-familia:guest-v0.2';
  let value = '';
  try { value = localStorage.getItem(key) || ''; } catch { /* storage unavailable */ }
  if (!/^[a-zA-Z0-9 _-]{2,18}$/.test(value)) {
    value = 'Guest-' + Math.floor(1000 + Math.random() * 9000);
    try { localStorage.setItem(key, value); } catch { /* storage unavailable */ }
  }
  return value;
}

/** Guest preview only: not login, registration, or a private group access control. */
export class MultiplayerWorld {
  private socket: WebSocket | null = null;
  private readonly status: HTMLDivElement;
  private readonly others = new Map<string, Remote>();
  private readonly onlinePlayers = new Map<string, string>();
  private readonly economy: any;
  private name: string;
  private lastToken = '';
  private localId = '';
  private connected = false;
  private lastSentAt = 0;
  private lastX = NaN;
  private lastZ = NaN;
  private lastYaw = NaN;
  private retryMs = 1000;
  private retryTimer: number | undefined;
  public onTrade: ((packet: any) => void) | null = null;

  constructor(private readonly scene: Scene, private readonly player: AbstractMesh, economy: any = null) {
    this.economy = economy;
    this.name = economy?.state?.session?.player?.name || getGuestName();
    this.status = document.createElement('div');
    this.status.className = 'online-hud';
    this.status.textContent = 'CONNECTING · Guest preview';
    this.status.setAttribute('aria-live', 'polite');
    document.body.appendChild(this.status);
    this.connect();
    // Reconnect with the device profile as soon as it is ready.
    this.economy?.onChange?.(() => {
      const session = this.economy?.state?.session;
      if (session?.player?.name) this.name = session.player.name;
      const token = session?.token || '';
      if (token === this.lastToken) return;
      this.lastToken = token;
      this.retryMs = 1000;
      this.disconnect();
      this.connect();
    });

    window.addEventListener('online', () => this.connect());
    window.addEventListener('offline', () => this.disconnect());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.disconnect();
      else this.connect();
    });
  }

  private show(message: string) { this.status.textContent = message; }

  private connect() {
    if (document.hidden || !navigator.onLine ||
      (this.socket && (this.socket.readyState === WebSocket.OPEN ||
        this.socket.readyState === WebSocket.CONNECTING))) return;
    window.clearTimeout(this.retryTimer);
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const token = this.economy?.state?.session?.token || '';
    const ws = new WebSocket(protocol + '//' + location.host + '/api/world?name=' + encodeURIComponent(this.name) + (token ? '&token=' + encodeURIComponent(token) : ''));
    this.socket = ws;
    this.show('CONNECTING · Guest preview');

    ws.addEventListener('open', () => {
      if (this.socket !== ws) return;
      this.connected = true;
      this.retryMs = 1000;
      this.lastSentAt = 0;
      this.lastX = NaN;
      this.sendPosition(true);
      this.show('CONNECTED · Guest preview');
    });

    ws.addEventListener('message', event => {
      if (this.socket !== ws || typeof event.data !== 'string') return;
      let packet: Packet;
      try { packet = JSON.parse(event.data) as Packet; } catch { return; }
      if (!packet || typeof packet !== 'object') return;

      switch (packet.t) {
        case 'welcome':
          this.localId = packet.id;
          this.removeEveryone();
          this.onlinePlayers.clear();
          if (Array.isArray(packet.players)) packet.players.forEach(p => { this.add(p); this.onlinePlayers.set(p.id, p.name); });
          this.setOnlineCount(packet.limit);
          break;
        case 'profile':
          // handled by caller via onTrade? store latest
          break;
        case 'anim': {
          const emote = String(packet.name || '');
          this.showEmote(packet.id, emote);
          if (/jump|hop/i.test(emote)) this.others.get(packet.id)?.figure.jump();
          else if (/dance/i.test(emote)) this.others.get(packet.id)?.figure.dance();
          else if (/wave|hello|celebrate/i.test(emote)) this.others.get(packet.id)?.figure.wave();
          break;
        }
        case 'time':
          break;
        case 'trade':
          this.onTrade?.(packet);
          break;
        case 'join':
          this.add(packet.player);
          this.onlinePlayers.set(packet.player.id, packet.player.name);
          this.setOnlineCount();
          break;
        case 'move': {
          const person = this.others.get(packet.id);
          if (person && [packet.x, packet.z, packet.rot].every(Number.isFinite)) {
            person.target.set(packet.x, 0, packet.z);
            person.yaw = packet.rot;
          }
          break;
        }
        case 'leave': {
          const person = this.others.get(packet.id);
          if (person) { person.root.dispose(); this.others.delete(packet.id); }
          const em = this.emoteLabels.get(packet.id);
          if (em) { try { em.plane.dispose(); em.texture.dispose(); em.mat.dispose(); } catch { /* ignore */ } this.emoteLabels.delete(packet.id); }
          this.onlinePlayers.delete(packet.id);
          this.setOnlineCount();
          break;
        }
      }
    });

    ws.addEventListener('close', () => {
      if (this.socket !== ws) return;
      this.socket = null;
      this.connected = false;
      this.removeEveryone();
      this.show('OFFLINE · Reconnecting');
      if (navigator.onLine && !document.hidden) {
        this.retryTimer = window.setTimeout(() => this.connect(), this.retryMs);
        this.retryMs = Math.min(12000, this.retryMs * 2);
      }
    });
    ws.addEventListener('error', () => {
      if (this.socket === ws) this.show('NETWORK ISSUE · Retry soon');
    });
  }

  private disconnect() {
    window.clearTimeout(this.retryTimer);
    this.connected = false;
    const previous = this.socket;
    this.socket = null;
    if (previous) previous.close(1000, 'Game backgrounded');
    this.removeEveryone();
    this.show('OFFLINE · Return to reconnect');
  }

  private setOnlineCount(limit = 30) {
    this.show('ONLINE ' + (this.others.size + 1) + '/' + limit + ' · ' + this.name + ' (guest)');
  }

  private removeEveryone() {
    this.others.forEach(other => other.root.dispose());
    this.others.clear();
  }

  private add(p: PlayerState) {
    if (!p || typeof p.id !== 'string' || p.id === this.localId || this.others.has(p.id) ||
      typeof p.name !== 'string' || ![p.x, p.z, p.rot].every(Number.isFinite)) return;
    const root = new TransformNode('Guest ' + p.id, this.scene);
    root.position.set(p.x, 0, p.z);
    root.rotation.y = p.rot;
    const figure = buildRemoteFigure(this.scene, root, p.character || 'skater', p.look);

    const texture = new DynamicTexture('guest name ' + p.id, { width: 384, height: 80 }, this.scene, false);
    texture.hasAlpha = true;
    texture.drawText(p.name.slice(0, 18), null, 53, 'bold 40px Arial', '#ffffff', 'transparent', true);
    const labelMaterial = new StandardMaterial('guest label ' + p.id, this.scene);
    labelMaterial.diffuseTexture = texture;
    labelMaterial.emissiveColor = Color3.White();
    labelMaterial.backFaceCulling = false;
    const label = MeshBuilder.CreatePlane('nameplate ' + p.id, { width: 2.8, height: .56 }, this.scene);
    label.parent = root;
    label.position.y = 2.96;
    label.billboardMode = 7;
    label.material = labelMaterial;
    root.onDisposeObservable.add(() => { labelMaterial.dispose(); texture.dispose(); });
    this.others.set(p.id, { root, target: new Vector3(p.x, 0, p.z), yaw: p.rot, figure, time: Math.random() * 10 });
  }

  private emoteLabels = new Map<string, { plane: any; texture: any; mat: any; expires: number }>();

  private showEmote(id: string, name: string) {
    const person = this.others.get(id);
    if (!person) return;
    const existing = this.emoteLabels.get(id);
    if (existing) { try { existing.plane.dispose(); existing.texture.dispose(); existing.mat.dispose(); } catch { /* ignore */ } }
    const texture = new DynamicTexture('emote ' + id, { width: 256, height: 64 }, this.scene, false);
    texture.hasAlpha = true;
    texture.drawText(name.slice(0, 16), null, 44, 'bold 32px Arial', '#ffffff', 'transparent', true);
    const mat = new StandardMaterial('emote mat ' + id, this.scene);
    mat.diffuseTexture = texture;
    mat.emissiveColor = new Color3(1, 1, 1);
    mat.backFaceCulling = false;
    const plane = MeshBuilder.CreatePlane('emote plane ' + id, { width: 2.4, height: 0.6 }, this.scene);
    plane.parent = person.root;
    plane.position.y = 3.6;
    plane.billboardMode = 7;
    plane.material = mat;
    this.emoteLabels.set(id, { plane, texture, mat, expires: Date.now() + 2500 });
  }

  private sendPosition(force: boolean) {
    const ws = this.socket;
    if (!this.connected || !ws || ws.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    if (!force && now - this.lastSentAt < 250) return;
    const p = this.player.position;
    // Home interiors sit far outside the island grid. Do not send those as world moves.
    if (Math.abs(p.x) > 85 || Math.abs(p.z) > 85) return;
    const yaw = this.player.rotation.y;
    if (!force && Math.hypot(p.x - this.lastX, p.z - this.lastZ) < .06 &&
      Math.abs(yaw - this.lastYaw) < .035) return;
    ws.send(JSON.stringify({ t: 'move', x: p.x, z: p.z, rot: yaw }));
    this.lastX = p.x;
    this.lastZ = p.z;
    this.lastYaw = yaw;
    this.lastSentAt = now;
  }

  getOnlinePlayers() { return [...this.onlinePlayers.entries()].map(([id,name])=>({id,name})).filter(p=>p.id!==this.localId); }
  getLocalId() { return this.localId; }
  // Never send on a socket that is still connecting or closed: that throws
  // and an uncaught error would stop the game render loop.
  private sendPacket(payload: unknown) {
    const ws = this.socket;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
  }
  requestTrade(targetId: string) { this.sendPacket({ t:'trade', a:'request', to:targetId }); }
  acceptTrade(tradeId: string) { this.sendPacket({ t:'trade', a:'accept', tradeId }); }
  declineTrade(tradeId: string) { this.sendPacket({ t:'trade', a:'decline', tradeId }); }
  offerTrade(tradeId: string, offer: {items:string[];coins:number}) { this.sendPacket({ t:'trade', a:'offer', tradeId, offer }); }
  confirmTrade(tradeId: string) { this.sendPacket({ t:'trade', a:'confirm', tradeId }); }
  cancelTrade(tradeId: string) { this.sendPacket({ t:'trade', a:'cancel', tradeId }); }
  sendAnim(name: string) { this.sendPacket({ t:'anim', name }); }

  update(dt: number) {
    this.sendPosition(false);
    const now = Date.now();
    for (const [id, e] of this.emoteLabels) {
      if (now > e.expires) {
        try { e.plane.dispose(); e.texture.dispose(); e.mat.dispose(); } catch { /* ignore */ }
        this.emoteLabels.delete(id);
      }
    }
    const amount = Math.min(1, dt * 8);
    for (const other of this.others.values()) {
      const moving = Vector3.Distance(other.root.position, other.target) > 0.12;
      other.root.position.copyFrom(Vector3.Lerp(other.root.position, other.target, amount));
      const yawDelta = other.yaw - other.root.rotation.y;
      other.root.rotation.y += Math.atan2(Math.sin(yawDelta), Math.cos(yawDelta)) * amount;
      other.time += dt;
      other.figure.animate(other.time, moving);
    }
  }
}