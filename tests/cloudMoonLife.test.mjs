import assert from 'node:assert/strict';
import test from 'node:test';
import {lightAtMoonBanks,moonLifeAt,sampleMoonBeams} from '../src/engine/cloudNest.ts';
const dark={flowers:false,fireflies:false};

test('the same moon rays illuminate both banks, and thick cloud blots both out',()=>{
  assert.deepEqual(moonLifeAt(lightAtMoonBanks(sampleMoonBeams(()=>0)),dark),{flowers:true,fireflies:true});
  assert.deepEqual(moonLifeAt(lightAtMoonBanks(sampleMoonBeams(()=>1)),dark),dark);
});

test('screening one half of the moon opens only the opposite garden region',()=>{
  const left=sampleMoonBeams(x=>Number(x>230));
  assert.deepEqual(moonLifeAt(lightAtMoonBanks(left),dark),{flowers:true,fireflies:false});
  const right=sampleMoonBeams(x=>Number(x<226));
  assert.deepEqual(moonLifeAt(lightAtMoonBanks(right),dark),{flowers:false,fireflies:true});
});

test('faint light is enough to keep a reaction steady, but shade closes the flower and dims the insects',()=>{
  const both={flowers:true,fireflies:true};
  assert.deepEqual(moonLifeAt({flowers:.22,fireflies:.22},dark),dark);
  assert.deepEqual(moonLifeAt({flowers:.22,fireflies:.22},both),both);
  assert.deepEqual(moonLifeAt({flowers:.1,fireflies:.1},both),dark);
});
