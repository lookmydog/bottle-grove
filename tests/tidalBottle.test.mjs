import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
const {
  buyTidalBottle, createTidalBottle, editTidalBottle, normalizeTidalBottle, tidalEffects,
  tideCovers, TIDAL_BOTTLE_COST,
} = await vite.ssrLoadModule('/src/engine/tidalBottle.ts');
const { createInitialSaveData, exportSaveToBase64, verifySaveBackup, previewOfflineReward } =
  await vite.ssrLoadModule('/src/storage/saveStorage.ts');

test.after(() => vite.close());

test('tidal bottle is a single unlock and starts with an editable private layout', () => {
  assert.equal(buyTidalBottle(undefined, TIDAL_BOTTLE_COST - 1), null);
  assert.equal(buyTidalBottle(undefined, Infinity), null);
  const result = buyTidalBottle(undefined, TIDAL_BOTTLE_COST + 123);
  assert.equal(result.balance, 123);
  assert.equal(result.bottle.tiles.length, 8);
  assert.equal(buyTidalBottle(result.bottle, 1_000_000), null);
  const clone = createTidalBottle();
  clone.tiles[0].x = 7;
  assert.equal(result.bottle.tiles[0].x, 2);
});

test('conditions depend on waterline and placement, not merely switching tide', () => {
  const model = createTidalBottle();
  assert.ok(!tideCovers({ x: 4, y: 4 }, 'low'));
  assert.ok(tideCovers({ x: 4, y: 4 }, 'high'));
  assert.equal(tidalEffects(model).hermit.x, 3);
  assert.ok(!tidalEffects(model).jelly);
  const high = editTidalBottle(model, { type: 'tide', tide: 'high' });
  assert.ok(!tidalEffects(high).hermit);
  assert.equal(tidalEffects(high).jelly.x, 4);
  assert.equal(tidalEffects(high).reflections.length, 1);
  const move = editTidalBottle(high, { type: 'move', from: { x: 4, y: 5 }, to: { x: 0, y: 0 } });
  assert.equal(tidalEffects(move).reflections.length, 0);
  assert.equal(tidalEffects(move).jelly, undefined);
});

test('swaps in a full grid do not overwrite anything or change original snapshots', () => {
  const tiles = Array.from({ length: 64 }, (_, i) => ({ x: i % 8, y: i >> 3, kind: i === 0 ? 'rock' : 'reed' }));
  const original = { tide: 'low', tiles };
  const moved = editTidalBottle(original, { type: 'move', from: { x: 0, y: 0 }, to: { x: 7, y: 7 } });
  assert.equal(moved.tiles.length, 64);
  assert.equal(moved.tiles.find(t => t.x === 7 && t.y === 7).kind, 'rock');
  assert.equal(moved.tiles.find(t => t.x === 0 && t.y === 0).kind, 'reed');
  assert.equal(original.tiles[0].kind, 'rock');
});

test('normalization rejects invalid tiles, deduplicates coordinates, and preserves empty owned bottle', () => {
  assert.equal(normalizeTidalBottle(undefined), undefined);
  assert.equal(normalizeTidalBottle({ owned: true }), undefined);
  assert.deepEqual(normalizeTidalBottle({ tide: 'bad', tiles: [null, { x: 8, y: 1, kind: 'pool' },
    { x: 0, y: 1, kind: 'bad' }, { x: 2, y: 2, kind: 'wood', resources: 9999 },
    { x: 2, y: 2, kind: 'pool' }] }), { tide: 'low', tiles: [{ x: 2, y: 2, kind: 'wood' }] });
  assert.deepEqual(normalizeTidalBottle({ tide: 'high', tiles: [] }), { tide: 'high', tiles: [] });
});

test('backup carries tidal layout without changing the two ordinary bottles or their offline income', () => {
  const base = createInitialSaveData(0);
  base.tiles = [{ x: 3, y: 3, level: 3, facilityId: 'spring' }];
  base.bottlePair = { active: 'original', parked: { ambience: 'day', tiles: [{ x: 5, y: 5, level: 1, facilityId: 'lantern' }] } };
  const tidalBottle = createTidalBottle();
  const normal = verifySaveBackup(exportSaveToBase64(base), 0);
  const themed = verifySaveBackup(exportSaveToBase64({ ...base, tidalBottle }), 0);
  assert.deepEqual(themed.tidalBottle, tidalBottle);
  assert.equal(normal.tidalBottle, undefined);
  assert.deepEqual(themed.tiles, normal.tiles);
  assert.deepEqual(themed.bottlePair, normal.bottlePair);
  assert.deepEqual(themed.observations, normal.observations);
  assert.deepEqual(previewOfflineReward(themed, 8 * 3600e3), previewOfflineReward(normal, 8 * 3600e3));
});
