import assert from 'node:assert/strict';
import test from 'node:test';
import {cloudShower,editCloudPosition,newCloudPainting} from '../src/engine/cloudNest.ts';
import {PUDDLE,VISIBLE_WATER,puddleContains,puddleWater,rainsIntoPuddle} from '../src/engine/cloudPuddle.ts';

test('the real cottage shower fills its moss hollow, but remote and intercepted rain cannot',()=>{
  const painting=newCloudPainting();
  editCloudPosition(painting[0],{...painting[0]},{x:-107,y:39},0,1);
  assert.equal(rainsIntoPuddle(cloudShower(painting)),true);
  assert.equal(rainsIntoPuddle({x:350,y:132,width:49,strength:1}),false);
  assert.equal(rainsIntoPuddle({x:71,y:91,width:36,strength:1}),false);
  assert.equal(rainsIntoPuddle(undefined),false);
});

test('the puddle fills gradually, persists after rain stops, shrinks and can refill',()=>{
  const brief=puddleWater(0,true,100);
  assert.ok(brief<VISIBLE_WATER);
  const filled=puddleWater(brief,true,1500);
  assert.equal(filled,1);
  const ebb=puddleWater(filled,false,15000);
  assert.ok(ebb>=VISIBLE_WATER&&ebb<filled);
  assert.equal(puddleWater(ebb,true,1500),1);
  assert.equal(puddleWater(ebb,false,15000),0);
});

test('the forgiving touch target stays on the moss bank, well away from the cloud controls',()=>{
  assert.equal(puddleContains(PUDDLE),true);
  assert.equal(puddleContains({x:PUDDLE.x+18,y:PUDDLE.y-6}),true);
  assert.equal(puddleContains({x:99,y:250}),false);
  assert.equal(puddleContains({x:40,y:205}),false);
});
