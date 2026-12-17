import assert from 'node:assert/strict';
import test from 'node:test';
import {planSeedDelivery} from '../src/engine/cloudNestDelivery.ts';

const layout={leaf:'eave',bell:'valley',pad:'shore'};
test('headwind needs a place to land and shelter for the second leg',()=>{
  const first=planSeedDelivery('returning',layout);
  assert.equal(first.end,'eave');
  assert.equal(first.delivered,false);
  const cloud=planSeedDelivery('returning',{...layout,pad:'cloud'});
  assert.deepEqual(cloud.legs,['cloudApproach','cloudTurn']);
  assert.equal(cloud.end,'cloud');
  assert.equal(cloud.delivered,false);
  const sheltered=planSeedDelivery('returning',{...layout,pad:'cloud',leaf:'gap'});
  assert.deepEqual(sheltered.legs,['cloudApproach','cloudCross']);
  assert.equal(sheltered.end,'lantern');
  assert.equal(sheltered.delivered,true);
});

test('high bell uses the updraft to cross without the pad; not in headwind',()=>{
  assert.equal(planSeedDelivery('rising',layout).delivered,false);
  const high={...layout,bell:'crown'};
  const result=planSeedDelivery('rising',high);
  assert.deepEqual(result.legs,['crownApproach','crownDown']);
  assert.equal(result.delivered,true);
  assert.equal(planSeedDelivery('returning',high).delivered,false);
});

test('tailwind takes the direct gap unless a leaf diverts the glide',()=>{
  assert.deepEqual(planSeedDelivery('outbound',layout).legs,['direct']);
  const leaf={...layout,leaf:'gap'};
  assert.equal(planSeedDelivery('outbound',leaf).delivered,false);
  assert.deepEqual(planSeedDelivery('outbound',{...leaf,pad:'cloud'}).legs,['cloudApproach','cloudCross']);
});
