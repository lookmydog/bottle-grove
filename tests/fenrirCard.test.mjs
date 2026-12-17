import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

const id = 'fenrir';
const spring = { x: 2, y: 2, facilityId: 'spring', level: 1 };
const tree = { x: 2, y: 3, facilityId: 'ancient_tree', level: 1 };
let vite, storage, config, cards, visitor, calculator;
before(async () => {
  vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] } });
  [storage, { TERRARIUM_CONFIG: config }, cards, visitor, calculator] = await Promise.all([
    '/src/storage/saveStorage.ts', '/src/config/terrariumConfig.ts', '/src/engine/cardSystem.ts',
    '/src/engine/visitorSystem.ts', '/src/engine/terrariumCalculator.ts'
  ].map(path => vite.ssrLoadModule(path)));
});
after(async () => { await vite?.close(); });

test('Fenrir needs a night setting and an orthogonally adjacent ancient tree and spring', () => {
  const save = storage.createInitialSaveData();
  for (const [ambience, tiles] of [['day', [spring, tree]], ['night', [spring]], ['aurora_night', [spring, { ...tree, x: 3 }]]]) {
    const wrong = { ...save, ambience, tiles };
    assert.notEqual(visitor.trySpawnBubble(wrong, []).cardId, id);
    assert.equal(cards.recordCardInteraction(wrong, id).updatedSave, wrong);
  }
  for (const ambience of ['night', 'aurora_night']) {
    const ready = { ...save, ambience, tiles: [spring, tree] };
    const bubble = visitor.trySpawnBubble(ready, [], 100);
    assert.equal(bubble.cardId, id);
    assert.deepEqual([bubble.gridX, bubble.gridY], [spring.x, spring.y]);
    assert.notEqual(visitor.trySpawnBubble(ready, [bubble], 101).cardId, id);
    assert.equal(visitor.trySpawnBubble(ready, [bubble], bubble.expiresAt).cardId, id);
  }
});

test('Four visits cover both artwork milestones; no further guaranteed visits once enough shards are earned', () => {
  const initial = { ...storage.createInitialSaveData(), ambience: 'night', tiles: [spring, tree] };
  let save = initial;
  for (let i = 0; i < 4; i++) {
    const bubble = visitor.trySpawnBubble(save, [], 200 + i);
    assert.equal(bubble.cardId, id);
    save = cards.recordCardInteraction(save, bubble.cardId).updatedSave;
    if (i === 0) assert.equal(save.cards[id].stars, 1);
    if (i === 1) {
      save = cards.upgradeCardStar(save, id).updatedSave;
      assert.equal(save.cards[id].stars, 2);
    }
  }
  assert.notEqual(visitor.trySpawnBubble(save, []).cardId, id);
  save = cards.upgradeCardStar(save, id).updatedSave;
  assert.equal(save.cards[id].stars, 3);
  assert.deepEqual(storage.verifySaveBackup(storage.exportSaveToBase64(save)).cards[id], save.cards[id]);
  assert.deepEqual(save.resources, initial.resources);
  assert.deepEqual(calculator.aggregateCardAndAlbumModifiers(save.cards), calculator.aggregateCardAndAlbumModifiers(initial.cards));
  assert.equal(cards.countUnlockedCards(save.cards), 0);
  assert.equal(config.albums.flatMap(a => a.cardIds).length, 24);
  assert.ok(config.albums.find(a => a.id === 'album_starlight').bonusCardIds.includes(id));
});
