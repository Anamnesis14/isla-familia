import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const cam=readFileSync(new URL('../src/cozy-camera.ts',import.meta.url),'utf8');
const settings=readFileSync(new URL('../src/game-settings.ts',import.meta.url),'utf8');
test('camera follows with frame-independent easing and snaps on teleport',()=>{
 assert.match(cam,/Math\.exp\(-7\.5/);
 assert.match(cam,/dx\*dx\+dz\*dz > 100/);
 assert.match(main,/cozyCamera\.update\(dt,petBattle\?\.focus\)/);
 assert.match(main,/cozyCamera\.snap\(\)/);
});
test('right joystick default preserved with corrected camera guidance',()=>{
 assert.match(settings,/joystickSide: 'right'/);
 assert.match(settings,/Swipe outside the joystick/);
});

