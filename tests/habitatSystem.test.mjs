import assert from 'node:assert/strict';
import test from 'node:test';
import { detectHabitats } from '../src/engine/habitatSystem.ts';

const tile = (facilityId, x, y, level = 1) => ({ facilityId, x, y, level });
const kinds = (tiles, ambience = 'rain_night') =>
  detectHabitats(tiles, ambience, 8).map(({ kind }) => kind);

test('moving the same tree changes the original adjacent visitors when there is no walk', () => {
  const spring = tile('spring', 3, 3);
  const lantern = tile('lantern', 6, 3);
  const openTiles = new Set(['3,3', '4,3', '5,3', '6,3']);
  const fill = Array.from({ length: 64 }, (_, i) => tile('sanctuary', i % 8, Math.floor(i / 8)))
    .filter(({ x, y }) => !openTiles.has(`${x},${y}`));
  const original = [...fill, spring, lantern, tile('sanctuary', 5, 3), tile('ancient_tree', 4, 3)];
  const moved = [...fill, spring, lantern, tile('sanctuary', 4, 3), tile('ancient_tree', 5, 3)];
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
  const forward = detectHabitats([tree, north, west], 'rain_night', 8);
  assert.equal(forward.length, 1);
  assert.deepEqual(forward[0].feature, { x: 4, y: 2 });
  assert.deepEqual(forward, detectHabitats([west, tree, north], 'rain_night', 8));
});

test('facility level changes do not restart an unchanged habitat', () => {
  const tree = tile('ancient_tree', 4, 3);
  assert.deepEqual(
    detectHabitats([tree, tile('spring', 3, 3, 1)], 'rain_night', 8),
    detectHabitats([tree, tile('spring', 3, 3, 3)], 'rain_night', 8)
  );
});
