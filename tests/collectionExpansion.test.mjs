import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

const now = 1_800_000_000_000;
let vite, journal, postcards, storage;
before(async () => {
  vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] } });
  [journal, postcards, storage] = await Promise.all([
    '/src/engine/observationJournal.ts', '/src/engine/postcardSystem.ts', '/src/storage/saveStorage.ts'
  ].map(path => vite.ssrLoadModule(path)));
});
after(async () => { await vite?.close(); });

test('all 28 observations and 24 postcards round-trip without touching accumulated BE or old memories', () => {
  const notes = journal.OBSERVATION_NOTES.map(note => ({ kind: note.kind }));
  const cards = postcards.POSTCARD_CATALOG.map(card => card.id);
  assert.equal(new Set(notes.map(note => note.kind)).size, 28);
  assert.equal(new Set(cards).size, 24);
  const observed = journal.recordObservations(undefined, notes, 'original', now - 60_000);
  const initial = storage.createInitialSaveData(now);
  const save = {
    ...initial,
    resources: { bioEssence: 2_000_000 },
    observations: observed,
    unlockedPostcardIds: cards,
    postcardCounts: Object.fromEntries(cards.map((id, i) => [id, i === 0 ? 4 : 1])),
    extraMemories: { bird: { deliver: true, bathe: true }, deerBottles: { original: true } }
  };
  const restored = storage.verifySaveBackup(storage.exportSaveToBase64(save), now);
  assert.equal(restored.resources.bioEssence, save.resources.bioEssence);
  assert.deepEqual(restored.observations, observed);
  assert.deepEqual(restored.unlockedPostcardIds, cards);
  assert.deepEqual(restored.postcardCounts, save.postcardCounts);
  assert.deepEqual(restored.extraMemories, save.extraMemories);
});
