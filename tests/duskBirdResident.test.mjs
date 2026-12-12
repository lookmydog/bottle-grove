import assert from 'node:assert/strict';
import test from 'node:test';
import { birdRoutineText, cleanDuskBird, duskBirdBranch, planResidentBird } from '../src/engine/duskBirdResident.ts';

const t = (facilityId, x, y) => ({ facilityId, x, y, level: 1 });
const bird = { bottle: 'original', home: { x: 3, y: 3 } };
const tree = t('ancient_tree', 3, 3);
const spring = t('spring', 4, 2);
const lamp = t('lantern', 2, 4);
const steps = (layout, mode) => planResidentBird(bird, 'original', layout, mode, 8).stops;
const names = stops => stops.map(s => s.activity);

test('one established resident uses only its own bottle and serializes safely', () => {
  assert.deepEqual(cleanDuskBird(JSON.parse(JSON.stringify(bird)), 8, false), bird);
  assert.equal(cleanDuskBird({ ...bird, bottle: 'second' }, 8, false), undefined);
  assert.equal(cleanDuskBird({ ...bird, home: { x: 8, y: 1 } }, 8, true), undefined);
  assert.equal(cleanDuskBird(undefined, 8, true), undefined);
  assert.equal(planResidentBird(bird, 'second', [tree, lamp, spring], 'dusk', 8), undefined);
});

test('daily behavior follows nearby features, with a stable route and distinct weather behavior', () => {
  const tiles = [tree, lamp, spring];
  assert.deepEqual(names(steps(tiles, 'day')), ['bathe', 'preen']);
  assert.deepEqual(names(steps(tiles, 'dusk')), ['deliver', 'bathe', 'preen']);
  assert.deepEqual(steps(tiles.reverse(), 'dusk')[0].at, { x: lamp.x, y: lamp.y });
  assert.deepEqual(names(steps(tiles, 'rain_night')), ['shelter']);
  assert.deepEqual(names(steps(tiles, 'aurora_night')), ['roost']);
  assert.deepEqual(names(steps([tree, t('spring', 7, 7)], 'day')), ['preen']);
});

test('moving the lamp redirects the same bird; removing the last tree does not evict it', () => {
  const moved = t('lantern', 4, 4);
  const changed = steps([tree, moved, spring], 'dusk');
  assert.deepEqual(changed[0].at, { x: 4, y: 4 });
  assert.notDeepEqual(changed, steps([tree, lamp, spring], 'dusk'));
  const rim = planResidentBird(bird, 'original', [], 'night', 8);
  assert.equal(rim.rim, true);
  assert.match(birdRoutineText(rim), /瓶沿/);
  assert.deepEqual(duskBirdBranch(Array.from({ length: 64 }, (_, i) => t('ancient_tree', i % 8, i >> 3)), 8), {x: 3, y: 3});
});
