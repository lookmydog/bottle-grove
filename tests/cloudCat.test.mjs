import assert from 'node:assert/strict';
import test from 'node:test';
import {cloudCatRoutine,cloudShower,editCloudPosition,newCloudPainting} from '../src/engine/cloudNest.ts';

test('the cat shelters when the real overlap sends rain to the cottage, even with some light',()=>{
  const painting=newCloudPainting();
  editCloudPosition(painting[0],{...painting[0]},{x:-107,y:39},0,1);
  const local=cloudShower(painting);
  assert.ok(local);
  assert.equal(cloudCatRoutine(local,true),'sheltering');
  assert.equal(cloudCatRoutine(local,false),'sheltering');
});

test('right-bank rain or rain intercepted by the far canopy does not move the cat off a lit step',()=>{
  assert.equal(cloudCatRoutine({x:350,y:126,width:49,strength:1},true),'moonlit');
  assert.equal(cloudCatRoutine({x:77,y:95,width:37,strength:1},true),'moonlit');
  assert.equal(cloudCatRoutine({x:125,y:160,width:38,strength:.7},true),'sheltering');
});

test('after roof rain, merely clearing the rain is not the same as lighting the left bank',()=>{
  assert.equal(cloudCatRoutine(undefined,false),'porch');
  assert.equal(cloudCatRoutine(undefined,true),'moonlit');
});
