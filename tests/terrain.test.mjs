import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const layout = read('src/island-layout.ts');
const terrain = read('src/island-terrain.ts');
const entry = read('src/entry.ts');
const html = read('index.html');

test('Bayanihan is central and exactly six named surrounding land areas exist', () => {
  for (const name of ['Bayanihan Village', 'Farm Village', 'Fishing Village',
    'Market Village', 'Enchanted Forest', 'Festival Village', 'Fighting Village'])
    assert.ok(layout.includes("name: '" + name + "'"), name);
  assert.match(layout, /id: 'bayanihan', name: 'Bayanihan Village', x: 0, z: 0/);
  assert.equal((layout.match(/\{ id: '/g) || []).length, 7);
  assert.match(layout, /BIRTHPLACE: VillageId = 'bayanihan'/);
});

test('terrain route is independent of current live prototype', () => {
  assert.match(entry, /view === 'terrain'/);
  assert.match(entry, /import\('\.\/main'\)/);
  assert.match(html, /src="\/src\/entry.ts"/);
  assert.doesNotMatch(terrain, /enhanceWorld|createWorldPolish|createFamilyGarden|createJeepneyMap/);
});

test('overview uses low-poly sculpted terrain and village scenes unload on travel', () => {
  assert.match(terrain, /VertexData.ComputeNormals/);
  assert.match(terrain, /shoreBridge\(scene, village\)/);
  assert.match(terrain, /activeScene.dispose\(\)/);
  assert.match(terrain, /createTerrainScene\(engine, id/);
  assert.match(terrain, /terrain.useVertexColors = false/);
});

test('central village opens playable scene rather than twelve-lot placeholder', () => {
 assert.match(terrain, /if \(id === BIRTHPLACE\) \{ window.location.assign\('\?view=bayanihan'\)/);
 const main=read('src/main.ts');
 assert.match(main, /side<2/);assert.match(main,/row<5/);assert.match(main,/col<3/);
 assert.match(main, /available:true/);assert.match(main,/Sari-sari Store/);assert.match(main,/JEEPNEY STOP/);
 assert.match(main,/BAYANIHAN VILLAGE/);assert.match(main,/islandLink.href = '\?view=terrain'/);
});
