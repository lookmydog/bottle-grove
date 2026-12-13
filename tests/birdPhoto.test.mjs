import test from 'node:test';
import assert from 'node:assert/strict';
import { isBirdPhotoMoment, planResidentBird } from '../src/engine/duskBirdResident.ts';

test('only settled behavior frames are eligible, with bath splash and set-down leaf distinct', () => {
  assert.equal(isBirdPhotoMoment('deliver', 820, 800), false);
  assert.equal(isBirdPhotoMoment('deliver', 820, 820 + 679), false);
  assert.equal(isBirdPhotoMoment('deliver', 820, 820 + 800), true);
  assert.equal(isBirdPhotoMoment('bathe', 420, 420 + 220), true);
  assert.equal(isBirdPhotoMoment('bathe', 420, 420 + 650), false);
  assert.equal(isBirdPhotoMoment('preen', 0, 220), false);
});

test('same bird on a full bottle loses the delivery opportunity after moving the only lamp', () => {
  const resident = { bottle: 'original', home: {x:3,y:3} };
  const tiles = Array.from({ length: 64 }, (_, i) => ({
    x: i % 8, y: Math.floor(i / 8), level: 3,
    facilityId: ({27:'ancient_tree',28:'lantern',43:'spring'})[i] ?? 'sanctuary'
  }));
  const before = planResidentBird(resident, 'original', tiles, 'dusk', 8);
  assert.deepEqual(before.stops.map(s => s.activity), ['deliver','bathe','preen']);
  [tiles[28].facilityId, tiles[63].facilityId] = [tiles[63].facilityId, tiles[28].facilityId];
  const after = planResidentBird(resident, 'original', tiles, 'dusk', 8);
  assert.notEqual(after.key, before.key);
  assert.deepEqual(after.stops.map(s => s.activity), ['bathe','preen']);
  assert.equal(planResidentBird(resident, 'second', tiles, 'dusk', 8), undefined);
});
