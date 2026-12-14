import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeExtraMemories, extraMemoryProgress, recordExtraPhoto, setDeerMemoryInBottle } from '../src/engine/extraMemories.ts';

test('the bird needs two distinct completed photo moments, even across sessions', () => {
  const first = recordExtraPhoto(undefined,'deliver');
  assert.deepEqual(extraMemoryProgress(first,undefined),{deliver:true,bathe:false,bird:false,deer:false});
  assert.equal(recordExtraPhoto(first,'deliver'),first);
  const state = normalizeExtraMemories(JSON.parse(JSON.stringify(first)),false);
  assert.ok(extraMemoryProgress(recordExtraPhoto(state,'bathe'),undefined).bird);
  assert.equal(normalizeExtraMemories({bird:{deliver:1,bathe:'true',preen:true}},false),undefined);
});

test('an existing deer observation unlocks the bonus and a per-bottle setting without normal card slots', () => {
  const observations={dewdrop_deer:{bottle:'original',firstSeenAt:1234}};
  assert.ok(extraMemoryProgress(undefined,observations).deer);
  assert.equal(setDeerMemoryInBottle(undefined,undefined,'original',false,true),undefined);
  const equipped=setDeerMemoryInBottle(undefined,observations,'original',true,true);
  const both=setDeerMemoryInBottle(equipped,observations,'second',true,true);
  assert.deepEqual(normalizeExtraMemories(both,false),{deerBottles:{original:true}});
  assert.deepEqual(setDeerMemoryInBottle(both,observations,'original',true,false),{deerBottles:{second:true}});
});
