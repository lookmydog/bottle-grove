import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceQingluan,newQingluanVisit,QINGLUAN_MIN_RAIN_MS,QINGLUAN_FLIGHT_MS,
  QINGLUAN_LEAF_MS,QINGLUAN_LETTER_MS,QINGLUAN_PERCH_MS
} from '../src/engine/cloudQingluan.ts';

const step=(visit,dt,opts={})=>advanceQingluan(visit,{dt,raining:false,visible:true,reduced:false,stage:0,...opts});
const rain=opts=>step(newQingluanVisit(),QINGLUAN_MIN_RAIN_MS,{raining:true,...opts}).visit;

test('Qingluan needs a persistent witnessed shower and a real dry interval',()=>{
  assert.equal(step(newQingluanVisit(),15000).visit.phase,'waiting');
  const brief=step(newQingluanVisit(),QINGLUAN_MIN_RAIN_MS-1,{raining:true}).visit;
  assert.equal(step(brief,1000).visit.phase,'waiting');
  const hidden=rain({visible:false});
  assert.equal(step(hidden,1000).visit.phase,'waiting');
  const wet=rain(), early=step(wet,200).visit;
  assert.equal(early.phase,'waiting');
  assert.equal(step(early,100).visit.phase,'arriving');
  assert.equal(step(early,1000,{visible:false}).visit,early);
});

test('a sighting needs a visible landing, and the next separate shower unlocks the letter',()=>{
  let v=step(rain(),300).visit;
  assert.equal(v.phase,'arriving');
  const landed=step(v,QINGLUAN_FLIGHT_MS);
  assert.equal(landed.visit.phase,'leaf');
  assert.equal(landed.witness,undefined);
  assert.equal(step(landed.visit,QINGLUAN_LEAF_MS,{visible:false}).witness,undefined);
  const sighting=step(landed.visit,QINGLUAN_LEAF_MS);
  assert.equal(sighting.witness,1);
  const departure=step(sighting.visit,QINGLUAN_PERCH_MS,{stage:1});
  assert.equal(departure.visit.phase,'leaving');
  const gone=step(departure.visit,QINGLUAN_FLIGHT_MS,{stage:1});
  assert.equal(step(gone.visit,5000,{stage:1}).visit.phase,'waiting');
  v=step(rain({stage:1}),300,{stage:1}).visit;
  const letter=step(v,QINGLUAN_FLIGHT_MS,{stage:1});
  assert.equal(letter.visit.phase,'letter');
  assert.equal(step(letter.visit,QINGLUAN_LETTER_MS-1,{stage:1}).witness,undefined);
  assert.equal(step(letter.visit,QINGLUAN_LETTER_MS,{stage:1}).witness,3);
});

test('reduce motion shows the same rewards and an already collected letter remains visible',()=>{
  const dry=(stage)=>step(rain({stage,reduced:true}),300,{stage,reduced:true}).visit;
  assert.equal(dry(0).phase,'leaf');
  assert.equal(step(dry(0),QINGLUAN_LEAF_MS,{reduced:true}).witness,1);
  assert.equal(dry(1).phase,'letter');
  const first=step(dry(1),QINGLUAN_LETTER_MS,{stage:1,reduced:true});
  assert.equal(first.witness,3);
  const repeat=step(dry(3),QINGLUAN_LETTER_MS,{stage:3,reduced:true});
  assert.equal(repeat.visit.phase,'perched');
  assert.equal(repeat.visit.letter,true);
  assert.equal(repeat.witness,undefined);
});
