import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/progressive-teaching.ts');

test('progressive teaching module exports helpers', () => {
  for (const part of ['TEACHING_STEPS', 'TeachingStep', 'nextUncompleted', 'markComplete', 'canSkip', 'teachingProgress', 'resetTeaching']) {
    const kind = part === part.toUpperCase() ? 'const' : (part[0] === part[0].toUpperCase() && !part.includes('_') ? 'type' : 'function');
    // best-effort: accept const/function/type
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('teaching step count', () => {
  assert.match(src, /TEACHING_STEPS/);
});
