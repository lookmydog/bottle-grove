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

test('a full bottle keeps one Moonshadow cat even when several tree-and-lamp pairs qualify', () => {
  const special = [
    tile('ancient_tree', 0, 0), tile('lantern', 1, 0),
    tile('ancient_tree', 3, 3), tile('lantern', 4, 3), tile('spring', 3, 4),
    tile('ancient_tree', 6, 6), tile('lantern', 6, 7), tile('spring', 7, 6)
  ];
  const tiles = Array.from({ length: 64 }, (_, i) => {
    const x = i % 8, y = i >> 3;
    return special.find(p => p.x === x && p.y === y) ?? tile('sanctuary', x, y);
  });
  const result = detectHabitats(tiles, 'rain_night', 8);
  assert.equal(result.filter(scene => scene.kind === 'frog').length, 2);
  const cats = result.filter(scene => scene.kind === 'moonshadow_cat');
  assert.equal(cats.length, 1);
  assert.deepEqual(cats[0].tree, { x: 3, y: 3 });
  assert.equal(cats[0].walk, undefined);
  assert.deepEqual(detectHabitats([...tiles].reverse(), 'rain_night', 8)
    .filter(scene => scene.kind === 'moonshadow_cat'), cats);
});

test('a real walk wins over the other tree-and-lamp peek spots and preserves its water stop', () => {
  const tiles = [
    tile('ancient_tree', 0, 0), tile('lantern', 1, 0), tile('sanctuary', 0, 1),
    tile('ancient_tree', 5, 5), tile('lantern', 7, 5), tile('spring', 6, 6),
    tile('ancient_tree', 1, 6), tile('lantern', 0, 6)
  ];
  const cats = detectHabitats(tiles, 'rain_night', 8).filter(scene => scene.kind === 'moonshadow_cat');
  assert.equal(cats.length, 1);
  assert.deepEqual(cats[0].tree, { x: 5, y: 5 });
  assert.deepEqual(cats[0].walk?.spring, { x: 6, y: 6 });
});
