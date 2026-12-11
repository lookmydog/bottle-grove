import assert from 'node:assert/strict';
import test from 'node:test';
import { planSkyVisitor } from '../src/engine/skyVisitors.ts';

const tile = (facilityId, x, y) => ({ facilityId, x, y, level: 1 });
const at = (x, y) => ({ x, y });

test('dusk bird prefers an empty clearing next to a lamp; the lamp is optional', () => {
  const tree = tile('ancient_tree', 2, 3);
  const lamp = tile('lantern', 4, 3);
  const without = planSkyVisitor([tree], 'dusk', 8);
  assert.deepEqual(without.clearing, at(2, 2));
  assert.equal(without.lamp, undefined);
  const withLamp = planSkyVisitor([tree, lamp], 'dusk', 8);
  assert.deepEqual(withLamp.clearing, at(3, 3));
  assert.deepEqual(withLamp.lamp, at(4, 3));
  assert.equal(planSkyVisitor([tree, lamp], 'day', 8), null);
});

test('dusk bird cannot land on an occupied tile or outside the bottle', () => {
  const tree = tile('ancient_tree', 0, 0);
  assert.equal(planSkyVisitor([tree, tile('spring', 1, 0), tile('lantern', 0, 1)], 'dusk', 8), null);
});

test('aurora ray connects two springs through only empty grid cells, rerouting around obstacles', () => {
  const first = tile('spring', 2, 3);
  const second = tile('spring', 4, 3);
  const direct = planSkyVisitor([first, second], 'aurora_night', 8);
  assert.deepEqual(direct.path, [at(2, 3), at(3, 3), at(4, 3)]);
  assert.deepEqual(direct, planSkyVisitor([second, first], 'aurora_night', 8));
  const detour = planSkyVisitor([first, second, tile('ancient_tree', 3, 3)], 'aurora_night', 8);
  assert.deepEqual(detour.path, [at(2, 3), at(2, 2), at(3, 2), at(4, 2), at(4, 3)]);
  assert.equal(planSkyVisitor([first], 'aurora_night', 8), null);
  assert.equal(planSkyVisitor([first, second], 'night', 8), null);
});

test('aurora ray uses the shortest reachable pair and refuses disconnected water', () => {
  const a = tile('spring', 0, 0);
  const b = tile('spring', 3, 3);
  const c = tile('spring', 5, 3);
  assert.deepEqual(planSkyVisitor([a, b, c], 'aurora_night', 8).path, [at(3, 3), at(4, 3), at(5, 3)]);
  assert.equal(planSkyVisitor([a, b, tile('lantern', 0, 1), tile('lantern', 1, 0)], 'aurora_night', 8), null);
});
