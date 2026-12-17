import assert from 'node:assert/strict';
import test from 'node:test';
import { applyDecorAction, normalizeDecor, POSTCARD_COST, MAX_SCENE_CARDS } from '../src/engine/bottleDecor.ts';
import { pushUndoSnapshot, popUndoSnapshot } from '../src/engine/undoManager.ts';

const photo = (id, bottle = 'original') => ({
  id, bottle, bottleName: '瓶景', takenAt: 320, image: 'data:image/jpeg;base64,/9j/2Q=='
});
const success = (d, bottle, be, a) => {
  const out = applyDecorAction(d, bottle, be, a);
  assert.equal(out.ok, true, out.reason);
  return out;
};

test('old saves need no migration; styles are paid once and equipped independently', () => {
  assert.equal(normalizeDecor(undefined), undefined);
  assert.equal(normalizeDecor([]), undefined);
  const wood = { type: 'style', slot: 'base', id: 'wood' };
  assert.equal(applyDecorAction(undefined, 'original', 1199, wood).ok, false);
  const a = success(undefined, 'original', 1250, wood);
  const b = success(a.decor, 'second', a.balance, wood);
  const reset = success(b.decor, 'original', b.balance, { ...wood, id: 'none' });
  assert.equal(reset.balance, 50);
  assert.equal(a.decor.bottles.second, undefined);
  assert.equal(reset.decor.bottles.original.base, 'none');
  assert.equal(reset.decor.bottles.second.base, 'wood');
});

test('ornaments charge per placement, never duplicate or spill across bottles, and do not refund', () => {
  const step = { type: 'place', id: 'step', x: 0, y: 7 };
  const a = success(undefined, 'original', 300, step);
  assert.equal(a.balance, 210);
  assert.equal(applyDecorAction(a.decor, 'original', a.balance, { ...step, id: 'leaf' }).ok, false);
  assert.equal(applyDecorAction(a.decor, 'original', a.balance, { ...step, y: 8 }).ok, false);
  assert.equal(applyDecorAction(a.decor, 'original', a.balance, { ...step, x: 0.5 }).ok, false);
  const b = success(a.decor, 'second', a.balance, step);
  const c = success(b.decor, 'original', b.balance, { type: 'remove', x: 0, y: 7 });
  assert.equal(c.balance, 120);
  assert.deepEqual(c.decor.bottles.original.ornaments, []);
  assert.deepEqual(c.decor.bottles.second.ornaments, [{ id: 'step', x: 0, y: 7 }]);
});

test('prints charge once, can only be shown in their own bottle, and discarding unpins', () => {
  const print = { type: 'print', card: photo('a') };
  assert.equal(applyDecorAction(undefined, 'original', POSTCARD_COST - 1, print).ok, false);
  assert.equal(applyDecorAction(undefined, 'second', POSTCARD_COST, print).ok, false);
  const a = success(undefined, 'original', POSTCARD_COST, print);
  assert.equal(a.balance, 0);
  assert.equal(applyDecorAction(a.decor, 'original', 9999, print).ok, false);
  const feature = { type: 'feature', id: 'a' };
  assert.equal(applyDecorAction(a.decor, 'second', 0, feature).ok, false);
  const b = success(a.decor, 'original', 0, feature);
  const c = success(b.decor, 'original', 0, { type: 'discard', id: 'a' });
  assert.equal(b.decor.bottles.original.featuredCardId, 'a');
  assert.equal(c.decor.bottles.original.featuredCardId, undefined);
  assert.deepEqual(c.decor.cards, []);
});

test('backup normalization rejects invalid images, unknown styles, duplicate tiles and gallery overflow', () => {
  const cards = Array.from({ length: MAX_SCENE_CARDS + 1 }, (_, i) => photo(String(i)));
  const invalid = { ...photo('bad'), image: 'data:image/jpeg;base64,' + 'A'.repeat(70000) };
  const data = normalizeDecor({
    owned: { base: ['wood', 'wood', 'wrong'] }, cards: [invalid, ...cards],
    bottles: { original: { base: 'wood', frame: 'moon', ornaments: [
      { id: 'leaf', x: 0, y: 4 }, { id: 'step', x: 0, y: 4 }, { id: 'leaf', x: 0, y: -1 }
    ] }, second: { featuredCardId: '0' } }
  });
  assert.deepEqual(data.owned.base, ['wood']);
  assert.equal(data.bottles.original.frame, 'none');
  assert.deepEqual(data.bottles.original.ornaments, [{ id: 'leaf', x: 0, y: 4 }]);
  assert.equal(data.bottles.second.featuredCardId, undefined);
  assert.deepEqual(data.cards, cards.slice(0, MAX_SCENE_CARDS));
  assert.equal(applyDecorAction(data, 'original', 9999, { type: 'print', card: photo('extra') }).ok, false);
});

test('terrain undo refunds only the terrain purchase and cannot recreate spent removal proceeds', () => {
  const save = { tiles: [], resources: { bioEssence: 2000 } };
  const draft = pushUndoSnapshot([], save, 1900, 'build', 'build');
  const a = popUndoSnapshot(draft, { ...save, resources: { bioEssence: 700 } });
  assert.equal(a.restoredSave.resources.bioEssence, 800);
  const funded = pushUndoSnapshot([], save, 2100, 'remove', 'remove');
  const b = popUndoSnapshot(funded, { ...save, resources: { bioEssence: 50 } });
  assert.equal(b.undone, false);
  assert.equal(b.restoredSave.resources.bioEssence, 50);
});

test('seasonal placements charge their price and round-trip alongside existing garden pieces', () => {
  const old = success(undefined, 'original', 1000, { type: 'place', id: 'leaf', x: 0, y: 0 });
  let current = old;
  const catalog = [['lily_bowl', 180], ['persimmon_basket', 240], ['frost_twigs', 320]];
  for (const [i, [id, cost]] of catalog.entries()) {
    const action = { type: 'place', id, x: i + 1, y: 2 };
    assert.equal(applyDecorAction(current.decor, 'original', cost - 1, action).ok, false);
    const placed = success(current.decor, 'original', current.balance, action);
    assert.equal(placed.balance, current.balance - cost);
    assert.equal(applyDecorAction(placed.decor, 'original', 5000, action).ok, false);
    current = placed;
  }
  assert.equal(current.balance, 210);
  assert.deepEqual(normalizeDecor(JSON.parse(JSON.stringify(current.decor))), current.decor);
  assert.deepEqual(current.decor.bottles.original.ornaments.map(x => x.id), ['leaf', ...catalog.map(x => x[0])]);
  assert.equal(current.decor.bottles.second, undefined);
});

test('amber frame is bought once and can be applied to either bottle without occupying a cell', () => {
  const frame = { type: 'style', slot: 'frame', id: 'amber' };
  assert.equal(applyDecorAction(undefined, 'original', 2399, frame).ok, false);
  const first = success(undefined, 'original', 2500, frame);
  const second = success(first.decor, 'second', first.balance, frame);
  assert.equal(second.balance, 100);
  assert.deepEqual(second.decor.owned.frame, ['amber']);
  assert.deepEqual(second.decor.bottles.second, { base: 'none', frame: 'amber', ornaments: [] });
  assert.deepEqual(normalizeDecor(second.decor), second.decor);
});

test('all six handmade ornaments charge per placement and survive normalization', () => {
  const newPieces = [['fern_pot',140],['birch_bench',220],['ceramic_basin',260],['wind_chimes',280],['mushroom_stones',340],['paper_lantern',420]];
  let current = { decor: undefined, balance: 2000 };
  for (const [i,[id,cost]] of newPieces.entries()) {
    const action = { type: 'place', id, x: i, y: 4 };
    assert.equal(applyDecorAction(current.decor,'original',cost-1,action).ok,false);
    const next = success(current.decor,'original',current.balance,action);
    assert.equal(next.balance,current.balance-cost);
    current=next;
  }
  assert.equal(current.balance,340);
  assert.deepEqual(normalizeDecor(JSON.parse(JSON.stringify(current.decor))),current.decor);
  assert.deepEqual(current.decor.bottles.original.ornaments.map(p=>p.id),newPieces.map(([id])=>id));
});

test('four new exterior looks are paid once, shared, and occupy no cell', () => {
  for (const [slot,id,cost] of [['base','porcelain',1800],['base','rootwood',2600],['frame','ivy',1900],['frame','prism',3400]]) {
    const action={type:'style',slot,id};
    assert.equal(applyDecorAction(undefined,'original',cost-1,action).ok,false);
    const first=success(undefined,'original',cost,action);
    const second=success(first.decor,'second',first.balance,action);
    assert.equal(second.balance,0);
    for (const bottle of ['original','second']) {
      assert.equal(second.decor.bottles[bottle][slot],id);
      assert.deepEqual(second.decor.bottles[bottle].ornaments,[]);
    }
    assert.deepEqual(normalizeDecor(second.decor),second.decor);
  }
});


test('new workshop exteriors are paid once and round-trip without occupying a cell', () => {
  for (const [slot, id, cost] of [['base','gilt_basalt',3600], ['base','tidal_sandstone',3100], ['frame','dew_rim',3200], ['frame','maple_rim',2900]]) {
    const action = { type: 'style', slot, id };
    assert.equal(applyDecorAction(undefined, 'original', cost - 1, action).ok, false);
    const paid = success(undefined, 'original', cost, action);
    const both = success(paid.decor, 'second', 0, action);
    assert.equal(both.balance, 0);
    assert.deepEqual(normalizeDecor(JSON.parse(JSON.stringify(both.decor))), both.decor);
    for (const bottle of ['original', 'second']) {
      assert.equal(both.decor.bottles[bottle][slot], id);
      assert.deepEqual(both.decor.bottles[bottle].ornaments, []);
    }
  }
});

test('new ornaments keep their prices, coordinates and bottle separation', () => {
  for (const [id, cost] of [['blue_hydrangea',380],['rain_gauge',520],['acorn_feeder',460],['driftwood_boat',560]]) {
    const action = { type: 'place', x: 4, y: 6, id };
    assert.equal(applyDecorAction(undefined, 'original', cost - 1, action).ok, false);
    const paid = success(undefined, 'original', cost, action);
    assert.equal(paid.balance, 0);
    assert.deepEqual(paid.decor.bottles.original.ornaments, [{ x: 4, y: 6, id }]);
    assert.equal(paid.decor.bottles.second, undefined);
    assert.deepEqual(normalizeDecor(paid.decor), paid.decor);
  }
});

test('premium animated trim is independently purchased, shared and preserved by normalization', () => {
  const styles = [
    ['base','christmas_base',85000],['frame','christmas_frame',125000],
    ['base','rgb_base',100000],['frame','rgb_frame',150000]
  ];
  let result;
  for (const [slot,id,cost] of styles) {
    const action = {type:'style',slot,id};
    const before = result?.decor;
    const copy = structuredClone(before);
    assert.equal(applyDecorAction(before,'original',cost-1,action).ok,false);
    assert.deepEqual(before,copy);
    result = success(before,'original',cost,action);
    assert.equal(result.balance,0);
    assert.equal(result.decor.bottles.original[slot],id);
  }
  const a = success(result.decor,'second',0,{type:'style',slot:'base',id:'christmas_base'});
  const b = success(a.decor,'second',0,{type:'style',slot:'frame',id:'rgb_frame'});
  assert.equal(b.decor.bottles.second.base,'christmas_base');
  assert.equal(b.decor.bottles.original.base,'rgb_base');
  assert.equal(normalizeDecor({bottles:{original:{frame:'rgb_frame'}}}).bottles.original.frame,'none');
  assert.deepEqual(normalizeDecor(JSON.parse(JSON.stringify(b.decor))),b.decor);
});
