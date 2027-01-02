import { Leap, arc } from './locomotion';
import { ArcRotateCamera, DirectionalLight, HemisphericLight, Mesh, Scene, Vector3 } from '@babylonjs/core';
import { createDistricts } from './village-scenes';
import { festivalRides, type Ride } from './fiesta-rides';
import { createIslandLife } from './island-life';
import { createFarmHorse } from './mount-controller';
import { FARM_HORSE_STABLE } from './mount-kinematics';
import { canExploreArchipelago } from './outer-islands';
import { callBanca, createLighting, inReef, oceanEdge, shoreline, steerBanca } from './sea-travel';
import {
  distance,
  point,
  marketFront,
  docks,
  dojo,
  elevation,
  lakeSurface,
  midway,
  plots,
  targets,
  reef,
  type Waypoint,
} from './expansion-layout';
import { enterRoom } from './island-rooms';
import { MARKET_PRODUCTS } from './market-vendors';
import { SEA_LEVEL } from './fishing-harbor';
import type { TravelPose } from './avatar';
import './expedition.css';

export type Activity = { title: string; caption: string; perform: () => void; priority: number };
type Offer = (title: string, caption: string, perform: () => void, priority?: number) => void;
const shops = Array.from({ length: 20 }, (_, i) => marketFront(i));
type Mode = 'land' | 'swim' | 'dive' | 'ride' | 'mount' | 'boat' | 'room';
type Boat = ReturnType<typeof callBanca> & { token: string; dock: number };
const local = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
async function harbor(type: string, token = '', dock = -1) {
  if (local) return { token: 'local', ok: true };
  const res = await fetch('/api/harbor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, token, dock }),
    signal: AbortSignal.timeout(7500),
  });
  if (!res.ok && res.status !== 409) throw Error('Harbor unavailable');
  return (await res.json()) as { token?: string; ok?: boolean; error?: string };
}
export function createExpedition(
  scene: Scene,
  player: Mesh,
  camera: ArcRotateCamera,
  sky: HemisphericLight,
  sun: DirectionalLight,
  snap: () => void,
  reset: () => void,
  setInterior: (i: number) => void,
  practice: () => boolean,
  onEarn?: (source: 'arnis-practice' | 'fishing-catch' | 'reef-dive') => void,
  extraOffer?: (offer: Offer) => void,
  jump = new Leap(),
  onRide?: (rideId: string) => void,
) {
  let night=false;
  const p = player.position,
    districts = createDistricts(scene),
    lighting = createLighting(scene, sky, sun);
  const speech = document.createElement('dialog'),
    name = document.createElement('strong'),
    line = document.createElement('p'),
    dismiss = document.createElement('button');
  speech.className = 'isla-speech';
  dismiss.textContent = 'Salamat!';
  speech.append(name, line, dismiss);
  document.body.append(speech);
  dismiss.onclick = () => speech.close();
  function say(who: string, text: string) {
    reset();
    name.textContent = who;
    line.textContent = text;
    speech.showModal();
  }
  const life = createIslandLife(scene, say);
  const farmHorse = createFarmHorse(scene);
  const message = document.createElement('output');
  message.className = 'isla-toast';
  message.hidden = true;
  document.body.append(message);
  let timer = 0;
  function notify(text: string) {
    message.textContent = text;
    message.hidden = false;
    clearTimeout(timer);
    timer = window.setTimeout(() => (message.hidden = true), 2850);
  }
  const rescue = document.createElement('button');
  rescue.className = 'isla-rescue';
  rescue.hidden = true;
  document.body.append(rescue);
  let mode: Mode = 'land',
    best: Activity | null = null,
    elapsed = 0,
    ride: Ride | undefined,
    rideTime = 0,
    mountLoading = false,
    rideSpeed = 0,
    rideTurn = 0;
  let room: ReturnType<typeof enterRoom> | undefined,
    boat: Boat | undefined,
    waiting = false,
    generation = 0;
  let safe = p.clone(),
    level = 0.11,
    raised = false,
    lastPing = 0,
    hit = 0,
    fishingWait = 0;
  let saved: {
    alpha: number;
    beta: number;
    radius: number;
    maxZ: number;
    lowerRadiusLimit: number | null;
    upperBetaLimit: number | null;
  } | null = null;
  function remember() {
    const { alpha, beta, radius, maxZ, lowerRadiusLimit, upperBetaLimit } = camera;
    saved ??= { alpha, beta, radius, maxZ, lowerRadiusLimit, upperBetaLimit };
  }
  function restore() {
    if (saved) Object.assign(camera, saved);
    saved = null;
  }
  function offer(title: string, caption: string, perform: () => void, priority = 1) {
    if (!best || priority > best.priority) best = { title, caption, perform, priority };
  }
  function release() {
    const token = boat?.token;
    boat?.parent.dispose();
    boat = undefined;
    if (token)
      void harbor('return', token).catch(() => {
        /* A disconnected lease expires. */
      });
  }
  function leave() {
    generation++;
    waiting = false;
    if (room) {
      room.leave();
      room = undefined;
      setInterior(-1);
    }
    if (ride) {
      p.set(ride.gate.x, 1.12, ride.gate.z);
      ride.step(0, 0, Vector3.Zero());
      ride = undefined;
    }
    if (mode === 'mount') {
      p.copyFrom(farmHorse.dismount());
      player.checkCollisions=true;
    }
    if (mode === 'boat' && boat) {
      const q = docks[boat.dock].gate;
      p.set(q.x, 1.12, q.z);
    }
    if (mode === 'swim' || mode === 'dive') p.copyFrom(safe);
    release();
    restore();
    reset();
    snap();
    jump.reset();
    level = 0.11;
    raised = false;
    fishingWait = 0;
    mode = 'land';
    rideSpeed = rideTurn = 0;
    best = null;
    rescue.hidden = true;
  }
  async function summon(index: number) {
    if (waiting) return;
    waiting = true;
    const ticket = ++generation;
    try {
      const r = await harbor('summon', '', index);
      if (!r.token) {
        notify(r.error || 'Please try the next dock.');
        return;
      }
      if (ticket !== generation || distance(p, docks[index].gate) > 5) {
        void harbor('return', r.token).catch(() => {});
        return;
      }
      boat = { ...callBanca(scene, index), token: r.token, dock: index };
      lastPing = Date.now();
      notify('Your banca is ready. Tap Board.');
    } catch {
      notify('The harbor is offline. Try again in a moment.');
    } finally {
      if (ticket === generation) waiting = false;
    }
  }
  function beginRoom(i: number) {
    room = enterRoom(scene, camera, player, i);
    setInterior(i === 20 ? -1 : i);
    mode = 'room';
    reset();
    snap();
  }
  function boardRide(item: Ride) {
    remember();
    ride = item;
    rideTime = 0;
    mode = 'ride';
    onRide?.(item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''));
    reset();
    camera.alpha = Math.PI * 1.5;
    camera.beta = 1.19;
    camera.radius = item.name === 'GRAND FERRIS WHEEL' ? 17 : 10;
    const start = item.step(0, 0, Vector3.Zero());
    if (item.orbit) camera.alpha = Math.PI - start.yaw + 0.46;
    p.copyFrom(start.seat);
    snap();
    if (item.name === 'BUMPER CARS') notify('Use the joystick to steer.');
  }
  async function boardFarmHorse(){
    if(mountLoading || mode!=='land')return;
    mountLoading=true;
    try{
      if(!await farmHorse.prepare()){
        notify('The horse is unavailable. Try visiting the Farm again.');
        return;
      }
      if(mode!=='land'||distance(p,farmHorse.root.position)>6)return;
      remember();
      const seat=farmHorse.board();
      if(!seat)return;
      mode='mount';
      onRide?.('white-horse');
      // The rider is attached to the saddle; the separate horse capsule
      // handles obstacles. Otherwise it collides against its own rider.
      player.checkCollisions=false;
      rideSpeed=rideTurn=0;
      reset();
      camera.radius=12.5;
      camera.beta=1.2;
      p.copyFrom(seat.seat);
      player.rotation.y=seat.yaw;
      snap();
      notify('Horse ride · inner joystick walk, outer ring run.');
    }finally{mountLoading=false;}
  }
  function walk(oldX: number, oldZ: number) {
    if (room) {
      room.constrain();
      return;
    }
    const next = elevation(p, level);
    if (raised && next === null && level > 0.81) {
      p.set(oldX, level + 1.01, oldZ);
      return;
    }
    if (mode === 'dive' && !inReef(p)) {
      p.x = oldX;
      p.z = oldZ;
      return;
    }
    const height = next ?? shoreline(p);
    if (height === null) {
      if (mode === 'land') {
        remember();
        mode = 'swim';
        camera.radius = Math.min(camera.radius, 8.6);
        camera.beta = 1.27;
        raised = false;
      }
      level = lakeSurface(p) === 'lake' ? 0.39 : SEA_LEVEL;
    } else {
      if (mode === 'swim') {
        restore();
        mode = 'land';
      }
      raised = next !== null;
      level = height;
      p.y = 1.01 + level;
      if (!raised && level >= 0.09 && canExploreArchipelago(p.x, p.z)) safe.copyFrom(p);
    }
  }
  function walkable(oldX: number, oldZ: number) {
    if (![p.x, p.z].every(Number.isFinite)) return false;
    if (Math.max(Math.abs(p.x), Math.abs(p.z)) > oceanEdge) return false;
    // A swimming player can climb back out, but the bridge rails prevent
    // accidental dives from the middle of a crossing.
    return !(
      mode === 'land' &&
      level > 0.02 &&
      shoreline(p) === null &&
      !lakeSurface(p) &&
      !docks.some((d) => distance(d.gate, p) < 6) &&
      canExploreArchipelago(oldX, oldZ)
    );
  }
  function update(dt: number, input: Vector3, blocked: boolean, running = false) {
    elapsed += dt;
    farmHorse.settle(dt);
    const beforeSeat=p.clone(),beforeYaw=player.rotation.y;
    rideSpeed=rideTurn=0;
    best = null;
    const { day,hostile } = lighting(mode === 'dive');
    night=hostile;
    districts(p);
    if (mode !== 'land') jump.reset();
    const canAct = !blocked && !speech.open && !jump.active;
    life.update(p, dt, mode === 'land' && canAct && level < 1 ? offer : () => {}, day);
    rescue.hidden = true;
    if (boat && Date.now() - lastPing > 25000) {
      lastPing = Date.now();
      const id = boat.token;
      const away = distance(boat.boat.position, docks[boat.dock].launch) > 13;
      void harbor(away ? 'sail' : 'wait', id)
        .then((r) => {
          if (!r.ok && boat?.token === id) {
            leave();
            notify('Your boat returned to the pier.');
          }
        })
        .catch(() => notify('Checking harbor connection…'));
    }
    if (mode === 'land') {
      // Lazy-load a single already-shipped licensed animal when the Farm is
      // approached. Never download the horse for users outside this village.
      if(Math.hypot(p.x-FARM_HORSE_STABLE.x,p.z-FARM_HORSE_STABLE.z)<26)
        void farmHorse.prepare();
      if(canAct && farmHorse.ready && distance(p,farmHorse.root.position)<4.5)
        offer('Ride','White horse · Farm meadow',()=>{void boardFarmHorse()},3.2);
      if (jump.active) {
        jump.step(dt);
        p.y = level + 1.01 + jump.height;
      }
      if (level < 1 && canAct) {
        festivalRides(scene).forEach((item) => {
          if (distance(item.gate, p) < 4.85) offer('Ride', item.name, () => boardRide(item), 6);
        });
        docks.forEach(({ gate }, i) => {
          if (distance(gate, p) < 4.45) {
            if (boat?.dock === i)
              offer(
                'Board',
                'Your banca',
                () => {
                  remember();
                  mode = 'boat';
                  onRide?.('banca');
                  camera.radius = 14;
                  camera.beta = 1.13;
                  reset();
                  p.copyFrom(boat!.boat.position);
                  p.y += 1.56;
                  snap();
                },
                6,
              );
            else if (!boat) offer(waiting ? 'Wait' : 'Summon', 'Personal banca', () => void summon(i), 6);
          }
        });
        if (boat && distance(p, docks[boat.dock].gate) > 7) release();
        shops.forEach((front, i) => {
          const d = distance(p, front);
          if (d <= 4.1) offer('Enter', MARKET_PRODUCTS[i % 10].name, () => beginRoom(i), 5 - d * 0.1);
        });
        if (distance(dojo, p) < 3.65) offer('Enter', 'Arnis dojo', () => beginRoom(20), 5);
        if (targets.some((t) => distance(p, t) < 3.6)) {
          offer(
            'Strike',
            'Arnis practice',
            () => train(false),
            5,
          );
        }
        if (distance(p, point(176, 164)) < 4.2) {
          offer(
            'Cast line',
            'Fishing',
            () => {
              if (fishingWait > 0) return;
              fishingWait = 1.6;
              notify('Line cast. Wait for a bite…');
            },
            3.5,
          );
        }
        if (distance(p, midway) < 4.2) offer('Play', 'Perya • Can toss', () => startToss(), 5);
        if (distance(p, point(-149, 134)) < 17 && !jump.active)
          offer('Jump', 'Bamboo trail', () => jump.start(true), 1);
        if (Math.abs(p.x) < 36 && p.z >= 165 && p.z < 216) {
          const plot = plots.find((f) => distance(p, f) < 2.39);
          if (plot)
            offer('Look', 'Bukid ' + plot.id, () =>
              say('Bukid ' + plot.id, 'Four beds for a future personal garden. Balikan natin!'),
            );
        }
        extraOffer?.(offer);
      }
    } else if (mode === 'mount') {
      const result=farmHorse.update(dt,blocked?Vector3.Zero():input,running&&!blocked);
      p.copyFrom(result.seat);
      player.rotation.y=result.yaw;
      rideSpeed=result.speed;
      rideTurn=result.turn;
      offer('Dismount','White horse',leave,9);
    } else if (mode === 'room') {
      room?.constrain();
      offer('Exit', 'Return outside', leave);
    } else if (mode === 'ride' && ride) {
      if (!blocked) rideTime += dt;
      const pose = ride.step(rideTime, dt, input);
      p.copyFrom(pose.seat);
      player.rotation.y = pose.yaw;
      // Keep the passenger between the hub and camera on rotating rides.
      if (ride.orbit) camera.alpha = Math.PI - pose.yaw + 0.46;
      offer('Exit', ride.name, leave);
    } else if (mode === 'boat' && boat) {
      steerBanca(boat.boat, input, dt, elapsed);
      p.copyFrom(boat.boat.position);
      p.y += 1.61;
      player.rotation.y = boat.boat.rotation.y + Math.PI / 2;
      const i = docks.findIndex((d) => distance(d.launch, p) < 12);
      if (i >= 0)
        offer('Dock', 'Step onto the pier', () => {
          boat!.dock = i;
          leave();
        });
      else offer('Return', 'Back to the pier', leave);
    } else if (mode === 'swim' || mode === 'dive') {
      if (boat) release();
      if (mode === 'dive') {
        p.y = -6.23 + 0.18 * sin(elapsed * 2);
        camera.maxZ = 34;
        camera.radius = 4.45;
        camera.upperBetaLimit = 1.78;
        camera.beta = Math.max(1.31, camera.beta);
        offer('Surface', 'Back to daylight', () => {
          mode = 'swim';
          camera.maxZ = saved?.maxZ ?? camera.maxZ;
          camera.radius = 8.6;
          camera.beta = 1.27;
          camera.upperBetaLimit = 1.48;
          p.y = SEA_LEVEL - 0.18;
          snap();
        });
        if (distance(p, point(207, 206)) < 3.5)
          offer(
            'Inspect',
            'Sunken chest',
            () =>
              say(
                'The wreck',
                'A brass clasp glints beneath the coral. May nakaukit na araw. A sun is carved into the lid.',
              ),
            2,
          );
      } else {
        p.y = level + 0.088 + 0.075 * sin(elapsed * 3);
        if (inReef(p))
          offer('Dive', 'Coral reef', () => {
            mode = 'dive';
            camera.lowerRadiusLimit = 3.8;
            camera.radius = 4.45;
            camera.beta = 1.48;
            p.y = -6.23;
            snap();
            onEarn?.('reef-dive');
          });
      }
      rescue.hidden = !canAct;
      rescue.textContent = mode === 'dive' ? 'Surface' : 'Return to land';
      rescue.onclick =
        mode === 'dive'
          ? () => {
              mode = 'swim';
              camera.maxZ = saved?.maxZ ?? camera.maxZ;
              camera.radius = 8.6;
              camera.upperBetaLimit = 1.48;
              p.y = SEA_LEVEL - 0.18;
              snap();
            }
          : leave;
    }
    if (hit > 0) hit = Math.max(0, hit - dt);
    if (fishingWait > 0) {
      const before = fishingWait;
      fishingWait = Math.max(0, fishingWait - dt);
      if (before > 0 && fishingWait === 0) {
        notify('A fish bites! You caught a reef fish.');
        onEarn?.('fishing-catch');
      }
    }
    if ((mode==='ride'||mode==='boat')&&dt>0) {
      // Carnival rides and boats carry the avatar without controller travel.
      // Feed their actual displacement to the seated animation instead.
      const dist=Math.hypot(p.x-beforeSeat.x,p.z-beforeSeat.z);
      rideSpeed=dist<12?Math.min(9,dist/dt):0;
      rideTurn=arc(player.rotation.y-beforeYaw)/dt;
    }
    if (!canAct) best = null;
  }
  const { sin } = Math;
  // Timing game. The player taps as the marker passes the middle of the rack.
  const toss = document.createElement('dialog');
  toss.className = 'isla-speech';
  toss.innerHTML =
    '<strong>Tumbang preso</strong><p>Tap Throw when the marker reaches the gold band.</p><div class="toss-track"><i></i></div><button>Throw</button> <button>Close</button>';
  document.body.append(toss);
  const buttons = toss.querySelectorAll('button');
  buttons[1].onclick = () => toss.close();
  buttons[0].onclick = () => {
    const a = toss.querySelector('i')!.getBoundingClientRect(),
      b = toss.querySelector('div')!.getBoundingClientRect();
    toss.querySelector('p')!.textContent =
      Math.abs(a.x + a.width / 2 - b.x - b.width / 2) < b.width * 0.115
        ? 'Tumba! You hit the can.'
        : 'So close! Try again.';
  };
  function startToss() {
    reset();
    toss.showModal();
  }
  function train(wide:boolean){
    if(mode!=='land'||hit>0)return;
    const count=targets.filter(t=>distance(player.position,t)<(wide?6:3.6)).length;
    if(!count){notify('Move closer to an Arnis target.');return;}
    if(!practice()){notify('Rest or eat before your next strike.');return;}
    hit = wide ? 0.85 : 0.5;
    notify(wide?'Cleave · '+count+' target'+(count===1?'':'s'):'Tama! Nice hit.');
    onEarn?.('arnis-practice');
  }
  return {
    train,
    walk,
    walkable,
    update,
    leave,
    pinGuide: life.pinGuide,
    get night(){return night;},
    get activity() {
      return best;
    },
    get isModal() {
      return speech.open || toss.open;
    },
    get cameraLocked() {
      return mode === 'room' || mode === 'ride' || mode === 'dive' || mode === 'boat';
    },
    get carried() {
      return mode === 'ride' || mode === 'boat' || mode === 'mount';
    },
    get speed() {
      return mode === 'dive' ? 3.7 : mode === 'swim' ? 5.1 : mode === 'room' ? 3.2 : 0;
    },
    get pose(): TravelPose {
      return mode==='room'?'land':mode==='boat'||mode==='mount'?'ride':mode;
    },
    get rideSpeed(){return rideSpeed;},
    get rideTurn(){return rideTurn;},
    get striking() {
      return hit;
    },
    get state() {
      return { mode, level, raised, boat: !!boat, elapsed };
    },
  };
}
