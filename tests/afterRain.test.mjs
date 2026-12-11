import assert from 'node:assert/strict';
import test from 'node:test';
import { eligiblePuddles, planAfterRain } from '../src/engine/afterRain.ts';

const at = (facilityId, x, y) => ({ facilityId, x, y, level: 1 });
const create = (tiles) => planAfterRain('rain_night', 'day', tiles, 8);
const spring = at('spring', 3, 3);
const tree = at('ancient_tree', 5, 3);
const lantern = at('lantern', 4, 2);

test('only changing directly from rain night to day produces puddles', () => {
  const tiles = [spring, tree, lantern];
  for (const [previous, next] of [['day','day'],['rain_night','dusk'],['night','day'],['day','rain_night']]) {
    assert.deepEqual(planAfterRain(previous, next, tiles, 8), []);
  }
  assert.equal(create(tiles).length, 1);
});

test('an empty orthogonally shared tile reflects the tree without a deer by default', () => {
  assert.deepEqual(create([spring, tree]), [{ x: 4, y: 3, lanternLit: false, deer: false }]);
  assert.deepEqual(create([spring, tree, at('sanctuary', 4, 3)]), []);
  assert.deepEqual(create([spring, at('ancient_tree', 5, 4)]), []);
});

test('an adjacent lantern reveals the deer, a diagonal lantern does not', () => {
  assert.deepEqual(create([spring, tree, lantern]), [{ x: 4, y: 3, lanternLit: true, deer: true }]);
  assert.equal(create([spring, tree, at('lantern', 5, 2)])[0].deer, false);
});

test('busy layouts show at most four puddles and only one deer, with stable priority', () => {
  const tiles = [0, 2, 4, 6].flatMap((y) => [
    at('spring', 0, y), at('ancient_tree', 2, y),
    at('spring', 4, y), at('ancient_tree', 6, y)
  ]);
  tiles.push(at('lantern', 5, 7), at('lantern', 1, 7));
  const eligible = eligiblePuddles(tiles, 8);
  assert.ok(eligible.length > 4);
  const scenes = create(tiles);
  assert.equal(scenes.length, 4);
  assert.equal(scenes.filter((scene) => scene.deer).length, 1);
  assert.equal(scenes[0].deer, true);
  assert.deepEqual(create([...tiles].reverse()), scenes);
});
