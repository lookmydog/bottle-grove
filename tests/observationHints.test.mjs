import assert from 'node:assert/strict';
import test from 'node:test';
import { readyObservationHints } from '../src/engine/observationHints.ts';

const tile = (facilityId, x, y) => ({ facilityId, x, y, level: 1 });
const pond = tile('spring', 4, 2), tree = tile('ancient_tree', 3, 3);
const lamp = tile('lantern', 5, 3), home = tile('bp_hollow_oak_lodge', 4, 4);
const shroom = tile('bp_glowshroom_cluster', 4, 1), spring = tile('spring', 3, 2);

test('hints follow actual layout and distinguish rare transitions from ordinary weather', () => {
  const tiles = [pond, tree, lamp, home, shroom, spring];
  const before = readyObservationHints(tiles, 'dusk', 8);
  assert.match(before.moonshadow_home, /雨夜微光/);
  assert.match(before.moss_snail, /霧靄晨曦/);
  assert.match(before.aurora_ray, /極光夜空/);
  assert.match(before.dewdrop_deer, /先切.*雨夜微光.*晨光日間/);
  const rain = readyObservationHints(tiles, 'rain_night', 8);
  assert.match(rain.dewdrop_deer, /現在直接切到.*晨光日間/);
  assert.equal(rain.moonshadow_walk, undefined);
  const noLamp = readyObservationHints([pond, tree], 'day', 8);
  assert.match(noLamp.after_rain_reflection, /雨夜微光/);
  assert.equal(noLamp.dewdrop_deer, undefined);
});
