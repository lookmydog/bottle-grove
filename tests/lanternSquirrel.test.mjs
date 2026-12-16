import test from 'node:test';
import assert from 'node:assert/strict';
import { planSquirrelGlide, SQUIRREL_NOTE, SQUIRREL_SAMPLE, SQUIRREL_SAMPLE_SWAP } from '../src/engine/lanternSquirrel.ts';
import { openBottleDraft, swapDraftTiles } from '../src/engine/bottleDraft.ts';
import { normalizeObservations, recordObservations } from '../src/engine/observationJournal.ts';

const plan=tiles=>planSquirrelGlide(tiles,'night',8);
const tile=(x,y,facilityId)=>({x,y,facilityId,level:1});
test('a 64-facility garden can change the gliding destination without removing a building',()=>{
  const original=openBottleDraft('second',SQUIRREL_SAMPLE);
  const first=plan(original.tiles);
  assert.equal(first.kind,'lantern');
  assert.deepEqual(first.landing,{x:2,y:4});
  const changed=swapDraftTiles(original,SQUIRREL_SAMPLE_SWAP.from,SQUIRREL_SAMPLE_SWAP.to,8);
  assert.equal(changed.tiles.length,64);
  assert.equal(plan(changed.tiles).kind,'eave');
  assert.deepEqual(plan(changed.tiles).landing,{x:5,y:4});
  assert.deepEqual(plan(original.tiles),first);
});
test('star night only; range and eave are orthogonal steps and invalid coordinates are ignored',()=>{
  assert.equal(planSquirrelGlide(SQUIRREL_SAMPLE,'rain_night',8),null);
  assert.equal(planSquirrelGlide(SQUIRREL_SAMPLE,'aurora_night',8),null);
  assert.equal(plan([tile(0,0,'ancient_tree'),tile(2,1,'lantern')]),null);
  assert.equal(plan([tile(7,0,'ancient_tree'),tile(8,0,'lantern')]),null);
  assert.equal(plan([tile(1,1,'ancient_tree'),tile(2,2,'lantern'),tile(3,3,'sanctuary')]).kind,'lantern');
  assert.equal(plan([tile(1,1,'ancient_tree'),tile(2,2,'lantern'),tile(2,3,'sanctuary')]).kind,'eave');
});
test('valid pairs and tied roofs produce the same route regardless of save ordering',()=>{
  const trees=[tile(7,0,'ancient_tree'),tile(1,1,'ancient_tree')];
  const places=[tile(2,2,'lantern'),tile(2,3,'sanctuary'),tile(3,2,'sanctuary')];
  const input=[...trees,...places], outcome=plan(input);
  assert.deepEqual(outcome.tree,{x:1,y:1});
  assert.deepEqual(outcome.landing,{x:3,y:2});
  assert.deepEqual(plan(input.reverse()),outcome);
});
test('first sighting round-trips with no extra progress or second journal entry',()=>{
  const once=recordObservations({},[SQUIRREL_NOTE],'second',10);
  assert.deepEqual(normalizeObservations(once),{lantern_squirrel:{bottle:'second',firstSeenAt:10}});
  assert.equal(recordObservations(once,[SQUIRREL_NOTE],'original',20),once);
});
