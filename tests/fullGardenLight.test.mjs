import assert from 'node:assert/strict';
import test from 'node:test';
import { planFullGardenLight } from '../src/engine/fullGardenLight.ts';

const fill = (facilityId = 'ancient_tree', size = 8) =>
  Array.from({ length: size * size }, (_, i) => ({x: i % size, y: Math.floor(i / size), level: 1, facilityId}));
const plan = (tiles = fill(), size = 8) => planFullGardenLight('misty_dawn', 'day', tiles, size);
const set = (tiles, x, y, facilityId, level = 1) => { tiles[x + y * 8] = { x, y, level, facilityId }; };

test('lights only on immediate mist-to-day with a complete valid grid', () => {
  assert.ok(plan());
  assert.equal(planFullGardenLight('rain_night', 'day', fill(), 8), undefined);
  assert.equal(planFullGardenLight('misty_dawn', 'dusk', fill(), 8), undefined);
  assert.equal(plan(fill().slice(1)), undefined);
  const duplicate = fill();
  duplicate[63] = duplicate[62];
  assert.equal(plan(duplicate), undefined);
  const invalid = fill();
  invalid[10].facilityId = 'unknown';
  assert.equal(plan(invalid), undefined);
  const fraction = fill();
  fraction[10].x += 0.5;
  assert.equal(plan(fraction), undefined);
});

test('uses a deterministic, occupied orthogonal route from spring to lantern', () => {
  const tiles = fill();
  set(tiles, 2, 2, 'spring', 3);
  set(tiles, 5, 5, 'lantern', 2);
  set(tiles, 4, 4, 'sanctuary');
  const route = plan(tiles);
  assert.deepEqual(plan([...tiles].reverse()), route);
  assert.deepEqual(route.path[0], { x: 2, y: 2, level: 3, tone: 'water' });
  assert.deepEqual(route.path.at(-1), { x: 5, y: 5, level: 2, tone: 'warm' });
  assert.equal(route.path.length, 7);
  for (let i = 1; i < route.path.length; i++) {
    const a = route.path[i - 1], b = route.path[i];
    assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1);
  }
});

test('route/color and terminal fairy location respond to a changed layout', () => {
  const tiles = fill();
  set(tiles, 1, 1, 'spring');
  set(tiles, 6, 6, 'lantern');
  const old = plan(tiles);
  const node = old.path[2];
  set(tiles, node.x, node.y, 'spring', 2);
  const colorful = plan(tiles);
  assert.notEqual(colorful.id, old.id);
  assert.ok(colorful.path.some(tile => tile.tone === 'water' && tile.level === 2));
  set(tiles, 6, 6, 'ancient_tree');
  set(tiles, 5, 4, 'lantern', 3);
  const rearranged = plan(tiles);
  assert.notEqual(rearranged.id, colorful.id);
  assert.deepEqual(rearranged.path.at(-1), { x: 5, y: 4, level: 3, tone: 'warm' });
});

test('no particular facilities required, even on a full single-type garden', () => {
  const route = plan();
  assert.ok(route.path.length > 4);
  assert.ok(route.path.every(x => x.tone === 'leaf'));
  const small = plan(fill('lantern', 2), 2);
  assert.ok(small.path.length >= 2);
  assert.notDeepEqual(small.path[0], small.path.at(-1));
});
