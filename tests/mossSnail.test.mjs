import assert from 'node:assert/strict';
import test from 'node:test';
import { planMossSnail } from '../src/engine/mossSnail.ts';

const tile = (facilityId, x, y, level = 1) => ({ facilityId, x, y, level });
const mushroom = tile('bp_glowshroom_cluster', 2, 3);
const spring = tile('spring', 3, 3);

test('moss snail comes out only in misty dawn, beside a spring and an empty cell', () => {
  for (const mode of ['day', 'dusk', 'night', 'rain_night', 'aurora_night']) {
    assert.equal(planMossSnail([mushroom, spring], mode, 8), null);
  }
  assert.deepEqual(planMossSnail([mushroom, spring], 'misty_dawn', 8), {
    id: '2,3:2,2', mushroom: { x: 2, y: 3 }, clearing: { x: 2, y: 2 }
  });
  assert.equal(planMossSnail([mushroom, tile('spring', 3, 2)], 'misty_dawn', 8), null);
});

test('uses another opening if blocked and never steps on a facility or outside the bottle', () => {
  const border = [tile('bp_glowshroom_cluster', 0, 0), tile('spring', 1, 0)];
  assert.deepEqual(planMossSnail(border, 'misty_dawn', 8).clearing, { x: 0, y: 1 });
  assert.equal(planMossSnail([...border, tile('lantern', 0, 1)], 'misty_dawn', 8), null);
  const changed = planMossSnail([mushroom, spring, tile('ancient_tree', 2, 2)], 'misty_dawn', 8);
  assert.deepEqual(changed.clearing, { x: 2, y: 4 });
});

test('only the first eligible patch spawns a snail, stable across upgrades and tile order', () => {
  const layout = [mushroom, spring, tile('bp_glowshroom_cluster', 5, 1), tile('spring', 5, 2)];
  const plan = planMossSnail(layout, 'misty_dawn', 8);
  assert.deepEqual(plan.mushroom, { x: 5, y: 1 });
  assert.deepEqual(planMossSnail(layout.reverse().map(t => ({ ...t, level: 3 })), 'misty_dawn', 8), plan);
});
