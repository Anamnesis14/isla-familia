import {
  AbstractMesh, Color3, DynamicTexture, MeshBuilder, Scene, StandardMaterial,
  TransformNode, Vector3
} from '@babylonjs/core';

type PlayerState = { id: string; name: string; x: number; z: number; rot: number };
type Remote = { root: TransformNode; target: Vector3; yaw: number };
type Packet =
  | { t: 'welcome'; id: string; limit: number; players: PlayerState[] }
  | { t: 'join'; player: PlayerState }
  | { t: 'move'; id: string; x: number; z: number; rot: number }
  | { t: 'leave'; id: string };

function getGuestName(): string {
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
  private readonly name = getGuestName();
  private readonly avatarMaterial: StandardMaterial;
  private localId = '';
  private connected = false;
  private capacity = 30;
  private lastSentAt = 0;
  private lastX = NaN;
  private lastZ = NaN;
  private lastYaw = NaN;
  private retryMs = 1000;
  private retryTimer: number | undefined;

  constructor(private readonly scene: Scene, private readonly player: AbstractMesh) {
    this.status = document.createElement('div');
    this.status.className = 'online-hud';
    this.status.textContent = 'CONNECTING · Guest preview';
    this.status.setAttribute('aria-live', 'polite');
    document.body.appendChild(this.status);
    this.avatarMaterial = new StandardMaterial('remote avatar peach', scene);
    this.avatarMaterial.diffuseColor = Color3.FromHexString('#efab6c');
    this.avatarMaterial.specularColor = new Color3(0.12, 0.12, 0.12);
    this.connect();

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
    const ws = new WebSocket(protocol + '//' + location.host + '/api/world?name=' + encodeURIComponent(this.name));
    this.socket = ws;
    this.connected = false;
    this.show('CONNECTING · Guest preview');

    ws.addEventListener('open', () => {
      if (this.socket !== ws) return;
      this.show('CONNECTED · Waiting for world');
    });

    ws.addEventListener('message', event => {
      if (this.socket !== ws || typeof event.data !== 'string') return;
      let packet: Packet;
      try { packet = JSON.parse(event.data) as Packet; } catch { return; }
      if (!packet || typeof packet !== 'object') return;

      switch (packet.t) {
        case 'welcome':
          this.localId = packet.id;
          this.connected = true;
          this.retryMs = 1000;
          this.lastSentAt = 0;
          this.lastX = NaN;
          this.sendPosition(true);
          this.removeEveryone();
          if (Array.isArray(packet.players)) packet.players.forEach(p => this.add(p));
          this.capacity = packet.limit;
          this.setOnlineCount();
          break;
        case 'join':
          this.add(packet.player);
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

  private setOnlineCount(limit = this.capacity) {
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

    const torso = MeshBuilder.CreateCapsule('other body', { height: 1.7, radius: .39, tessellation: 10 }, this.scene);
    torso.parent = root;
    torso.position.y = 1.12;
    torso.material = this.avatarMaterial;
    const head = MeshBuilder.CreateSphere('other head', { diameter: .7, segments: 10 }, this.scene);
    head.parent = root;
    head.position.y = 2.14;
    head.material = this.avatarMaterial;

    const texture = new DynamicTexture('guest name ' + p.id, { width: 384, height: 80 }, this.scene, false);
    texture.hasAlpha = true;
    texture.drawText(p.name.slice(0, 18), null, 53, 'bold 40px Arial', '#ffffff', 'transparent', true);
    const labelMaterial = new StandardMaterial('guest label ' + p.id, this.scene);
    labelMaterial.diffuseTexture = texture;
    labelMaterial.emissiveColor = Color3.White();
    labelMaterial.backFaceCulling = false;
    const label = MeshBuilder.CreatePlane('nameplate ' + p.id, { width: 2.8, height: .56 }, this.scene);
    label.parent = root;
    label.position.y = 3.0;
    label.billboardMode = 7;
    label.material = labelMaterial;
    root.onDisposeObservable.add(() => { labelMaterial.dispose(); texture.dispose(); });
    this.others.set(p.id, { root, target: new Vector3(p.x, 0, p.z), yaw: p.rot });
  }

  public notifyTravel() {
    this.sendPosition(true, 'travel');
  }

  private sendPosition(force: boolean, type: 'move' | 'travel' = 'move') {
    const ws = this.socket;
    if (!this.connected || !ws || ws.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    if (!force && now - this.lastSentAt < 250) return;
    const p = this.player.position;
    const yaw = this.player.rotation.y;
    if (!force && Math.hypot(p.x - this.lastX, p.z - this.lastZ) < .06 &&
      Math.abs(yaw - this.lastYaw) < .035) return;
    ws.send(JSON.stringify({ t: type, x: p.x, z: p.z, rot: yaw }));
    this.lastX = p.x;
    this.lastZ = p.z;
    this.lastYaw = yaw;
    this.lastSentAt = now;
  }

  update(dt: number) {
    this.sendPosition(false);
    const amount = Math.min(1, dt * 8);
    for (const other of this.others.values()) {
      const distance = Math.hypot(other.target.x - this.player.position.x, other.target.z - this.player.position.z);
      other.root.setEnabled(distance < 110);
      other.root.position.copyFrom(Vector3.Lerp(other.root.position, other.target, amount));
      const yawDelta = other.yaw - other.root.rotation.y;
      other.root.rotation.y += Math.atan2(Math.sin(yawDelta), Math.cos(yawDelta)) * amount;
    }
  }
}