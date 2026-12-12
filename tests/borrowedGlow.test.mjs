import assert from 'node:assert/strict';
import test from 'node:test';
import { planBorrowedGlow } from '../src/engine/borrowedGlow.ts';
import { BorrowedGlowLayer } from '../src/render/borrowedGlowLayer.ts';

const tile = (facilityId, x, y, level = 1) => ({ facilityId, x, y, level });
const fixture = (lamps = [tile('lantern', 2, 3)], springs = [tile('spring', 3, 3)]) => ({
  ambience: 'misty_dawn',
  tiles: springs,
  bottlePair: { active: 'second', parked: { ambience: 'dusk', tiles: lamps } }
});

test('borrowed light requires a dusk lamp in the original and a misty dawn spring in the second', () => {
  const base = fixture();
  assert.ok(planBorrowedGlow(base, 8));
  assert.equal(planBorrowedGlow({ ...base, bottlePair: undefined }, 8), undefined);
  assert.equal(planBorrowedGlow({ ...base, ambience: 'day' }, 8), undefined);
  assert.equal(planBorrowedGlow({ ...base, bottlePair: { ...base.bottlePair, active: 'original' } }, 8), undefined);
  assert.equal(planBorrowedGlow({
    ...base, bottlePair: { ...base.bottlePair, parked: { ...base.bottlePair.parked, ambience: 'night' } }
  }, 8), undefined);
  assert.equal(planBorrowedGlow(fixture([], base.tiles), 8), undefined);
  assert.equal(planBorrowedGlow(fixture([tile('lantern', 8, 4)], base.tiles), 8), undefined);
  assert.equal(planBorrowedGlow(fixture(base.bottlePair.parked.tiles, []), 8), undefined);
});

test('original lantern placement shifts the reflected image even with only one spring', () => {
  const spring = [tile('spring', 3, 3)];
  const west = planBorrowedGlow(fixture([tile('lantern', 1, 3)], spring), 8);
  const east = planBorrowedGlow(fixture([tile('lantern', 5, 3)], spring), 8);
  assert.ok(west.reflectionX < 0 && east.reflectionX > 0);
  assert.ok(west.reflectionY < 0 && east.reflectionY > 0);
  assert.notEqual(west.id, east.id);
  assert.deepEqual(west.spring, east.spring);
});

test('the nearest projected spring changes when a lamp moves and ties are stable under a reorder', () => {
  const pools = [tile('spring', 1, 2), tile('spring', 6, 2, 3)];
  const lamps = [tile('lantern', 1, 3), tile('lantern', 6, 3)];
  const active = planBorrowedGlow(fixture(lamps, pools), 8);
  assert.deepEqual(active, planBorrowedGlow(fixture([...lamps].reverse(), [...pools].reverse()), 8));
  assert.equal(active.spring.x, 1);
  const move = planBorrowedGlow(fixture([tile('lantern', 6, 3)], pools), 8);
  assert.deepEqual(move.spring, { x: 6, y: 2, level: 3 });
});

test('a filled grid can reflect a lantern without using a vacant tile', () => {
  const filled = Array.from({ length: 64 }, (_, i) => tile(i === 4 ? 'spring' : 'ancient_tree', i % 8, Math.floor(i / 8), 3));
  const scene = planBorrowedGlow(fixture([tile('lantern', 4, 0)], filled), 8);
  assert.equal(scene.reflectionX, 0);
  assert.equal(scene.reflectionY, 0);
  assert.equal(scene.spring.level, 3);
});

test('the reflected light rises on the spring surface, survives an unchanged refresh, and clears when ineligible', () => {
  const layer = new BorrowedGlowLayer();
  const position = (x, y) => ({ x: (x - y) * 32, y: (x + y) * 16 });
  const plan = planBorrowedGlow(fixture(), 8);
  layer.setScene(plan, position);
  assert.equal(layer.visible, true);
  assert.equal(layer.revealed, false);
  assert.equal(layer.position.y, 3 * 2 * 16 - 13 + 7.2);
  for (let i = 0; i < 30; i++) layer.update(50);
  assert.equal(layer.revealed, true);
  layer.setScene({ ...plan }, position);
  assert.equal(layer.revealed, true);
  const changed = planBorrowedGlow(fixture([tile('lantern', 6, 3)]), 8);
  layer.setScene(changed, position);
  assert.equal(layer.revealed, false);
  for (let i = 0; i < 30; i++) layer.update(50);
  assert.equal(layer.revealed, true);
  layer.setScene(undefined, position);
  assert.equal(layer.visible, false);
  assert.equal(layer.revealed, false);
  layer.destroy({ children: true });
});
