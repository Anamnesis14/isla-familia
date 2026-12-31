import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('game settings import and use the accessibility module', () => {
  const settings = read('src/game-settings.ts');
  const css = read('src/adventure-hud.css');
  assert.ok(settings.includes("from './accessibility.ts'"));
  assert.ok(settings.includes('DEFAULT_A11Y'));
  assert.ok(settings.includes('updateA11y'));
  assert.ok(settings.includes('clampTextScale'));
  assert.ok(settings.includes('id="reduced-motion"'));
  assert.ok(settings.includes('id="high-contrast"'));
  assert.ok(settings.includes('id="text-scale"'));
  assert.ok(settings.includes('isla-reduced-motion'));
  assert.ok(settings.includes('isla-high-contrast'));
  assert.ok(css.includes('html.isla-high-contrast'));
  assert.ok(css.includes('isla-reduced-motion'));
});
