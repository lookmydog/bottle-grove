import assert from 'node:assert/strict';
import test from 'node:test';
import { activeBottleId, buySecondBottle, SECOND_BOTTLE_PRICE, switchBottle } from '../src/engine/bottleSystem.ts';

function legacySave(balance = SECOND_BOTTLE_PRICE) {
  return {
    tiles: Array.from({ length: 64 }, (_, i) => ({
      x: i % 8, y: Math.floor(i / 8), facilityId: 'ancient_tree', level: 3
    })),
    ambience: 'rain_night',
    resources: { bioEssence: balance },
    cards: { frog_rain: { unlocked: true, stars: 3 } }
  };
}

test('old save remains the original bottle and cannot switch before purchase', () => {
  const oldSave = legacySave();
  assert.equal(activeBottleId(oldSave), 'original');
  assert.equal(switchBottle(oldSave, 'second'), null);
});

test('insufficient BE does not change the wallet or original layout', () => {
  const save = legacySave(SECOND_BOTTLE_PRICE - 1);
  assert.equal(buySecondBottle(save), null);
  assert.equal(save.resources.bioEssence, SECOND_BOTTLE_PRICE - 1);
  assert.equal(save.tiles.length, 64);
});

test('purchase charges exactly once and starts the second bottle empty', () => {
  const save = legacySave();
  const bought = buySecondBottle(save);
  assert.equal(activeBottleId(bought), 'second');
  assert.equal(bought.resources.bioEssence, 0);
  assert.equal(save.resources.bioEssence, SECOND_BOTTLE_PRICE);
  assert.deepEqual(bought.tiles, []);
  assert.equal(bought.ambience, 'day');
  assert.deepEqual(bought.bottlePair.parked, { tiles: save.tiles, ambience: 'rain_night' });
  assert.equal(buySecondBottle({ ...bought, resources: { bioEssence: SECOND_BOTTLE_PRICE } }), null);
});

test('switching preserves both layouts and ambiences while sharing BE and cards', () => {
  const save = legacySave(SECOND_BOTTLE_PRICE + 400);
  const bought = buySecondBottle(save);
  const edited = { ...bought, ambience: 'night', tiles: [{ x: 1, y: 2, facilityId: 'spring', level: 1 }] };
  const original = switchBottle(edited, 'original');
  assert.equal(original.tiles.length, 64);
  assert.equal(original.ambience, 'rain_night');
  assert.equal(switchBottle(original, 'original'), null);
  const second = switchBottle(original, 'second');
  assert.deepEqual(second.tiles, edited.tiles);
  assert.equal(second.ambience, 'night');
  assert.equal(second.resources.bioEssence, 400);
  assert.deepEqual(second.cards, save.cards);
});
