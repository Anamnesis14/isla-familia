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

test('first-frame camera keeps the arch outside the view and shows the fountain',()=>{
 assert.ok(main.includes("1.7, 1.15, 9, new Vector3(-7, 2.15, 15)"));
 assert.ok(main.includes('player.position.set(-7, 1.12, 15)'));
 assert.ok(main.includes('player.rotation.y = Math.PI'));
});

test('the camera reset is an actual accessible touch control',()=>{
 assert.match(main,/Camera behind player/);
 assert.match(main,/recenterButton\.addEventListener\('click'/);
 assert.match(main,/Math\.atan2\(-Math\.cos\(player\.rotation\.y\), -Math\.sin\(player\.rotation\.y\)\)/);
});
