import assert from 'node:assert/strict';
import test from 'node:test';
import { DreamTapirVisit, planDreamTapir } from '../src/engine/dreamTapir.ts';

const tile = (x,y,facilityId='sanctuary') => ({x,y,facilityId,level:1});

test('dream tapir chooses the nearest visible-testable cottage anchor only in star night even in a full grid', () => {
  const tiles = Array.from({length:64},(_,i)=>tile(i%8,i>>3,i===27 || i===0 ? 'sanctuary' : 'spring'));
  assert.deepEqual(planDreamTapir(tiles,'night',8),{x:3,y:3});
  for (const mode of ['day','dusk','rain_night','aurora_night','misty_dawn']) {
    assert.equal(planDreamTapir(tiles,mode,8),undefined);
  }
  assert.equal(planDreamTapir([tile(3,3,'spring'),tile(100,0)],'night',8),undefined);
});

function run(visit,ms,{seen = true, quiet = false, card = false}={}) {
  return Array.from({length:ms / 50},()=>visit.advance(50,true,seen,quiet,card)).filter(Boolean);
}

test('first encounter only counts continuous painted time; a clipped or covered canvas cannot award', () => {
  const visit = new DreamTapirVisit();
  assert.deepEqual(run(visit,350),[]);
  assert.deepEqual(run(visit,600,{seen:false}),[]);
  assert.deepEqual(run(visit,350),[]);
  assert.deepEqual(run(visit,50),['first']);
  assert.deepEqual(run(visit,500),[]);
});

test('first encounter in quiet mode does not immediately grant alternate art; next quiet entry replays', () => {
  const visit = new DreamTapirVisit();
  assert.deepEqual(run(visit,400,{quiet:true}),['first']);
  assert.deepEqual(run(visit,6000,{quiet:true,card:true}),[]);
  assert.equal(visit.dreaming,false);
  assert.deepEqual(run(visit,50,{card:true}),[]);
  assert.deepEqual(run(visit,2500,{quiet:true,card:true}),[]);
  assert.deepEqual(run(visit,100,{quiet:true,card:true}),['dream']);
  assert.deepEqual(run(visit,6000,{quiet:true,card:true}),[]);
  run(visit,50,{card:true});
  assert.deepEqual(run(visit,3200,{quiet:true,card:true}),['dream']);
});

test('closing view mid-animation resets progress without granting hidden art', () => {
  const visit = new DreamTapirVisit();
  const q = {quiet:true,card:true};
  assert.deepEqual(run(visit,2550,q),[]);
  assert.deepEqual(run(visit,100,{...q,seen:false}),[]);
  assert.equal(visit.phase,0);
  assert.deepEqual(run(visit,2550,q),[]);
  assert.deepEqual(run(visit,50,q),['dream']);
});
