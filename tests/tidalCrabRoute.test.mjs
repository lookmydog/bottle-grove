import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { createServer } from 'vite';

let vite, api, crab;
before(async () => {
  vite = await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
  api = await vite.ssrLoadModule('/src/engine/tidalBottle.ts');
  crab = await vite.ssrLoadModule('/src/engine/tidalCrabRoute.ts');
});
after(async () => { await vite?.close(); });
const route = (scene, returning = false) =>
  crab.tidalCrabRoute(scene, api.tidalSightings(scene).find(s=>s.id==='hermit')?.at, returning);
const positions = path => path.map(({x,y})=>[x,y]);

test('the demo moves only one wood tile and changes each walk via a different shell', () => {
  const a = crab.tidalCrabDemo(false), b = crab.tidalCrabDemo(true);
  assert.deepEqual(a.tiles.filter(p=>p.kind!=='wood'),b.tiles.filter(p=>p.kind!=='wood'));
  assert.deepEqual(positions(route(a,true)),[[4,4],[3,4],[2,4],[1,4]]);
  assert.deepEqual(positions(route(b,true)),[[4,4],[3,4],[3,3],[3,2]]);
  assert.deepEqual(route(a,true).map(p=>p.stop),['pool','rock','shell','wood']);
  assert.equal(api.collectTidalDiscovery(a,'hermit'),undefined);
});

test('an existing sighting still unlocks normally; afterward the crab can walk to wood farther away', () => {
  const scene = {...api.createTidalBottle(),tiles:api.createTidalBottle().tiles.slice(0,3)};
  const found = api.collectTidalDiscovery(scene,'hermit');
  assert.deepEqual(route(scene),route(found,true));
  const moved = api.editTidalBottle(found,{type:'move',from:{x:2,y:4},to:{x:1,y:4}});
  assert.equal(api.tidalSightings(moved).some(s=>s.id==='hermit'),false);
  assert.deepEqual(moved.discoveries,['hermit']);
  assert.deepEqual(positions(route(moved,true)),[[4,4],[3,4],[2,4],[1,4]]);
  assert.deepEqual(route(moved),[]);
  assert.deepEqual(route({...moved,tide:'high'},true),[]);
});

test('the crab cannot cross submerged sand or blocking furniture and waits beside the pool', () => {
  const scene = {tide:'low',tiles:[
    {x:6,y:5,kind:'rock'}, {x:5,y:5,kind:'pool'}, {x:7,y:5,kind:'reed'},
    {x:6,y:4,kind:'kelp'}, {x:6,y:6,kind:'wood'},
  ]};
  assert.equal(api.tideCovers({x:6,y:6},'low'),true);
  assert.deepEqual(positions(route(scene,true)),[[5,5],[6,5]]);
  const blocked = {...scene,tiles:[...scene.tiles,{x:4,y:5,kind:'wood'}]};
  assert.deepEqual(positions(route(blocked,true)),[[5,5],[6,5]]);
});
