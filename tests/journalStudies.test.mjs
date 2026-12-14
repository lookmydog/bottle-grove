import assert from 'node:assert/strict';
import test from 'node:test';
import { JOURNAL_STUDIES, planJournalStudies, readyJournalStudyHints } from '../src/engine/journalStudies.ts';
import { normalizeObservations, recordObservations } from '../src/engine/observationJournal.ts';

const tile = (facilityId, x, y) => ({ facilityId, x, y, level: 1 });
const grounds = {
  fern_scroll: [['ancient_tree',3,3],['spring',3,2],['sanctuary',4,3]],
  sun_dial: [['sanctuary',3,3],['spring',3,2],['spring',3,4]],
  reed_pearls: [['spring',3,3],['ancient_tree',2,3],['ancient_tree',4,3]],
  spore_parasol: [['bp_glowshroom_cluster',3,3],['ancient_tree',3,2],['sanctuary',4,3]],
  ember_seed: [['sanctuary',3,3],['ancient_tree',2,3],['lantern',4,3]],
  lantern_bridge: [['ancient_tree',3,3],['lantern',3,2],['lantern',3,4]],
  rain_eave: [['sanctuary',3,3],['spring',3,2],['lantern',4,3]],
  rain_cups: [['spring',3,3],['bp_glowshroom_cluster',3,2],['lantern',4,3]],
  night_insect: [['bp_hollow_oak_lodge',3,3],['bp_glowshroom_cluster',3,2],['lantern',4,3]],
  star_windows: [['lantern',3,3],['sanctuary',3,2],['sanctuary',3,4]],
  aurora_halo: [['spring',3,3],['ancient_tree',3,2],['lantern',4,3],['sanctuary',3,4]]
};

test('each of the eleven studies is reachable with the documented layout and weather', () => {
  assert.deepEqual(JOURNAL_STUDIES.map(s => s.kind).sort(), Object.keys(grounds).sort());
  for (const { kind, ambience, weather } of JOURNAL_STUDIES) {
    const tiles = grounds[kind].map(args => tile(...args));
    const scene = planJournalStudies(tiles, ambience, 8).find(s => s.kind === kind);
    assert.deepEqual([scene?.x, scene?.y], [3, 3], kind);
    const wrongWeather = ambience === 'day' ? 'dusk' : 'day';
    assert.equal(planJournalStudies(tiles, wrongWeather, 8).some(s => s.kind === kind), false, kind);
    assert.equal(planJournalStudies(tiles.slice(0, -1), ambience, 8).some(s => s.kind === kind), false, kind);
    assert.equal(readyJournalStudyHints(tiles.slice(0, -1), ambience, 8)[kind], undefined, kind);
    assert.ok(readyJournalStudyHints(tiles, wrongWeather, 8)[kind].includes(weather), kind);
    assert.match(readyJournalStudyHints(tiles, ambience, 8)[kind], /瓶景/, kind);
  }
});

test('opposite and immediately adjacent placements are meaningful; mirrored layouts remain valid', () => {
  const corner = [tile('sanctuary',3,3),tile('spring',3,2),tile('spring',4,3)];
  assert.equal(planJournalStudies(corner, 'day', 8).some(s => s.kind === 'sun_dial'), false);
  const diagonal = [tile('ancient_tree',3,3),tile('spring',4,4),tile('sanctuary',4,3)];
  assert.equal(planJournalStudies(diagonal, 'day', 8).some(s => s.kind === 'fern_scroll'), false);
  const mirrored = [tile('sanctuary',3,3),tile('spring',2,3),tile('spring',4,3)];
  assert.equal(planJournalStudies(mirrored, 'day', 8)[0].kind, 'sun_dial');
  const second = mirrored.map(t => ({ ...t, y: t.y + 2 }));
  assert.deepEqual(planJournalStudies([...second,...mirrored].reverse(), 'day', 8)[0],
    planJournalStudies([...mirrored,...second], 'day', 8)[0]);
});

test('a first sighting stays in its original bottle and a full garden can still host a scene', () => {
  const garden = Array.from({ length:64 }, (_, i) => tile('lantern', i % 8, Math.floor(i / 8)));
  garden[3 * 8 + 3] = tile('ancient_tree',3,3);
  const old = { frog: { bottle: 'original', firstSeenAt: 11 } };
  const plan = planJournalStudies(garden, 'dusk', 8, old);
  assert.deepEqual(plan.map(s => s.kind), ['lantern_bridge']);
  const first = recordObservations(old, plan, 'second', 22);
  assert.deepEqual(first, { ...old, lantern_bridge: { bottle: 'second', firstSeenAt: 22 } });
  assert.deepEqual(normalizeObservations(JSON.parse(JSON.stringify(first))), first);
  assert.deepEqual(planJournalStudies(garden, 'dusk', 8, first), []);
  assert.equal(recordObservations(first, plan, 'original', 33), first);
});
