import { chromium, webkit } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { VILLAGE_CENTERS } from '../src/travel-routes.ts';
import {
  routes,
  marketFront,
  guideHomes,
  docks,
  targets,
  gateFrame,
  openingView,
} from '../src/expansion-layout.ts';

const url = 'http://127.0.0.1:' + (process.env.PORT || 4173);
const apple = process.env.ENGINE === 'webkit';
const browser = apple
  ? await webkit.launch({ headless: true, executablePath: process.env.WEBKIT_PATH })
  : await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
      headless: true,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--disable-dev-shm-usage',
      ],
    });
const context = await browser.newContext({
  viewport: apple ? { width: 844, height: 390 } : { width: 780, height: 360 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
});
const out = apple ? 'artifacts/expansion-webkit' : 'artifacts/expansion';
mkdirSync(out, { recursive: true });
let errors = 0;
for (const village of (
  process.env.VILLAGES || 'festival,fishing,market,forest,farm,fighting,bayanihan'
).split(',')) {
  const page = await context.newPage();
  page.on('console', (m) => {
    if (/fallback|could not|error|failed/i.test(m.text())) console.log(m.text().slice(0, 230));
    if (
      /Island visual load could not complete|Farm scenery could not be completed|Basilica batch fallback|Animal fallback/.test(
        m.text(),
      )
    )
      errors++;
  });
  page.on('pageerror', (e) => {
    console.error(e);
    errors++;
  });
  await page.addInitScript(() => {
    document.addEventListener('isla-qa-frame', ({ detail }) => (window.worldFixture = detail), {
      once: true,
      capture: true,
    });
  });
  if (village === 'bayanihan') {
    await page.addInitScript(() => {
      localStorage.setItem('isla-familia:look-v1', JSON.stringify({
        archetype: 'hero-wizard-0', accessory: 'wizard-hat', top: '#5b53b8',
      }));
    });
  }
  const position = () => page.evaluate(() => window.worldFixture.player.position.asArray());
  const frames = (n) =>
    page.evaluate(
      (n) =>
        new Promise((resolve) => {
          const { scene } = window.worldFixture;
          const cb = scene.onAfterRenderObservable.add(() => {
            if (--n <= 0) {
              scene.onAfterRenderObservable.remove(cb);
              resolve();
            }
          });
        }),
      n,
    );
  const goto = async (x, z, alpha = Math.PI / 2, beta = 1.22, radius = 10) => {
    await page.evaluate(
      ([x, z, a, b, r]) => {
        const { player, expedition, camera, cozyCamera } = worldFixture;
        expedition.leave();
        player.position.set(x, 1.12, z);
        player.computeWorldMatrix(true);
        camera.alpha = a;
        camera.beta = b;
        camera.radius = r;
        cozyCamera.snap();
        expedition.walk(x, z);
      },
      [x, z, alpha, beta, radius],
    );
    await frames(2);
  };
  const capture = async (key, hud = false) => {
    if (hud) return page.screenshot({ path: out + '/' + key + '.jpg', timeout: 60000 });
    const data = await page.evaluate(
      () =>
        new Promise((resolve) =>
          worldFixture.scene.onAfterRenderObservable.addOnce(() =>
            resolve(document.getElementById('game').toDataURL('image/jpeg', 0.92)),
          ),
        ),
    );
    writeFileSync(out + '/' + key + '.jpg', Buffer.from(data.split(',')[1], 'base64'));
  };
  const tap = async (text) => {
    await page.waitForFunction(
      (text) => document.querySelector('.isla-hud-interact')?.getAttribute('aria-label')?.startsWith(text),
      text,
      { timeout: 14000 },
    );
    await page.locator('.isla-hud-interact').tap({ timeout: 10000 });
    await frames(2);
  };
  const state = () => page.evaluate(() => worldFixture.expedition.state);
  const walk = async (path, fromHere = false) => {
    const { x, z } = path[0];
    if (!fromHere) await goto(x, z);
    const result = await page.evaluate((path) => {
      const { player, expedition } = worldFixture;
      const p = player.position;
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i],
          n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.16);
        const d = p.clone().set((b.x - a.x) / n, 0, (b.z - a.z) / n);
        for (let j = 0; j < n; j++) {
          const old = p.clone();
          player.computeWorldMatrix(true);
          player.moveWithCollisions(d);
          expedition.walk(old.x, old.z);
        }
        if (Math.hypot(b.x - p.x, b.z - p.z) > 0.3 || Math.abs(p.y - b.y - 1.01) > 0.54)
          return { pass: false, at: i, goal: b, got: p.asArray(), state: expedition.state };
      }
      return { pass: true };
    }, path);
    assert.ok(result.pass, JSON.stringify(result));
    // The synthetic route ran between rendered frames. Let the normal follow camera settle.
    await frames(10);
  };
  try {
    await page.goto(url + '/?qaTime=12&qaVillage=' + village, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => window.worldFixture || document.getElementById('isla-render-error'),
      undefined,
      { timeout: 90000 },
    );
    assert.equal(await page.locator('#isla-render-error').count(), 0);
    const perf = await page.evaluate(async () => {
      const { scene } = worldFixture,
        stats = {};
      let active = scene.getActiveMeshes();
      for (let i = 0; i < active.length; i++) {
        const m = active.data[i],
          key = m.name.split(' ').slice(0, 2).join(' ');
        stats[key] = (stats[key] || 0) + 1;
      }
      const readings = [],
        t0 = performance.now();
      let last = t0;
      for (let i = 0; i < 9; i++) {
        await new Promise((r) => scene.onAfterRenderObservable.addOnce(r));
        readings.push(performance.now() - last);
        last = performance.now();
      }
      return {
        fps: +((readings.length * 1000) / (performance.now() - t0)).toFixed(2),
        heapMiB: +(performance.memory?.usedJSHeapSize / 1048576).toFixed(1),
        meshes: scene.meshes.length,
        active: active.length,
        top: Object.entries(stats)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8),
      };
    });
    console.log('MEASURE', village, JSON.stringify(perf));
    await capture(village + '-hud', true);
    const g = gateFrame(VILLAGE_CENTERS.find((v) => v.id === village));
    const onRoad = (along) => ({ x: g.x + along * g.dx, z: g.z + along * g.dz, y: 0.11 });
    const start = village === 'bayanihan' ? { ...openingView, y: 0.11 } : onRoad(-15);
    await goto(start.x, start.z, Math.atan2(-g.dz, -g.dx), openingView.beta, openingView.radius);
    await page.locator('.isla-profile-copy .isla-clock').waitFor({ timeout: 8000 });
    const tracker = await page.locator('.isla-location-ribbon').boundingBox();
    assert.ok(tracker && tracker.y + tracker.height <= 0.13 * page.viewportSize().height, 'compact quest ribbon above arch');
    await capture(village + '-gate', true);
    await walk([start, onRoad(5)], true);
    await page.locator('.isla-location-ribbon .isla-clock').waitFor({ timeout: 8000 });
    console.log('PASS entrance', village);
    if (village === 'festival') {
      const gates = [
        [-241, -119],
        [-122, -129],
        [-234, -85],
        [-151, -81],
        [-233, -174],
        [-119, -175],
        [-176, -59],
      ];
      for (const [i, [x, z]] of gates.entries()) {
        await goto(x, z, -Math.PI / 2);
        await tap('Ride');
        assert.equal((await state()).mode, 'ride');
        const origin = await position();
        if (i === 4) await page.keyboard.down('KeyW');
        await frames(6);
        await page.keyboard.up('KeyW');
        const end = await position();
        assert.ok(Math.hypot(...origin.map((x, k) => x - end[k])) > 0.04, 'ride stationary ' + i);
        await capture('ride' + i);
        await tap('Exit');
        assert.equal((await state()).mode, 'land');
        const dest = await position();
        assert.ok(Math.hypot(dest[0] - x, dest[2] - z) < 0.02);
        console.log('Ride', i, 'PASS');
      }
    }
    if (village === 'fishing') {
      for (const [i, dock] of docks.entries()) {
        await goto(dock.gate.x, dock.gate.z, -Math.PI / 2);
        await tap('Summon');
        await capture('called' + i);
        await tap('Board');
        assert.equal((await state()).mode, 'boat');
        const start = await position();
        await page.keyboard.down('KeyW');
        await frames(16);
        await page.keyboard.up('KeyW');
        const dest = await position();
        assert.ok(Math.hypot(start[0] - dest[0], start[2] - dest[2]) > 0.2, 'stuck banca ' + i);
        await capture('sailing' + i);
        await tap('Dock');
        assert.equal((await state()).mode, 'land');
      }
      await walk(routes[0].path);
      await capture('beacon');
      await walk([...routes[0].path].reverse(), true);
      await goto(210, 202, -Math.PI / 2);
      assert.equal((await state()).mode, 'swim');
      await capture('swim');
      await tap('Dive');
      assert.equal((await state()).mode, 'dive');
      await capture('dive');
      await tap('Surface');
    }
    if (village === 'forest') {
      await walk(routes[1].path.slice(0, 9));
      await capture('canopy');
      await walk(routes[1].path);
      await walk([...routes[1].path].reverse(), true);
      await goto(116, -181, Math.PI / 2, 0.96);
      assert.equal((await state()).mode, 'swim');
      await capture('lake');
    }
    if (village === 'market') {
      const f = marketFront(1);
      await goto(f.x, f.z, Math.PI * 1.5 - f.angle);
      await tap('Enter');
      assert.equal((await state()).mode, 'room');
      await capture('shop');
      await page.getByText('Talk · Mang Isko', { exact: true }).tap({ timeout: 5000 });
      assert.match(await page.locator('[aria-label="Market vendor"]').innerText(), /mangisda/);
      await page.locator('[aria-label="Market vendor"] button').last().tap();
      await tap('Exit');
      assert.equal((await state()).mode, 'land');
      await walk(routes[2].path);
      await capture('dining');
      await walk([...routes[2].path].reverse(), true);
    }
    if (village === 'farm') {
      await goto(-5.8, 186);
      await frames(4);
      const numberedPlots = await page.evaluate(() => {
        const scene = worldFixture.scene;
        return Array.from({ length: 30 }, (_, i) => {
          const number = String(i + 1).padStart(2, '0');
          const sign = scene.getMeshByName(number);
          return !!sign && sign.isEnabled() && sign.getTotalVertices() > 0;
        });
      });
      assert.equal(numberedPlots.filter(Boolean).length, 30,
        'all 30 numbered Farm plots must be built and visible');
      await capture('farm-numbered-plots');
      await tap('Feed');
      assert.ok(
        await page.evaluate(() =>
          worldFixture.scene.meshes.some((m) => m.name === 'Feed reaction' && m.isVisible),
        ),
      );
      await capture('chicken');
      await goto(-9, 229.4, Math.PI / 2, 1.21, 8);
      await frames(5);
      await capture('carabao');
      assert.ok(
        await page.evaluate(() => worldFixture.scene.getMeshByName('Cow_primitive0')?.isEnabled()),
        'carabao model',
      );
      // Use the same walkability guard as the live controller from the farm beach into open water.
      // Start beside the mill, clear of its 7.1 m collision cylinder.
      await goto(7, 246, -Math.PI / 2);
      const beach = await page.evaluate(() => {
        const { player, expedition } = worldFixture,
          p = player.position;
        for (let i = 0; i < 153; i++) {
          const old = p.clone();
          player.computeWorldMatrix(true);
          player.moveWithCollisions(old.clone().set(0, 0, 0.18));
          if (!expedition.walkable(old.x, old.z)) p.copyFrom(old);
          expedition.walk(old.x, old.z);
        }
        return { mode: expedition.state.mode, z: p.z };
      });
      assert.equal(beach.mode, 'swim', JSON.stringify(beach));
      await frames(3);
      await page.getByText('Return to land', { exact: true }).tap();
      assert.equal((await state()).mode, 'land');
      assert.ok((await position())[2] < 255);

      // Browser-based acceptance of the first mount, using the real Farm
      // GLB, scene, mobile camera, collision capsule and keyboard controls.
      await goto(15.5,187.5,Math.PI/2,1.2,13);
      await page.waitForFunction(
        () => {
          const mount=worldFixture.scene.getTransformNodeByName('Farm rideable white horse');
          return !!mount?.isEnabled() && mount.getChildMeshes().some(m=>m.getTotalVertices()>0);
        },
        undefined,{timeout:60000},
      );
      await tap('Ride');
      await page.waitForFunction(
        () => worldFixture.expedition.state.mode==='mount',
        undefined,{timeout:12000},
      );
      await frames(4);
      const mounted=await page.evaluate(()=>{
        const {player,scene}=worldFixture;
        const horse=scene.getTransformNodeByName('Farm rideable white horse');
        const rider=scene.getTransformNodeByName('Explorer posture');
        return {
          horse:horse.isEnabled(),seatGap:player.position.y-horse.position.y,
          riderDrop:rider.position.y,collider:scene.getMeshByName('Farm horse travel capsule')?.checkCollisions,
          riderCollision:player.checkCollisions
        };
      });
      assert.ok(mounted.horse && mounted.collider && !mounted.riderCollision);
      assert.ok(mounted.seatGap>1.9 && mounted.seatGap<2.8,JSON.stringify(mounted));
      assert.ok(mounted.riderDrop<-.15,JSON.stringify(mounted));
      await capture('farm-horse-mounted',true);
      const rideStart=await position();
      await page.keyboard.down('KeyW');
      await frames(25);
      await page.keyboard.up('KeyW');
      await frames(3);
      const rideEnd=await position();
      assert.ok(Math.hypot(rideEnd[0]-rideStart[0],rideEnd[2]-rideStart[2])>.1,
        'Horse did not move using the existing walking key');
      await tap('Dismount');
      assert.equal((await state()).mode,'land');
      assert.equal(await page.evaluate(()=>worldFixture.player.checkCollisions),true,
        'Dismount restores on-foot collision');
      await page.waitForFunction(()=>{
        const {scene}=worldFixture;
        const horse=scene.getTransformNodeByName('Farm rideable white horse');
        const walk=scene.animationGroups.find(g=>g.name.toLowerCase().endsWith('|walk')&&
          g.targetedAnimations.some(a=>a.target?.isDescendantOf?.(horse)));
        return !!walk&&walk.animatables.length>0&&walk.animatables.every(a=>a.weight===0);
      },undefined,{timeout:30000});
      console.log('PASS horse idle weight fully restored after dismount');
      console.log('PASS farm mounted horse: load, seat, joystick-equivalent movement and dismount');
      // Fight one wild animal with the selected hero and one actual 3D companion.
      await page.evaluate(()=>worldFixture.skills.choose('zodiac-leo'));
      const wild=await page.evaluate(()=>worldFixture.scene.getTransformNodeByName('Wild animal Baboy-damo')?.position.asArray());
      assert.ok(wild,'Farm wild encounter missing');
      let foundBattle=false;
      for(const [dx,dz] of [[0,1.8],[1.8,0],[-1.8,0],[0,-1.8]]){
        await goto(wild[0]+dx,wild[2]+dz,Math.atan2(dz,dx),1.31,7);
        await frames(4);
        if((await page.locator('.isla-hud-interact').getAttribute('aria-label'))?.startsWith('Battle')){
          foundBattle=true;break;
        }
      }
      assert.ok(foundBattle,'Could not approach wild boar on foot');
      await tap('Battle');
      const battle=page.locator('.isla-duel:not([hidden])');
      await battle.waitFor();
      assert.equal(await battle.locator('[data-foe-name]').textContent(),'Baboy-damo');
      assert.equal(await battle.locator('[data-pet-name]').textContent(),'Solarius');
      assert.equal(await battle.evaluate(e=>e.tagName),'SECTION','Battle must not be a modal dialog');
      const textHp=async key=>Number((await battle.locator('[data-'+key+'-hp-text]').textContent()).match(/HP (\d+)/)[1]);
      const heroBefore=await textHp('hero'),foeBefore=await textHp('foe');
      const waitReady=action=>battle.locator('[data-act="'+action+'"]:not(:disabled)').waitFor({timeout:45000});
      const waitHp=(key,before)=>page.waitForFunction(([key,before])=>{
        const n=document.querySelector('.isla-duel [data-'+key+'-hp-text]')?.textContent?.match(/HP (\d+)/);
        return n&&Number(n[1])<before;
      },[key,before],{timeout:45000});
      // The creature winds up independently of any player action.
      await page.waitForFunction(()=>document.querySelector('.isla-duel')?.dataset.warning==='hero',undefined,{timeout:45000});
      await battle.locator('[data-act="guard"]').tap();
      await page.waitForFunction(()=>document.querySelector('.isla-duel')?.dataset.warning==='',undefined,{timeout:45000});
      assert.equal(await textHp('hero'),heroBefore,'Timed guard should block the telegraphed hit');
      await waitReady('hero');
      await battle.locator('[data-act="hero"]').tap();
      await waitHp('foe',foeBefore);
      const afterHero=await textHp('foe');
      await waitReady('strike');
      await battle.locator('[data-act="strike"]').tap();
      await waitHp('foe',afterHero);
      assert.ok(await page.evaluate(()=>worldFixture.skills.combatPosition!==null),'Companion must enter the encounter');
      await waitReady('hero');
      // Drag the real visible joystick during an ongoing battle, not a test teleport.
      const combatStick=page.locator('.stick-base');
      await combatStick.waitFor({state:'visible'});
      const cb=await combatStick.boundingBox();
      const beforeMove=await position();
      const away=await page.evaluate(()=>{
        const {player,camera,petBattle}=worldFixture;
        const f=camera.target.subtract(camera.position);f.y=0;f.normalize();
        const dx=player.position.x-petBattle.focus.x,dz=player.position.z-petBattle.focus.z,d=Math.hypot(dx,dz)||1;
        return {x:(-f.z*dx+f.x*dz)/d,y:-(f.x*dx+f.z*dz)/d};
      });
      await page.mouse.move(cb.x+cb.width/2,cb.y+cb.height/2);await page.mouse.down();
      try{
        await page.mouse.move(cb.x+cb.width/2+away.x*cb.width*.40,cb.y+cb.height/2+away.y*cb.height*.40,{steps:3});
        await frames(12);
      }finally{await page.mouse.up();}
      const afterMove=await position();
      assert.ok(Math.hypot(afterMove[0]-beforeMove[0],afterMove[2]-beforeMove[2])>.08,'Joystick must move the explorer during real-time combat');
      await capture('farm-field-encounter',true);
      // Autonomous attacks continue with no button press; no turn is required.
      await waitHp('hero',heroBefore);
      await battle.locator('[data-act="run"]').tap();
      await battle.locator('[data-close]').tap();
      await frames(3);
      assert.equal(await page.evaluate(()=>worldFixture.skills.combatPosition),null);
      assert.equal(await page.evaluate(()=>worldFixture.skills.following),true);
      console.log('PASS real-time enemy windup, timed guard, hero and companion damage, live combat joystick and retreat');
      // Exercise the shared clock, actual night model, passive warning,
      // automatic field encounter, station protection and daylight cleanup.
      const setHour=async hour=>{
        await page.evaluate(h=>{const u=new URL(location.href);u.searchParams.set('qaTime',String(h));history.replaceState(null,'',u);},hour);
        await page.waitForFunction(n=>worldFixture.expedition.night===n,hour>=19||hour<6,{timeout:30000});
      };
      const nightName='Wild animal Anino ng Bukid';
      assert.equal(await page.evaluate(n=>!!worldFixture.scene.getTransformNodeByName(n)?.isEnabled(),nightName),false,'No daytime night enemy');
      await goto(0,179);
      await setHour(22);
      await frames(6);
      assert.equal(await page.evaluate(()=>worldFixture.enemyWorld.stats().night),true,'Both enemy systems must use the island clock');
      assert.equal(await page.evaluate(()=>worldFixture.enemyWorld.status.available),false,'Protected station must suppress field combat');
      assert.equal(await page.evaluate(()=>worldFixture.petBattle.isOpen),false,'Station must be safe');
      assert.equal(await page.evaluate(n=>!!worldFixture.scene.getTransformNodeByName(n)?.isEnabled(),nightName),false,'Far encounter must stay culled');
      await goto(0,201);
      await page.waitForFunction(n=>worldFixture.scene.getTransformNodeByName(n)?.isEnabled(),nightName,{timeout:30000});
      const beforeRoam=await page.evaluate(n=>worldFixture.scene.getTransformNodeByName(n).position.asArray(),nightName);
      await frames(18);
      const afterRoam=await page.evaluate(n=>worldFixture.scene.getTransformNodeByName(n).position.asArray(),nightName);
      assert.ok(Math.hypot(afterRoam[0]-beforeRoam[0],afterRoam[2]-beforeRoam[2])>.025,'Night creature must roam rather than stand still');
      await goto(afterRoam[0],afterRoam[2]-2.3,Math.PI/2,1.31,7);
      await page.waitForFunction(()=>worldFixture.petBattle.isOpen,undefined,{timeout:45000});
      assert.equal(await battle.locator('[data-foe-name]').textContent(),'Anino ng Bukid');
      assert.equal(await page.evaluate(()=>worldFixture.enemyWorld.cameraEngaged),false,'Only the active encounter may own the camera');
      assert.ok(await page.evaluate(()=>worldFixture.scene.getMeshByName('Anino ng Bukid luminous eyes')?.isEnabled()),'Original night model must be rendered');
      await page.waitForFunction(()=>document.querySelector('.isla-duel')?.dataset.warning==='hero',undefined,{timeout:45000});
      await capture('farm-night-encounter',true);
      // Dawn interrupts even an enemy already preparing an attack.
      await setHour(7);
      await page.waitForFunction(()=>!worldFixture.petBattle.isOpen,undefined,{timeout:30000});
      assert.equal(await page.evaluate(n=>!!worldFixture.scene.getTransformNodeByName(n)?.isEnabled(),nightName),false);
      assert.equal(await page.evaluate(()=>worldFixture.skills.combatPosition),null);
      await setHour(12);
      assert.equal(await page.evaluate(()=>worldFixture.enemyWorld.stats().night),false,'New field enemies must follow dawn');
      console.log('PASS night creature culling, protected station, roaming, autonomous encounter and sunrise cancellation');
      await page.evaluate(()=>worldFixture.skills.recall());
      await goto(0,179);
      const checkpoint=await page.evaluate(()=>({...worldFixture.combatSafe}));
      assert.equal(await page.evaluate(()=>worldFixture.enemyWorld.stats().total),22,'Every roster enemy must have a playable spawn anchor');
      const foe=await page.evaluate(()=>worldFixture.enemyWorld.snapshots().find(e=>e.id==='uod-bundok'));
      assert.ok(foe,'Field grub exists');
      let ready=false;
      for(const [dx,dz] of [[0,-1.6],[-1.6,0],[0,1.6],[1.6,0]]){
        if(!await page.evaluate(([x,z])=>worldFixture.canExploreArchipelago(x,z),[foe.x+dx,foe.z+dz]))continue;
        await goto(foe.x+dx,foe.z+dz);
        await frames(8);
        ready=await page.evaluate(()=>worldFixture.enemyWorld.status.available);
        if(ready)break;
      }
      assert.ok(ready,'New field enemy is reachable from land');
      await page.locator('[data-shortcut="slash"].isla-field-action').waitFor({state:'visible',timeout:30000});
      const beforeField=await page.evaluate(()=>({hp:worldFixture.enemyWorld.status.hp,stamina:worldFixture.enemyWorld.combat.stamina,mana:worldFixture.enemyWorld.combat.mana}));
      await page.locator('[data-shortcut="slash"].isla-field-action').tap();
      await page.waitForFunction(b=>worldFixture.enemyWorld.combat.stamina<b.stamina||worldFixture.enemyWorld.combat.mana<b.mana,beforeField,{timeout:15000});
      await page.locator('[data-shortcut="guard"].isla-field-action').tap();
      await page.waitForFunction(()=>worldFixture.enemyWorld.combat.guarding,undefined,{timeout:15000});
      await page.locator('[data-shortcut="dash"].isla-field-action').tap();
      await page.waitForFunction(()=>worldFixture.enemyWorld.combat.dodgeReadyAt>0,undefined,{timeout:15000});
      assert.deepEqual(await page.evaluate(()=>({...worldFixture.combatSafe})),checkpoint,'Wilderness must not overwrite a protected recovery point');
      await goto(0,179);
      await frames(5);
      assert.equal(await page.evaluate(()=>worldFixture.enemyWorld.cameraEngaged),false);
      assert.equal(await page.evaluate(()=>worldFixture.enemyWorld.status.available),false);
      console.log('PASS field combat touch attack, guard, dodge, protected checkpoint and release of camera');

      await page.evaluate(()=>{
        localStorage.removeItem('isla-familia:pet-v1');
        localStorage.removeItem('isla-familia:practice-hp-v1');
      });


    }
    if (village === 'fighting') {
      await goto(-161, 83);
      await tap('Enter');
      await capture('dojo');
      await tap('Exit');
      const { x, z } = targets[0];
      await goto(x, z - 2);
      await tap('Strike');
      await walk(routes[3].path);
      await walk(routes[4].path);
      await capture('obstacles');
    }
    if (village === 'bayanihan') {
      // Use the real mobile UI: pointer capture must keep receiving movement
      // after crossing the visible circle. The run light may only activate there.
      await goto(0,6.9,0,1.34,6);
      const stick=page.locator('.stick-base');
      await stick.waitFor({state:'visible',timeout:10000});
      const box=await stick.boundingBox();
      assert.ok(box&&box.width>=90&&Math.abs(box.width-box.height)<3,`responsive circular mobile joystick visible: ${JSON.stringify(box)}`);
      const cx=box.x+box.width/2,cy=box.y+box.height/2;
      await page.mouse.move(cx,cy);
      await page.mouse.down();
      try{
        await page.mouse.move(cx-box.width*.46,cy,{steps:3});
        assert.equal(await stick.evaluate(e=>e.classList.contains('running')),false,'inside rim walks');
        await page.mouse.move(cx-box.width*.58,cy,{steps:3});
        assert.equal(await stick.evaluate(e=>e.classList.contains('running')),true,'outside rim runs');
        await page.mouse.move(cx-box.width*.43,cy,{steps:3});
        assert.equal(await stick.evaluate(e=>e.classList.contains('running')),false,'returning inside walks');
      }finally{await page.mouse.up();}
      assert.equal(await stick.evaluate(e=>e.classList.contains('running')),false,'release resets running');
      console.log('PASS actual mobile joystick: inside walk, outside run and release');

      await page.waitForFunction(() => worldFixture.scene.metadata?.gumamelaShrubs > 0);
      const garden = await page.evaluate(() => {
        const { scene } = worldFixture;
        const flowers = scene.meshes.filter(m => m.name.startsWith('gumamela ') && m.getTotalVertices());
        return {
          expected: scene.metadata.gumamelaShrubs,
          loaded: flowers.length,
          shared: new Set(flowers.map(m => m.sourceMesh || m)).size,
          decorative: flowers.every(m => !m.checkCollisions && !m.isPickable),
        };
      });
      console.log('Bayanihan gardens', garden);
      assert.equal(garden.loaded, garden.expected);
      assert.equal(garden.shared, 1);
      assert.ok(garden.decorative);
      await goto(8, 6.9, Math.PI / 2, 1.19, 5);
      await capture('gumamela');
      await page.waitForFunction(() => {
        const scene = worldFixture.scene;
        const hero = scene.getTransformNodeByName('Starweaver');
        if (!hero?.isEnabled()) return false;
        const parts = hero.getChildMeshes().filter(m => m.isEnabled() && m.isVisible);
        return worldFixture.animatedAvatar.getLook().archetype==='hero-wizard-0' &&
          ['Explorer • hair and headdress', 'Explorer • robe and harness', 'Hand equipment', 'Woven wizard panels']
          .every(name => parts.some(m => m.name === name && m.getTotalVertices() > 0));
      });
      await goto(8, 6.9, -Math.PI / 2, 1.34, 4);
      await capture('wizard-garden');
      // Assert the actual WebGL cloth shader and weapon object, not only the math.
      await page.waitForFunction(()=>{
        const cloth=worldFixture.scene.getMeshByName('Woven wizard panels');
        return !!cloth?.material?.isReady(cloth);
      },undefined,{timeout:30000});
      const cast=await page.evaluate(async()=>{
        const {scene,animatedAvatar}=worldFixture;
        const cloth=scene.getMeshByName('Woven wizard panels');
        const weapon=scene.getMeshByName('Hand equipment');
        const weights=cloth.getVerticesData('train');
        const root=scene.getTransformNodeByName('Starweaver');
        const torso=scene.getMeshByName('Explorer • robe and harness');
        const socket=weapon.parent;
        const localGrip=()=>{
          root.computeWorldMatrix(true);weapon.computeWorldMatrix(true);
          const p=weapon.getAbsolutePosition(),m=root.getWorldMatrix().clone().invert().m;
          return [p.x*m[0]+p.y*m[4]+p.z*m[8]+m[12],p.x*m[1]+p.y*m[5]+p.z*m[9]+m[13],p.x*m[2]+p.y*m[6]+p.z*m[10]+m[14]];
        };
        const back=localGrip(),mounted=socket?.name.startsWith('Gear back socket ')&&socket.parent?.parent===torso&&weapon.position.length()<1e-5;
        let held=false;
        let yawMin=Infinity,yawMax=-Infinity,finite=true,maxDraw=0,maxZ=-Infinity;
        const started=animatedAvatar.playAction('cast');
        for(let i=0;i<18;i++){
          await new Promise(resolve=>scene.onAfterRenderObservable.addOnce(resolve));
          yawMin=Math.min(yawMin,weapon.rotation.y);yawMax=Math.max(yawMax,weapon.rotation.y);
          const grip=localGrip();
          maxDraw=Math.max(maxDraw,Math.hypot(...grip.map((v,i)=>v-back[i])));maxZ=Math.max(maxZ,grip[2]);
          held ||= weapon.parent===root;
          finite&&=weapon.position.asArray().every(Number.isFinite)&&
            weapon.rotation.asArray().every(Number.isFinite)&&Math.abs(weapon.rotation.y)<=1.25;
        }
        return {started,finite,variation:yawMax-yawMin,back,mounted,held,maxDraw,maxZ,
          train:weights?.some(w=>w===1),tunic:weights?.some(w=>w===0)};
      });
      assert.ok(cast.started&&cast.finite&&cast.train&&cast.tunic&&cast.variation>.015,JSON.stringify(cast));
      await capture('wizard-cast');
      console.log('PASS real wizard cloth shader, cape weights and bounded animated cast grip',cast);
      assert.ok(cast.mounted && cast.held && cast.back[2]<-.30 && cast.maxDraw>.4 && cast.maxZ>-.1,'wizard staff starts on the back and draws into the actual grip');
      await page.waitForFunction(()=>{
        const w=worldFixture.scene.getMeshByName('Hand equipment');
        return w?.parent?.name.startsWith('Gear back socket ') && w.position.length()<1e-5;
      },undefined,{timeout:60000});
      console.log('PASS rendered wizard staff stows again after casting');

      // Verify real hip-mounted geometry, not only a stored coordinate.
      const priorLook=await page.evaluate(()=>({...worldFixture.animatedAvatar.getLook()}));
      await page.evaluate(look=>worldFixture.animatedAvatar.setLook({...look,archetype:'hero-sword-0',accessory:'helmet'}),priorLook);
      await page.waitForFunction(()=>{
        const {scene}=worldFixture,w=scene.getMeshByName('Hand equipment');
        return w?.parent?.name==='Right hip scabbard socket';
      },undefined,{timeout:30000});
      const hipMount=await page.evaluate(()=>{
        const {scene}=worldFixture;
        const w=scene.getMeshByName('Hand equipment'),scabbard=scene.getMeshByName('Sword scabbard — right hip');
        const hanger=scene.getMeshByName('Right hip leather belt hanger');
        const torso=scene.getMeshByName('Explorer • robe and harness');
        return {sameSocket:w.parent===scabbard.parent,bodyMount:w.parent.parent.parent===torso,
          leather:hanger.parent===torso&&hanger.getTotalVertices()>50,
          right:w.parent.parent.position.x<0,inside:w.position.length()<1e-5};
      });
      assert.ok(Object.values(hipMount).every(Boolean),JSON.stringify(hipMount));
      assert.equal(await page.evaluate(()=>worldFixture.animatedAvatar.playAction('attack')),true);
      await page.waitForFunction(()=>{
        const w=worldFixture.scene.getMeshByName('Hand equipment');
        return w?.parent?.name==='Starweaver'&&w.position.z>-.20;
      },undefined,{timeout:30000});
      await page.waitForFunction(()=>{
        const w=worldFixture.scene.getMeshByName('Hand equipment');
        return w?.parent?.name==='Right hip scabbard socket'&&w.position.length()<1e-5;
      },undefined,{timeout:60000});
      console.log('PASS real sword on right hip, belt/scabbard attachment, draw and return');
      await page.evaluate(look=>worldFixture.animatedAvatar.setLook(look),priorLook);
      await page.waitForFunction(()=>{const w=worldFixture.scene.getMeshByName('Hand equipment');return w?.parent?.name.startsWith('Gear back socket ')&&w.position.length()<1e-5;});


      // Exercise the real selection UI in this isolated browser profile.
      const petButton = page.locator('[data-shortcut="pet"]');
      const recall = page.locator('[data-shortcut="recall"]');
      const closeJournal = page.locator('.isla-journal [aria-label="Close panel"]');
      await petButton.tap();
      await page.waitForFunction(() => document.querySelectorAll('.guardian-grid canvas.painted').length===12, undefined, {timeout:60000});
      const portraits = await page.locator('.guardian-grid canvas').evaluateAll(cards => cards.map(c => {
        const rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        let filled=0, hash=0;
        for(let i=0;i<rgba.length;i+=4) {
          if(rgba[i+3]>127)filled++;
          hash=(Math.imul(hash,31)+rgba[i]+rgba[i+1]*3+rgba[i+2]*7)|0;
        }
        return {filled,hash};
      }));
      assert.ok(portraits.every(p=>p.filled>300),'No empty pet portraits');
      assert.equal(new Set(portraits.map(p=>p.hash)).size,12);
      await capture('guardian-gallery',true);
      await page.locator('[data-guardian="zodiac-leo"]').tap();
      await page.locator('.guardian-detail canvas.painted').waitFor();
      await capture('guardian-preview',true);
      await page.getByText('Choose Solarius',{exact:true}).tap();
      await page.getByText('Cancel',{exact:true}).tap();
      assert.equal(await page.evaluate(()=>localStorage.getItem('isla-familia:pet-v1')),null);
      await page.getByText('Choose Solarius',{exact:true}).tap();
      await page.getByText('Confirm Solarius',{exact:true}).tap();
      await page.locator('.guardian-buddy canvas.painted').waitFor();
      await capture('guardian-chosen',true);
      await page.getByText('View companions',{exact:true}).tap();
      await page.locator('.guardian-grid').waitFor();
      assert.equal(await page.locator('.guardian-grid button').count(),12);
      await page.getByText('Flying',{exact:true}).tap();
      assert.equal(await page.locator('.guardian-grid button').count(),6);
      assert.deepEqual(await page.locator('.guardian-grid small').allTextContents(), Array(6).fill('Flies'));
      await page.locator('[data-guardian="zodiac-libra"]').tap();
      await page.getByText('Equinox · Dusk owl',{exact:true}).waitFor();
      await page.getByText('Choose Equinox',{exact:true}).tap();
      await page.getByText('Confirm Equinox',{exact:true}).tap();
      await closeJournal.tap();
      await frames(3);
      await goto(0,18,Math.PI/2,1.38,5.4);
      await capture('flying-owl');
      const flight=await page.evaluate(async()=>{
        const {player,scene}=worldFixture;
        const owl=scene.getTransformNodeByName('Amikin Equinox');
        const wing=scene.getMeshByName('Guardian wing 1');
        const move=down=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:'KeyW'}));
        let low=Infinity,min=Infinity,max=-Infinity,distance=0;
        const start=owl.position.clone();
        move(true);
        for(let i=0;i<19;i++){
          await new Promise(r=>scene.onAfterRenderObservable.addOnce(r));
          low=Math.min(low,owl.position.y-player.position.y+1.01);
          min=Math.min(min,wing.rotation.z);
          max=Math.max(max,wing.rotation.z);
          distance=Math.max(distance,start.subtract(owl.position).length());
        }
        move(false);
        return {low,sweep:max-min,distance,old:!!scene.getTransformNodeByName('Amikin Solarius')};
      });
      console.log('Owl flight during walking',flight);
      assert.ok(!flight.old && flight.low>.7 && flight.sweep>.15 && flight.distance>.1);
      await petButton.tap();
      await page.getByText('View companions',{exact:true}).tap();
      await page.getByText('Walking',{exact:true}).tap();
      assert.deepEqual(await page.locator('.guardian-grid small').allTextContents(), Array(6).fill('Walks'));
      await page.locator('[data-guardian="zodiac-leo"]').tap();
      await page.getByText('Choose Solarius',{exact:true}).tap();
      await page.getByText('Confirm Solarius',{exact:true}).tap();
      await closeJournal.tap();
      await goto(8,6.9,-Math.PI/2,1.34,4);
      const buddyState = () => page.evaluate(()=>{
        const {scene,player}=worldFixture, buddy=scene.getTransformNodeByName('Amikin Solarius');
        return {enabled:buddy.isEnabled(),height:buddy.position.y-player.position.y,
          distance:Math.hypot(buddy.position.x-player.position.x,buddy.position.z-player.position.z)};
      });
      await frames(3);
      assert.ok((await buddyState()).height < -.54);
      await recall.tap();
      await frames(2);
      assert.equal((await buddyState()).enabled,false);
      await recall.tap();
      await frames(2);
      assert.equal((await buddyState()).enabled,true);
      await capture('guardian-follow');
      console.log('PASS 12 distinct guardian portraits, confirmation, cancellation, switching, flight, recall and summon');

      // Test the final skinned geometry, not the undeformed mesh bounds.
      await goto(0,6.9,0,1.34,6);
      const motion = await page.evaluate(async()=>{
        const {player,scene,leap,animatedAvatar}=worldFixture;
        const boots=['Right boot','Left boot'].map(name=>scene.getMeshByName(name));
        const paw=scene.getMeshByName('Guardian paws 0');
        const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
        let peak=0,pawLift=0,error=0,contacts=0,travel=0,elapsed=0,launched=false;
        player.rotation.y=-Math.PI/2;
        key('KeyW',true);
        for(let i=0;i<150;i++){
          await new Promise(r=>scene.onAfterRenderObservable.addOnce(r));
          elapsed+=Math.min(.05,scene.getEngine().getDeltaTime()/1000);
          travel=Math.hypot(player.position.x,player.position.z-6.9);
          pawLift=Math.max(pawLift,paw.position.y);
          peak=Math.max(peak,leap.height);
          for(const [side,mesh] of boots.entries()){
            const target=animatedAvatar.gait.feet[side];
            if(!target.planted)continue;
            const v=mesh.getPositionData(true,true),m=mesh.getWorldMatrix().m;
            let low=Infinity;
            for(let j=0;j<v.length;j+=3)
              low=Math.min(low,v[j]*m[1]+v[j+1]*m[5]+v[j+2]*m[9]+m[13]);
            error=Math.max(error,Math.abs(low-target.y));
            contacts++;
          }
          if(elapsed>.35)key('ShiftLeft',true);
          if(elapsed>.68){key('KeyW',false);key('ShiftLeft',false);}
          if(!launched&&elapsed>1.02){key('Space',true);key('Space',false);launched=true;}
          if(launched && !leap.active)break;
        }
        key('KeyW',false);key('ShiftLeft',false);
        return {bones:boots[0].skeleton.bones.length,contacts,error,pawLift,travel,peak,landed:leap.height===0};
      });
      console.log('Boot placement and companion locomotion',motion);
      assert.equal(motion.bones,10);
      assert.ok(motion.contacts>5 && motion.error<.003,'Planted soles must match the walking surface');
      assert.ok(motion.pawLift>.02 && motion.travel>2,'Explorer and pet must move together');
      assert.ok(motion.peak>.75 && motion.landed,'Character must launch and land');
      // Reach each light from land, using the actual touch action and save path.
      const stops = await page.evaluate(() => worldFixture.scene.transformNodes
        .filter(node=>node.name.startsWith('Parol at '))
        .map(node=>[node.position.x+1.03,node.position.z+1.92]));
      assert.equal(stops.length,7);
      for (const [i,[x,z]] of stops.entries()){
        await goto(x,z,Math.PI/2,1.32,7);
        await tap('Light');
        const ids=await page.evaluate(()=>JSON.parse(localStorage.getItem('isla-familia:parol-trail-v1')));
        assert.equal(new Set(ids).size,i+1);
        if(!i) await capture('parol-bayanihan');
      }
      await goto(0,55,Math.PI/2,1.28,16);
      assert.equal(await page.evaluate(()=>worldFixture.scene.meshes
        .filter(m=>m.name.startsWith('Gateway light ')&&m.isEnabled()).length),7);
      await capture('parol-gate');
      console.log('PASS Seven parols lit with touch and restored at Bayanihan arch');
      const meter = page.locator('output[aria-label="3D rendering performance"]');
      assert.equal(await meter.isVisible(), false);
      await page.evaluate(() => document.querySelector('.settings-toggle').click());
      await page.locator('#show-performance').check();
      await page.locator('.settings-close').click();
      await meter.filter({hasText: /FPS.*visible meshes/s}).waitFor({ timeout: 15000 });
      await capture('phone-performance', true);
      const preferred = await page.evaluate(() => JSON.parse(localStorage.getItem('isla-familia:graphics-v2')).quality);
      assert.equal(preferred, await page.locator('#graphics-quality').inputValue());
      await page.evaluate(() => document.querySelector('.settings-toggle').click());
      await page.locator('#show-performance').uncheck();
      await page.locator('.settings-close').click();
      assert.equal(await meter.isVisible(), false);
      await goto(0, -54);
      const arrival=await buddyState();
      assert.ok(arrival.distance<2 && arrival.enabled, 'companion snaps on travel');
      await capture('church');
      await goto(0, -76.8, Math.PI / 2, 1.39, 7.55);
      const candleCount = () =>
        page.evaluate(
          () =>
            worldFixture.scene.meshes.filter(
              (m) => m.name.includes('living candle flame') && m.isVisible && m.isEnabled(),
            ).length,
        );
      await page.locator('.isla-adventure-hud.at-basilica').waitFor({ timeout: 8000 });
      assert.equal(await page.locator('.basilica-location').isVisible(), false);
      await capture('altar-hud', true);
      const activity = page.locator('.isla-hud-interact');
      await activity.filter({ hasText: 'Pray' }).tap({ timeout: 9000 });
      await page.locator('.basilica-amen').tap({ timeout: 9000 });
      await goto(8.15, -77);
      const lit = await candleCount();
      await activity.filter({ hasText: 'Candle' }).tap({ timeout: 9000 });
      await frames(3);
      assert.equal(await candleCount(), lit + 1);
      await goto(0, -103, -Math.PI / 2);
      await frames(3);
      assert.equal(await candleCount(), 0);
      await goto(8.15, -77);
      await frames(3);
      assert.equal(await candleCount(), lit + 1);
      console.log('PASS altar and votive restoration');
    } else {
      const [, name, x, z] = guideHomes.find((h) => h[0] === village);
      await goto(x, z);
      await tap('Talk');
      assert.equal(await page.locator('dialog[open] strong').textContent(), name);
      await page.getByText('Salamat!', { exact: true }).tap();
      if (village === 'farm') {
        await page.evaluate(() => worldFixture.expedition.pinGuide('farm', true));
        await goto(2.1, 179);
        await tap('Talk');
        assert.equal(await page.locator('dialog[open] strong').textContent(), name);
        await page.getByText('Salamat!', { exact: true }).tap();
      }
    }
    assert.equal(await page.locator('#isla-render-error').count(), 0);
    console.log('PASS', village);
  } catch (e) {
    errors++;
    console.error(
      'FAIL',
      village,
      String(e),
      await page.evaluate(() => [
        window.worldFixture?.expedition?.state,
        window.worldFixture?.expedition.activity?.caption,
        document.getElementById('isla-render-error')?.innerText,
        document.querySelector('.isla-hud-interact')?.outerHTML,
      ]),
    );
    await page.screenshot({ path: out + '/failed-' + village + '.jpg', timeout: 6000 }).catch(() => {});
  } finally {
    await page.close();
  }
}
// Exercise the actual opening on a clean landscape phone profile.
const studio = await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
studio.on('pageerror',e=>{errors++;console.error('Studio error',e.message);});
try {
  await studio.goto(url+'/?safe=1',{waitUntil:'domcontentloaded'});
  const act = id=>studio.locator('[data-act="'+id+'"]').click();
  await act('start');
  await act('intro-skip');
  const cards=studio.locator('.hero-options button');
  assert.equal(await cards.count(),0);
  assert.equal(await studio.locator('.isla-opening-create select').count(),0);
  assert.equal(await studio.locator('.isla-adventure-hud').isVisible(),false);
  await studio.locator('.isla-opening-create').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
  assert.equal(await studio.locator('.jeepney-mini').first().isVisible(),false);
  await act('create-next');
  assert.equal(await cards.count(),8);
  assert.equal(await cards.getByText('Wizard').count(),1);
  const gallery=async gender=>{
    await studio.waitForFunction(()=>document.querySelectorAll('.hero-options img[src]').length===8);
    for(const id of ['explorer','archer','sword','ninja','prince','king','brawler','wizard']){
      await studio.click('[value="hero-'+id+'-0"]');
      await studio.waitForTimeout(320);
      await studio.screenshot({path:out+'/hero-'+gender+'-'+id+'.jpg'});
    }
  };
  await gallery('male');
  await studio.click('[value="hero-archer-0"]');
  await studio.waitForTimeout(260);
  await studio.screenshot({path:out+'/hero-reference.jpg'});
  await studio.click('[value="hero-wizard-0"]');
  await studio.waitForTimeout(260);
  await studio.screenshot({path:out+'/hero-wizard.jpg'});
  const turn=async (from,to)=>{
    await studio.mouse.move(from,185);
    await studio.mouse.down();
    await studio.mouse.move(to,185,{steps:4});
    await studio.mouse.up();
    await studio.waitForTimeout(250);
  };
  await turn(52,209);
  await studio.screenshot({path:out+'/hero-side.jpg'});
  await turn(209,366);
  await studio.screenshot({path:out+'/hero-back.jpg'});
  await turn(366,52);
  await act('create-back');
  await studio.click('[data-gender="female"]');
  await studio.waitForFunction(()=>localStorage.getItem('isla-familia:character-v5')==='skater-female');
  await act('create-next');
  assert.equal(await cards.count(),8);
  await studio.waitForTimeout(300);
  await gallery('female');
  await studio.screenshot({path:out+'/hero-female.jpg'});
  await studio.click('[value="hero-king-0"]');
  for(let i=0;i<7;i++){
    await act('create-next');
    await cards.last().click();
  }
  await act('create-next');
  await studio.click('[value="#d8618f"]');
  assert.equal(await studio.locator('[value="#d8618f"]').getAttribute('aria-pressed'),'true');
  await studio.click('[value="#7ce0c4"]');
  await studio.waitForFunction(()=>JSON.parse(localStorage.getItem('isla-familia:look-v1'))?.top==='#7ce0c4');
  await studio.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))));
  // Inspect the live torso, excluding the heart emblem and color picker.
  let mintPixels=0;
  for(let attempt=0;attempt<6 && mintPixels<120;attempt++){
    const png=await studio.screenshot({clip:{x:220,y:195,width:49,height:57}});
    mintPixels=await studio.evaluate(async data=>{
      const img=new Image();
      img.src='data:image/png;base64,'+data;
      await img.decode();
      const ctx=document.createElement('canvas').getContext('2d');
      ctx.drawImage(img,0,0);
      const pixels=ctx.getImageData(0,0,49,57).data;
      let count=0;
      for(let i=0;i<pixels.length;i+=4){
        const [r,g,b]=pixels.subarray(i,i+3);
        if(g>r+28 && b>r+15 && g>95)count++;
      }
      return count;
    },png.toString('base64'));
  }
  await studio.screenshot({path:out+'/hero-creation.jpg'});
  assert.ok(mintPixels>=120,'Mint shirt visible on model, pixels='+mintPixels);
  await act('create-next');
  await act('create-back');
  assert.equal(await studio.locator('[value="#7ce0c4"]').getAttribute('aria-pressed'),'true');
  await act('create-next');
  await studio.fill('#isla-create-name','Maya');
  await act('create-next');
  await studio.locator('.isla-opening-summary-look').waitFor({state:'visible'});
  assert.equal(await studio.locator('.isla-opening-summary-look').innerText(),'Queen · Aurora');
  await studio.waitForTimeout(500);
  await studio.screenshot({path:out+'/hero-review.jpg'});
  await act('confirm-begin');
  await studio.waitForSelector('.isla-opening',{state:'hidden'});
  const profile=await studio.evaluate(()=>JSON.parse(localStorage.getItem('isla-familia:profile-v1')));
  assert.equal(profile.look.archetype,'hero-king-2');
  assert.equal(profile.look.top,'#7ce0c4');
  assert.equal(profile.look.skin,'#5f3d2a');
  assert.equal(profile.character,'skater-female');
  assert.equal(profile.look.cut,'waves');
  assert.equal(profile.look.face,'oval');
  assert.equal(profile.look.eyeShape,'keen');
  await studio.waitForTimeout(1100);
  await studio.screenshot({path:out+'/hero-world.jpg'});
  // Verify reload and motion with a hand-held staff on a separate local profile.
  await studio.evaluate(()=>{
    const key='isla-familia:profile-v1';
    const sample=JSON.parse(localStorage.getItem(key));
    sample.look.archetype='hero-wizard-0';
    sample.look.top='#5b53b8';
    sample.look.accessory='wizard-hat';
    localStorage.setItem(key,JSON.stringify(sample));
  });
  await studio.reload({waitUntil:'domcontentloaded'});
  await act('continue');
  await studio.waitForSelector('.isla-opening',{state:'hidden'});
  await studio.waitForTimeout(800);
  await studio.keyboard.down('KeyW');
  await studio.waitForTimeout(750);
  await studio.screenshot({path:out+'/hero-walk.jpg'});
  await studio.keyboard.up('KeyW');
  console.log('Guided creator passed: gender, Explorer and seven classes, dress color, Back, review and saved hero');
} finally {
  await studio.close();
  await browser.close();
}
if (errors) process.exitCode = 1;



