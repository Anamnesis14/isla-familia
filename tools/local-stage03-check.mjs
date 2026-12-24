// Local check for Stage 03 API flows against a local worker (wrangler dev).
const BASE = process.env.STAGE03_BASE || 'http://127.0.0.1:8787';
let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log('PASS', name);
  else { failures++; console.log('FAIL', name, detail ?? ''); }
}
async function call(path, method = 'GET', body, token) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = 'Bearer ' + token;
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

const seed = Math.floor(Math.random() * 26 ** 4);
const suffix = seed.toString(26).replace(/[^a-z]/g, 'x').padStart(4, 'x');
const nameA = 'Maya ' + suffix, nameB = 'Ben ' + suffix;

// Accounts
const regA = await call('/api/account/register', 'POST', { name: nameA, password: 'secret123', character: 'skater', look: { archetype: 'fairy' } });
const regB = await call('/api/account/register', 'POST', { name: nameB, password: 'secret123', character: 'explorer', look: null });
check('register A', regA.status === 200 && regA.data.token, regA.status);
check('register B', regB.status === 200 && regB.data.token, regB.status);
const tokenA = regA.data.token, tokenB = regB.data.token;
const idA = regA.data.player.id, idB = regB.data.player.id;
check('duplicate name rejected', (await call('/api/account/register', 'POST', { name: nameA, password: 'secret123' })).status === 409);
check('wrong password rejected', (await call('/api/account/login', 'POST', { name: nameA, password: 'nope123' })).status === 401);
check('login works', (await call('/api/account/login', 'POST', { name: nameA, password: 'secret123' })).status === 200);
check('/api/me needs sign in', (await call('/api/me')).status === 401);
check('/api/me works', (await call('/api/me', 'GET', undefined, tokenA)).data.player.name === nameA);
await call('/api/me', 'POST', { x: 0, z: 500 }, tokenA);
check('saved position is clamped to the island', (await call('/api/me', 'GET', undefined, tokenA)).data.player.z === 85);
await call('/api/me', 'POST', { x: 0, z: 18 }, tokenA);

// Economy
check('earn errand', (await call('/api/economy/earn', 'POST', { source: 'errand-vendor' }, tokenA)).data.wallet.coins === 12);
check('earn cooldown', (await call('/api/economy/earn', 'POST', { source: 'errand-vendor' }, tokenA)).status === 429);
for (let i = 0; i < 15; i++) {
  const r = await call('/api/economy/earn', 'POST', { source: 'jeepney-discovery', key: 'stop-' + i }, tokenA);
  if (r.status !== 200) check('earn jeepney ' + i, false, r.status);
}
let meA = (await call('/api/me', 'GET', undefined, tokenA)).data;
check('coins after earns', meA.wallet.coins === 162, meA.wallet.coins);
check('buy too expensive fails', (await call('/api/economy/buy', 'POST', { itemId: 'training-shield', qty: 10 }, tokenA)).status === 409);
const buy = await call('/api/economy/buy', 'POST', { itemId: 'bamboo-lantern', qty: 1 }, tokenA);
check('buy lantern', buy.status === 200 && buy.data.inventory['bamboo-lantern'] === 1 && buy.data.wallet.coins === 142, JSON.stringify(buy.data));
check('buy bibingka', (await call('/api/economy/buy', 'POST', { itemId: 'bibingka', qty: 1 }, tokenA)).data.inventory.bibingka === 1);
check('use bibingka', (await call('/api/economy/use', 'POST', { itemId: 'bibingka' }, tokenA)).status === 200);
check('buy festival scarf', (await call('/api/economy/buy', 'POST', { itemId: 'festival-scarf', qty: 1 }, tokenA)).status === 200);
check('equip scarf', (await call('/api/economy/equip', 'POST', { itemId: 'festival-scarf' }, tokenA)).data.equipment.accessory === 'festival-scarf');
check('sell equipped fails', (await call('/api/economy/sell', 'POST', { itemId: 'festival-scarf' }, tokenA)).status === 409);
check('unequip scarf', (await call('/api/economy/unequip', 'POST', { slot: 'accessory' }, tokenA)).status === 200);
// 162 - 20 - 10(?) bibingka price 10 = 132? recompute below dynamically.
meA = (await call('/api/me', 'GET', undefined, tokenA)).data;
const coinsBeforeHouse = meA.wallet.coins;
check('house price gate', (await call('/api/housing/house', 'POST', { houseId: 'royal-castle' }, tokenA)).status === 409);
for (let i = 0; i < 12; i++) await call('/api/economy/earn', 'POST', { source: 'delivery-complete' }, tokenA).catch(() => {});
// delivery has cooldown; use garden-first and garden-harvest instead for top-up
for (let i = 0; i < 6; i++) await call('/api/economy/earn', 'POST', { source: 'garden-harvest' }, tokenB);
meA = (await call('/api/me', 'GET', undefined, tokenA)).data;
let extra = 0;
while (meA.wallet.coins < 150 + 20) {
  const r = await call('/api/economy/earn', 'POST', { source: 'fishing-catch' }, tokenA);
  if (r.status !== 200) { await new Promise(r => setTimeout(r, 250)); extra++; if (extra > 40) break; continue; }
  meA = (await call('/api/me', 'GET', undefined, tokenA)).data;
}
// Fishing catch has 45s cooldown, so top up with per-key jeepney stops instead.
for (let i = 15; i < 40 && meA.wallet.coins < 170; i++) {
  await call('/api/economy/earn', 'POST', { source: 'jeepney-discovery', key: 'more-' + i }, tokenA);
  meA = (await call('/api/me', 'GET', undefined, tokenA)).data;
}
check('enough coins for house', meA.wallet.coins >= 170, meA.wallet.coins);
check('buy house', (await call('/api/housing/house', 'POST', { houseId: 'regular' }, tokenA)).status === 200);
check('owned house saved', (await call('/api/me', 'GET', undefined, tokenA)).data.player.ownedHouses.includes('regular'));

// Housing
const lots0 = await call('/api/housing/plots', 'GET', undefined, tokenA);
check('30 plots listed', lots0.data.plots.length === 30, lots0.data.plots.length);
const freePlot = lots0.data.plots.find(p => !p.ownerId);
check('free plot found', !!freePlot);
check('claim plot', (await call('/api/housing/claim', 'POST', { plotId: freePlot.plotId }, tokenA)).status === 200);
const otherFree = lots0.data.plots.find(p => !p.ownerId && p.plotId !== freePlot.plotId);
check('second claim fails', (await call('/api/housing/claim', 'POST', { plotId: otherFree.plotId }, tokenA)).status === 409);
check('claim taken plot fails', (await call('/api/housing/claim', 'POST', { plotId: freePlot.plotId }, tokenB)).status === 409);
check('place house wrong angle fails', (await call('/api/housing/place', 'POST', { plotId: freePlot.plotId, rotation: 10, offsetX: 0, offsetZ: 0 }, tokenA)).status === 409);
check('place house', (await call('/api/housing/place', 'POST', { plotId: freePlot.plotId, rotation: 15, offsetX: 0, offsetZ: 0 }, tokenA)).status === 200);
const afterPlace = (await call('/api/housing/plots', 'GET', undefined, tokenB)).data.plots.find(p => p.plotId === freePlot.plotId);
check('house visible to B', afterPlace.houseId === 'regular' && afterPlace.ownerName === nameA, JSON.stringify(afterPlace));

// Furniture
check('furniture needs item', (await call('/api/furniture', 'POST', { action: 'place', plotId: freePlot.plotId, itemId: 'garden-rug', x: 0, z: 0, rot: 0 }, tokenA)).status === 409);
const placed = await call('/api/furniture', 'POST', { action: 'place', plotId: freePlot.plotId, itemId: 'bamboo-lantern', x: 0, z: 0, rot: 0 }, tokenA);
check('place furniture', placed.status === 200 && placed.data.id, JSON.stringify(placed.data));
const fid = placed.data.id;
const list = await call('/api/furniture?plotId=' + freePlot.plotId, 'GET', undefined, tokenB);
check('public home furniture readable by B', list.status === 200 && list.data.furniture.length === 1, list.status);
check('move furniture', (await call('/api/furniture', 'POST', { action: 'move', plotId: freePlot.plotId, id: fid, x: 1, z: 0.5, rot: 0 }, tokenA)).status === 200);
check('rotate furniture', (await call('/api/furniture', 'POST', { action: 'move', plotId: freePlot.plotId, id: fid, x: 1, z: 0.5, rot: 90 }, tokenA)).status === 200);
const moved = (await call('/api/furniture?plotId=' + freePlot.plotId, 'GET', undefined, tokenA)).data.furniture[0];
check('move saved', moved.x === 1 && moved.z === 0.5 && moved.rot === 90, JSON.stringify(moved));
check('out of bounds fails', (await call('/api/furniture', 'POST', { action: 'move', plotId: freePlot.plotId, id: fid, x: 9, z: 0, rot: 0 }, tokenA)).status === 400);
check('B cannot move A furniture', (await call('/api/furniture', 'POST', { action: 'move', plotId: freePlot.plotId, id: fid, x: 0, z: 0, rot: 0 }, tokenB)).status === 403);

// Visitor modes and privacy
check('set visitor owner', (await call('/api/housing/visitor', 'POST', { mode: 'owner' }, tokenA)).status === 200);
const ownerOnly = (await call('/api/housing/plots', 'GET', undefined, tokenB)).data.plots.find(p => p.plotId === freePlot.plotId);
check('B cannot visit owner-only', ownerOnly.canVisit === false && ownerOnly.invites === undefined, JSON.stringify(ownerOnly));
check('B cannot read furniture of private home', (await call('/api/furniture?plotId=' + freePlot.plotId, 'GET', undefined, tokenB)).status === 403);
check('A still reads own furniture', (await call('/api/furniture?plotId=' + freePlot.plotId, 'GET', undefined, tokenA)).status === 200);
// friends
check('add friend', (await call('/api/social/friends', 'POST', { name: nameB }, tokenA)).status === 200);
const friendList = (await call('/api/social/friends', 'GET', undefined, tokenA)).data.friends;
check('friend list has B', friendList.length === 1 && friendList[0].name === nameB, JSON.stringify(friendList));
check('set visitor friends', (await call('/api/housing/visitor', 'POST', { mode: 'friends' }, tokenA)).status === 200);
check('friend can visit', (await call('/api/housing/plots', 'GET', undefined, tokenB)).data.plots.find(p => p.plotId === freePlot.plotId).canVisit === true);
check('remove friend', (await call('/api/social/friends', 'POST', { name: nameB, allow: false }, tokenA)).status === 200);
check('removed friend cannot visit', (await call('/api/housing/plots', 'GET', undefined, tokenB)).data.plots.find(p => p.plotId === freePlot.plotId).canVisit === false);
// invitees
check('set visitor invitees', (await call('/api/housing/visitor', 'POST', { mode: 'invitees' }, tokenA)).status === 200);
check('invite B', (await call('/api/housing/invite', 'POST', { plotId: freePlot.plotId, targetName: nameB, allow: true }, tokenA)).status === 200);
check('invitee can visit', (await call('/api/housing/plots', 'GET', undefined, tokenB)).data.plots.find(p => p.plotId === freePlot.plotId).canVisit === true);
const ownerView = (await call('/api/housing/plots', 'GET', undefined, tokenA)).data.plots.find(p => p.plotId === freePlot.plotId);
check('owner sees invitee ids', Array.isArray(ownerView.invites) && ownerView.invites.includes(idB));

// Guest profile, guest names in social lists, and leaving a lot
const guestName = 'Guest-' + (1000 + (seed % 9000));
const guestReg = await call('/api/account/guest', 'POST', { name: guestName, character: 'skater', look: null, coins: 33, inventory: { bibingka: 2, 'house-plant': 1 } });
const tokenG = guestReg.data.token;
check('guest profile made with no sign-in', guestReg.status === 200 && guestReg.data.player.guest === true && guestReg.data.player.coins === 33 && guestReg.data.player.inventory.bibingka === 2 && guestReg.data.player.inventory['house-plant'] === 1, JSON.stringify(guestReg.data));
check('owner can invite a guest by name', (await call('/api/housing/invite', 'POST', { plotId: freePlot.plotId, targetName: guestName, allow: true }, tokenA)).status === 200);
check('guest can add a friend by name', (await call('/api/social/friends', 'POST', { name: nameB, allow: true }, tokenG)).status === 200);
const guestPlot = (await call('/api/housing/plots', 'GET', undefined, tokenG)).data.plots.find(p => !p.ownerId);
check('guest claims a plot', (await call('/api/housing/claim', 'POST', { plotId: guestPlot.plotId }, tokenG)).status === 200);
check('guest places furniture', (await call('/api/furniture', 'POST', { action: 'place', plotId: guestPlot.plotId, itemId: 'house-plant', x: 0, z: 0, rot: 0 }, tokenG)).status === 200);
check('other player cannot release the lot', (await call('/api/housing/release', 'POST', { plotId: guestPlot.plotId }, tokenB)).status === 403);
check('guest releases the plot', (await call('/api/housing/release', 'POST', { plotId: guestPlot.plotId }, tokenG)).status === 200);
const released = (await call('/api/housing/plots', 'GET', undefined, tokenB)).data.plots.find(p => p.plotId === guestPlot.plotId);
check('released plot is vacant and public', released.ownerId === null && released.houseId === null && released.visitor === 'public', JSON.stringify(released));
check('released plot furniture is gone', (await call('/api/furniture?plotId=' + guestPlot.plotId, 'GET', undefined, tokenG)).data.furniture.length === 0);
const guestMe = (await call('/api/me', 'GET', undefined, tokenG)).data;
check('furniture returned and lot cleared', guestMe.player.lot === null && guestMe.inventory['house-plant'] === 1, JSON.stringify({ lot: guestMe.player.lot, inv: guestMe.inventory }));
check('guest can claim a new plot after leaving', (await call('/api/housing/claim', 'POST', { plotId: guestPlot.plotId }, tokenG)).status === 200);

// Remove furniture returns item
check('remove furniture', (await call('/api/furniture', 'POST', { action: 'remove', id: fid, plotId: freePlot.plotId }, tokenA)).status === 200);
check('removed item returned', (await call('/api/furniture?plotId=' + freePlot.plotId, 'GET', undefined, tokenA)).data.furniture.length === 0);
check('lantern back in bag', (await call('/api/me', 'GET', undefined, tokenA)).data.inventory['bamboo-lantern'] === 1);

// Trade over websocket
const preTradeA = (await call('/api/me', 'GET', undefined, tokenA)).data;
const preTradeB = (await call('/api/me', 'GET', undefined, tokenB)).data;
function connect(token) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(BASE.replace('http', 'ws') + '/api/world?token=' + encodeURIComponent(token));
    const inbox = [];
    ws.addEventListener('message', e => { try { inbox.push(JSON.parse(e.data)); } catch {} });
    ws.addEventListener('open', () => resolve({ ws, inbox }));
    ws.addEventListener('error', reject);
    setTimeout(() => reject(new Error('ws timeout')), 8000);
  });
}
async function waitFor(channel, pred, ms = 5000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    const hit = channel.inbox.find(pred);
    if (hit) return hit;
    await new Promise(r => setTimeout(r, 40));
  }
  return null;
}
const a = await connect(tokenA);
const b = await connect(tokenB);
await waitFor(a, p => p.t === 'welcome');
const welcomeB = await waitFor(b, p => p.t === 'welcome');
check('B sees A on join list', welcomeB?.players?.some(p => p.id === idA && p.look?.archetype === 'fairy'), JSON.stringify(welcomeB?.players));
b.inbox.length = 0;
a.ws.send(JSON.stringify({ t: 'trade', a: 'request', to: idB }));
const req = await waitFor(b, p => p.t === 'trade' && p.action === 'request');
check('trade request reaches B', !!req, JSON.stringify(b.inbox));
b.ws.send(JSON.stringify({ t: 'trade', a: 'accept', tradeId: req?.tradeId }));
await waitFor(a, p => p.t === 'trade' && p.action === 'accepted');
a.ws.send(JSON.stringify({ t: 'trade', a: 'offer', tradeId: req.tradeId, offer: { items: [{ id: 'bamboo-lantern', qty: 1 }], coins: 0 } }));
await waitFor(b, p => p.t === 'trade' && p.action === 'offer' && p.side === 'a');
b.inbox.length = 0;
b.ws.send(JSON.stringify({ t: 'trade', a: 'offer', tradeId: req.tradeId, offer: { items: [], coins: 5 } }));
const offerB = await waitFor(a, p => p.t === 'trade' && p.action === 'offer' && p.side === 'b');
check('offer from B reaches A', !!offerB, JSON.stringify(a.inbox));
a.ws.send(JSON.stringify({ t: 'trade', a: 'confirm', tradeId: req.tradeId }));
await waitFor(b, p => p.t === 'trade' && p.action === 'confirm' && p.side === 'a');
b.ws.send(JSON.stringify({ t: 'trade', a: 'confirm', tradeId: req.tradeId }));
const doneA = await waitFor(a, p => p.t === 'trade' && p.action === 'complete');
const doneB = await waitFor(b, p => p.t === 'trade' && p.action === 'complete');
check('trade completes for both', !!doneA && !!doneB);
const afterA = (await call('/api/me', 'GET', undefined, tokenA)).data;
const afterB = (await call('/api/me', 'GET', undefined, tokenB)).data;
check('A sent lantern and got 5 coins', !afterA.inventory['bamboo-lantern'] && afterA.wallet.coins === preTradeA.wallet.coins + 5, JSON.stringify({ coins: afterA.wallet.coins, prev: preTradeA.wallet.coins, inv: afterA.inventory }));
check('B has lantern and 5 fewer coins', afterB.inventory['bamboo-lantern'] === 1 && afterB.wallet.coins === preTradeB.wallet.coins - 5, JSON.stringify({ coins: afterB.wallet.coins, prev: preTradeB.wallet.coins, inv: afterB.inventory }));
const histA = (await call('/api/trades/history', 'GET', undefined, tokenA)).data.history;
const histB = (await call('/api/trades/history', 'GET', undefined, tokenB)).data.history;
check('history marks side for A', histA[0]?.mine === 'a' && histA[0]?.aOffer?.items?.[0]?.id === 'bamboo-lantern', JSON.stringify(histA[0]));
check('history marks side for B', histB[0]?.mine === 'b' && histB[0]?.bOffer?.coins === 5, JSON.stringify(histB[0]));
a.ws.close(); b.ws.close();

console.log(failures ? '\nFAILURES: ' + failures : '\nALL PASS');
process.exit(failures ? 1 : 0);
