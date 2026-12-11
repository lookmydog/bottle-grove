import assert from 'node:assert/strict';
import test from 'node:test';
import { detectHabitats } from '../src/engine/habitatSystem.ts';

const tile = (facilityId, x, y, level = 1) => ({ facilityId, x, y, level });
const kinds = (tiles, ambience = 'rain_night') =>
  detectHabitats(tiles, ambience).map(({ kind }) => kind);

test('moving the same tree changes the visitor and reverting restores it', () => {
  const spring = tile('spring', 3, 3);
  const lantern = tile('lantern', 6, 3);
  const original = [spring, lantern, tile('ancient_tree', 4, 3)];
  const moved = [spring, lantern, tile('ancient_tree', 5, 3)];
  assert.deepEqual(kinds(original), ['frog']);
  assert.deepEqual(kinds(moved), ['moonshadow_cat']);
  assert.deepEqual(kinds(original), ['frog']);
});

test('one tree can host both kinds of habitat', () => {
  assert.deepEqual(kinds([
    tile('spring', 3, 3),
    tile('ancient_tree', 4, 3),
    tile('lantern', 5, 3)
  ]), ['frog', 'moonshadow_cat']);
});

test('a diagonal or a different ambience does not spawn a habitat', () => {
  const tree = tile('ancient_tree', 4, 3);
  assert.deepEqual(kinds([tree, tile('spring', 3, 2)]), []);
  for (const mode of ['day', 'dusk', 'night', 'misty_dawn', 'aurora_night']) {
    assert.deepEqual(kinds([tree, tile('spring', 3, 3)], mode), []);
  }
});

test('same-kind neighbors are deduplicated with deterministic placement', () => {
  const tree = tile('ancient_tree', 4, 3);
  const north = tile('spring', 4, 2);
  const west = tile('spring', 3, 3);
  const forward = detectHabitats([tree, north, west], 'rain_night');
  assert.equal(forward.length, 1);
  assert.deepEqual(forward[0].feature, { x: 4, y: 2 });
  assert.deepEqual(forward, detectHabitats([west, tree, north], 'rain_night'));
});

test('facility level changes do not restart an unchanged habitat', () => {
  const tree = tile('ancient_tree', 4, 3);
  assert.deepEqual(
    detectHabitats([tree, tile('spring', 3, 3, 1)], 'rain_night'),
    detectHabitats([tree, tile('spring', 3, 3, 3)], 'rain_night')
  );
});
