import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leaderboardEntries } from '../worker/leaderboard.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('server leaderboard builder keeps safe fields, sorts by XP and caps the list', () => {
  const entries = leaderboardEntries([
    { id: 'a', name: 'Ana', xp: 50, level: 2, coins: 999, inventory: { seed: 4 }, password: 'x' },
    { id: 'b', name: 'Ben', xp: 120, level: 3 },
    { id: 'c', name: 'Cy', xp: 50, level: 1 },
    { id: '', name: 'No Id', xp: 999 },
    { id: 'd', name: '   ', xp: 999 },
    null,
    { id: 'e', name: 'Eve', xp: -5, level: 0 }
  ]);
  assert.equal(entries.length, 4);
  assert.equal(entries[0].name, 'Ben');
  assert.equal(entries[0].score, 120);
  assert.equal(entries[0].at, 3);
  assert.deepEqual(Object.keys(entries[0]).sort(), ['at', 'name', 'playerId', 'score']);
  assert.equal(entries.find((e) => e.name === 'Ana').playerId, 'a');
  assert.equal(entries.find((e) => e.name === 'Eve').score, 0);
  assert.equal(entries.find((e) => e.name === 'Eve').at, 1);
  assert.equal(leaderboardEntries([{ id: 'a', name: 'A', xp: 1 }], 1).length, 1);
  assert.equal(leaderboardEntries(null).length, 0);
});

test('leaderboard route is public and sits before the sign-in gate', () => {
  const worker = read('worker/index.js');
  assert.match(worker, /import \{ leaderboardEntries \} from "\.\/leaderboard\.js"/);
  assert.match(worker, /url\.pathname === "\/api\/leaderboard"/);
  assert.ok(worker.includes('entries: leaderboardEntries(list)'));
  const routeAt = worker.indexOf('"/api/leaderboard"');
  const gateAt = worker.indexOf('Sign in required.');
  assert.ok(routeAt > 0 && gateAt > 0 && routeAt < gateAt);
});

test('client fetches the leaderboard and shows rank, top list and next daily reward', () => {
  const economy = read('src/economy.ts');
  const hud = read('src/adventure-hud.ts');
  assert.match(economy, /from '\.\/leaderboard'/);
  assert.match(economy, /async leaderboard\(\): Promise<ScoreEntry\[\]>/);
  assert.match(economy, /'\/api\/leaderboard'/);
  assert.match(hud, /import \{ topScores, rankFor \} from '\.\/leaderboard'/);
  assert.match(hud, /import \{ rewardForDay, nextStreak \} from '\.\/daily-rewards'/);
  assert.match(hud, /e\?\.leaderboard\?\.\(\)/);
  assert.match(hud, /topScores\(entries,10\)/);
  assert.match(hud, /rankFor\(entries,meId\)/);
  assert.match(hud, /rewardForDay\(nextDay\)/);
  assert.match(hud, /nextStreak\(p\.dailyStreak\|\|0/);
});
