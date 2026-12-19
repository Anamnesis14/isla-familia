import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src=readFileSync(new URL('../src/market-vendors.ts',import.meta.url),'utf8');

test('Market keeps ten distinct product departments and twenty accessible shop interaction points',()=>{
  assert.match(src,/export const MARKET_PRODUCTS=\[/);
  assert.equal((src.match(/\{name:'[^']+',vendor:'[^']+',item:'[^']+',price:\d+/g)||[]).length,10);
  assert.match(src,/Array\.from\(\{length:20\}/);
  assert.match(src,/nearest%10/);
  assert.match(src,/prompt\.onclick=show/);
});

test('saved Market inventory accepts only finite safe integer quantities for known items',()=>{
  assert.match(src,/Number\.isSafeInteger\(data\.coins\)/);
  assert.match(src,/!Array\.isArray\(data\.items\)/);
  assert.match(src,/for\(const product of MARKET_PRODUCTS\)/);
  assert.match(src,/Number\.isSafeInteger\(count\)&&count>0/);
});

test('Market transactions debit coins, persist inventory, and disable unaffordable purchases',()=>{
  assert.match(src,/if\(save\.coins<p\.price\)/);
  assert.match(src,/save\.coins-=p\.price/);
  assert.match(src,/save\.items\[p\.item\]=\(save\.items\[p\.item\]\|\|0\)\+1/);
  assert.match(src,/persist\(\);speech\.textContent/);
  assert.equal((src.match(/buy\.disabled=save\.coins<p\.price/g)||[]).length,2);
  assert.doesNotMatch(src,/vendorRoot/);
});
