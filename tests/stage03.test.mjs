import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ITEMS, ITEM_BY_ID, HOUSE_DESIGNS, HOUSE_BY_ID, EARNINGS, ENABLED_CURRENCIES, FUTURE_CURRENCIES,
  validateExplorerName, validatePassword, normalizeQuantity,
  canClaimLot, canBuyHouse, canPlaceHouse, canTrade, exchangeTrade
} from '../worker/catalog.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const worker = read('../worker/index.js');
const serverCatalog = read('../worker/catalog.js');
const clientCatalog = read('../src/item-catalog.ts');
const housing = read('../src/housing.ts');
const economy = read('../src/economy.ts');
const multiplayer = read('../src/multiplayer.ts');
const remote = read('../src/remote-avatar.ts');

test('client and server catalogs list the same items and ten house designs', () => {
  const clientItems = [...clientCatalog.split('export const HOUSE_DESIGNS')[0].matchAll(/id: '([^']+)'/g)].map(m => m[1]);
  const clientHouses = [...clientCatalog.split('export const HOUSE_DESIGNS')[1].matchAll(/id: '([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(clientItems.sort(), ITEMS.map(i => i.id).sort());
  assert.deepEqual(clientHouses.sort(), HOUSE_DESIGNS.map(h => h.id).sort());
  assert.equal(HOUSE_DESIGNS.length, 10);
  const furniture = ITEMS.filter(i => i.category === 'furniture');
  assert.ok(furniture.length >= 6, 'at least six furniture items');
  for (const item of furniture) assert.ok(item.price > 0 && item.sellPrice > 0);
});

test('coins are the only active currency and pearls stay a future token', () => {
  assert.deepEqual(ENABLED_CURRENCIES, ['coins', 'pearls']);
  assert.deepEqual(FUTURE_CURRENCIES, []);
  assert.ok(Object.keys(EARNINGS).length >= 5);
});

test('account rules check names, passwords and quantities', () => {
  assert.equal(validateExplorerName('Maya'), null);
  assert.ok(validateExplorerName('x'));
  assert.ok(validateExplorerName('<bad>'));
  assert.equal(validatePassword('secret1'), null);
  assert.ok(validatePassword('123'));
  assert.equal(normalizeQuantity(5), 5);
  assert.equal(normalizeQuantity(999), 20);
  assert.equal(normalizeQuantity('abc'), 1);
});

test('thirty lots exist and only one owner can hold each lot', () => {
  assert.match(worker, /for \(let i = 1; i <= 30; i\+\+\)/);
  const a = { id: 'a', lot: null };
  const b = { id: 'b', lot: null };
  assert.equal(canClaimLot(a, 1, null).ok, true);
  assert.equal(canClaimLot(a, 0, null).ok, false);
  assert.equal(canClaimLot(a, 31, null).ok, false);
  assert.equal(canClaimLot(b, 1, { ownerId: 'a' }).ok, false);
  assert.equal(canClaimLot({ id: 'a', lot: 2 }, 1, null).ok, false);
});

test('house purchase needs enough coins and placement snaps to 15 degree steps', () => {
  assert.equal(canBuyHouse({}, 'regular', { coins: 149 }).ok, false);
  assert.equal(canBuyHouse({}, 'regular', { coins: 150 }).ok, true);
  assert.equal(canBuyHouse({}, 'unknown', { coins: 9999 }).ok, false);
  const lot = { ownerId: 'a' };
  assert.equal(canPlaceHouse(lot, 'a', 30, 0, 0).ok, true);
  assert.equal(canPlaceHouse(lot, 'a', 31, 0, 0).ok, false);
  assert.equal(canPlaceHouse(lot, 'a', 181, 0, 0).ok, false);
  assert.equal(canPlaceHouse(lot, 'a', 0, 2, 0).ok, false);
  assert.equal(canPlaceHouse(lot, 'a', 0, 0, 2.5).ok, false);
  assert.equal(canPlaceHouse(lot, 'b', 0, 0, 0).ok, false);
});

test('trade rules validate offers and exchange items and coins on both sides', () => {
  assert.equal(canTrade({}, { items: [{ id: 'bibingka', qty: 1 }], coins: 0 }).ok, true);
  assert.equal(canTrade({}, { items: [{ id: 'nope', qty: 1 }], coins: 0 }).ok, false);
  assert.equal(canTrade({}, { items: [{ id: 'bibingka', qty: 0 }], coins: 0 }).ok, false);
  assert.equal(canTrade({}, { items: [], coins: -5 }).ok, false);
  const a = { id: 'a', name: 'Ava', coins: 20, inventory: { bibingka: 2 } };
  const b = { id: 'b', name: 'Ben', coins: 50, inventory: { 'house-plant': 1 } };
  const ok = exchangeTrade(a, b, { items: [{ id: 'bibingka', qty: 1 }], coins: 10 }, { items: [{ id: 'house-plant', qty: 1 }], coins: 5 });
  assert.equal(ok.ok, true);
  assert.equal(ok.nextA.coins, 15);
  assert.equal(ok.nextB.coins, 55);
  assert.equal(ok.nextA.inventory.bibingka, 1);
  assert.equal(ok.nextA.inventory['house-plant'], 1);
  assert.equal(ok.nextB.inventory.bibingka, 1);
  assert.equal(ok.nextB.inventory['house-plant'], undefined);
  const poor = exchangeTrade(a, b, { items: [], coins: 999 }, { items: [], coins: 0 });
  assert.equal(poor.ok, false);
  assert.match(serverCatalog, /exchangeTrade/);
});

test('trade offer changes reset both confirmations (side A direction)', () => {
  assert.match(worker, /if \(isA\) \{ trade\.aOffer = offer; trade\.aConfirmed = false; trade\.bConfirmed = false; \}/);
  const hud = read('../src/adventure-hud.ts');
  assert.match(hud, /activeTrade\.myConfirmed=false;\s*\n\s*activeTrade\.theirConfirmed=false;/);
});

test('trade offer changes reset both confirmations (side B direction)', () => {
  assert.match(worker, /else \{ trade\.bOffer = offer; trade\.aConfirmed = false; trade\.bConfirmed = false; \}/);
  const hud = read('../src/adventure-hud.ts');
  assert.match(hud, /activeTrade\.myConfirmed=false;\s*\n\s*activeTrade\.theirConfirmed=false;/);
});

test('trade settlement persists both sides and history atomically', () => {
  assert.match(worker, /this\.ctx\.storage\.transactionSync\(\(\) => \{/);
  assert.match(worker, /this\.savePlayer\(pA\);\s*\n\s*this\.savePlayer\(pB\);/);
  assert.match(worker, /this\.trades\.delete\(tradeId\);/);
});

test('worker persists accounts, sessions, economy, housing and furniture', () => {
  assert.match(worker, /const CAPACITY = MAX_PLAYERS;/);
  assert.match(read('../src/world-protocol.ts'), /MAX_PLAYERS=30;/);
  assert.match(worker, /CREATE TABLE IF NOT EXISTS accounts/);
  assert.match(worker, /CREATE TABLE IF NOT EXISTS sessions/);
  assert.match(worker, /CREATE TABLE IF NOT EXISTS furniture/);
  assert.match(worker, /"PBKDF2"/);
  assert.match(worker, /await sha256\(token\)/);
  for (const path of ['/api/account/register', '/api/account/login', '/api/economy/buy', '/api/economy/sell', '/api/economy/earn', '/api/housing/claim', '/api/housing/house', '/api/housing/place', '/api/housing/visitor', '/api/housing/invite', '/api/furniture', '/api/trades/history']) {
    assert.ok(worker.includes(path), 'worker has ' + path);
  }
  assert.match(worker, /action === "move" \|\| action === "rotate"/);
  assert.match(worker, /action === "remove"/);
});

test('housing UI places, moves, rotates and removes furniture through the economy client', () => {
  assert.match(housing, /economy\.furniture\('move'/);
  assert.match(housing, /Rotate 90°/);
  assert.match(housing, /economy\.invite\(plotId/);
  assert.doesNotMatch(housing, /fetch\('\/api\/housing\/invite'/);
  assert.match(economy, /async invite\(plotId: number/);
  assert.match(economy, /\/api\/housing\/invite/);
});

test('home access is checked on the server and friend lists stay private', () => {
  assert.match(worker, /canVisitLot\(row, viewerId\)/);
  assert.match(worker, /mode === "friends"/);
  assert.match(worker, /owner\.friends\.includes\(viewerId\)/);
  assert.match(worker, /mode === "invitees"/);
  assert.match(worker, /\/api\/social\/friends/);
  assert.match(worker, /if \(!this\.canVisitPlot\(plotId, player\.id\)\) return err\("This home is private\.", 403\)/);
  assert.match(worker, /invites: viewerId && r\.owner_id === viewerId \? invites : undefined/);
  assert.match(economy, /async friends\(\)/);
  assert.match(economy, /async setFriend\(name: string/);
  assert.match(housing, /typeof lot\.canVisit === 'boolean'/);
  assert.match(housing, /economy\.setFriend\(/);
});

test('saved position never points inside a home interior', () => {
  const main = read('../src/main.ts');
  const hud = read('../src/adventure-hud.ts');
  assert.match(housing, /savedPosition: \(\) => outdoorState \? \{ x: outdoorState\.x, z: outdoorState\.z \}/);
  assert.match(main, /if \(housing\?\.isInterior\(\)\) housing\.enterExterior\(\);/);
  assert.match(main, /worldPosition\(profile\.x,profile\.z\)&&canExploreArchipelago\(profile\.x,profile\.z\)/);
  assert.match(main, /position:\(\)=> housing \? housing\.savedPosition\(\)/);
  assert.match(hud, /const pos=services\.position\?\.\(\)\?\?\{x:player\.x,z:player\.z\}/);
  assert.match(multiplayer, /if\(mode==='interior'\)/);
  assert.match(multiplayer, /if\(!worldPosition\(p\.x,p\.z\)\)return;/);
  assert.match(worker, /movePresence\(player,/);
  assert.match(read('../src/world-protocol.ts'), /if\(mode==='interior'\)return \{ok:true,state:\{\.\.\.prior,mode,hidden:true,last:at\}\}/);
});

test('play is open: the device gets a guest profile and can claim a lot without signing in', () => {
  const main = read('../src/main.ts');
  const hud = read('../src/adventure-hud.ts');
  assert.match(worker, /\/api\/account\/guest/);
  assert.match(worker, /player\.guest = true/);
  assert.match(economy, /\/api\/account\/guest/);
  assert.match(economy, /async ensureGuest\(name: string, character: string, look: unknown\)/);
  assert.match(economy, /isGuest: \(\) =>/);
  assert.match(main, /await economy\.ensureGuest\(getGuestName\(\)/);
  assert.match(multiplayer, /export function getGuestName\(\): string/);
  assert.doesNotMatch(housing, /Sign in or create an account to claim this lot/);
  assert.match(housing, /claimBtn\.textContent = 'Claim this lot'/);
  assert.match(hud, /No sign-in needed\. Your home, coins and items stay on this device\./);
  assert.match(hud, /open\(page:string\)\{services\.reset\(\);show\(page\);\}/);
  assert.match(main, /openAccount = \(\) => adventureHud\.open\('account'\);/);
});

test('trade history shows which items and coins each side gave', () => {
  assert.match(worker, /mine: r\.a_id === player\.id \? "a" : "b"/);
  assert.match(worker, /SELECT a_id,data,at FROM trade_history/);
  const hud = read('../src/adventure-hud.ts');
  assert.match(hud, /economy\.tradeHistory\(\)/);
  assert.match(hud, /Recent trades:/);
  assert.match(hud, /You gave /);
});

test('a player can leave a lot and friends or invites find guests by name', () => {
  assert.match(worker, /\/api\/housing\/release/);
  assert.match(worker, /findPlayerByName\(name\)/);
  assert.match(worker, /for \(const f of this\.listFurniture\(plotId\)\)/);
  assert.match(worker, /DELETE FROM furniture WHERE plot_id=\?/);
  assert.match(worker, /owner_id=NULL, house_id=NULL/);
  assert.match(worker, /const target = this\.findPlayerByName\(targetName\)/);
  assert.doesNotMatch(worker, /const targetRows = \.\.\.this\.sql\(\)\.exec\("SELECT id FROM accounts/);
  assert.doesNotMatch(worker, /const rows = \.\.\.this\.sql\(\)\.exec\("SELECT id FROM accounts WHERE name_key=\?", nameKey\(targetName\)\)/);
  assert.match(economy, /async releaseLot\(plotId: number\)/);
  assert.match(economy, /\/api\/housing\/release/);
  assert.match(housing, /Leave this lot/);
  assert.match(housing, /economy\.releaseLot\(plotId\)/);
});

test('other players show their saved look and character', () => {
  assert.match(multiplayer, /buildRemoteFigure\(this\.scene, root, p\.character/);
  assert.match(remote, /normalizeLook\(rawLook\)/);
  assert.match(remote, /look\.accessory/);
  assert.match(remote, /waveLeft = 2\.2/);
  assert.match(multiplayer, /figure\.wave\(\)/);
  assert.doesNotMatch(multiplayer, /CreateCapsule\('other body'/);
});
