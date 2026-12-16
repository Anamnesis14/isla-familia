import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const settings=readFileSync(new URL('../src/game-settings.ts',import.meta.url),'utf8');
const avatar=readFileSync(new URL('../src/avatar.ts',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
test('mobile render pixel budget protects high DPI phones',()=>{
 assert.match(settings,/MAX_RENDER_PIXELS/);
 assert.match(settings,/pixelCapScale/);
 assert.match(settings,/MIN_RENDER_SCALE/);
});
test('sustained low FPS lowers quality and preserves right joystick',()=>{
 assert.match(settings,/slowIntervals >= 2/);
 assert.match(settings,/fps < 24/);
 assert.match(settings,/joystickSide: 'right'/);
 assert.match(main,/gameSettings.adaptiveResolution\(\)/);
});
test('animated avatars do not intercept picking or collide',()=>{
 assert.match(avatar,/mesh.isPickable = false/);
 assert.match(avatar,/mesh.checkCollisions = false/);
 assert.match(avatar,/previousMotion/);
});

test('mobile shadows use stable contact shading rather than a snapping dynamic shadow frustum',()=>{
 const art=readFileSync(new URL('../src/bayanihan-scene-art.ts',import.meta.url),'utf8');
 assert.match(art,/matchMedia\?\.\('\(pointer: coarse\)'\)/);
 assert.match(art,/scene\.shadowsEnabled=false/);
 assert.match(art,/return \{update\(_dt:number\)\{\}\}/);
});
