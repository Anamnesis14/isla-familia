import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const orientation=readFileSync(new URL('../src/orientation.ts',import.meta.url),'utf8');
test('landscape startup is user-gesture driven and has browser fallback',()=>{
 assert.match(html,/id="landscape-start"/);
 assert.match(orientation,/button\.addEventListener\('click'/);
 assert.match(orientation,/requestFullscreen\(\)/);
 assert.match(orientation,/orientation\.lock\('landscape'\)/);
 assert.match(orientation,/Auto-rotate/);
 assert.match(main,/enableLandscapeOnStart\(\)/);
});
test('existing right joystick default and separate action area preserved',()=>{
 const settings=readFileSync(new URL('../src/game-settings.ts',import.meta.url),'utf8');
 assert.match(settings,/joystickSide: 'right'/);
 assert.match(html,/left: auto; right: max\(16px/);
 assert.match(html,/\.garden-action/);
});
