import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('enemy world is wired into the live game loop', () => {
  const main = read('src/main.ts');
  const world = read('src/enemy-world.ts');
  assert.ok(main.includes("from './enemy-world'"));
  assert.ok(main.includes('createEnemyWorld(scene,player,camera'));
  assert.ok(main.includes('enemyWorld?.offers(offer)'));
  assert.ok(main.includes('enemyWorld?.update(dt,blocked'));
  assert.ok(main.includes('sharedNight,medium'));
  assert.ok(main.includes('fieldCombat:enemyWorld'));
  assert.ok(read('src/adventure-hud.ts').includes('field.strike(fieldActions'));
  assert.ok(main.includes("enemyWorld?.strike('attack')"));
  assert.ok(main.includes("event.code==='KeyF'"));
  assert.ok(main.includes("event.code==='KeyG'"));
  assert.ok(main.includes("event.code==='KeyH'"));
  assert.ok(main.includes("event.code==='KeyV'"));
  assert.ok(main.includes('enemyWorld?.companionPoint()'));
  assert.ok(main.includes('!enemyWorld?.cameraEngaged'));
  assert.ok(main.includes('onHit:intent=>multiplayer?.hit(intent)'));
  assert.ok(world.includes('stepEnemy'));
  assert.ok(world.includes('stepBossFight'));
  assert.ok(world.includes('stepCompanion'));
  assert.ok(world.includes('combatView'));
  assert.ok(world.includes('createProjectile'));
  assert.ok(world.includes('MAX_AI_UPDATES'));
  assert.ok(world.includes('STREAM_RADIUS'));
  assert.ok(world.includes('buildEnemyModel'));
});

test('server validates combat rewards and optional PvP', () => {
  const worker = read('worker/index.js');
  const combat = read('worker/combat.js');
  const economy = read('src/economy.ts');
  assert.ok(worker.includes('from "./combat.js"'));
  assert.ok(worker.includes('/api/combat/reward'));
  assert.ok(worker.includes('/api/combat/pvp'));
  assert.ok(worker.includes('this.field.hit(record,player,data'));
  assert.ok(read('worker/shared-field-room.js').includes('fieldCombatHit(record,presence,request'));
  assert.ok(worker.includes('combat-defense'));
  assert.ok(worker.includes('applyPvpHit('));
  assert.ok(combat.includes('COMBAT_ENEMIES'));
  assert.ok(combat.includes('export function combatReward'));
  assert.ok(combat.includes('maxKillsPerWindow'));
  assert.ok(combat.includes('pvpSafeZoneBlocked'));
  assert.ok(economy.includes('applyCombatResult'));
  assert.ok(worker.includes('Combat rewards require a verified live encounter'));
  assert.ok(economy.includes('pvpAction'));
});

test('PvP duel screen is wired to the server route', () => {
  const hud = read('src/adventure-hud.ts');
  const mp = read('src/multiplayer.ts');
  const economy = read('src/economy.ts');
  assert.ok(mp.includes("case 'combat-pvp'"));
  assert.ok(mp.includes('public onCombat'));
  assert.ok(hud.includes("import { canSpawnAt } from './enemy-roster'"));
  assert.ok(hud.includes("['Duel','duel']"));
  assert.ok(hud.includes('mp.onCombat=(packet:any)=>'));
  assert.ok(hud.includes("action:'request'"));
  assert.ok(hud.includes("action:'accept'"));
  assert.ok(hud.includes("action:'hit'"));
  assert.ok(hud.includes('/api/combat/pvp') === false);
  assert.ok(economy.includes('/api/combat/pvp'));
});

test('sword hip mount and smooth draw/stow stay intact', () => {
  const motion = read('src/hero-motion.ts');
  const wizard = read('src/wizard.ts');
  const combatMotion = read('src/combat-motion.ts');
  assert.ok(motion.includes('export function swordHipPose'));
  assert.ok(motion.includes('export function equipmentDrawBlend'));
  assert.ok(wizard.includes('Right hip scabbard socket'));
  assert.ok(wizard.includes('swordHipPose(female)'));
  assert.ok(combatMotion.includes('export function weaponDraw'));
  assert.ok(combatMotion.includes('export function trailStrength'));
  assert.ok(read('src/explorer-state.ts').includes('hurt(amount:number, guarded=false)'));
});
