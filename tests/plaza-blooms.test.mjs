import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const art=readFileSync(new URL('../src/plaza-blooms.ts',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');

test('flowerbeds are original instanced geometry with no runtime third-party downloads',()=>{
  for(const marker of ['addPlazaBlooms','plaza bloom soil master','createInstance','cozyBloomPatches'])
    assert.ok(art.includes(marker),marker);
  assert.doesNotMatch(art,/fetch\(|ImportMeshAsync|https?:\/\//);
});
test('garden beds remain decorative and stay away from the central walkway',()=>{
  assert.ok(art.includes('mesh.checkCollisions = false'));
  assert.ok(art.includes('mesh.isPickable = false'));
  assert.match(art,/\[-12,25,0\],\[12,25,0\]/);
  for (const location of ['[-12,-12,.84]','[12,-12,.84]','[-12,12,.84]','[12,12,.84]']) assert.ok(art.includes(location), location);
});
test('sourced models and flowers are both built before gameplay starts',()=>{
  assert.ok(main.indexOf('createSourcedLandscape(scene);')<main.indexOf('addPlazaBlooms(scene);'));
  assert.ok(main.indexOf('addPlazaBlooms(scene);')<main.indexOf('createWelcomeWalk(scene, player);'));
});
