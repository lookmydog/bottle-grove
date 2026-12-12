import assert from 'node:assert/strict';
import test from 'node:test';
import { firstDiscovery, homecomingStage, LODGE_BLUEPRINT } from '../src/engine/bottleJourney.ts';

const tile = (facilityId, x, y) => ({ facilityId, x, y, level: 1 });
const frog = { bottle: 'original', firstSeenAt: 1 };
const base = {
  ambience: 'day', tiles: [tile('ancient_tree', 4, 3), tile('spring', 3, 3)],
  cards: {}, unlockedBlueprintIds: []
};

test('starter guide uses the real frog habitat and changes to a journal prompt after discovery', () => {
  assert.equal(firstDiscovery(base, 8), 'rain');
  assert.equal(firstDiscovery({ ...base, tiles: [tile('ancient_tree', 4, 3), tile('spring', 3, 2)] }, 8), 'layout');
  assert.equal(firstDiscovery({ ...base, observations: { frog } }, 8), 'journal');
  assert.equal(firstDiscovery({ ...base, observations: { frog }, firstDiscoveryDismissed: true }, 8), null);
});

test('the opening guide stays out of the way for returning players with other discoveries', () => {
  assert.equal(firstDiscovery({ ...base, observations: { dewdrop_deer: frog } }, 8), null);
  assert.equal(firstDiscovery({ ...base, cards: { a: { unlocked: true }, b: { unlocked: true }, c: { unlocked: true } } }, 8), null);
  assert.equal(firstDiscovery({ ...base, bottlePair: { active: 'second' } }, 8), null);
});

test('homecoming follows bottle, blueprint, facilities, route and weather gates in order', () => {
  assert.equal(homecomingStage(base, 8), 'bottle');
  const pair = { ...base, bottlePair: { active: 'original' } };
  assert.equal(homecomingStage(pair, 8), 'blueprint');
  const blueprint = { ...pair, unlockedBlueprintIds: [LODGE_BLUEPRINT] };
  assert.equal(homecomingStage(blueprint, 8), 'switch');
  const second = { ...blueprint, bottlePair: { active: 'second' } };
  assert.equal(homecomingStage(second, 8), 'build');
  const layout = { ...second, tiles: [
    tile('ancient_tree', 1, 3), tile('lantern', 3, 3), tile(LODGE_BLUEPRINT, 5, 3)
  ] };
  const wall = Array.from({ length: 8 }, (_, y) => tile('spring', 4, y));
  assert.equal(homecomingStage({ ...layout, tiles: [...layout.tiles, ...wall] }, 8), 'path');
  assert.equal(homecomingStage(layout, 8), 'rain');
  assert.equal(homecomingStage({ ...layout, ambience: 'rain_night' }, 8), 'ready');
  assert.equal(homecomingStage({ ...layout, ambience: 'rain_night', observations: { moonshadow_home: frog } }, 8), 'ready');
});
