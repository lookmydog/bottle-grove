import assert from 'node:assert/strict';
import test from 'node:test';
import { planGardenVisitor, GARDEN_VISITOR_NOTES } from '../src/engine/gardenVisitors.ts';
const tile = (x,y,facilityId,level=1)=>({x,y,facilityId,level});
const cases = [
  ['spring','spring','day','glasswing_dragonfly'],
  ['ancient_tree','sanctuary','misty_dawn','mist_seed_fairy'],
  ['lantern','sanctuary','night','paper_lamp_gecko']
];
for (const [a,b,mode,kind] of cases) {
  test(kind + ' uses the actual facilities and orthogonal adjacency in the right weather', () => {
    const from=tile(3,3,a), right=tile(4,3,b,3), diagonal=tile(4,4,b), far=tile(5,3,b);
    assert.deepEqual(planGardenVisitor([right,from],mode,8), {
      kind,id:kind+':3,3:4,3',from:{x:3,y:3},to:{x:4,y:3}
    });
    for (const nonNeighbor of [diagonal,far,tile(3,3,b)]) assert.equal(planGardenVisitor([from,nonNeighbor],mode,8),null);
    assert.equal(planGardenVisitor([from,right],'rain_night',8),null);
    assert.equal(planGardenVisitor([tile(0,0,a),tile(-1,0,b)],mode,8),null);
    assert.equal(GARDEN_VISITOR_NOTES.find(n=>n.kind===kind)?.mode,mode);
  });
}
test('a fully occupied bottle can attract any of these visitors and moving the destination changes its route', () => {
  for (const [a,b,mode,kind] of cases) {
    const fill=(dest)=>Array.from({length:64},(_,i) => tile(i%8,i>>3, i===27 ? a : i===dest ? b : 'bp_glowshroom_cluster',3));
    assert.equal(planGardenVisitor(fill(28),mode,8)?.kind,kind);
    assert.notEqual(planGardenVisitor(fill(28),mode,8)?.id,planGardenVisitor(fill(35),mode,8)?.id);
  }
});
