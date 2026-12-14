import assert from 'node:assert/strict';
import test from 'node:test';
import { BIRD_INVITATIONS, birdInviteFacilities, buyBirdInvitation, planBirdInvitation } from '../src/engine/birdInvitations.ts';
import { planResidentBird } from '../src/engine/duskBirdResident.ts';

const bird = { bottle: 'original', home: { x: 0, y: 0 } };
const tree = { x: 0, y: 0, facilityId: 'ancient_tree', level: 3 };
const lamp = { x: 7, y: 7, facilityId: 'lantern', level: 3 };
const spring = { x: 2, y: 4, facilityId: 'spring', level: 3 };
const full = Array.from({ length: 64 }, (_, i) => ({ x: i % 8, y: Math.floor(i / 8), facilityId: 'sanctuary', level: 3 }));
full[0] = tree;
full[63] = lamp;
full[34] = spring;
const lampChoice = { activity: 'deliver', tree, destination: lamp };
const bathChoice = { activity: 'bathe', tree, destination: spring };

test('free preview chooses the exact endpoints even in a 64-tile bottle', () => {
  assert.deepEqual(birdInviteFacilities(full, 'deliver'), { trees: [{ x: 0, y: 0 }], destinations: [{ x: 7, y: 7 }] });
  const plan = planBirdInvitation(bird, 'original', full, lampChoice);
  assert.equal(plan.invitation, true);
  assert.deepEqual(plan.home, { x: 0, y: 0 });
  assert.deepEqual(plan.stops[0].at, { x: 7, y: 7 });
  assert.equal(plan.stops[1].activity, 'preen');
  assert.equal(planResidentBird(bird, 'original', full, 'dusk', 8).stops[0].activity, 'preen');
});

test('both actions have fixed repeatable costs, with no change to tiles or natural routine', () => {
  const before = JSON.stringify(full);
  const one = buyBirdInvitation(bird, 'original', full, 15000, lampChoice);
  const two = buyBirdInvitation(bird, 'original', full, one.balance, lampChoice);
  assert.equal(two.balance, 15000 - 2 * BIRD_INVITATIONS.deliver.cost);
  const bath = buyBirdInvitation(bird, 'original', full, BIRD_INVITATIONS.bathe.cost, bathChoice);
  assert.equal(bath.balance, 0);
  assert.equal(bath.routine.stops[0].activity, 'bathe');
  assert.equal(JSON.stringify(full), before);
});

test('wrong bottle, absent bird, insufficient BE or moved endpoints decline before payment', () => {
  assert.equal(buyBirdInvitation(bird, 'second', full, 10000, lampChoice), undefined);
  assert.equal(buyBirdInvitation(undefined, 'original', full, 10000, lampChoice), undefined);
  assert.equal(buyBirdInvitation(bird, 'original', full, 0, lampChoice), undefined);
  assert.equal(buyBirdInvitation(bird, 'original', full.filter(t => t !== lamp), 10000, lampChoice), undefined);
  assert.equal(buyBirdInvitation(bird, 'original', full, 10000, { ...bathChoice, destination: lamp }), undefined);
});
