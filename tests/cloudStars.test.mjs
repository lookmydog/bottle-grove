import assert from 'node:assert/strict';
import test from 'node:test';
import {starlightThroughCloud} from '../src/engine/cloudNest.ts';

test('open sky, thin cloud and thick cloud have different deterministic starlight',()=>{
  assert.equal(starlightThroughCloud(0),1);
  assert.equal(starlightThroughCloud(.82),0);
  assert.equal(starlightThroughCloud(1),0);
  assert.ok(starlightThroughCloud(.25)>starlightThroughCloud(.55));
  assert.ok(starlightThroughCloud(.55)>0);
});
