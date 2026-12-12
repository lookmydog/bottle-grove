import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CAT_CARD, WATER_CARD, FROG_CARD, STRIDER_CARD, TIT_CARD, TREE_CARD, RESONANCE_CARDS,
  detectPairScene, readyResonanceRecipe, normalizeCardResonance, toggleResonanceCard
} from '../src/engine/cardResonance.ts';
import { detectHabitats } from '../src/engine/habitatSystem.ts';
import { switchBottle } from '../src/engine/bottleSystem.ts';

const unlocked = { [CAT_CARD]: { unlocked: true }, [WATER_CARD]: { unlocked: true } };
const tile = (facilityId, x, y) => ({ facilityId, x, y, level: 3 });
const tree = tile('ancient_tree', 2, 3);
const spring = tile('spring', 3, 2);
const near = [tree, spring, tile('lantern', 2, 5)];
const across = [tree, spring, tile('lantern', 4, 2)];
const variant = (layout, slots, climate = 'rain_night') =>
  detectHabitats(layout, climate, 8, slots).find(scene => scene.kind === 'moonshadow_cat');

test('only supported unlocked cards can be equipped; toggling is free and non-mutating', () => {
  assert.equal(toggleResonanceCard(undefined, {}, 'original', CAT_CARD), null);
  assert.equal(toggleResonanceCard(undefined, unlocked, 'original', 'other'), null);
  const solo = toggleResonanceCard(undefined, unlocked, 'original', CAT_CARD);
  const both = toggleResonanceCard(solo, unlocked, 'original', WATER_CARD);
  assert.deepEqual(solo.bottles, { original: [CAT_CARD] });
  assert.deepEqual(both.bottles.original, [CAT_CARD, WATER_CARD]);
  assert.deepEqual(toggleResonanceCard(both, unlocked, 'original', CAT_CARD).bottles.original, [WATER_CARD]);
});

test('loadouts stay with their bottle across a bottle swap; the remembered quote stays global', () => {
  const remembered = { bottles: { original: [CAT_CARD] }, sawMoonlitSpring: true };
  const equipped = toggleResonanceCard(remembered, unlocked, 'second', WATER_CARD);
  const switched = switchBottle({
    cardResonance: equipped, tiles: across, ambience: 'rain_night',
    bottlePair: { active: 'original', parked: { tiles: [], ambience: 'day' } }
  }, 'second');
  assert.deepEqual(switched.cardResonance, { bottles: { original: [CAT_CARD], second: [WATER_CARD] }, sawMoonlitSpring: true });
  assert.deepEqual(toggleResonanceCard(equipped, unlocked, 'original', CAT_CARD).bottles, { second: [WATER_CARD] });
});

test('old or invalid saves do not grant equipment; valid backup data is kept', () => {
  assert.equal(normalizeCardResonance(undefined, unlocked, true), undefined);
  const raw = { bottles: { original: [WATER_CARD, 'other', CAT_CARD, CAT_CARD], second: [WATER_CARD] }, sawMoonlitSpring: true };
  assert.deepEqual(normalizeCardResonance(raw, unlocked, true), {
    bottles: { original: [CAT_CARD, WATER_CARD], second: [WATER_CARD] }, sawMoonlitSpring: true
  });
  assert.deepEqual(normalizeCardResonance(raw, { [CAT_CARD]: unlocked[CAT_CARD] }, false), { bottles: { original: [CAT_CARD] } });
});

test('same pair and same facilities give different scenes after moving only the lantern', () => {
  const slots = [CAT_CARD, WATER_CARD];
  assert.equal(variant(near, slots)?.resonance, 'lamplight');
  assert.equal(variant(across, slots)?.resonance, 'moonlit_spring');
  assert.deepEqual(variant(across, slots)?.walk?.spring, { x: 3, y: 2 });
  assert.equal(variant(across, slots, 'night'), undefined);
});

test('base easter egg remains with no cards or just the water card', () => {
  const legacy = variant(across, []);
  assert.equal(legacy?.resonance, undefined);
  assert.ok(legacy?.walk?.spring);
  assert.deepEqual(variant(across, [WATER_CARD]), legacy);
  const single = variant(across, [CAT_CARD]);
  assert.equal(single?.resonance, 'lamplight');
  assert.notEqual(single?.id, legacy?.id);
  assert.deepEqual(single?.walk, legacy?.walk);
});

test('without a dry route past the spring, a full bottle can still show the lamp response', () => {
  const full = Array.from({ length: 64 }, (_, i) => tile('sanctuary', i % 8, Math.floor(i / 8)));
  full[0] = tile('ancient_tree', 0, 0);
  full[1] = tile('lantern', 1, 0);
  full[8] = tile('spring', 0, 1);
  const scene = variant(full, [CAT_CARD, WATER_CARD]);
  assert.equal(scene?.resonance, 'lamplight');
  assert.equal(scene?.walk, undefined);
});

test('two slots per bottle: a third card fails until a card is returned', () => {
  const locks = { ...unlocked, [FROG_CARD]: { unlocked: true }, [STRIDER_CARD]: { unlocked: true } };
  const cat = toggleResonanceCard(undefined, locks, 'original', CAT_CARD);
  const full = toggleResonanceCard(cat, locks, 'original', WATER_CARD);
  assert.equal(toggleResonanceCard(full, locks, 'original', FROG_CARD), null);
  assert.equal(toggleResonanceCard(full, locks, 'original', TREE_CARD), null);
  const second = toggleResonanceCard(full, locks, 'second', STRIDER_CARD);
  assert.deepEqual(second.bottles, { original: [CAT_CARD, WATER_CARD], second: [STRIDER_CARD] });
  const returned = toggleResonanceCard(second, locks, 'original', CAT_CARD);
  const swapped = toggleResonanceCard(returned, locks, 'original', FROG_CARD);
  assert.deepEqual(swapped.bottles.original, [WATER_CARD, FROG_CARD]);
  assert.deepEqual(second.bottles.original, [CAT_CARD, WATER_CARD]);
});

test('normalize preserves the old remembered quote and caps duplicate or excessive slots', () => {
  const locks = Object.fromEntries(RESONANCE_CARDS.map(id => [id, { unlocked: id !== STRIDER_CARD }]));
  const saved = { bottles: { original: [FROG_CARD, STRIDER_CARD, TREE_CARD, FROG_CARD, CAT_CARD], second: [TIT_CARD, TREE_CARD] }, sawMoonlitSpring: true };
  assert.deepEqual(normalizeCardResonance(saved, locks, true), {
    bottles: { original: [CAT_CARD, FROG_CARD], second: [TIT_CARD, TREE_CARD] }, sawMoonlitSpring: true
  });
});

test('rain duet requires frogs, water strider, storm, and cardinal tree/spring neighbors', () => {
  const tree = tile('ancient_tree', 3, 3);
  const spring = tile('spring', 4, 3);
  const layout = [tree, spring];
  const slots = [FROG_CARD, STRIDER_CARD];
  assert.deepEqual(detectPairScene(layout, 'rain_night', slots), {
    kind: 'rain_duet', tree: { x: 3, y: 3 }, feature: { x: 4, y: 3 }
  });
  assert.equal(readyResonanceRecipe(layout, 'rain_night', slots, 8), 'rain_duet');
  assert.equal(detectPairScene(layout, 'dusk', slots), undefined);
  assert.equal(detectPairScene(layout, 'rain_night', [FROG_CARD]), undefined);
  assert.equal(detectPairScene(layout, 'rain_night', [FROG_CARD, WATER_CARD]), undefined);
  assert.equal(detectPairScene([tree, tile('spring', 4, 4)], 'rain_night', slots), undefined);
  assert.equal(detectPairScene([tile('ancient_tree', 7, 3), tile('spring', 0, 4)], 'rain_night', slots), undefined);
});

test('dusk song requires both forest cards and a neighboring lamp, with deterministic anchors', () => {
  const anchor = tile('ancient_tree', 3, 1);
  const trees = [tile('ancient_tree', 3, 4), anchor];
  const lamps = [tile('lantern', 4, 4), tile('lantern', 2, 1), tile('lantern', 3, 0)];
  const tiles = [...trees, ...lamps];
  const slots = [TIT_CARD, TREE_CARD];
  const scene = { kind: 'dusk_song', tree: { x: 3, y: 1 }, feature: { x: 3, y: 0 } };
  assert.deepEqual(detectPairScene(tiles, 'dusk', slots), scene);
  assert.deepEqual(detectPairScene(tiles.toReversed(), 'dusk', slots.toReversed()), scene);
  assert.equal(readyResonanceRecipe(tiles, 'night', slots, 8), undefined);
  assert.equal(detectPairScene([anchor, tile('lantern', 4, 2)], 'dusk', slots), undefined);
  assert.equal(detectPairScene(tiles, 'dusk', [TIT_CARD, CAT_CARD]), undefined);
});

test('moonlight readiness agrees with the existing walk and does not change its visuals contract', () => {
  const slots = [CAT_CARD, WATER_CARD];
  assert.equal(readyResonanceRecipe(near, 'rain_night', slots, 8), undefined);
  assert.equal(readyResonanceRecipe(across, 'rain_night', slots, 8), 'moonlit_spring');
  assert.equal(detectPairScene(across, 'rain_night', slots), undefined);
});
