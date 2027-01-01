import test from 'node:test';
import assert from 'node:assert/strict';
import { combatMedium, encounterOwner, compatibleMedium, recoveryEligible, contactInRange } from '../src/combat-coordination.ts';

test('one encounter owns the camera, companion and actions at a time', () => {
  assert.equal(encounterOwner(true,true),'classic');
  assert.equal(encounterOwner(false,true),'field');
  assert.equal(encounterOwner(false,false),null);
});
test('transport, interiors, modals and airborne players cannot initiate field encounters', () => {
  for (const mode of ['boat','ride','mount','room']) assert.equal(combatMedium(false,mode,false),null);
  assert.equal(combatMedium(true,'land',false),null);
  assert.equal(combatMedium(false,'land',true),null);
  assert.equal(combatMedium(false,'land',false),'land');
  assert.equal(combatMedium(false,'swim',false),'water');
  assert.equal(combatMedium(false,'dive',false),'water');
  assert.equal(compatibleMedium('land',true),false);
  assert.equal(compatibleMedium('water',true),true);
  assert.equal(compatibleMedium(null,false),false);
});
test('defeat checkpoints require actual protected dry ground, never wilderness or water', () => {
  assert.equal(recoveryEligible('land',true,true,true),true);
  assert.equal(recoveryEligible('land',false,true,true),false);
  assert.equal(recoveryEligible('water',true,true,true),false);
  assert.equal(recoveryEligible('land',true,false,true),false);
  assert.equal(recoveryEligible('land',true,true,false),false);
});
test('wind-up contact must still be in range, unobstructed and eligible', () => {
  assert.equal(contactInRange(2.4,2.6,true,true),true);
  assert.equal(contactInRange(4,2.6,true,true),false);
  assert.equal(contactInRange(1,2.6,false,true),false);
  assert.equal(contactInRange(1,2.6,true,false),false);
});
