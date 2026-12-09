import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/avatar.ts',import.meta.url),'utf8');
test('bad model geometry is disposed before fallback',()=>{
 assert.match(source,/if \(!Number\.isFinite\(height\) \|\| height < \.05\) \{[\s\S]*?groups\.forEach\(group => group\.dispose\(\)\);[\s\S]*?root\.dispose\(false, true\)/);
});
test('stale avatar requests do not overwrite newer UI state',()=>{
 assert.match(source,/catch \(error\) \{[\s\S]*?if \(ticket !== loadId\) return;/);
});
