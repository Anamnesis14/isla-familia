import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/trivia.ts');

test('trivia module exports helpers', () => {
  for (const part of ['TRIVIA_QUESTIONS', 'questionById', 'isCorrect', 'scoreAnswers']) {
    assert.ok(src.includes('export ' + (part === part.toUpperCase() ? 'const' : 'function') + ' ' + part), 'missing ' + part);
  }
});
