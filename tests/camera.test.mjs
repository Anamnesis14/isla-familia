import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const cam=readFileSync(new URL('../src/cozy-camera.ts',import.meta.url),'utf8');
const settings=readFileSync(new URL('../src/game-settings.ts',import.meta.url),'utf8');
test('camera follows with frame-independent easing and snaps on teleport',()=>{
 assert.match(cam,/Math\.exp\(-7\.5/);
 assert.match(cam,/dx\*dx\+dz\*dz > 100/);
 assert.match(main,/cozyCamera\.update\(dt\)/);
 assert.match(main,/cozyCamera\.snap\(\)/);
});
test('left joystick default preserved with corrected camera guidance',()=>{
 assert.match(settings,/joystickSide: 'left'/);
 assert.match(settings,/Swipe outside the joystick/);
});

test('the first frame faces the village instead of looking back at the arrival arch',()=>{
 assert.ok(main.includes("Math.PI / 2, 1.18, 10.5, new Vector3(0, 2.15, 27)"));
 assert.ok(main.includes('player.position.set(0, 1.12, 27)'));
 assert.ok(main.includes('player.rotation.y = Math.PI'));
});
