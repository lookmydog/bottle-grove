import assert from 'node:assert/strict';
import test from 'node:test';
import { brushCloudPainting,cloudHit,editCloudPosition,newCloudPainting,normalizeCloudPainting,normalizeCloudNest } from '../src/engine/cloudNest.ts';

test('grabbing the middle moves a cloud; pulling the edge stretches without shrinking the opposite edge as much',()=>{
  const paint=newCloudPainting(),original=structuredClone(paint[0]);
  const center=cloudHit(paint,{x:223,y:101});
  assert.deepEqual(center,{index:0,edge:0});
  assert.deepEqual(cloudHit(paint,{x:286,y:101}),{index:0,edge:1});
  editCloudPosition(paint[0],original,{x:40,y:30},0,86);
  assert.deepEqual(paint[0],{...original,x:263,y:131});
  editCloudPosition(paint[0],original,{x:80,y:0},1,86);
  assert.ok(paint[0].stretch>1.5&&paint[0].x>223);
});

test('one swift brush stroke cuts a continuous opening, which follows the cloud after moving it',()=>{
  const paint=newCloudPainting();
  assert.equal(brushCloudPainting(paint,{x:155,y:102},{x:265,y:102}),true);
  assert.ok(paint[0].cuts.length>=10);
  assert.equal(cloudHit(paint,{x:223,y:101}),undefined);
  const origin=structuredClone(paint[0]);
  editCloudPosition(paint[0],origin,{x:50,y:-14},0,86);
  assert.deepEqual(paint[0].cuts,origin.cuts);
  assert.equal(cloudHit(paint,{x:273,y:87}),undefined);
  const before=JSON.stringify(paint);
  assert.equal(brushCloudPainting(paint,{x:385,y:360},{x:395,y:359}),false);
  assert.equal(JSON.stringify(paint),before);
});

test('cloud painting is bounded and can be restored alongside legacy layout fields',()=>{
  const paint=newCloudPainting();
  paint[0].x=Infinity;
  paint[0].y=900;
  paint[0].stretch=-1;
  paint[0].cuts=[...Array(300).fill({x:0,y:1}),{x:NaN,y:2}];
  const save=normalizeCloudNest({wind:'rising',layout:{bell:'crown'},seen:['crown'],painting:paint});
  assert.equal(save.wind,'rising');
  assert.deepEqual(save.seen,['crown']);
  assert.equal(save.painting[0].x,223);
  assert.equal(save.painting[0].y,276);
  assert.equal(save.painting[0].stretch,.55);
  assert.equal(save.painting[0].cuts.length,159);
  assert.deepEqual(normalizeCloudPainting(save.painting),save.painting);
  assert.equal(normalizeCloudNest({seen:[]}).painting,undefined);
});
