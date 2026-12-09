import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('landscape touch HUD adapts to small phone heights',()=>{
 assert.match(html,/@media \(orientation: landscape\) and \(pointer: coarse\) and \(max-height: 460px\)/);
 assert.match(html,/\.jeepney-card \{ right: max\(95px/);
 assert.match(html,/\.stick-base \{ width: clamp\(104px/);
});
test('landscape and right-side override remain available with left default',()=>{
 assert.match(html,/data-joystick-side="right"/);
 assert.match(html,/rotate-warning/);
});
