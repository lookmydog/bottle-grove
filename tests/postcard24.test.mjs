import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
const { POSTCARD_CATALOG, claimableFieldPostcardIds, claimFieldPostcard, getPostcardBonusBePerMin,
  rollBubblePostcard, rollOfflinePostcard } = await vite.ssrLoadModule('/src/engine/postcardSystem.ts');
const { createInitialSaveData, exportSaveToBase64, verifySaveBackup } =
  await vite.ssrLoadModule('/src/storage/saveStorage.ts');
const { OBSERVATION_NOTES } = await vite.ssrLoadModule('/src/engine/observationJournal.ts');
const { TIDAL_DISCOVERIES, collectTidalDiscovery, createTidalBottle, editTidalBottle } =
  await vite.ssrLoadModule('/src/engine/tidalBottle.ts');

test.after(() => vite.close());

const random = POSTCARD_CATALOG.filter(postcard => !postcard.field);
const field = POSTCARD_CATALOG.filter(postcard => postcard.field);
const record = { bottle: 'original', firstSeenAt: 456 };

test('catalog has nine legacy drops and fifteen unique field notes backed by valid discoveries', () => {
  assert.equal(random.length, 9);
  assert.equal(field.length, 15);
  assert.equal(new Set(POSTCARD_CATALOG.map(pc => pc.id)).size, 24);
  assert.equal(new Set(POSTCARD_CATALOG.map(pc => pc.code)).size, 24);
  const evidence = new Set();
  for (const { field: rule, bonusBePerMin } of field) {
    const known = rule.type === 'tidal'
      ? TIDAL_DISCOVERIES.some(item => item.id === rule.key)
      : OBSERVATION_NOTES.some(item => item.kind === rule.key);
    assert.ok(known, rule.key);
    assert.equal(bonusBePerMin, 0);
    evidence.add(rule.type + ':' + rule.key);
  }
  assert.equal(evidence.size, field.length);
  assert.equal(getPostcardBonusBePerMin({ unlockedPostcardIds: random.map(pc => pc.id) }), 8.1);
});

test('legacy bubble and offline rolls never award field postcards, even when all old designs are owned', () => {
  const save = { ...createInitialSaveData(100), unlockedPostcardIds: random.map(pc => pc.id) };
  const seededRoll = (i) => { let checks = 0; return () => checks++ === 0 ? 0 : i / 9; };
  for (let i = 0; i < random.length; i++) {
    const bubble = rollBubblePostcard(save, 'not_a_legacy_card', seededRoll(i));
    const offline = rollOfflinePostcard(save, { elapsedMinutes: 360, effectiveMinutes: 360, rewardBe: 100 }, seededRoll(i));
    assert.equal(bubble.postcard?.id, random[i].id);
    assert.equal(offline.postcard?.id, random[i].id);
    assert.equal(bubble.isFirstTime, false);
    assert.equal(offline.isFirstTime, false);
  }
  const fresh = createInitialSaveData(100);
  assert.equal(rollBubblePostcard(fresh, 'firefly', () => 0).postcard?.id, 'pc_firefly_lantern');
  assert.equal(rollBubblePostcard(fresh, 'firefly', () => 0.9).dropped, false);
});

test('claims use saved journal or tidal records, not preview or current matching layout, and cost nothing', () => {
  const save = createInitialSaveData(100);
  save.unlockedPostcardIds = ['pc_hedgehog_moss'];
  save.postcardCounts = { pc_hedgehog_moss: 3 };
  const layout = editTidalBottle(createTidalBottle(), { type: 'place', at: { x: 5, y: 4 }, kind: 'shell' });
  save.tidalBottle = layout;
  assert.deepEqual(claimableFieldPostcardIds(save), []);
  assert.equal(claimFieldPostcard(save, 'pc_tide_snail_letter'), undefined);
  assert.equal(claimFieldPostcard(save, 'pc_firefly_lantern'), undefined);
  save.tidalBottle = collectTidalDiscovery(layout, 'snail');
  assert.ok(save.tidalBottle);
  save.observations = { frog: record };
  assert.deepEqual(claimableFieldPostcardIds(save), ['pc_rain_frog_letter', 'pc_tide_snail_letter']);
  const first = claimFieldPostcard(save, 'pc_tide_snail_letter');
  assert.equal(first.isFirstTime, true);
  assert.equal(first.updatedSave.resources, save.resources);
  assert.equal(getPostcardBonusBePerMin(first.updatedSave), getPostcardBonusBePerMin(save));
  assert.deepEqual(first.updatedSave.postcardCounts, { pc_hedgehog_moss: 3, pc_tide_snail_letter: 1 });
  assert.deepEqual(save.postcardCounts, { pc_hedgehog_moss: 3 });
  assert.equal(claimFieldPostcard(first.updatedSave, 'pc_tide_snail_letter'), undefined);
  const restored = verifySaveBackup(exportSaveToBase64(first.updatedSave), 250);
  assert.deepEqual(restored.unlockedPostcardIds, ['pc_hedgehog_moss', 'pc_tide_snail_letter']);
  assert.deepEqual(restored.postcardCounts, first.updatedSave.postcardCounts);
  assert.deepEqual(claimableFieldPostcardIds(restored), ['pc_rain_frog_letter']);
});
