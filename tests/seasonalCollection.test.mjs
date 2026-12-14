import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SOLAR_TERM_FRAMES, SEASONAL_FRAME_PRICE, SEASONAL_PACKET_PRICE,
  normalizeSeasonalCollection, applySeasonalPurchase, getOwnedSolarTermPortrait
} from '../src/engine/seasonalCollection.ts';

test('24 distinct Terms in four seasons; unknown frames and repeated IDs never survive normalization', () => {
  assert.equal(SOLAR_TERM_FRAMES.length, 24);
  assert.equal(new Set(SOLAR_TERM_FRAMES.map(({ id }) => id)).size, 24);
  for (const season of ['spring', 'summer', 'autumn', 'winter']) {
    assert.equal(SOLAR_TERM_FRAMES.filter((each) => each.season === season).length, 6);
  }
  assert.deepEqual(normalizeSeasonalCollection({ owned: ['dongzhi', 'not-a-term', 'lichun', 'dongzhi'], equipped: 'dashu' }),
    { owned: ['lichun', 'dongzhi'] });
  assert.equal(normalizeSeasonalCollection({ owned: 'lichun' }), undefined);
});

test('packets stay the same price, give an unowned frame, and do not charge when complete', () => {
  let state;
  let balance = SEASONAL_PACKET_PRICE * SOLAR_TERM_FRAMES.length + SEASONAL_FRAME_PRICE;
  let calls = 0;
  for (let i = 0; i < SOLAR_TERM_FRAMES.length; i++) {
    const purchase = applySeasonalPurchase(state, balance, { type: 'open' }, () => { calls++; return 0; });
    assert.ok(purchase);
    assert.equal(purchase.balance, balance - SEASONAL_PACKET_PRICE);
    assert.equal(purchase.frame, SOLAR_TERM_FRAMES[i].id);
    state = purchase.seasonalCollection;
    balance = purchase.balance;
  }
  assert.equal(applySeasonalPurchase(state, balance, { type: 'open' }, () => { calls++; return 0; }), null);
  assert.equal(calls, 24);
  assert.equal(balance, SEASONAL_FRAME_PRICE);
  assert.equal(applySeasonalPurchase(undefined, SEASONAL_PACKET_PRICE - 1, { type: 'open' }), null);
  assert.equal(applySeasonalPurchase(undefined, SEASONAL_PACKET_PRICE, { type: 'open' }, () => 1), null);
});

test('direct purchase guarantees the chosen frame and can be equipped or cleared for free', () => {
  const purchase = applySeasonalPurchase(undefined, SEASONAL_FRAME_PRICE, { type: 'buy', id: 'dahan' }, () => assert.fail('direct purchase must not roll'));
  assert.deepEqual(purchase, { seasonalCollection: { owned: ['dahan'] }, balance: 0, frame: 'dahan' });
  const state = purchase.seasonalCollection;
  assert.equal(applySeasonalPurchase(state, SEASONAL_FRAME_PRICE, { type: 'buy', id: 'dahan' }), null);
  assert.equal(applySeasonalPurchase(state, 0, { type: 'equip', id: 'dongzhi' }), null);
  const equip = applySeasonalPurchase(state, 0, { type: 'equip', id: 'dahan' });
  assert.equal(equip.balance, 0);
  assert.equal(normalizeSeasonalCollection(JSON.parse(JSON.stringify(equip.seasonalCollection))).equipped, 'dahan');
  assert.equal(applySeasonalPurchase(equip.seasonalCollection, 0, { type: 'equip', id: null }).seasonalCollection.equipped, undefined);
  assert.equal(state.equipped, undefined);
});

test('owned portraits use 24 distinct approved local art paths; previews do not fetch locked art', () => {
  assert.equal(getOwnedSolarTermPortrait('lichun', new Set()), undefined);
  assert.equal(getOwnedSolarTermPortrait('../lichun', new Set(['../lichun'])), undefined);
  assert.equal(getOwnedSolarTermPortrait('dongzhi', new Set(['lichun'])), undefined);
  const owned = new Set(SOLAR_TERM_FRAMES.map(entry => entry.id));
  const portraits = SOLAR_TERM_FRAMES.map(entry => getOwnedSolarTermPortrait(entry.id, owned));
  assert.equal(new Set(portraits).size, 24);
  assert.ok(portraits.every(path => /^\/art\/seasonal-portraits\/[a-z]+\.webp$/.test(path)));
  assert.equal(portraits[0], '/art/seasonal-portraits/lichun.webp');
  assert.equal(portraits.at(-1), '/art/seasonal-portraits/dahan.webp');
});
