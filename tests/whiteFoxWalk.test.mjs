import assert from 'node:assert/strict';
import {test} from 'node:test';
import {planWhiteFoxWalk,whiteFoxPose} from '../src/engine/whiteFoxWalk.ts';

const tile=(facilityId,x,y)=>({facilityId,x,y,level:1});
const built=[tile('ancient_tree',2,2),tile('spring',3,2)];
const p=(x,y)=>({x,y});

test('a walk begins with a tree and spring at dusk, not a card, bubble or locked reward',()=>{
  assert.equal(planWhiteFoxWalk(built,'night',8),undefined);
  assert.equal(planWhiteFoxWalk([built[0]],'dusk',8),undefined);
  const walk=planWhiteFoxWalk(built,'dusk',8);
  assert.equal(walk.mode,'spring');
  assert.deepEqual(walk.trail,[p(2,2),p(3,2)]);
  assert.deepEqual(walk.destination,p(3,2));
});

test('the fox ignores distant lamps and choosing a nearer relevant lantern changes the destination',()=>{
  const far=tile('lantern',7,6),near=tile('lantern',4,2);
  assert.equal(planWhiteFoxWalk([...built,far],'dusk',8).mode,'spring');
  const walk=planWhiteFoxWalk([...built,far,near],'dusk',8);
  assert.equal(walk.mode,'lantern');
  assert.deepEqual(walk.destination,p(4,2));
  assert.deepEqual(walk.trail,[p(2,2),p(3,2),p(4,2)]);
});

test('a full bottle has a deterministic route through tile margins and no placement changes',()=>{
  const overrides=[tile('ancient_tree',0,0),tile('spring',7,6),tile('lantern',7,7)];
  const tiles=Array.from({length:64},(_,n)=>overrides.find(t=>t.x===n%8&&t.y===n>>3)??tile('sanctuary',n%8,n>>3));
  const before=structuredClone(tiles);
  const walk=planWhiteFoxWalk(tiles,'dusk',8);
  assert.deepEqual(planWhiteFoxWalk([...tiles].reverse(),'dusk',8),walk);
  assert.deepEqual(tiles,before);
  assert.deepEqual(walk.destination,p(7,7));
  for(let i=1;i<walk.trail.length;i++) {
    const a=walk.trail[i-1],b=walk.trail[i];
    assert.equal(Math.abs(a.x-b.x)+Math.abs(a.y-b.y),1);
  }
});

test('walk cycles through movement, rest, glance and return; reduced motion shows a settled fox',()=>{
  const {trail}=planWhiteFoxWalk(built,'dusk',8);
  assert.equal(whiteFoxPose(trail,400).phase,'walking');
  assert.equal(whiteFoxPose(trail,2000).step,2);
  assert.equal(whiteFoxPose(trail,4500).phase,'lookback');
  assert.equal(whiteFoxPose(trail,8000).phase,'returning');
  assert.deepEqual(whiteFoxPose(trail,0,true).cell,p(3,2));
  assert.equal(whiteFoxPose(trail,89000,true).phase,'resting');
});
