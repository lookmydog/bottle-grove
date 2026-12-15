import assert from 'node:assert/strict';
import test from 'node:test';
import { OBSERVATION_NOTES, normalizeObservations, recordObservations } from '../src/engine/observationJournal.ts';
import { detectHabitats } from '../src/engine/habitatSystem.ts';

const tree = { x: 4, y: 3, facilityId: 'ancient_tree', level: 3 };
const spring = { x: 3, y: 3, facilityId: 'spring', level: 1 };
const lantern = { x: 5, y: 3, facilityId: 'lantern', level: 1 };

test('an old save or a layout in daylight does not add a sighting', () => {
  assert.equal(normalizeObservations(undefined), undefined);
  assert.equal(recordObservations(undefined, detectHabitats([tree, spring], 'day', 8), 'original', 1), undefined);
});

test('a scene in rain records the first bottle and time without mutating the input', () => {
  const existing = {};
  const recorded = recordObservations(existing, detectHabitats([tree, spring], 'rain_night', 8), 'original', 10);
  assert.deepEqual(existing, {});
  assert.deepEqual(recorded, { frog: { bottle: 'original', firstSeenAt: 10 } });
  assert.equal(recordObservations(recorded, detectHabitats([tree, spring], 'rain_night', 8), 'second', 20), recorded);
});

test('switching bottles can add a different entry without overwriting the first', () => {
  const original = { frog: { bottle: 'original', firstSeenAt: 10 } };
  const records = recordObservations(original, detectHabitats([tree, lantern], 'rain_night', 8), 'second', 20);
  assert.deepEqual(records, { ...original, moonshadow_cat: { bottle: 'second', firstSeenAt: 20 } });
  assert.deepEqual(normalizeObservations(JSON.parse(JSON.stringify(records))), records);
});

test('bad backup entries are ignored, while valid entries are kept', () => {
  assert.deepEqual(normalizeObservations({
    rabbit: { bottle: 'original', firstSeenAt: 20 },
    frog: { bottle: 'other', firstSeenAt: 20 },
    moonshadow_cat: { bottle: 'second', firstSeenAt: 30 }
  }), { moonshadow_cat: { bottle: 'second', firstSeenAt: 30 } });
});

test('journal covers every released encounter and expands old backups without overwriting them', () => {
  const kinds = OBSERVATION_NOTES.map(n => n.kind);
  assert.equal(kinds.length, 27);
  assert.equal(new Set(kinds).size, 27);
  assert.deepEqual(kinds.slice(0, 13), ['frog', 'moonshadow_cat', 'moonshadow_walk', 'moonshadow_home',
    'after_rain_reflection', 'dewdrop_deer', 'moss_snail', 'dusk_bird', 'aurora_ray',
    'borrowed_glow', 'moonshadow_keepsake', 'full_garden_light', 'lantern_fairy']);
  const old = { frog: { bottle: 'original', firstSeenAt: 1 } };
  const full = recordObservations(old, kinds.map(kind => ({ kind })), 'second', 50);
  assert.equal(Object.keys(full).length, kinds.length);
  assert.deepEqual(full.frog, old.frog);
  assert.deepEqual(full.dewdrop_deer, { bottle: 'second', firstSeenAt: 50 });
  assert.deepEqual(normalizeObservations(JSON.parse(JSON.stringify(full))), full);
});
