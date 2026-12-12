import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import test from 'node:test';
import { getMaxStarArt } from '../src/ui/maxStarArt.ts';

const cat = 'moonshadow_cat_spirit';

test('only the unlocked pilot card offers the feature', () => {
  assert.equal(getMaxStarArt(cat), undefined);
  assert.equal(getMaxStarArt(cat, { unlocked: false, stars: 3 }), undefined);
  assert.equal(getMaxStarArt('springheart_spirit', { unlocked: true, stars: 3 }), undefined);
});

test('1 and 2 stars get only a clue, with no image metadata', () => {
  for (const stars of [1, 2]) {
    assert.deepEqual(getMaxStarArt(cat, { unlocked: true, stars }), { status: 'locked' });
  }
});

test('an existing 3-star card reveals the new portrait without any observation or additional fields', () => {
  const art = getMaxStarArt(cat, { unlocked: true, stars: 3 });
  assert.equal(art.status, 'ready');
  assert.equal(art.title, '泉邊的月影');
  assert.ok(statSync(new URL('../public' + art.imageUrl, import.meta.url)).size > 0);
});
