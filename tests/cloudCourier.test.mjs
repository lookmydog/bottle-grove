import assert from 'node:assert/strict';
import test from 'node:test';
import {courierClear,courierPoint,puddleMoonlight,puddleShade} from '../src/engine/cloudCourier.ts';
import {puddleWater} from '../src/engine/cloudPuddle.ts';

test('the courier measures a wide gap between the islands, not a single hole',()=>{
  assert.equal(courierClear(()=>0,false),true);
  assert.equal(courierClear(x=>x>244&&x<291?.9:0,false),false);
  assert.equal(courierClear((x,y)=>Math.abs(y-courierPoint((317-x)/225).y)<2?0:.9,false),false);
  assert.equal(courierClear(()=>.23,false),false);
  assert.equal(courierClear(()=>.23,true),true);
});

test('moonlight at the hollow, not the opposite bank, controls water retention',()=>{
  assert.equal(puddleMoonlight([{x:42,shade:0},{x:120,shade:1}],40),0);
  assert.equal(puddleMoonlight([{x:42,shade:1},{x:120,shade:0}],40),1);
  assert.equal(puddleShade(.20,true),true);
  assert.equal(puddleShade(.20,false),false);
  assert.equal(puddleWater(1,false,17000,false),0);
  assert.ok(puddleWater(1,false,17000,true)>.5);
  assert.equal(puddleWater(.3,true,300,true),puddleWater(.3,true,300,false));
});
