import assert from 'node:assert/strict';
import {test} from 'node:test';
import {suspendBubbleExpiry,resumeBubbleExpiry} from '../src/engine/quietView.ts';

test('quiet view keeps only bubbles that had time left at entry, with the same time left on exit',()=>{
  const before = [{id:'expired',expiresAt:900},{id:'due',expiresAt:1000},{id:'ready',expiresAt:1500}];
  const saved = suspendBubbleExpiry(before,1000);
  assert.deepEqual(saved.map(b=>b.id),['ready']);
  const resumed = resumeBubbleExpiry(saved,1000,91000);
  assert.deepEqual(resumed,[{id:'ready',expiresAt:91500}]);
  assert.equal(before[2].expiresAt,1500);
  assert.deepEqual(resumeBubbleExpiry([],1000,91000),[]);
});

test('a backward device clock does not shorten a held bubble',()=>{
  const held=[{id:'one',expiresAt:11000}];
  assert.deepEqual(resumeBubbleExpiry(held,10000,8000),held);
});
