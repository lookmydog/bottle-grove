import test from 'node:test';
import assert from 'node:assert/strict';
import { MOONSHADOW_SAMPLE,MOONSHADOW_SAMPLE_SWAP,planMoonshadowRoutine } from '../src/engine/moonshadowRoutine.ts';
import { openBottleDraft,swapDraftTiles,prepareDraftApply } from '../src/engine/bottleDraft.ts';

const run = tiles=>planMoonshadowRoutine(tiles,'night',8);
test('a full garden needs one ordinary lamp swap to change from spring to lodge, without losing inventory',()=>{
  const base = openBottleDraft('original',MOONSHADOW_SAMPLE);
  assert.equal(base.tiles.length,64);
  const a=run(base.tiles);
  assert.equal(a.kind,'spring');
  assert.deepEqual(a.target,{x:1,y:4});
  const b=swapDraftTiles(base,MOONSHADOW_SAMPLE_SWAP.from,MOONSHADOW_SAMPLE_SWAP.to,8);
  const route=run(b.tiles);
  assert.equal(route.kind,'lodge');
  assert.deepEqual(route.target,{x:5,y:4});
  assert.notDeepEqual(a.path,route.path);
  assert.equal(run(base.tiles).kind,'spring');
  assert.deepEqual(prepareDraftApply(b,'original',base.tiles,8),b.tiles);
});

test('the route holds to adjacent grid seams and can be visited in a completely occupied copy',()=>{
  for (const plan of [run(MOONSHADOW_SAMPLE),run(swapDraftTiles(openBottleDraft('second',MOONSHADOW_SAMPLE),MOONSHADOW_SAMPLE_SWAP.from,MOONSHADOW_SAMPLE_SWAP.to,8).tiles)]) {
    const {path,tree,lantern,target} = plan;
    const vertex=p=>({x:p.x+.5,y:p.y+.5});
    assert.deepEqual(path[0],vertex(tree));
    assert.ok(path.some(p=>p.x===lantern.x+.5 && p.y===lantern.y+.5));
    assert.deepEqual(path.at(-1),vertex(target));
    assert.ok(path.every(p=>p.x>=.5&&p.x<=7.5&&p.y>=.5&&p.y<=7.5&&p.x%1===.5&&p.y%1===.5));
    path.slice(1).forEach((p,i)=>assert.equal(Math.abs(path[i].x-p.x)+Math.abs(path[i].y-p.y),1));
  }
});

test('star-night only; no ancient tree, no close destination, or a lamp beyond the board means no outing',()=>{
  assert.equal(planMoonshadowRoutine(MOONSHADOW_SAMPLE,'rain_night',8),null);
  assert.equal(planMoonshadowRoutine(MOONSHADOW_SAMPLE,'aurora_night',8),null);
  assert.equal(run(MOONSHADOW_SAMPLE.filter(x=>x.facilityId!=='ancient_tree')),null);
  assert.equal(run(MOONSHADOW_SAMPLE.map(x=>x.facilityId==='lantern'?{...x,x:8,y:7}:x)),null);
  assert.equal(run(MOONSHADOW_SAMPLE.filter(x=>x.facilityId==='ancient_tree'||x.facilityId==='spring')
    .concat({x:7,y:7,facilityId:'lantern',level:1})),null);
  assert.deepEqual(run(MOONSHADOW_SAMPLE),run([...MOONSHADOW_SAMPLE].reverse()));
});
