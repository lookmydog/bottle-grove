import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

let vite, api, backup, art;
before(async () => {
  vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
  api = await vite.ssrLoadModule('/src/engine/tidalBottle.ts');
  backup = await vite.ssrLoadModule('/src/storage/saveStorage.ts');
  art = await vite.ssrLoadModule('/src/ui/tidalVisitorArt.ts');
});
after(async () => { await vite?.close(); });

const layouts = {
  hermit: ['low', ['rock',3,4], ['pool',4,4], ['wood',2,4]],
  jelly: ['high', ['pool',4,4], ['reed',4,5]],
  snail: ['low', ['shell',4,4], ['pool',4,5]],
  egret: ['low', ['reed',4,4], ['pool',3,4], ['pool',5,4]],
  star: ['low', ['rock',4,4], ['shell',4,5], ['shell',5,4], ['rock',5,5]],
  fox: ['low', ['wood',4,4], ['shell',4,5], ['reed',5,4]],
  moth: ['low', ['lamp',4,4], ['pool',4,5], ['rock',5,4], ['reed',3,4], ['wood',4,3]],
  seahorse: ['high', ['kelp',4,5], ['pool',4,4], ['rock',4,6]],
  ray: ['high', ['pool',4,5], ['pool',3,5], ['pool',5,5]],
  squid: ['high', ['glass',4,5], ['kelp',3,5], ['kelp',5,5]],
  eel: ['high', ['rock',3,5], ['rock',5,5], ['kelp',4,6]],
  moon: ['high', ['lamp',4,3], ['pool',4,4], ['shell',4,5]],
};
const model = ([tide,...fixtures]) => ({tide, tiles:fixtures.map(([kind,x,y])=>({kind,x,y}))});

test('each unique portrait has a valid habitat and rejects wrong tide or missing neighbor', () => {
  const portraits = new Set();
  assert.equal(api.TIDAL_DISCOVERIES.length, 12);
  for (const {id} of api.TIDAL_DISCOVERIES) {
    const scene = model(layouts[id]);
    assert.ok(api.tidalSightings(scene).some(s=>s.id === id), id);
    assert.ok(!api.tidalSightings({...scene,tide:scene.tide==='low'?'high':'low'}).some(s=>s.id === id), id);
    assert.ok(!api.tidalSightings({...scene,tiles:scene.tiles.slice(0,-1)}).some(s=>s.id === id), id);
    const svg=readFileSync(new URL('../public/art/tidal-discoveries/'+id+'.svg', import.meta.url), 'utf8');
    assert.match(svg,/<svg.*viewBox="0 0 360 450"/);
    assert.ok(svg.length > 4000);
    portraits.add(svg);
  }
  assert.equal(portraits.size, 12);
});
test('preview and editing do not collect; observation validates owned/current habitat and is idempotent', () => {
  assert.equal(api.collectTidalDiscovery(undefined, 'hermit'), undefined);
  const starting=api.buyTidalBottle(undefined, 100_000).bottle;
  assert.equal(starting.discoveries, undefined);
  const high=api.editTidalBottle(starting,{type:'tide',tide:'high'});
  assert.equal(high.discoveries, undefined);
  assert.equal(api.collectTidalDiscovery(high,'hermit'), undefined);
  const found=api.collectTidalDiscovery(high,'jelly');
  assert.deepEqual(found.discoveries,['jelly']);
  assert.equal(api.collectTidalDiscovery(found,'jelly'), undefined);
  assert.deepEqual(api.editTidalBottle(found,{type:'tide',tide:'low'}).discoveries,['jelly']);
});
test('backup preserves discoveries/new tiles and drops unknown or duplicate ids without touching BE', () => {
  const save=backup.createInitialSaveData();
  const scene={...model(layouts.moon),discoveries:['moon','moon','bad','hermit']};
  const changed={...save, resources:{bioEssence:177723},bottlePair:{active:'original',parked:{ambience:'day',tiles:[]}},tidalBottle:scene};
  const saved=backup.verifySaveBackup(backup.exportSaveToBase64(changed));
  assert.deepEqual(saved.tidalBottle.discoveries,['hermit','moon']);
  assert.deepEqual(saved.tidalBottle.tiles,scene.tiles);
  assert.deepEqual(saved.tiles,save.tiles);
  assert.equal(saved.resources.bioEssence,177723);
});


test('every eligible tide visitor appears before and after collection, with dedicated eel canvas', () => {
  const webps = new Set();
  for (const {id} of api.TIDAL_DISCOVERIES) {
    const modelBefore = model(layouts[id]);
    const modelAfter = api.collectTidalDiscovery(modelBefore,id);
    assert.deepEqual(api.tidalSightings(modelBefore),api.tidalSightings(modelAfter),id);
    const render = (scene) => art.tidalVisitorMarkup(api.tidalSightings(scene).map(item=>item.id));
    assert.equal(render(modelBefore),render(modelAfter),id);
    const marker = 'data-tidal-species="' + id + '"';
    const opposite = {...modelAfter,tide:modelAfter.tide==='low'?'high':'low'};
    assert.ok(!render(opposite).includes(marker),id);
    if (id==='eel') {
      assert.ok(!render(modelAfter).includes(marker),'eel stays with the original animation canvas');
      continue;
    }
    assert.ok(render(modelAfter).includes(marker),id);
    const sprite = readFileSync(new URL('../public'+art.tidalVisitorUrl(id),import.meta.url));
    assert.equal(sprite.toString('ascii',8,16),'WEBPVP8X',id);
    assert.ok((sprite[20]&16)!==0,id+' keeps alpha');
    webps.add(art.tidalVisitorUrl(id));
  }
  assert.equal(webps.size,11);
});

test('two species sharing one qualified tile both get their own board art', () => {
  const scene = model(['high',['pool',4,5],['pool',3,5],['pool',5,5],['reed',4,6]]);
  const here = api.tidalSightings(scene).filter(({at})=>at.x===4&&at.y===5).map(s=>s.id);
  assert.deepEqual(here,['jelly','ray']);
  const markup = art.tidalVisitorMarkup(here);
  assert.equal((markup.match(/data-tidal-species=/g)??[]).length,2);
});
