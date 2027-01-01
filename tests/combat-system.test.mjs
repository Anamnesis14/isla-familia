import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASS_KITS, computeDamage, createCombatState, createProjectile, enemyHitPlayer, playerAttackDamage, projectileHits, resolveDefeat, roleFromArchetype, shouldRetreat, stepProjectile, tickCombat, tryPlayerAttack } from '../src/combat-system.ts';

test('all eight character classes have their own attack and skill', () => {
  const roles = ['explorer', 'wizard', 'archer', 'sword', 'ninja', 'prince', 'king', 'brawler'];
  const names = new Set();
  for (const role of roles) {
    const kit = CLASS_KITS[role];
    assert.ok(kit, role);
    assert.ok(kit.attack.damage > 0 && kit.skill.damage > kit.attack.damage * 1.2, role);
    assert.notEqual(kit.attack.id, kit.skill.id);
    names.add(kit.attack.id);
    names.add(kit.skill.id);
    assert.ok(kit.maxMana > 0 && kit.maxStamina > 0);
  }
  assert.equal(names.size, roles.length * 2, 'every class attack is distinct');
  assert.ok(CLASS_KITS.wizard.attack.projectile && CLASS_KITS.archer.attack.projectile);
  assert.ok(CLASS_KITS.wizard.attack.mana > 0, 'wizard uses mana');
  assert.ok(CLASS_KITS.sword.attack.stamina > 0, 'swordsman uses stamina');
});

test('class archetypes map to the right combat kit', () => {
  assert.equal(roleFromArchetype('hero-sword-0'), 'sword');
  assert.equal(roleFromArchetype('hero-wizard-2'), 'wizard');
  assert.equal(roleFromArchetype('kaykit-knight'), 'sword');
  assert.equal(roleFromArchetype('princess'), 'prince');
  assert.equal(roleFromArchetype('king'), 'king');
  assert.equal(roleFromArchetype('superhero'), 'brawler');
  assert.equal(roleFromArchetype('unknown-look'), 'explorer');
});

test('attacks spend resources, respect cooldowns and regenerate while resting', () => {
  const state = createCombatState('sword');
  const startStamina = state.stamina;
  const first = tryPlayerAttack(state, 'sword', 'attack', 1, true);
  assert.equal(first.ok, true);
  assert.equal(state.stamina, startStamina - CLASS_KITS.sword.attack.stamina);
  const blocked = tryPlayerAttack(state, 'sword', 'attack', 1.1, true);
  assert.equal(blocked.ok, false);
  const later = tryPlayerAttack(state, 'sword', 'attack', 2, true);
  assert.equal(later.ok, true);
  const noTarget = tryPlayerAttack(state, 'sword', 'skill', 3, false);
  assert.equal(noTarget.ok, false);
  const skill = tryPlayerAttack(state, 'sword', 'skill', 3, true);
  assert.equal(skill.ok, true);
  const before = state.stamina;
  tickCombat(state, 'sword', 1, true);
  assert.ok(state.stamina > before);
  const wiz = createCombatState('wizard');
  assert.equal(tryPlayerAttack(wiz, 'wizard', 'skill', 1, true).ok, true);
  assert.ok(wiz.mana < wiz.maxMana);
  wiz.mana = 0;
  const dry = tryPlayerAttack(wiz, 'wizard', 'attack', 10, true);
  assert.equal(dry.ok, false);
  assert.match(dry.reason, /mana/i);
});

test('guard, dodge and invulnerability reduce or block enemy hits', () => {
  const state = createCombatState('brawler');
  assert.equal(enemyHitPlayer(state, 20), 20);
  assert.equal(tryPlayerAttack(state, 'brawler', 'guard', 1, false).ok, true);
  assert.equal(enemyHitPlayer(state, 20), 6);
  for (let i = 0; i < 20; i++) tickCombat(state, 'brawler', 0.1, false);
  assert.equal(state.guarding, false);
  assert.equal(tryPlayerAttack(state, 'brawler', 'dodge', 5, false).ok, true);
  assert.equal(enemyHitPlayer(state, 20), 0);
  assert.equal(tryPlayerAttack(state, 'brawler', 'dodge', 5.2, false).ok, false);
});

test('damage formula is balanced and bounded', () => {
  assert.ok(computeDamage(20, 0) > computeDamage(20, 30));
  assert.ok(computeDamage(20, 999) >= 1, 'defense never gives immunity');
  assert.ok(computeDamage(20, 10, 1.5) > computeDamage(20, 10, 1));
  const state = createCombatState('ninja');
  tryPlayerAttack(state, 'ninja', 'attack', 1, true);
  const dmg = playerAttackDamage(state, 'ninja', 'attack', 10, 1, 1);
  assert.ok(dmg >= 1 && dmg <= 40);
});

test('projectiles follow speed and gravity, then hit by radius', () => {
  const p = createProjectile({ x: 0, y: 1.2, z: 0 }, { x: 10, z: 0 }, { speed: 20, gravity: -5, radius: 0.4 });
  for (let i = 0; i < 10; i++) stepProjectile(p, 0.05);
  assert.ok(p.x > 5);
  assert.ok(p.vy < 0, 'gravity pulls the projectile down');
  const target = { x: p.x, y: p.y, z: p.z, radius: 0.6 };
  assert.equal(projectileHits(p, target), true);
  assert.equal(projectileHits(p, { x: 999, y: 0, z: 0, radius: 0.5 }), false);
  const arrow = createProjectile({ x: 0, y: 0, z: 0 }, { x: 10, z: 0 }, { speed: 100, gravity: 0, radius: 0.3 });
  for (let i = 0; i < 12; i++) stepProjectile(arrow, 0.1);
  assert.equal(arrow.life <= 0 || arrow.x > 10, true);
});

test('defeat is safe: no lost items, partial bars and a short shield', () => {
  const state = createCombatState('wizard');
  state.mana = 0; state.stamina = 0; state.guarding = true; state.combo = 3;
  const res = resolveDefeat(state, 'wizard', 0);
  assert.equal(res.hp, 40);
  assert.equal(res.retreat, true);
  assert.equal(state.guarding, false);
  assert.equal(state.combo, 0);
  assert.ok(state.mana > 0 && state.stamina > 0);
  assert.ok(state.invulnerable > 0);
  assert.equal(shouldRetreat(15, 2), true);
  assert.equal(shouldRetreat(15, 1), false);
});
