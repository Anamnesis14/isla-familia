import {
  AbstractMesh, Color3, DynamicTexture, MeshBuilder, Scene, StandardMaterial,
  TransformNode, Vector3
} from '@babylonjs/core';
import { buildRemoteFigure, type RemoteFigure } from './remote-avatar';
import type { FieldSnapshot, FieldVital, FieldDefenseAction } from './shared-field';
import { normalizeWorldPoint,worldPosition,type WorldMode,type WorldPoint } from './world-protocol';

type PlayerState = { id: string; name: string; x: number; y?:number;z: number; rot: number; mode?:WorldMode;hidden?:boolean;level?: number; character?: string; look?: unknown };
type Remote = { root: TransformNode; target: Vector3; yaw: number; figure: RemoteFigure; time: number; hidden:boolean };
type Packet =
  | { t: 'welcome'; id: string; limit: number; players: PlayerState[];self?:PlayerState;authenticated?:boolean;discovered?:string[];fieldAuthority?:boolean;fieldHp?:number }
  | { t: 'join'; player: PlayerState }
  | ({ t: 'move';teleport?:boolean } & PlayerState)
  | ({t:'position'|'correction';teleport?:boolean;reason?:string;discovered?:string[]} & PlayerState)
  | ({t:'combat-result';id:string} & FieldHitResult)
  | FieldSnapshot | FieldVital
  | { t: 'leave'; id: string }
  | { t: 'profile'; player: any }
  | { t: 'anim'; id: string; name: string }
  | { t: 'time'; now: number }
  | { t: 'trade'; [key: string]: any }
  | { t: 'combat-pvp'; [key: string]: any };

export type FieldHitIntent={enemyId:string;life?:number;action:'attack'|'skill'|'companion'|'companion-skill';x:number;z:number;petId?:string;petX?:number;petZ?:number};
export type FieldHitResult={ok:boolean;error?:string;enemyId?:string;life?:number;hp?:number;maxHp?:number;damage?:number;respawnMs?:number;reward?:{xp:number;coins:number;reason?:string};wallet?:any;player?:any};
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
  private authenticated=false;
  private fieldAuthority=false;
  private fieldFrame:FieldSnapshot|null=null;
  private fieldVitals:FieldVital[]=[];
  private fieldWatchAt=0;
  private lastMode:WorldMode='land';
  private lastY=NaN;
  private correction:WorldPoint|null=null;
  private pendingHits=new Map<string,{resolve:(value:FieldHitResult|null)=>void;timer:number}>();
  private hitCounter=0;
  private hitPrefix=Math.random().toString(36).slice(2,12);
  private mode:WorldMode='land';
  private onlineLimit=30;
  private unlocked:string[]=['bayanihan'];
  private welcomeSeen=false;
  private lastSentAt = 0;
  private lastX = NaN;
  private lastZ = NaN;
  private lastYaw = NaN;
  private retryMs = 1000;
  private retryTimer: number | undefined;
  public onTrade: ((packet: any) => void) | null = null;
  public onCombat: ((packet: any) => void) | null = null;

  constructor(private readonly scene: Scene, private readonly player: AbstractMesh, economy: any = null) {
    this.economy = economy;
    this.name = economy?.state?.session?.player?.name || getGuestName();
    this.status = document.createElement('div');
    this.status.className = 'online-hud';
    this.status.textContent = 'CONNECTING · Isla Familia';
    this.status.setAttribute('aria-live', 'polite');
    document.body.appendChild(this.status);
    this.lastToken=this.economy?.state?.session?.token||'';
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
    this.show('CONNECTING · Isla Familia');

    ws.addEventListener('open', () => {
      if (this.socket !== ws) return;
      this.connected = true;this.welcomeSeen=false;this.authenticated=false;
      this.retryMs = 1000;
      this.lastSentAt = 0;
      this.lastX = NaN;
      this.show('CONNECTED · Joining world');
    });

    ws.addEventListener('message', event => {
      if (this.socket !== ws || typeof event.data !== 'string') return;
      let packet: Packet;
      try { packet = JSON.parse(event.data) as Packet; } catch { return; }
      if (!packet || typeof packet !== 'object') return;

      switch (packet.t) {
        case 'welcome':
          this.localId = packet.id;
          this.welcomeSeen=true;this.authenticated=!!packet.authenticated;this.onlineLimit=packet.limit;
          this.fieldAuthority=!!packet.fieldAuthority;this.fieldFrame=null;this.fieldVitals=[];
          if(this.fieldAuthority&&Number.isFinite(packet.fieldHp))this.fieldVitals.push({t:'field-vital',hp:packet.fieldHp!});
          this.unlocked=packet.discovered??['bayanihan'];
          if(packet.self&&this.authenticated)this.correction=normalizeWorldPoint(packet.self.x,packet.self.y??1.12,packet.self.z,packet.self.rot);
          this.lastMode='land';this.lastSentAt=0;this.lastX=NaN;
          this.removeEveryone();
          this.onlinePlayers.clear();
          if (Array.isArray(packet.players)) packet.players.forEach(p => { this.add(p); this.onlinePlayers.set(p.id, p.name); });
          this.setOnlineCount(packet.limit);
          break;
        case 'correction':
        case 'position': {
          if(packet.discovered)this.unlocked=packet.discovered;
          if((packet.t==='correction'||packet.teleport)&&!packet.hidden){
            this.correction=normalizeWorldPoint(packet.x,packet.y??1.12,packet.z,packet.rot);
            this.lastSentAt=performance.now();
          }
          break;
        }
        case 'field-state':
          if(this.fieldAuthority&&Array.isArray(packet.enemies)&&Number.isFinite(packet.at))this.fieldFrame=packet;
          break;
        case 'field-vital':
          if(this.fieldAuthority&&Number.isFinite(packet.hp)){this.fieldVitals.push(packet);if(this.fieldVitals.length>32)this.fieldVitals.shift();}
          break;
        case 'combat-result': {
          const pending=this.pendingHits.get(packet.id);
          if(pending){window.clearTimeout(pending.timer);this.pendingHits.delete(packet.id);pending.resolve(packet);}
          if(packet.reward&&packet.player)this.economy?.applyCombatResult?.(packet);
          break;
        }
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
        case 'combat-pvp':
          this.onCombat?.(packet);
          break;
        case 'join':
          const old=this.others.get(packet.player.id);if(old){old.root.dispose();this.others.delete(packet.player.id);}
          this.add(packet.player);
          this.onlinePlayers.set(packet.player.id, packet.player.name);
          this.setOnlineCount();
          break;
        case 'move': {
          const person = this.others.get(packet.id);
          if (person && [packet.x, packet.z, packet.rot].every(Number.isFinite)) {
            const point=normalizeWorldPoint(packet.x,packet.y??1.12,packet.z,packet.rot);
            if(!point)break;
            person.target.set(point.x,point.y-1.01,point.z);
            person.hidden=!!packet.hidden;
            if(packet.teleport||Vector3.Distance(person.root.position,person.target)>18)person.root.position.copyFrom(person.target);
            person.yaw=point.rot;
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
      this.connected = false;this.authenticated=false;this.fieldAuthority=false;this.fieldFrame=null;this.fieldVitals=[];this.welcomeSeen=false;this.resolvePending();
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
    this.connected = false;this.authenticated=false;this.fieldAuthority=false;this.fieldFrame=null;this.fieldVitals=[];this.welcomeSeen=false;this.resolvePending();
    const previous = this.socket;
    this.socket = null;
    if (previous) previous.close(1000, 'Game backgrounded');
    this.removeEveryone();
    this.show('OFFLINE · Return to reconnect');
  }

  private setOnlineCount(limit = this.onlineLimit) {
    this.show('ONLINE ' + (this.others.size + 1) + '/' + limit);
  }

  private removeEveryone() {
    this.others.forEach(other => other.root.dispose());
    this.others.clear();
    this.onlinePlayers.clear();
    for(const e of this.emoteLabels.values()){try{e.plane.dispose();e.texture.dispose();e.mat.dispose();}catch{}}this.emoteLabels.clear();
  }

  private add(p: PlayerState) {
    if (!p || typeof p.id !== 'string' || p.id === this.localId || this.others.has(p.id) ||
      typeof p.name !== 'string' || !normalizeWorldPoint(p.x,p.y??1.12,p.z,p.rot)) return;
    const root = new TransformNode('Guest ' + p.id, this.scene);
    root.position.set(p.x,(p.y??1.12)-1.01,p.z);
    root.setEnabled(!p.hidden);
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
    this.others.set(p.id, { root, target: new Vector3(p.x,(p.y??1.12)-1.01,p.z), yaw:p.rot,figure,time:Math.random()*10,hidden:!!p.hidden });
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
    const ws=this.socket;
    if(!this.connected||!this.welcomeSeen||!ws||ws.readyState!==WebSocket.OPEN)return;
    const now=performance.now(),mode=this.mode;
    if(!force&&now-this.lastSentAt<250&&mode===this.lastMode)return;
    const p=this.player.position,yaw=this.player.rotation.y;
    if(mode==='interior'){
      if(mode!==this.lastMode||now-this.lastSentAt>1000)ws.send(JSON.stringify({t:'move',mode}));
    }else{
      if(!worldPosition(p.x,p.z))return;
      if(!force&&mode===this.lastMode&&now-this.lastSentAt<1100&&Math.hypot(p.x-this.lastX,p.z-this.lastZ)<.06&&Math.abs(p.y-this.lastY)<.05&&Math.abs(yaw-this.lastYaw)<.035)return;
      ws.send(JSON.stringify({t:'move',x:p.x,y:p.y,z:p.z,rot:yaw,mode}));
      this.lastX=p.x;this.lastZ=p.z;this.lastY=p.y;this.lastYaw=yaw;
    }
    this.lastMode=mode;this.lastSentAt=now;
  }

  get verifiedCombat(){return this.connected&&this.welcomeSeen&&this.authenticated;}
  get sharedField(){return this.verifiedCombat&&this.fieldAuthority;}
  get sharedFieldState(){return this.sharedField?this.fieldFrame:null;}
  takeFieldVitals(){return this.fieldVitals.splice(0);}
  defend(action:FieldDefenseAction,petId?:string){
    if(!this.sharedField)return;
    const id=this.hitPrefix+'-'+(++this.hitCounter);
    this.sendPosition(false);
    this.sendPacket({t:'combat-defense',id,action,petId});
  }
  get discoveredStops(){return [...this.unlocked];}
  travel(destination:string){if(!this.welcomeSeen)return;this.sendPacket({t:'travel',destination});this.lastSentAt=performance.now();}
  recover(){if(!this.welcomeSeen)return;this.sendPacket({t:'recover'});this.lastSentAt=performance.now();}
  private resolvePending(){for(const v of this.pendingHits.values()){window.clearTimeout(v.timer);v.resolve(null);}this.pendingHits.clear();}
  hit(intent:FieldHitIntent):Promise<FieldHitResult|null>{
    if(!this.verifiedCombat||this.pendingHits.size>=8)return Promise.resolve(null);
    const id=this.hitPrefix+'-'+(++this.hitCounter);
    return new Promise(resolve=>{
      const timer=window.setTimeout(()=>{this.pendingHits.delete(id);resolve(null);},6000);
      this.pendingHits.set(id,{resolve,timer});
      this.sendPosition(false);
      this.sendPacket({t:'combat-hit',id,...intent});
    });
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

  update(dt:number,mode:WorldMode='land',active=true,applyCorrection?:(p:WorldPoint)=>void) {
    this.mode=mode;
    if(active&&mode!=='interior'&&this.correction&&applyCorrection){
      const point=this.correction;this.correction=null;
      if(Math.hypot(point.x-this.player.position.x,point.z-this.player.position.z)>.8)applyCorrection(point);
      this.lastX=NaN;
    }
    if(active)this.sendPosition(false);
    if(active&&this.sharedField&&mode!=='interior'&&this.fieldFrame?.enemies.some(e=>e.hp>0&&Math.hypot(e.x-this.player.position.x,e.z-this.player.position.z)<38)){
      const at=performance.now();
      if(at-this.fieldWatchAt>=250){this.fieldWatchAt=at;this.sendPacket({t:'field-watch'});}
    }
    const now = Date.now();
    for (const [id, e] of this.emoteLabels) {
      if (now > e.expires) {
        try { e.plane.dispose(); e.texture.dispose(); e.mat.dispose(); } catch { /* ignore */ }
        this.emoteLabels.delete(id);
      }
    }
    const amount = Math.min(1, dt * 8);
    for (const other of this.others.values()) {
      const nearby=!other.hidden&&Math.hypot(other.target.x-this.player.position.x,other.target.z-this.player.position.z)<100;
      if(other.root.isEnabled()!==nearby)other.root.setEnabled(nearby);
      if(!nearby){other.root.position.copyFrom(other.target);continue;}
      const moving = Vector3.Distance(other.root.position, other.target) > 0.12;
      other.root.position.copyFrom(Vector3.Lerp(other.root.position, other.target, amount));
      const yawDelta = other.yaw - other.root.rotation.y;
      other.root.rotation.y += Math.atan2(Math.sin(yawDelta), Math.cos(yawDelta)) * amount;
      other.time += dt;
      other.figure.animate(other.time, moving);
    }
  }
}