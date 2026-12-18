import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import test from 'node:test';
import { TERRARIUM_CONFIG } from '../src/config/terrariumConfig.ts';
import { getMaxStarArt } from '../src/ui/maxStarArt.ts';

const cat = 'moonshadow_cat_spirit';

test('locked and unsupported cards do not offer alternate art', () => {
  assert.equal(getMaxStarArt(cat), undefined);
  assert.equal(getMaxStarArt(cat, { unlocked: false, stars: 3 }), undefined);
  assert.equal(getMaxStarArt('missing_card', { unlocked: true, stars: 3 }), undefined);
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

test('Rain Frog has its own portrait at 3 stars, independent of Moonshadow Cat', () => {
  const frog = 'frog_rain';
  assert.equal(getMaxStarArt(frog, { unlocked: false, stars: 3 }), undefined);
  for (const stars of [1, 2]) {
    assert.deepEqual(getMaxStarArt(frog, { unlocked: true, stars }), { status: 'locked' });
  }
  const art = getMaxStarArt(frog, { unlocked: true, stars: 3 });
  assert.equal(art.status, 'ready');
  assert.equal(art.title, '葉傘下的雨歌');
  assert.ok(statSync(new URL('../public' + art.imageUrl, import.meta.url)).size > 0);
  assert.notEqual(art.imageUrl, getMaxStarArt(cat, { unlocked: true, stars: 3 }).imageUrl);
});


test('all main and bonus memory cards resolve distinct alternate images, and only at 3 stars', () => {
  const paths = new Set();
  assert.equal(TERRARIUM_CONFIG.albums.flatMap(album => album.cardIds).length, 24);
  assert.ok(TERRARIUM_CONFIG.cards.length > 24);
  for (const card of TERRARIUM_CONFIG.cards) {
    assert.equal(getMaxStarArt(card.id, { unlocked: false, stars: 3 }), undefined);
    for (const stars of [1, 2]) {
      assert.deepEqual(getMaxStarArt(card.id, { unlocked: true, stars }), { status: 'locked' });
    }
    const art = getMaxStarArt(card.id, { unlocked: true, stars: 3 });
    assert.equal(art.status, 'ready', card.id);
    assert.notEqual(art.imageUrl, card.flavor?.imageUrl);
    assert.ok(!paths.has(art.imageUrl), art.imageUrl);
    assert.ok(statSync(new URL('../public' + art.imageUrl, import.meta.url)).size > 0);
    paths.add(art.imageUrl);
  }
});

test('the reworked cards point to the approved latest titles', () => {
  const revised = {
    fenrir: '銀絲鬆開之後',
    nine_tailed_fox: '捧住一點秋光',
    springheart_spirit: '泉底的回光',
    leaf_flute_pixie: '林梢的試音',
    flower_crown_sylph: '順流的花冠',
    amber_sap_spirit: '琥珀修枝人',
    sylvan_flora_deity: '林冠初花',
    stardust_witchlet: '屋瓦上的補星課',
    aurora_dancer_spirit: '冰湖上的第一步',
    astral_bottle_oracle: '星瓶對位之夜'
  };
  for (const [id, title] of Object.entries(revised)) {
    assert.equal(getMaxStarArt(id, { unlocked: true, stars: 3 }).title, title);
  }
});
