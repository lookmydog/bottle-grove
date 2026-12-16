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

test('the demo moves only one wood tile and moves the destination without replacing the landscape', () => {
  const a = crab.tidalCrabDemo(false), b = crab.tidalCrabDemo(true);
  assert.deepEqual(a.tiles.filter(p=>p.kind!=='wood'),b.tiles.filter(p=>p.kind!=='wood'));
  assert.deepEqual(positions(route(a,true)),[[4,4],[3,4],[2,4],[2,3]]);
  assert.deepEqual(positions(route(b,true)),[[4,4],[3,4],[3,3],[3,2],[4,2]]);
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
  assert.deepEqual(positions(route({...moved,tide:'high'},true)),[[3,4],[3,3],[2,3],[1,3],[1,4]]);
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

test('same home before and after flooding: the high route skips the flooded shell and uses the exposed rock',()=>{
  const low=crab.tidalCrabDemo(false);
  const high=crab.tidalCrabDemo(false,'high');
  assert.deepEqual(low.tiles,high.tiles);
  assert.deepEqual(positions(route(low,true)),[[4,4],[3,4],[2,4],[2,3]]);
  assert.deepEqual(positions(route(high,true)),[[3,4],[3,3],[2,3]]);
  assert.deepEqual(route(high,true).map(x=>x.stop),['stepping-rock','rock','wood']);
  assert.equal(api.tidalSightings(high).some(s=>s.id==='hermit'),false);
  assert.equal(api.collectTidalDiscovery(high,'hermit'),undefined);
  assert.deepEqual(route(high,false),[]);
});

test('adding one shallow rock reconnects a high-water route; deep stones and flooded wood cannot be used',()=>{
  const high={tide:'high',discoveries:['hermit'],tiles:[
    {x:3,y:4,kind:'rock'}, {x:4,y:4,kind:'pool'},
    {x:3,y:3,kind:'reed'}, {x:3,y:5,kind:'rock'}, {x:4,y:5,kind:'wood'},
    {x:2,y:4,kind:'shell'}, {x:1,y:4,kind:'wood'}
  ]};
  assert.deepEqual(positions(route(high,true)),[[3,4]]);
  const found=api.editTidalBottle(high,{type:'place',at:{x:2,y:4},kind:'rock'});
  const path=route(found,true);
  assert.deepEqual(positions(path),[[3,4],[2,4],[1,4]]);
  assert.deepEqual(path.map(p=>p.stop),['stepping-rock','stepping-rock','wood']);
  const deep=(p)=>p.y===5;
  assert.ok(path.every(p=>!deep(p)));
  assert.equal(crab.isTidalCrabSteppingRock({x:3,y:5},'high'),false);
  assert.deepEqual(found.discoveries,['hermit']);
});

test('a deep home stone without an adjacent exposed perch does not teleport the crab to an unrelated wood',()=>{
  const high={tide:'high',tiles:[
    {x:4,y:5,kind:'rock'},{x:4,y:6,kind:'pool'},{x:0,y:1,kind:'wood'}
  ]};
  assert.deepEqual(route(high,true),[]);
  const newPerch={...high,tiles:[...high.tiles,{x:4,y:4,kind:'rock'}]};
  const path=route(newPerch,true);
  assert.deepEqual(positions(path).slice(0,1),[[4,4]]);
  assert.equal(path[0].stop,'stepping-rock');
  assert.ok(path.every(p=>!api.tideCovers(p,'high')||p.stop==='stepping-rock'));
});
