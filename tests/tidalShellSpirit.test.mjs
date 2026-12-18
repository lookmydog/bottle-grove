import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
const { createTidalBottle, tideCovers } = await vite.ssrLoadModule('/src/engine/tidalBottle.ts');
const { tidalShellSpiritScene } = await vite.ssrLoadModule('/src/engine/tidalShellSpirit.ts');
test.after(() => vite.close());

test('shell spirit has deterministic first sight, visible refuge and return to the same pool', () => {
  const low = createTidalBottle(), high = { ...low, tide: 'high' };
  const first = tidalShellSpiritScene(low, 0);
  assert.deepEqual([first.action, first.witness, first.to.kind], ['first', 1, 'rock']);
  const climb = tidalShellSpiritScene(high, 1);
  assert.deepEqual([climb.action, climb.witness, climb.from], ['climb', 2, first.to]);
  assert.notDeepEqual(climb.from, climb.to);
  assert.equal(tideCovers(climb.to, 'high'), false);
  const fish = tidalShellSpiritScene(low, 2);
  assert.deepEqual([fish.action, fish.witness, fish.to], ['fish', 3, first.pool]);
  assert.equal(tidalShellSpiritScene(low, 3).action, 'fish');
  assert.equal(tidalShellSpiritScene(low, 3).witness, undefined);
  assert.equal(tidalShellSpiritScene(high, 3).action, 'climb');
  assert.equal(tidalShellSpiritScene(high, 3).witness, undefined);
});

test('no reward out of sequence and no visitor without a tide-exposed rock beside a pool', () => {
  const low = createTidalBottle(), high = { ...low, tide: 'high' };
  assert.equal(tidalShellSpiritScene(high, 0).witness, undefined);
  assert.equal(tidalShellSpiritScene(low, 1).witness, undefined);
  assert.equal(tidalShellSpiritScene(high, 2).witness, undefined);
  assert.equal(tidalShellSpiritScene({ ...low, tiles: low.tiles.filter(t => t.kind !== 'pool') }, 0), undefined);
  assert.equal(tidalShellSpiritScene({ ...low, tiles: [
    { x: 2, y: 7, kind: 'rock' }, { x: 2, y: 6, kind: 'pool' },
  ] }, 0), undefined);
});

test('prefers an actual exposed rock destination and can use nearby dry shore on the default board', () => {
  const high = { ...createTidalBottle(), tide: 'high' };
  assert.equal(tidalShellSpiritScene(high, 1).naturalLedge, true);
  high.tiles.push({ x: 3, y: 3, kind: 'rock' });
  const climb = tidalShellSpiritScene(high, 1);
  assert.equal(climb.naturalLedge, false);
  assert.deepEqual(climb.to, { x: 3, y: 3, kind: 'rock' });
});
