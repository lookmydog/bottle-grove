import assert from 'node:assert/strict';
import test from 'node:test';
import { COMMISSIONS, commissionIds, planCommission, cleanGardenCommissions, applyCommissionAction } from '../src/engine/gardenCommission.ts';
import { planMistFestival } from '../src/engine/mistFestival.ts';
const pt = (x, y) => ({ x, y });
const t = (facilityId, x, y) => ({ ...pt(x, y), facilityId, level: 1 });
const board = (...special) => Array.from({length:64}, (_,i) => {
  const x=i%8,y=i>>3;
  return special.find(p => p.x===x&&p.y===y) ?? t('sanctuary',x,y);
});

test('rain follows successive nearest springs, and changing the start changes the route on 64 cells', () => {
  const tiles = board(t('spring',1,3),t('spring',3,3),t('spring',6,4),t('spring',6,2));
  const a = planCommission('rain', tiles, 8, pt(1,3));
  const b = planCommission('rain', tiles, 8, pt(6,4));
  assert.deepEqual(a.lamps, [pt(1,3),pt(3,3),pt(6,2),pt(6,4)]);
  assert.deepEqual(a.links[1], {from:pt(3,3),to:pt(6,2)});
  assert.notEqual(a.key,b.key);
  assert.deepEqual(planCommission('rain',[...tiles].reverse(),8,pt(1,3)),a);
});

test('spores pick the nearest tree, update after swapping a tree, and have an opening without one', () => {
  const mushroom = t('bp_glowshroom_cluster',3,3);
  const a = planCommission('spores',board(mushroom,t('ancient_tree',4,3),t('ancient_tree',0,0)),8);
  const b = planCommission('spores',board(mushroom,t('ancient_tree',7,7),t('ancient_tree',0,0)),8);
  assert.deepEqual(a.links, [{from:pt(3,3),to:pt(4,3)}]);
  assert.deepEqual(b.links, [{from:pt(3,3),to:pt(0,0)}]);
  assert.notEqual(a.key,b.key);
  assert.deepEqual(planCommission('spores',[mushroom],8).lamps,[pt(3,3)]);
  assert.equal(planCommission('spores',[],8).links.length, 0);
});

test('only the matching facility is accepted as an anchor; removed anchors fall back safely', () => {
  const room = [t('spring',1,1),t('lantern',4,4)];
  const cost = COMMISSIONS.rain.cost;
  assert.equal(applyCommissionAction('rain',undefined,cost,'original',room,{type:'buy',anchor:pt(4,4)}),null);
  assert.deepEqual(planCommission('rain',room,8,pt(4,4)).anchor,pt(1,1));
});

test('both purchases charge only once, enable independently per bottle for free, and normalize', () => {
  for (const id of ['rain','spores']) {
    const cost = COMMISSIONS[id].cost;
    assert.equal(applyCommissionAction(id,undefined,cost-1,'original',[],{type:'buy'}), null);
    const x = applyCommissionAction(id,undefined,cost+17,'original',[],{type:'buy'});
    assert.equal(x.balance,17);
    assert.equal(applyCommissionAction(id,x.festival,cost,'second',[],{type:'buy'}),null);
    const y = applyCommissionAction(id,x.festival,x.balance,'second',[],{type:'apply'});
    assert.equal(y.balance,17);
    assert.deepEqual(cleanGardenCommissions({[id]:y.festival,bogus:y.festival},8,true),{[id]:y.festival});
    assert.equal(cleanGardenCommissions({[id]:y.festival},8,false)[id].bottles.second,undefined);
    const off = applyCommissionAction(id,y.festival,y.balance,'original',[],{type:'disable'});
    assert.equal(off.festival.bottles.original.enabled,false);
    assert.equal(off.festival.bottles.second.enabled,true);
  }
  assert.equal(cleanGardenCommissions({rain:{owned:1}},8,true),undefined);
});

test('old event retains the original plan and all automatic weather slots are distinct', () => {
  const tiles = [t('spring',3,3),t('lantern',4,3)];
  const { commission, links, ...plan } = planCommission('mist',tiles,8);
  assert.deepEqual(plan,planMistFestival(tiles,8));
  assert.equal(commission,'mist');
  assert.deepEqual(links,[]);
  assert.equal(new Set(commissionIds.map(x => COMMISSIONS[x].weather)).size,3);
});
