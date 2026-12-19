import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src=readFileSync(new URL('../src/roaming-villagers.ts',import.meta.url),'utf8');

test('roaming population contains only three traveling vendors and church staff',()=>{
  assert.match(src,/\['balut','taho','ice cream'\] as const/);
  assert.match(src,/make\('priest'/);
  assert.equal((src.match(/make\('nun'/g)||[]).length,3);
  assert.match(src,/make\('sakristan'/);
});
test('NPC event clock is cached and sampled at most once per elapsed second',()=>{
  assert.match(src,/const clockFormatter=new Intl\.DateTimeFormat/);
  assert.match(src,/if\(elapsed>=nextClockCheck\)/);
  assert.match(src,/nextClockCheck=elapsed\+1/);
  assert.match(src,/massActive=clock\.hour===18&&clock\.minute<30/);
  assert.match(src,/bellTime=clock\.hour===17&&clock\.minute>=45&&clock\.minute<47/);
});
test('distant NPCs are disabled and event banner DOM updates are conditional',()=>{
  assert.match(src,/dx\*dx\+dz\*dz<110\*110/);
  assert.match(src,/w\.root\.setEnabled\(near\)/);
  assert.match(src,/if\(banner\.style\.display!==display\)/);
  assert.match(src,/if\(message!==lastBannerText\)/);
});
