import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { createServer } from 'vite';

let vite, calculator, backup, config;
const now = 1_732_000_000_000;
before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] }
  });
  calculator = await vite.ssrLoadModule('/src/engine/terrariumCalculator.ts');
  backup = await vite.ssrLoadModule('/src/storage/saveStorage.ts');
  ({ TERRARIUM_CONFIG: config } = await vite.ssrLoadModule('/src/config/terrariumConfig.ts'));
});
after(async () => { await vite?.close(); });

test('marginal bands keep beginner rates and remain strictly increasing at both thresholds', () => {
  const curve = calculator.applyBeProductionCurve;
  assert.equal(curve(0), 0);
  assert.equal(curve(100.5), 100.5);
  assert.equal(curve(150), 150);
  assert.equal(curve(151), 150.45);
  assert.equal(curve(600), 352.5);
  assert.equal(curve(601), 352.58);
  assert.equal(curve(1700), 440.5);
  assert.equal(+curve(3600).toFixed(2), 592.5);
  for (let raw = 1; raw <= 10_000; raw++) {
    assert.ok(curve(raw) > curve(raw - 1), 'Every increase in raw yield must still increase actual yield');
    assert.ok(curve(raw) <= raw, 'Diminishing returns must never increase the original rate');
  }
});

test('the starter save and first upgrade keep their raw rate; offline uses the same yield', () => {
  const initial = backup.createInitialSaveData(now);
  const { tiles, cards: cardsState } = initial;
  const mods = calculator.aggregateCardAndAlbumModifiers(cardsState);
  const calculate = (changed, extra = 0) =>
    calculator.calculateBePerMinute(changed, calculator.calculateEnvironmentStats(changed, mods), mods, extra);
  for (const changed of [tiles, tiles.map((tile, i) => i === 0 ? { ...tile, level: 2 } : tile)]) {
    const base = changed.reduce((sum, tile) => sum + config.facilities[tile.facilityId].levels[tile.level].baseBePerMin, 0);
    const env = calculator.calculateEnvironmentStats(changed, mods);
    const expected = +(base * (1 + Math.min(mods.harmonyBonusCap, env.harmony / config.harmonyDivisor))).toFixed(2);
    assert.equal(calculate(changed), expected);
    const offline = backup.previewOfflineReward({ ...initial, tiles: changed }, now + 8 * 3_600_000);
    assert.equal(offline.bePerMinute, expected);
    assert.equal(offline.maxOfflineHours, 6);
    assert.equal(offline.rewardBe, Math.floor(expected * 360 * 0.65));
  }
  assert.ok(calculate(tiles.map((tile, i) => i === 0 ? { ...tile, level: 2 } : tile)) > calculate(tiles));
});

test('half-full and mature gardens use the same curve online and in the offline claim preview', () => {
  const initial = backup.createInitialSaveData(now);
  const cards = Object.fromEntries(config.cards.map(card => [card.id, { unlocked: true, stars: 3, shards: 0, clicksOrEvents: 0 }]));
  const make = (count, level) => Array.from({ length: count }, (_, i) => ({
    x: i % 8, y: Math.floor(i / 8),
    facilityId: ['spring', 'ancient_tree', 'lantern', 'sanctuary'][i % 4],
    level
  }));
  const scenarios = [[make(32, 2), {}, 20_000], [make(64, 3), cards, 2_500_000]];
  const rates = scenarios.map(([tiles, activeCards, balance]) => {
    const save = { ...initial, resources: { bioEssence: balance }, tiles, cards: activeCards };
    const modifiers = calculator.aggregateCardAndAlbumModifiers(activeCards);
    const env = calculator.calculateEnvironmentStats(tiles, modifiers);
    const be = calculator.calculateBePerMinute(tiles, env, modifiers, 8);
    const offline = backup.previewOfflineReward(save, now + 8 * 3_600_000, 8);
    assert.equal(offline.bePerMinute, be);
    assert.equal(offline.effectiveMinutes, 480);
    assert.equal(offline.rewardBe, Math.floor(be * 480 * offline.offlineEfficiency));
    assert.equal(save.resources.bioEssence, balance);
    assert.equal(offline.maxOfflineHours, tiles.length === 64 ? 40 : 12);
    return be;
  });
  assert.ok(rates[0] > 150 && rates[0] < rates[1]);
});
