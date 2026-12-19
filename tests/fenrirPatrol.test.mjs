import assert from 'node:assert/strict';
import {test} from 'node:test';
import {planFenrirPatrol,fenrirPose} from '../src/engine/fenrirPatrol.ts';

const tile=(facilityId,x,y)=>({facilityId,x,y,level:1});
const tree=tile('ancient_tree',2,3),spring=tile('spring',3,3);
const p=(x,y)=>({x,y});

test('natural patrol uses orthogonally adjacent tree and spring in both night ambiences, without a card requirement',()=>{
  for(const ambience of ['day','dusk','rain_night','mist_dawn']) assert.equal(planFenrirPatrol([tree,spring],ambience,8),undefined);
  assert.equal(planFenrirPatrol([tree,tile('spring',3,4)],'night',8),undefined);
  assert.equal(planFenrirPatrol([tree],'night',8),undefined);
  for(const ambience of ['night','aurora_night']) {
    const scene=planFenrirPatrol([tree,spring],ambience,8);
    assert.equal(scene.mode,'spring');
    assert.deepEqual(scene.trail,[p(2,3),p(3,3)]);
    assert.equal(fenrirPose(scene,1900).phase,'reflection');
  }
});

test('moving the same lamp near the spring changes the stop from reflection to shaking off frost',()=>{
  const far=tile('lantern',5,4);
  const near=tile('lantern',5,3);
  assert.equal(planFenrirPatrol([tree,spring,far],'night',8).mode,'spring');
  const scene=planFenrirPatrol([tree,spring,near],'night',8);
  assert.deepEqual(scene.destination,p(5,3));
  assert.equal(scene.mode,'lantern');
  assert.equal(fenrirPose(scene,4494).phase,'shake');
  assert.equal(fenrirPose(scene,4494).frame,3);
});

test('full 64-cell gardens keep their layout and select an order-independent route through tile margins',()=>{
  const lamp=tile('lantern',5,3);
  const tiles=Array.from({length:64},(_,i)=>[tree,spring,lamp].find(t=>t.x===i%8&&t.y===i>>3)??tile('sanctuary',i%8,i>>3));
  const before=structuredClone(tiles),scene=planFenrirPatrol(tiles,'aurora_night',8);
  assert.deepEqual(tiles,before);
  assert.deepEqual(planFenrirPatrol([...tiles].reverse(),'aurora_night',8),scene);
  assert.equal(scene.trail.length,4);
  for (let i=1;i<scene.trail.length;i++){
    const a=scene.trail[i-1],b=scene.trail[i];
    assert.equal(Math.abs(a.x-b.x)+Math.abs(a.y-b.y),1);
  }
});

test('patrol moves out, rests, walks back, and repeats; reduced motion stays at the stop',()=>{
  const scene=planFenrirPatrol([tree,spring],'night',8);
  assert.equal(fenrirPose(scene,120).phase,'patrol');
  assert.equal(fenrirPose(scene,380).frame,1);
  assert.equal(fenrirPose(scene,7300).phase,'reflection');
  assert.equal(fenrirPose(scene,7900).phase,'return');
  assert.equal(fenrirPose(scene,9101).phase,'patrol');
  assert.deepEqual(fenrirPose(scene,0,true),fenrirPose(scene,8000,true));
  assert.deepEqual(fenrirPose(scene,0,true).cell,p(3,3));
});
