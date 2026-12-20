import test from 'node:test';
import assert from 'node:assert/strict';
import { insideBasilicaHeadland } from '../src/basilica-headland.ts';

test('both chapel side paths remain navigable to the rear promenade',()=>{
  for(const side of [-1,1]){
    for(let z=-104.5;z<=-88;z+=.5)
      assert.equal(insideBasilicaHeadland(side*18,z),true,
        'path center blocked at '+side*18+','+z);
    assert.equal(insideBasilicaHeadland(side*19,-104.5),true);
  }
});

test('the rear headland boundary follows the narrowing shoreline',()=>{
  assert.equal(insideBasilicaHeadland(32,-95),true);
  assert.equal(insideBasilicaHeadland(32,-110),false);
  assert.equal(insideBasilicaHeadland(-32,-110),false);
  assert.equal(insideBasilicaHeadland(19,-111),true);
  assert.equal(insideBasilicaHeadland(20,-112),true);
  assert.equal(insideBasilicaHeadland(21,-112),false);
  assert.equal(insideBasilicaHeadland(0,-113),false);
  assert.equal(insideBasilicaHeadland(0,-87),false);
  for(const bad of [NaN,Infinity,-Infinity]){
    assert.equal(insideBasilicaHeadland(bad,-100),false);
    assert.equal(insideBasilicaHeadland(0,bad),false);
  }
});
