import assert from 'node:assert/strict';
import test from 'node:test';
import { FACILITY_SKINS, applyDecorAction, normalizeDecor } from '../src/engine/bottleDecor.ts';

test('facility skin is paid once, shared, but can be reverted independently for free', () => {
  let decor;
  for (const skin of FACILITY_SKINS) {
    const action = { type: 'facilitySkin', facility: skin.facility, id: skin.id };
    assert.equal(applyDecorAction(decor, 'original', skin.cost - 1, action).ok, false);
    const a = applyDecorAction(decor, 'original', skin.cost, action);
    assert.equal(a.ok, true);
    assert.equal(a.balance, 0);
    assert.equal(a.decor.bottles.original.facilitySkins[skin.facility], skin.id);
    assert.equal(a.decor.bottles.second?.facilitySkins?.[skin.facility], undefined);
    const b = applyDecorAction(a.decor, 'second', 0, action);
    assert.equal(b.ok, true);
    assert.equal(b.balance, 0);
    const c = applyDecorAction(b.decor, 'original', 0, { ...action, id: null });
    assert.equal(c.ok, true);
    assert.equal(c.decor.bottles.original.facilitySkins?.[skin.facility], undefined);
    assert.equal(c.decor.bottles.second.facilitySkins[skin.facility], skin.id);
    decor = normalizeDecor(JSON.parse(JSON.stringify(c.decor)));
    assert.ok(decor.ownedFacilitySkins.includes(skin.id));
    assert.equal(decor.bottles.second.facilitySkins[skin.facility], skin.id);
  }
});

test('facility skin restores only owned IDs matching their facility type', () => {
  const style = { base: 'none', frame: 'none', ornaments: [], facilitySkins: {
    spring: 'firefly_paper_lantern', lantern: 'firefly_paper_lantern', ancient_tree: 'birch_dusk_bough'
  } };
  const raw = { ownedFacilitySkins: ['firefly_paper_lantern', 'firefly_paper_lantern', 'unknown'], bottles: { original: style } };
  const decor = normalizeDecor(raw);
  assert.deepEqual(decor.ownedFacilitySkins, ['firefly_paper_lantern']);
  assert.deepEqual(decor.bottles.original.facilitySkins, { lantern: 'firefly_paper_lantern' });
  assert.equal(applyDecorAction(decor, 'original', 90000,
    { type: 'facilitySkin', facility: 'spring', id: 'firefly_paper_lantern' }).ok, false);
});
