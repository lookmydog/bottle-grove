import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import { GROWTH_MS, chooseTreeGrowth, growthAmounts, growthNeighbours, syncGrowthTiles } from '../src/engine/treeGrowth.ts';
import { planMossSnail } from '../src/engine/mossSnail.ts';
import { planResidentBird } from '../src/engine/duskBirdResident.ts';
import { openBottleDraft, prepareDraftApply, swapDraftTiles } from '../src/engine/bottleDraft.ts';

const tile = (facilityId, x, y) => ({facilityId, x, y, level: 3});
const tree = tile('ancient_tree', 4, 4);
const spring = tile('spring', 4, 3);
const lamp = tile('lantern', 5, 4);
const now = Date.now() - GROWTH_MS * 3;
const cultivated = () => chooseTreeGrowth([tree,spring,lamp], tree, 'moss', now);

test('only cardinal neighbours count; both forms can be chosen at a free tree', () => {
  assert.deepEqual(growthNeighbours([tile('spring',3,3),lamp],tree),{ amber:'east' });
  assert.equal(chooseTreeGrowth([tree,lamp],tree,'moss',now),undefined);
  assert.deepEqual(growthNeighbours([spring,lamp],tree),{ moss:'north',amber:'east' });
  assert.equal(cultivated()[0].treeGrowth.target,'moss');
  assert.equal(tree.treeGrowth,undefined);
  assert.equal(chooseTreeGrowth([...cultivated(),tile('ancient_tree',5,3)],{x:5,y:3},'amber',now),undefined);
});

test('changing neighbour keeps the old trail and starts the new one without collecting anything', () => {
  const [old] = cultivated();
  const changedAt = now + GROWTH_MS;
  const [changed] = syncGrowthTiles([old,lamp],changedAt);
  assert.equal(changed.treeGrowth.target,'amber');
  assert.deepEqual(growthAmounts(changed.treeGrowth,changedAt+GROWTH_MS/2),
    {moss:{amount:0.5,side:'north'},amber:{amount:0.5,side:'east'}});
  const [still] = syncGrowthTiles([changed,lamp],changedAt+GROWTH_MS*2);
  assert.equal(still.treeGrowth.changedAt,changedAt);
  assert.deepEqual(growthAmounts(still.treeGrowth,changedAt+GROWTH_MS*2),{amber:{amount:1,side:'east'}});
  const [gone] = syncGrowthTiles([still],changedAt+GROWTH_MS*2);
  assert.equal(gone.treeGrowth.target,undefined);
  assert.deepEqual(growthAmounts(gone.treeGrowth,changedAt+GROWTH_MS*3),{});
});

test('a full 8×8 draft swaps the cultivated tree intact and keeps all 64 levels', () => {
  const seeded = [...cultivated(),tile('lantern',2,1)];
  const board = [...seeded, ...Array.from({length:64},(_,i)=>tile('sanctuary',i%8,Math.floor(i/8)))
    .filter(t=>!seeded.some(s=>t.x===s.x&&t.y===s.y))];
  const draft = swapDraftTiles(openBottleDraft('original',board),tree,{x:2,y:2},8);
  assert.equal(board[0].x,4);
  const applied = prepareDraftApply(draft,'original',board,8);
  assert.equal(applied.length,64);
  const moved = syncGrowthTiles(applied,now+GROWTH_MS)[0];
  assert.equal(moved.treeGrowth.target,'amber');
  assert.equal(moved.level,3);
  assert.equal(moved.x,2);
});

test('old saves are unchanged; malformed or duplicate growth records cannot create extra trees', () => {
  assert.deepEqual(syncGrowthTiles([tree,spring],now),[tree,spring]);
  const [first] = cultivated();
  const cleaned=syncGrowthTiles([{...spring,treeGrowth:first.treeGrowth},first,{...first,x:3},
    {...tree,x:2,treeGrowth:{preferred:'moss',changedAt:NaN}}],now);
  assert.equal(cleaned.filter(t=>t.treeGrowth).length,1);
});

test('mature forms add root crawl or a new dusk stop, without replacing paid actions', () => {
  assert.equal(planMossSnail(cultivated(),'misty_dawn',8,now),null);
  assert.match(planMossSnail(cultivated(),'misty_dawn',8,now+GROWTH_MS).id,/^roots:/);
  const trees=chooseTreeGrowth([tree,spring,lamp],tree,'amber',now);
  const resident={bottle:'original',home:tree};
  const activities = planResidentBird(resident,'original',trees,'dusk',8,now+GROWTH_MS).stops.map(t=>t.activity);
  assert.deepEqual(activities,['buds','deliver','bathe','preen']);
});

let vite, storage;
before(async () => {
  vite = await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
  storage = await vite.ssrLoadModule('/src/storage/saveStorage.ts');
});
after(async()=>{await vite?.close();});
test('the existing backup format preserves independent trees and does not alter BE', () => {
  const data = {...storage.createInitialSaveData(now), tiles:cultivated(), resources:{bioEssence:3_980_000},
    bottlePair:{active:'original',parked:{ambience:'dusk',tiles:chooseTreeGrowth([tree,lamp],tree,'amber',now)}}};
  const verified = storage.verifySaveBackup(storage.exportSaveToBase64(data),now+GROWTH_MS);
  assert.equal(verified.tiles[0].treeGrowth.target,'moss');
  assert.equal(verified.bottlePair.parked.tiles[0].treeGrowth.target,'amber');
  assert.equal(verified.resources.bioEssence,3_980_000);
});
