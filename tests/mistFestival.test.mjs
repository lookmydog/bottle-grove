import assert from 'node:assert/strict';
import test from 'node:test';
import { MIST_FESTIVAL_COST, cleanMistFestival, applyFestivalAction, planMistFestival } from '../src/engine/mistFestival.ts';

const t = (facilityId, x, y) => ({ facilityId, x, y, level: 1 });
const a = { x: 3, y: 2 };
const b = { x: 4, y: 4 };
const layout = [t('spring', 2, 2), t('lantern', 3, 2), t('ancient_tree', 5, 4), t('lantern', 4, 4)];

test('the chosen start changes what lights up, and order follows the lamps in the bottle', () => {
  const water = planMistFestival(layout, 8, a);
  const tree = planMistFestival(layout, 8, b);
  assert.equal(water.opening, 'water');
  assert.deepEqual(water.focus, { x: 2, y: 2 });
  assert.deepEqual(water.lamps, [a, b]);
  assert.equal(tree.opening, 'tree');
  assert.deepEqual(tree.focus, { x: 5, y: 4 });
  assert.deepEqual(tree.lamps, [b, a]);
  assert.notEqual(water.key, tree.key);
  assert.deepEqual(planMistFestival([...layout].reverse(), 8, b), tree);
});

test('empty bottle is previewable and a removed lamp falls back to an existing lamp', () => {
  assert.deepEqual(planMistFestival([], 8, a), { key: 'light:3.5:3.5', opening: 'light', focus: { x: 3.5, y: 3.5 }, lamps: [] });
  assert.deepEqual(planMistFestival(layout.filter(tile => tile.x !== 3), 8, a).anchor, b);
  assert.equal(applyFestivalAction(undefined, MIST_FESTIVAL_COST, 'original', layout, { type: 'buy', anchor: { x: 2, y: 2 } }), null);
});

test('a purchase charges once and other bottle settings apply free without disturbing the first', () => {
  const buy = { type: 'buy', anchor: a };
  const cost = MIST_FESTIVAL_COST;
  assert.equal(applyFestivalAction(undefined, cost - 1, 'original', layout, buy), null);
  const paid = applyFestivalAction(undefined, cost + 70, 'original', layout, buy);
  assert.equal(paid.balance, 70);
  assert.equal(applyFestivalAction(paid.festival, cost * 2, 'second', layout, buy), null);
  const other = applyFestivalAction(paid.festival, paid.balance, 'second', layout, { type: 'apply', anchor: b });
  assert.deepEqual(other.festival.bottles, {
    original: { enabled: true, anchor: a }, second: { enabled: true, anchor: b }
  });
  assert.equal(other.balance, 70);
  const hidden = applyFestivalAction(other.festival, other.balance, 'second', layout, { type: 'disable' });
  assert.deepEqual(hidden.festival.bottles.second, { enabled: false, anchor: b });
  assert.deepEqual(hidden.festival.bottles.original, other.festival.bottles.original);
  assert.equal(hidden.balance, 70);
});

test('old and malformed saves normalize without granting a purchase or inventing a bottle', () => {
  assert.equal(cleanMistFestival(undefined, 8, true), undefined);
  assert.equal(cleanMistFestival({ owned: 1 }, 8, true), undefined);
  assert.deepEqual(cleanMistFestival({ owned: true, bottles: {
    original: { enabled: true, anchor: { x: 8, y: 1 } },
    second: { enabled: true, anchor: a }
  } }, 8, false), { owned: true, bottles: { original: { enabled: true } } });
});
