import assert from 'node:assert/strict';
import { test } from 'node:test';
import { availableBottleStoryRoutes, planBottleStory } from '../src/engine/bottleStoryRoutes.ts';

const tile=(x,y,facilityId,level=1)=>({x,y,facilityId,level});
const spring=[tile(3,3,'ancient_tree'),tile(4,3,'spring'),tile(3,4,'lantern')];
const eave=[...spring,tile(4,4,'sanctuary')];

test('the same rainy bottle changes the short story by adding a nearby cottage',()=>{
  assert.equal(planBottleStory(spring,'rain_night',8),'spring');
  assert.equal(planBottleStory(eave,'rain_night',8),'eave');
  assert.equal(planBottleStory([...spring,tile(5,4,'sanctuary')],'rain_night',8),'spring');
  assert.equal(planBottleStory(eave,'day',8),undefined);
  assert.equal(planBottleStory(spring.filter(t=>t.facilityId!=='lantern'),'rain_night',8),undefined);
  assert.equal(planBottleStory([spring[0], spring[1], tile(2,2,'lantern')],'rain_night',8),undefined);
  assert.equal(planBottleStory([spring[0], spring[2], tile(4,2,'spring')],'rain_night',8),undefined);
});

test('the active scene never rewrites prior readings, which remain replayable with another layout',()=>{
  assert.deepEqual(availableBottleStoryRoutes(spring,'rain_night',8),['spring']);
  assert.deepEqual(availableBottleStoryRoutes(eave,'rain_night',8),['eave']);
  assert.deepEqual(availableBottleStoryRoutes(eave,'rain_night',8,{seen:['spring']}),['spring','eave']);
  assert.deepEqual(availableBottleStoryRoutes([],'day',8,{seen:['eave','invalid']}),['eave']);
});
