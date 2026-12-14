import test from 'node:test';
import assert from 'node:assert/strict';
import { frogShelterPose, FROG_SHELTER_ARRIVAL_MS } from '../src/render/frogShelterMotion.ts';

const spring = { x: 0, y: 0 };
const eave = { x: 32, y: 16 };

test('the shelter frog pauses at the spring, then visibly hops twice', () => {
  assert.deepEqual(frogShelterPose(spring, eave, 400), { ...spring, scaleX: 1, scaleY: 1, arrived: false });
  const first = frogShelterPose(spring, eave, 670);
  const rest = frogShelterPose(spring, eave, 950);
  const second = frogShelterPose(spring, eave, 1285);
  for (const p of [first, second]) assert.ok(p.y < eave.y * p.x / eave.x - 10);
  assert.equal(rest.y, eave.y * .48);
  assert.ok(first.x < rest.x && rest.x < second.x && second.x < eave.x);
});

test('the frog lands at the cottage, not beyond it, for either direction', () => {
  for (const [from, to] of [[spring, eave], [eave, spring]]) {
    const before = frogShelterPose(from, to, FROG_SHELTER_ARRIVAL_MS - 1);
    const at = frogShelterPose(from, to, FROG_SHELTER_ARRIVAL_MS);
    assert.equal(before.arrived, false);
    assert.equal(at.arrived, true);
    assert.ok(Math.abs(at.x - to.x) < 1e-9 && Math.abs(at.y - to.y) < 1e-9);
    assert.ok(at.scaleY < 1);
    assert.deepEqual(frogShelterPose(from, to, 5000), { ...to, scaleX: 1, scaleY: 1, arrived: true });
  }
});
