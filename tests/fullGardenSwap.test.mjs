import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { planFullGardenLight } from '../src/engine/fullGardenLight.ts';
import { pushUndoSnapshot, popUndoSnapshot } from '../src/engine/undoManager.ts';

test('the full garden swaps for free, changes the wave route, and undoes without losing a facility', async () => {
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { moveFacilityOnTile, isFullFacilityLayout } = await vite.ssrLoadModule('/src/engine/facilityActions.ts');
    const tiles = Array.from({ length: 64 }, (_, i) => ({
      x: i % 8, y: Math.floor(i / 8),
      facilityId: i === 18 ? 'spring' : i === 45 ? 'lantern' : 'ancient_tree',
      level: i === 45 ? 3 : 1
    }));
    const save = { resources: { bioEssence: 400 }, tiles };
    const from = { x: 5, y: 5 };
    const to = { x: 4, y: 4 };
    assert.equal(isFullFacilityLayout(tiles, 8), true);
    assert.equal(moveFacilityOnTile({ ...save, tiles: tiles.slice(0, 63) }, from, to).ok, false);
    assert.equal(isFullFacilityLayout([...tiles.slice(0, 63), tiles[0]], 8), false);
    const { ok, updatedSave } = moveFacilityOnTile(save, from, to);
    assert.equal(ok, true);
    assert.equal(updatedSave.resources.bioEssence, 400);
    assert.equal(updatedSave.tiles.length, 64);
    assert.deepEqual(updatedSave.tiles.find(t => t.facilityId === 'lantern'), { ...to, level: 3, facilityId: 'lantern' });
    assert.notEqual(planFullGardenLight('misty_dawn', 'day', tiles, 8).id,
      planFullGardenLight('misty_dawn', 'day', updatedSave.tiles, 8).id);
    const undo = pushUndoSnapshot([], save, 400, 'move', '交換設施');
    assert.deepEqual(popUndoSnapshot(undo, updatedSave).restoredSave, save);
  } finally { await vite.close(); }
});
