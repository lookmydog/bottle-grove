import assert from 'node:assert/strict';
import test from 'node:test';
import {brushCloudPainting,cloudShower,cloudRainSurface,newCloudPainting} from '../src/engine/cloudNest.ts';

test('initial separated clouds and single-point grazes stay dry',()=>{
  const p=newCloudPainting();
  assert.equal(cloudShower(p),undefined);
  Object.assign(p[0],{x:222,y:135});
  assert.equal(cloudShower(p),undefined);
});
test('substantial overlap rains beneath the joined clouds and follows them; separating stops the shower',()=>{
  const p=newCloudPainting();
  Object.assign(p[0],{x:116,y:140});
  const left=cloudShower(p);
  assert.ok(left.x>80&&left.x<110);
  for(const c of p.slice(0,2))c.x+=150;
  const shifted=cloudShower(p);
  assert.ok(Math.abs(shifted.x-left.x-150)<1);
  p[0].y=70;
  assert.equal(cloudShower(p),undefined);
});
test('sweeping out the common patch stops rain rather than letting invisible clouds rain',()=>{
  const p=newCloudPainting();
  Object.assign(p[0],{x:116,y:140});
  assert.ok(cloudShower(p));
  for(const y of [113,132,151,169])brushCloudPainting(p,{x:46,y},{x:157,y});
  assert.equal(cloudShower(p),undefined);
});
test('drops land on the actual roof and leaves rather than passing through them',()=>{
  assert.deepEqual(cloudRainSurface(70,150),{y:209,type:'roof'});
  assert.equal(cloudRainSurface(70,70).type,'leaves');
  assert.equal(cloudRainSurface(354,116).type,'leaves');
  assert.equal(cloudRainSurface(204,146).type,'air');
  assert.equal(cloudRainSurface(320,160).type,'moss');
});
