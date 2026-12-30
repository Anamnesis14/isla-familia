import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/umbra-campaign.ts');

test('umbra campaign module exports helpers', () => {
  for (const part of ['ALING_TALA_MESSAGES', 'alingTalaMessage', 'makeObjectives', 'completeObjective', 'campaignProgress', 'catchUp', 'CAMPAIGN_OBJECTIVE_COUNT']) {
    assert.ok(src.includes('export ' + (part === part.toUpperCase() ? 'const' : 'function') + ' ' + part) || src.includes('export type ' + part),
      'missing export ' + part);
  }
});

test('campaign objective count is forty', () => {
  assert.match(src, /CAMPAIGN_OBJECTIVE_COUNT = 40/);
});
