import assert from 'node:assert/strict';
import test from 'node:test';
import { planMoonshadowWalk } from '../src/engine/moonshadowWalk.ts';
import {
  normalizeMoonshadowKeepsakes, planMoonshadowKeepsake, sameMoonshadowKeepsake, visibleMoonshadowKeepsake
} from '../src/engine/moonshadowKeepsake.ts';

const tile = (facilityId, x, y) => ({ facilityId, x, y, level: 1 });
const tree = tile('ancient_tree', 2, 3);
const spring = tile('spring', 3, 2);
const lodge = tile('bp_hollow_oak_lodge', 4, 5);
const makeLayout = (lamp) => [tree, spring, lodge, lamp];

test('a single lamp move changes the gift by changing the route, with the same spring and lodge', () => {
  const dry = planMoonshadowWalk(makeLayout(tile('lantern', 2, 5)), 8);
  const wet = planMoonshadowWalk(makeLayout(tile('lantern', 4, 2)), 8);
  assert.deepEqual(planMoonshadowKeepsake(dry), { kind: 'leaf', lodge: { x: 4, y: 5 } });
  assert.deepEqual(planMoonshadowKeepsake(wet), { kind: 'stone', lodge: { x: 4, y: 5 } });
  assert.equal(sameMoonshadowKeepsake(planMoonshadowKeepsake(dry), planMoonshadowKeepsake(wet)), false);
});

test('without a real walk to a lodge neither format leaves a gift', () => {
  assert.equal(planMoonshadowKeepsake(planMoonshadowWalk([tree, spring, tile('lantern', 4, 2)], 8)), undefined);
  assert.equal(planMoonshadowKeepsake(null), undefined);
});

test('daylight reveals a gift only if the correct lodge is still present', () => {
  const layout = makeLayout(tile('lantern', 4, 2));
  const gift = planMoonshadowKeepsake(planMoonshadowWalk(layout, 8));
  assert.equal(visibleMoonshadowKeepsake(gift, layout, 'rain_night'), undefined);
  assert.equal(visibleMoonshadowKeepsake(gift, layout, 'misty_dawn'), undefined);
  assert.equal(visibleMoonshadowKeepsake(gift, layout, 'day'), gift);
  assert.equal(visibleMoonshadowKeepsake(gift, [tile('bp_hollow_oak_lodge', 4, 4)], 'day'), undefined);
  assert.equal(visibleMoonshadowKeepsake(gift, [tile('sanctuary', 4, 5)], 'day'), undefined);
  assert.equal(sameMoonshadowKeepsake(gift, { kind: gift.kind, lodge: { ...gift.lodge } }), true);
});

test('legacy and malformed saves normalize without exposing gifts in another bottle', () => {
  const original = { kind: 'leaf', lodge: { x: 0, y: 7, level: 3 } };
  const second = { kind: 'stone', lodge: { x: 4, y: 5 } };
  const both = { original, second, copied: second };
  assert.deepEqual(normalizeMoonshadowKeepsakes(both, 8), {
    original: { kind: 'leaf', lodge: { x: 0, y: 7 } }, second
  });
  assert.deepEqual(normalizeMoonshadowKeepsakes(both, 8, false), {
    original: { kind: 'leaf', lodge: { x: 0, y: 7 } }
  });
  assert.equal(normalizeMoonshadowKeepsakes(undefined, 8), undefined);
  assert.equal(normalizeMoonshadowKeepsakes([], 8), undefined);
  for (const x of [-1, 2.5, Infinity, NaN, '4', 8]) {
    assert.equal(normalizeMoonshadowKeepsakes({ original: { ...original, lodge: { x, y: 4 } } }, 8), undefined);
  }
  assert.equal(normalizeMoonshadowKeepsakes({ second: { ...second, kind: 'frog' } }, 8), undefined);
});
