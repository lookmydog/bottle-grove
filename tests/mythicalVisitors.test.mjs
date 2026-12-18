import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite, storage, config, mythical, system, visitor, calculator, art;
before(async () => {
  vite = await createServer({server: {middlewareMode: true, hmr: false}, appType: 'custom',
    optimizeDeps: {noDiscovery: true, include: []}});
  [storage, {TERRARIUM_CONFIG: config}, mythical, system, visitor, calculator, art] = await Promise.all(
    ['storage/saveStorage','config/terrariumConfig','engine/mythicalVisitors','engine/cardSystem',
      'engine/visitorSystem','engine/terrariumCalculator','ui/maxStarArt'].map(p => vite.ssrLoadModule('/src/'+p+'.ts')));
});
after(async () => { await vite?.close(); });

test('mythical sightings must be ordered; replays do not earn shards, BE, or replace first sighting time', () => {
  const initial = storage.createInitialSaveData(1000);
  const change = mythical.witnessMythicalVisitor;
  let save = initial;
  for (const id of ['dream_tapir','qingluan','luoji']) {
    assert.equal(change(save.cards,id,3,2000),save.cards);
    save = {...save,cards:change(save.cards,id,1,3000)};
    assert.equal(save.cards[id].stars,1);
    assert.equal(art.getMaxStarArt(id,save.cards[id]).status,'locked');
    assert.equal(change(save.cards,id,1,4000),save.cards);
    assert.equal(system.upgradeCardStar(save,id).ok,false);
    assert.equal(system.recordCardInteraction(save,id).updatedSave,save);
    if (id === 'luoji') {
      assert.equal(change(save.cards,id,3,4500),save.cards);
      save = {...save,cards:change(save.cards,id,2,4600)};
      assert.equal(art.getMaxStarArt(id,save.cards[id]).status,'locked');
    } else {
      assert.equal(change(save.cards,id,2,4600),save.cards);
    }
    save = {...save,cards:change(save.cards,id,3,5000)};
    assert.equal(save.cards[id].firstMetAt,3000);
    assert.equal(save.cards[id].shards,0);
    assert.equal(art.getMaxStarArt(id,save.cards[id]).status,'ready');
    assert.equal(change(save.cards,id,3,6000),save.cards);
  }
  const restored = storage.verifySaveBackup(storage.exportSaveToBase64(save));
  for (const id of Object.keys(mythical.MYTHICAL_VISITORS)) assert.deepEqual(restored.cards[id],save.cards[id]);
  assert.deepEqual(save.resources,initial.resources);
  assert.deepEqual(calculator.aggregateCardAndAlbumModifiers(save.cards),calculator.aggregateCardAndAlbumModifiers(initial.cards));
  assert.equal(system.countUnlockedCards(save.cards),0);
});

test('new bonus cards have both files but do not enter main sets or random bubble game',async () => {
  const starlight = config.albums.find(a => a.id === 'album_starlight');
  const save = storage.createInitialSaveData();
  assert.equal(config.albums.flatMap(a => a.cardIds).length,24);
  const ids=Object.keys(mythical.MYTHICAL_VISITORS);
  for (const id of ids) {
    assert.ok(starlight.bonusCardIds.includes(id));
    assert.ok(!config.albums.flatMap(a => a.cardIds).includes(id));
    for (const path of ['public/cards/'+id+'.jpg','public/art/max-star/'+id+'-max.jpg']) assert.ok((await stat(path)).size>10000);
  }
  for (let i=0;i<100;i++) assert.ok(!ids.includes(visitor.pickEligibleVisitorCard(save).id));
});
