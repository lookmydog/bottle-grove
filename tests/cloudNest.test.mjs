import assert from 'node:assert/strict';
import test from 'node:test';
import {planCloudNest,rememberCloudLanding,canReadNestTale,NEST_TALE} from '../src/engine/cloudNest.ts';

test('moving the leaf changes the landing without changing the outbound wind',()=>{
  assert.equal(planCloudNest('outbound','eave').landing,'lantern');
  assert.equal(planCloudNest('outbound','gap').landing,'eave');
  assert.equal(planCloudNest('returning','gap').landing,'eave');
  assert.equal(planCloudNest('returning','eave').landing,'eave');
});

test('the short story needs both seen landings; repeated flights do not count as another landing',()=>{
  const empty=Object.freeze([]);
  const eave=rememberCloudLanding(empty,'eave');
  assert.deepEqual(empty,[]);
  assert.equal(canReadNestTale(eave),false);
  assert.equal(rememberCloudLanding(eave,'eave'),eave);
  assert.equal(canReadNestTale(rememberCloudLanding(eave,'lantern')),true);
  assert.equal(canReadNestTale(rememberCloudLanding(['lantern'],'eave')),true);
  assert.notDeepEqual(NEST_TALE.ending.wait,NEST_TALE.ending.invite);
});
