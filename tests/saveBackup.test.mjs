import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { createServer } from 'vite';

let vite, backup;
const now = 1_732_000_000_000;
before(async () => {
  vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  backup = await vite.ssrLoadModule('/src/storage/saveStorage.ts');
});
after(async () => { await vite?.close(); });

const pack = object => Buffer.from(JSON.stringify(object), 'utf8').toString('base64');
const unpack = code => JSON.parse(Buffer.from(code, 'base64').toString('utf8'));
function legacyChecksum(payload) {
  let hash = 2166136261;
  for (const char of JSON.stringify(payload).split('')) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

test('legacy v1 envelope verifies via original raw checksum and preserves save time', () => {
  const payload = { schemaVersion: 1, savedAt: now, lastActiveAt: now, ambience: 'day', resources: { bioEssence: 42 }, tiles: [], cards: {} };
  const code = pack({ app: 'bottle-grove', v: 1, payload, checksum: legacyChecksum(payload) });
  const save = backup.verifySaveBackup('\ufeff' + code + '\r\n', now + 999);
  assert.equal(save.savedAt, now);
  assert.equal(save.resources.bioEssence, 42);
  assert.equal(save.tiles.length, 0);
});

test('read-only verification handles both bottles and six large photos without IndexedDB', () => {
  const initial = backup.createInitialSaveData(now);
  const photos = Array.from({ length: 6 }, (_, i) => ({
    id: 'photo-' + i, bottle: i % 2 ? 'original' : 'second', bottleName: i % 2 ? '原始瓶' : '第二瓶',
    takenAt: now, image: 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from([255, 216, 255]), Buffer.alloc(50_960), Buffer.from([255, 217])]).toString('base64')
  }));
  const save = { ...initial,
    moonshadowKeepsakes: { original: { kind: 'leaf', lodge: { x: 2, y: 1 } }, second: { kind: 'stone', lodge: { x: 3, y: 2 } } },
    mistFestival: { owned: true, bottles: { original: { enabled: true, anchor: { x: 3, y: 3 } }, second: { enabled: false } } },
    duskBirdResident: { bottle: 'second', home: { x: 3, y: 3 } },
    extraMemories: { bird: { deliver: true, bathe: true }, deerBottles: { second: true } },
    waterDesignbook: { original: { chorus: { style: 'chorus', tiles: initial.tiles } } },
    gardenCommissions: {
      rain: { owned: true, bottles: { original: { enabled: true, anchor: { x: 5, y: 4 } } } },
      spores: { owned: true, bottles: { second: { enabled: true } } }
    },
    firstDiscoveryDismissed: true, tiles: [], resources: { bioEssence: 843205 },
    bottlePair: { active: 'second', parked: { tiles: initial.tiles, ambience: 'day' } },
    decor: { cards: photos }, unlockedPostcardIds: ['encounter'],
    cards: { ...initial.cards, frog_rain: { unlocked: true, stars: 3, shards: 0, clicksOrEvents: 0 } }
  };
  const code = backup.exportSaveToBase64(save);
  assert.ok(code.length > 500_000);
  const verified = backup.verifySaveBackup(code, now);
  assert.equal(verified.firstDiscoveryDismissed, true);
  assert.deepEqual(verified.duskBirdResident, save.duskBirdResident);
  assert.deepEqual(verified.mistFestival, save.mistFestival);
  assert.deepEqual(verified.gardenCommissions, save.gardenCommissions);
  assert.deepEqual(verified.waterDesignbook, save.waterDesignbook);
  assert.deepEqual(verified.extraMemories, save.extraMemories);
  assert.deepEqual(verified.moonshadowKeepsakes, save.moonshadowKeepsakes);
  assert.deepEqual(verified.decor.cards, photos);
  assert.deepEqual(backup.summarizeSaveBackup(verified), {
    savedAt: now, balance: 843205, originalTiles: 3, secondTiles: 0, cards: 1, postcards: 1, photos: 6
  });
  assert.throws(() => backup.verifySaveBackup(code.slice(0, 10_000)), /截斷/);
  const changed = unpack(code);
  changed.payload.resources.bioEssence++;
  assert.throws(() => backup.verifySaveBackup(pack(changed)), /校驗碼不符/);
  assert.throws(() => backup.verifySaveBackup('a'.repeat(backup.MAX_BACKUP_CHARS + 1)), /太大/);
  assert.throws(() => backup.verifySaveBackup(pack({ ...unpack(code), v: 2 })), /版本不相容/);
});

test('claim credits the shown offline amount, not a recalculation at the time of the tap', async () => {
  const openedAt = now + 214 * 60_000;
  const save = backup.createInitialSaveData(now);
  const shown = backup.previewOfflineReward(save, openedAt);
  assert.ok(shown.rewardBe > 0);
  const tappedAt = openedAt + 60 * 60_000;
  assert.ok(backup.previewOfflineReward(save, tappedAt).rewardBe > shown.rewardBe);

  let stored;
  let fail = true;
  const original = globalThis.indexedDB;
  globalThis.indexedDB = {
    open() {
      const req = { result: {
        close() {},
        transaction() {
          const tx = { objectStore: () => ({
            put(value) {
              queueMicrotask(() => {
                if (fail) tx.onabort();
                else { stored = value; tx.oncomplete(); }
              });
            }
          }) };
          return tx;
        }
      } };
      queueMicrotask(() => req.onsuccess());
      return req;
    }
  };
  try {
    await assert.rejects(backup.claimOfflineReward(save, shown, tappedAt), /寫入 IndexedDB 存檔失敗/);
    assert.equal(stored, undefined);
    fail = false;
    const credited = await backup.claimOfflineReward(save, shown, tappedAt);
    assert.equal(credited.resources.bioEssence, save.resources.bioEssence + shown.rewardBe);
    assert.equal(credited.lastActiveAt, tappedAt);
    assert.equal(backup.previewOfflineReward(credited, tappedAt).rewardBe, 0);
    assert.deepEqual(credited, stored);
  } finally {
    if (original === undefined) delete globalThis.indexedDB;
    else globalThis.indexedDB = original;
  }
});
