import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bridgeShoreHeight } from '../src/bridge-shore-clearance.ts';

const destinations=[
  {x:0,z:205},{x:176,z:115},{x:176,z:-115},
  {x:100,z:-205},{x:-176,z:-115},{x:-176,z:115}
];

test('the tall green shoreline never crosses a bridge deck',()=>{
  for(const d of destinations){
    const norm=Math.hypot(d.x,d.z);
    for(const dist of [89,95,100,108,117]){
      const x=d.x*dist/norm,z=d.z*dist/norm;
      assert.ok(bridgeShoreHeight(x,z,3.5,destinations)<-.15,
        'unflattened bank on bridge to '+JSON.stringify(d));
    }
  }
});

test('shoreline gently rises outside railings but remains unaltered farther away',()=>{
  const h=3.0;
  assert.equal(bridgeShoreHeight(0,100,h,destinations),-.16);
  const edge=bridgeShoreHeight(8,100,h,destinations);
  assert.ok(edge>-.16&&edge<h,'should feather at the bank edge');
  assert.equal(bridgeShoreHeight(20,100,h,destinations),h);
  assert.equal(bridgeShoreHeight(0,0,h,destinations),h);
});

test('the new entrance landings connect the central terrain to all bridges',()=>{
  const art=readFileSync(new URL('../src/bayanihan-art.ts',import.meta.url),'utf8');
  assert.match(art,/bridgeShoreHeight\(x,z,sculpted,ISLANDS\)/);
  assert.match(art,/for\(const island of ISLANDS\)/);
  assert.match(art,/width:8\.4,height:\.16,depth:18/);
  assert.match(art,/landing.position.set\(dx\*92,\.045,dz\*92\)/);
});

test('the mobile joystick is not covered by tutorial overlay',()=>{
  const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.match(main,/if \(matchMedia\('\(pointer: coarse\)'\)\.matches\) help\.style\.display = 'none'/);
});
