import assert from 'node:assert/strict';
import {test} from 'node:test';
import {frostFairyBeat,planFrostFairyVisit} from '../src/engine/frostFairyVisit.ts';
const tile=(facilityId,x,y,level=1)=>({facilityId,x,y,level});

test('free natural visit only needs a spring during misty dawn or rain night',()=>{
  const spring=tile('spring',2,2);
  assert.equal(planFrostFairyVisit([spring],'day',8),undefined);
  assert.equal(planFrostFairyVisit([spring],'dusk',8),undefined);
  assert.equal(planFrostFairyVisit([],'misty_dawn',8),undefined);
  for(const weather of ['misty_dawn','rain_night']){
    const visit=planFrostFairyVisit([spring],weather,8);
    assert.deepEqual(visit.spring,{x:2,y:2});
    assert.equal(visit.cottage,undefined);
  }
});

test('chooses a nearby cottage deterministically, a distant cottage does not intercept the spring scene',()=>{
  const spring=tile('spring',2,2);
  const cottage=tile('sanctuary',4,2,2);
  const tiles=[spring,cottage,tile('sanctuary',2,5),tile('spring',0,0)];
  const visit=planFrostFairyVisit(tiles,'rain_night',8);
  assert.deepEqual(visit.cottage,{x:4,y:2});
  assert.equal(visit.cottageLevel,2);
  assert.deepEqual(planFrostFairyVisit([...tiles].reverse(),'rain_night',8),visit);
  assert.equal(planFrostFairyVisit([spring,tile('sanctuary',5,2)],'rain_night',8).cottage,undefined);
  const moved=planFrostFairyVisit([spring,tile('sanctuary',2,4,3)],'rain_night',8);
  assert.notEqual(moved.key,visit.key);
  assert.equal(moved.cottageLevel,3);
});

test('shows spring frost, flight, drawing, then a fading rosette; reduce motion leaves a readable settled composition',()=>{
  assert.equal(frostFairyBeat(1000,true).phase,'spring');
  assert.equal(frostFairyBeat(4000,true).phase,'flight');
  assert.equal(frostFairyBeat(6500,true).phase,'paint');
  assert.equal(frostFairyBeat(9000,true).phase,'window');
  const fade=frostFairyBeat(14300,true);
  assert.equal(fade.phase,'home');
  assert.ok(fade.frost<.3);
  assert.equal(frostFairyBeat(15400,true).phase,'spring');
  assert.equal(frostFairyBeat(11000,false).phase,'spring');
  assert.deepEqual(frostFairyBeat(123,true,true),{phase:'window',progress:1,frost:1});
  assert.deepEqual(frostFairyBeat(123,false,true),{phase:'spring',progress:1,frost:1});
});
