import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const scenery = readFileSync(new URL('../src/scenery.ts', import.meta.url),'utf8');
const jeepney = readFileSync(new URL('../src/jeepney-map.ts', import.meta.url),'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url),'utf8');
test('village and jeepney boards render independent front and back labels',()=>{
  assert.match(scenery,/front text/);
  assert.match(scenery,/rear text/);
  assert.match(scenery,/face.rotation.y = side === 1 \? 0 : Math.PI/);
  assert.match(jeepney,/sign.rotation.y = side === 1 \? 0 : Math.PI/);
  assert.match(jeepney,/Station board/);
});
test('camera recenter stays reachable in landscape on either joystick side',()=>{
  assert.match(html,/\.camera-recenter/);
  assert.match(html,/data-joystick-side="right"\] \.camera-recenter/);
});
