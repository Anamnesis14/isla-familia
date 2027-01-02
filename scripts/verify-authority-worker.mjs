// Isolated local Worker only. Verifies server authority, replay protection,
// simultaneous requests, save recovery and one-time guest code restore.
const BASE = process.env.AUTHORITY_BASE || 'http://127.0.0.1:8791';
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
const suffix = Math.random().toString(36).replace(/[0-9]/g, 'x').slice(2, 8).padEnd(6, 'x');
const reg = await call('/api/account/register', 'POST', { name: 'Auth ' + suffix, password: 'secret123', character: 'skater', look: { archetype: 'fairy' } });
check('register', reg.status === 200 && reg.data.token, JSON.stringify(reg.data));
if (reg.status !== 200) process.exit(1);
const token = reg.data.token;

// Forged progression through /api/me is ignored.
const patch = await call('/api/me', 'POST', {
  character: 'explorer', level: 50, xp: 999999, coins: 999999,
  achievements: ['island-explorer'], quests: { 'free-money': 'claimed' },
  companions: ['agila'], rides: ['carousel'], discovered: ['bayanihan', 'farm', 'fishing']
}, token);
check('save patch keeps character', patch.status === 200 && patch.data.player.character === 'explorer');
check('save patch ignores forged level/xp/coins', patch.data.player.level === 1 && patch.data.player.xp === 0 && patch.data.player.coins === 0, JSON.stringify({ level: patch.data.player.level, xp: patch.data.player.xp, coins: patch.data.player.coins }));
check('save patch ignores forged achievements/quests/companions/rides', !patch.data.player.achievements.includes('island-explorer') && Object.keys(patch.data.player.quests || {}).length === 0 && !patch.data.player.companions.includes('agila') && !patch.data.player.rides.includes('carousel'), JSON.stringify({ a: patch.data.player.achievements, q: patch.data.player.quests, c: patch.data.player.companions, r: patch.data.player.rides }));
check('save patch does not add forged discoveries', !patch.data.player.discovered.includes('farm'), JSON.stringify(patch.data.player.discovered));

// Server-owned companion progression.
check('companion needs valid request ID', (await call('/api/adventures/companion', 'POST', { petId: 'agila', requestId: 'short' }, token)).status === 400);
const picked = await call('/api/adventures/companion', 'POST', { petId: 'agila', requestId: 'select-agila-01' }, token);
check('select companion', picked.status === 200 && picked.data.active === 'agila', JSON.stringify(picked.data));
const win = await call('/api/adventures/companion/win', 'POST', { petId: 'agila', wildId: 'daga', requestId: 'win-daga-01' }, token);
check('companion win computes XP', win.status === 200 && win.data.gained > 0 && win.data.companion.level >= 1, JSON.stringify(win.data));
const winReplay = await call('/api/adventures/companion/win', 'POST', { petId: 'agila', wildId: 'daga', requestId: 'win-daga-01' }, token);
check('companion win replay is a duplicate', winReplay.status === 200 && winReplay.data.duplicate === true && winReplay.data.companion.xp === win.data.companion.xp, JSON.stringify(winReplay.data));
const winEarly = await call('/api/adventures/companion/win', 'POST', { petId: 'agila', wildId: 'daga', requestId: 'win-daga-02' }, token);
check('companion win cooldown blocks spam', winEarly.status === 429, winEarly.status);
const wrongPet = await call('/api/adventures/companion/win', 'POST', { petId: 'aso', wildId: 'sawa', requestId: 'win-sawa-01' }, token);
check('inactive companion win is rejected', wrongPet.status === 409, wrongPet.status);
const badWild = await call('/api/adventures/companion/win', 'POST', { petId: 'agila', wildId: 'not-real', requestId: 'win-fake-01' }, token);
check('unknown wild is rejected', badWild.status === 400, badWild.status);

// Server-owned ride progression.
const ride = await call('/api/adventures/ride', 'POST', { rideId: 'carousel', requestId: 'ride-carousel-01' }, token);
check('record ride', ride.status === 200 && ride.data.firstTime === true, JSON.stringify(ride.data));
const rideReplay = await call('/api/adventures/ride', 'POST', { rideId: 'carousel', requestId: 'ride-carousel-01' }, token);
check('ride replay is a duplicate', rideReplay.status === 200 && rideReplay.data.duplicate === true && rideReplay.data.rides.total === 1);
const rideRapid = await call('/api/adventures/ride', 'POST', { rideId: 'carousel', requestId: 'ride-carousel-02' }, token);
check('rapid ride is rate limited', rideRapid.status === 429, rideRapid.status);
const rideBad = await call('/api/adventures/ride', 'POST', { rideId: 'free-coins', requestId: 'ride-bad-01' }, token);
check('unknown ride is rejected', rideBad.status === 400, rideBad.status);
const adventures = await call('/api/adventures', 'GET', undefined, token);
check('adventure view persists progress', adventures.data.companions.active === 'agila' && adventures.data.companions.companions.find((p) => p.id === 'agila').xp === win.data.companion.xp && adventures.data.rides.total === 1, JSON.stringify({ active: adventures.data.companions.active, total: adventures.data.rides?.total }));

// Progression replay and cooldown.
const earn = await call('/api/progression/earn', 'POST', { source: 'errand-vendor', requestId: 'xp-errand-01' }, token);
check('XP earn', earn.status === 200 && earn.data.awarded === 10, JSON.stringify(earn.data));
const earnReplay = await call('/api/progression/earn', 'POST', { source: 'errand-vendor', requestId: 'xp-errand-01' }, token);
check('XP replay does not pay twice', earnReplay.status === 200 && earnReplay.data.duplicate === true && earnReplay.data.player.xp === 10, JSON.stringify(earnReplay.data));
const earnCooldown = await call('/api/progression/earn', 'POST', { source: 'errand-vendor', requestId: 'xp-errand-02' }, token);
check('XP cooldown blocks new ID', earnCooldown.status === 429, earnCooldown.status);
const daily = await call('/api/progression/daily', 'POST', { requestId: 'daily-01-01' }, token);
check('daily reward', daily.status === 200 && daily.data.coins === 10, JSON.stringify(daily.data));
const dailyReplay = await call('/api/progression/daily', 'POST', { requestId: 'daily-01-01' }, token);
check('daily replay returns same reward once', dailyReplay.status === 200 && dailyReplay.data.duplicate === true && dailyReplay.data.player.coins === 10, JSON.stringify(dailyReplay.data));
const dailyAgain = await call('/api/progression/daily', 'POST', { requestId: 'daily-01-02' }, token);
check('second daily claim rejected', dailyAgain.status === 409, dailyAgain.status);

// Simultaneous requests: one daily-like reward, one buy, one claim.
const guest = await call('/api/account/guest', 'POST', { name: 'Race ' + suffix, coins: 100 });
const raceToken = guest.data.token;
const buys = await Promise.all(Array.from({ length: 10 }, () => call('/api/economy/buy', 'POST', { itemId: 'bamboo-lantern', qty: 1, requestId: 'buy-race-0001' }, raceToken)));
const buysOk = buys.filter((r) => r.status === 200);
const afterBuy = await call('/api/me', 'GET', undefined, raceToken);
check('simultaneous same-ID buy applies once', buysOk.length === 10 && afterBuy.data.player.coins === 80 && (afterBuy.data.inventory['bamboo-lantern'] === 1), JSON.stringify({ status: buys.map((b) => b.status), coins: afterBuy.data.player.coins, inv: afterBuy.data.inventory }));
const differentBuys = await Promise.all(Array.from({ length: 10 }, (_, i) => call('/api/economy/buy', 'POST', { itemId: 'bamboo-lantern', qty: 1, requestId: 'buy-diff-' + String(i).padStart(4, '0') }, raceToken)));
const afterDiff = await call('/api/me', 'GET', undefined, raceToken);
check('simultaneous different-ID buys charge exactly for successful buys', differentBuys.filter((r) => r.status === 200).length === 4 && afterDiff.data.player.coins === 0 && afterDiff.data.inventory['bamboo-lantern'] === 5, JSON.stringify({ status: differentBuys.map((r) => r.status), coins: afterDiff.data.player.coins, inv: afterDiff.data.inventory }));
const claimRace = await Promise.all([
  call('/api/progression/daily', 'POST', { requestId: 'race-daily-001' }, raceToken),
  call('/api/progression/daily', 'POST', { requestId: 'race-daily-002' }, raceToken),
  call('/api/progression/daily', 'POST', { requestId: 'race-daily-003' }, raceToken)
]);
const raceCoins = (await call('/api/me', 'GET', undefined, raceToken)).data.player.coins;
check('simultaneous daily claims pay once', claimRace.filter((r) => r.status === 200).length === 1 && claimRace.filter((r) => r.status === 409).length === 2 && raceCoins === 10, JSON.stringify({ status: claimRace.map((r) => r.status), coins: raceCoins }));

// Server save slots and safe restore.
const saved = await call('/api/save/slots', 'POST', { name: 'Before change', requestId: 'save-slot-0001' }, token);
check('create save slot', saved.status === 200 && saved.data.slot?.id, JSON.stringify(saved.data));
const savedReplay = await call('/api/save/slots', 'POST', { name: 'Before change', requestId: 'save-slot-0001' }, token);
check('save slot replay does not add a slot', savedReplay.status === 200 && savedReplay.data.duplicate === true && savedReplay.data.slots.length === 1, JSON.stringify(savedReplay.data));
// Change character and write a value that must survive a restore.
await call('/api/me', 'POST', { character: 'skater' }, token);
const beforeRestore = (await call('/api/me', 'GET', undefined, token)).data.player;
const restored = await call('/api/save/restore', 'POST', { slotId: saved.data.slot.id, requestId: 'restore-slot-01' }, token);
check('restore recovers saved character', restored.status === 200 && restored.data.player.character === 'explorer', JSON.stringify({ status: restored.status, character: restored.data.player?.character }));
check('restore keeps current wallet, items and progress', restored.data.player.coins === beforeRestore.coins && restored.data.player.xp === beforeRestore.xp && JSON.stringify(restored.data.inventory) === JSON.stringify(beforeRestore.inventory) && restored.data.player.companionState.active === 'agila', JSON.stringify({ coins: restored.data.player.coins, xp: restored.data.player.xp, active: restored.data.player.companionState?.active }));
const restoredReplay = await call('/api/save/restore', 'POST', { slotId: saved.data.slot.id, requestId: 'restore-slot-01' }, token);
check('restore replay is a duplicate', restoredReplay.status === 200 && restoredReplay.data.duplicate === true);
const slots = await call('/api/save/slots', 'GET', undefined, token);
check('restore keeps a before-restore backup', slots.status === 200 && slots.data.slots.some((s) => s.kind === 'before-restore') && slots.data.slots.some((s) => s.kind === 'auto'), JSON.stringify(slots.data.slots));
// Replaying a one-time reward after restoring an older profile cannot pay twice.
const dailyAfterRestore = await call('/api/progression/daily', 'POST', { requestId: 'daily-after-restore' }, token);
check('restore does not reset one-time daily reward', dailyAfterRestore.status === 409, dailyAfterRestore.status);

// Guest recovery code is one-time even under simultaneous requests.
const code = await call('/api/account/guest-code', 'POST', {}, raceToken);
check('guest save code created', code.status === 200 && code.data.code, JSON.stringify(code.data));
const restores = await Promise.all([
  call('/api/account/guest-restore', 'POST', { code: code.data.code }),
  call('/api/account/guest-restore', 'POST', { code: code.data.code }),
  call('/api/account/guest-restore', 'POST', { code: code.data.code })
]);
const successes = restores.filter((r) => r.status === 200 && r.data.token);
const restoredMe = successes.length ? await call('/api/me', 'GET', undefined, successes[0].data.token) : null;
check('simultaneous save-code restore succeeds exactly once', successes.length === 1 && restores.filter((r) => r.status === 409).length === 2 && restoredMe?.data.player.id === guest.data.player.id && restoredMe.data.inventory['bamboo-lantern'] === 5, JSON.stringify({ status: restores.map((r) => r.status), inv: restoredMe?.data.inventory }));

// Sign out revokes that session only.
const logout = await call('/api/account/logout', 'POST', {}, token);
const afterLogout = await call('/api/me', 'GET', undefined, token);
const otherSession = await call('/api/account/login', 'POST', { name: 'Auth ' + suffix, password: 'secret123' });
check('logout revokes the session', logout.status === 200 && afterLogout.status === 401 && otherSession.status === 200, JSON.stringify({ logout: logout.status, me: afterLogout.status, login: otherSession.status }));

console.log(failures ? '\nFAILURES: ' + failures : '\nALL PASS');
process.exit(failures ? 1 : 0);
