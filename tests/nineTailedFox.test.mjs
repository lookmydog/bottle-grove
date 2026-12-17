import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

const fox = 'nine_tailed_fox';
const tiles = [
  { x: 2, y: 2, facilityId: 'ancient_tree', level: 1 },
  { x: 2, y: 3, facilityId: 'spring', level: 1 }
];
let vite, storage, config, cards, calculator;
before(async () => {
  vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] } });
  [storage, { TERRARIUM_CONFIG: config }, cards, calculator] = await Promise.all([
    '/src/storage/saveStorage.ts', '/src/config/terrariumConfig.ts', '/src/engine/cardSystem.ts',
    '/src/engine/terrariumCalculator.ts'
  ].map(path => vite.ssrLoadModule(path)));
});
after(async () => { await vite?.close(); });

test('fox only progresses in dusk with an ancient tree and spring, then upgrades and survives backup', () => {
  const start = storage.createInitialSaveData();
  for (const wrong of [{ ...start, tiles, ambience: 'day' }, { ...start, ambience: 'dusk', tiles: tiles.slice(0, 1) }]) {
    assert.equal(cards.recordCardInteraction(wrong, fox, 3).updatedSave, wrong);
  }
  const eligible = { ...start, tiles, ambience: 'dusk' };
  const almost = cards.recordCardInteraction(eligible, fox, 2).updatedSave;
  assert.equal(almost.cards[fox].unlocked, false);
  const unlocked = cards.recordCardInteraction(almost, fox, 1);
  assert.equal(unlocked.newlyUnlockedCards[0].id, fox);
  let save = cards.recordCardInteraction(unlocked.updatedSave, fox, 18).updatedSave;
  save = cards.upgradeCardStar(save, fox).updatedSave;
  save = cards.upgradeCardStar(save, fox).updatedSave;
  assert.equal(save.cards[fox].stars, 3);
  assert.deepEqual(storage.verifySaveBackup(storage.exportSaveToBase64(save)).cards[fox], save.cards[fox]);
  assert.equal(save.resources.bioEssence, start.resources.bioEssence);
});

test('the bonus card is not needed for any existing album progress or reward and adds no BE modifiers', () => {
  const start = storage.createInitialSaveData();
  const required = config.albums.flatMap(album => album.cardIds);
  assert.equal(required.length, 24);
  assert.ok(!required.includes(fox));
  const star = config.albums.find(album => album.id === 'album_starlight');
  assert.deepEqual(star.bonusCardIds, [fox]);
  const unlocked = { unlocked: true, stars: 3, shards: 0, clicksOrEvents: 0 };
  const originalCards = Object.fromEntries(star.cardIds.map(id => [id, unlocked]));
  const bonusCards = { ...originalCards, [fox]: unlocked };
  assert.equal(cards.countUnlockedCards(bonusCards), star.cardIds.length);
  const reward = cards.syncCompletedAlbums({ ...start, cards: originalCards });
  assert.ok(reward.updatedSave.unlockedSkinIds.includes('skin_starlight_frame'));
  assert.deepEqual(calculator.aggregateCardAndAlbumModifiers(bonusCards),
    calculator.aggregateCardAndAlbumModifiers(originalCards));
});
