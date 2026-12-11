import assert from 'node:assert/strict';
import test from 'node:test';
import { planMoonshadowWalk } from '../src/engine/moonshadowWalk.ts';
import { detectHabitats } from '../src/engine/habitatSystem.ts';

const tile = (facilityId, x, y, level = 1) => ({ facilityId, x, y, level });
const tree = tile('ancient_tree', 2, 3);
const spring = tile('spring', 3, 2);
const at = (x, y) => ({ x, y });

test('moving only the lamp changes the route and adds a spring stop', () => {
  const water = spring;
  const near = planMoonshadowWalk([tree, water, tile('lantern', 2, 5)], 8);
  const across = planMoonshadowWalk([tree, water, tile('lantern', 4, 2)], 8);
  assert.deepEqual(near.path, [at(2, 4)]);
  assert.equal(near.springStop, -1);
  assert.deepEqual(across.path, [at(3, 3), at(4, 3)]);
  assert.deepEqual(across.spring, at(3, 2));
  assert.equal(across.springStop, 0);
});

test('a close lamp has no spring action when water is not on the route', () => {
  const layout = [tree, spring, tile('lantern', 2, 5)];
  const plan = planMoonshadowWalk(layout, 8);
  assert.deepEqual(plan.path, [at(2, 4)]);
  assert.equal(plan.springStop, -1);
  assert.equal(plan.spring, undefined);
});

test('blocked dry tiles force a detour; the walk uses only empty edge-adjacent tiles', () => {
  const lamp = tile('lantern', 5, 3);
  const layout = [tree, spring, lamp, tile('sanctuary', 3, 3), tile('sanctuary', 4, 3)];
  const plan = planMoonshadowWalk(layout, 8);
  const path = [plan.tree, ...plan.path, plan.lantern];
  assert.ok(plan.path.length >= 4);
  for (const [i, p] of path.entries()) {
    if (i > 0) assert.equal(Math.abs(p.x - path[i - 1].x) + Math.abs(p.y - path[i - 1].y), 1);
    if (i > 0 && i < path.length - 1) assert.ok(!layout.some(t => p.x === t.x && p.y === t.y));
  }
});

test('the original peek remains on a full grid with adjacent tree and lamp', () => {
  const full = Array.from({ length: 64 }, (_, i) => tile('sanctuary', i % 8, Math.floor(i / 8)));
  full[0] = tile('ancient_tree', 0, 0, 3);
  full[1] = tile('lantern', 1, 0, 3);
  assert.equal(planMoonshadowWalk(full, 8), null);
  const [scene] = detectHabitats(full, 'rain_night', 8);
  assert.equal(scene.kind, 'moonshadow_cat');
  assert.equal(scene.walk, undefined);
  assert.deepEqual(detectHabitats(full, 'day', 8), []);
});

test('ties and upgrades do not restart the walk, and only one route is animated', () => {
  const layout = [tree, spring, tile('lantern', 4, 3), tile('lantern', 2, 5), tile('ancient_tree', 7, 7)];
  const before = detectHabitats(layout, 'rain_night', 8);
  assert.equal(before.filter(scene => scene.walk).length, 1);
  assert.deepEqual(detectHabitats(layout.reverse().map(t => ({ ...t, level: 3 })), 'rain_night', 8), before);
});

test('does not leave the bottle or use a diagonal shortcut', () => {
  const layout = [tile('ancient_tree', 0, 0), tile('lantern', 2, 0), tile('sanctuary', 1, 0), tile('sanctuary', 0, 1)];
  assert.equal(planMoonshadowWalk(layout, 3), null);
});
