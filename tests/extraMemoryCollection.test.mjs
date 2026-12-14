import assert from 'node:assert/strict';
import test from 'node:test';
import { extraMemoryCount, hasMemoryBeat, EXTRA_MEMORY_TOTAL, LEGACY_EXTRA_MEMORIES, MEMORY_CHAPTERS } from '../src/engine/extraMemoryCollection.ts';
import { TIDAL_DISCOVERIES } from '../src/engine/tidalBottle.ts';
import { OBSERVATION_NOTES } from '../src/engine/observationJournal.ts';
import { existsSync, readFileSync } from 'node:fs';

const seen = { bottle: 'original', firstSeenAt: 1700000000000 };

test('exactly 24 distinct memories use playable, illustrated source moments', () => {
  const ids = [...LEGACY_EXTRA_MEMORIES, ...MEMORY_CHAPTERS.map(chapter => chapter.id)];
  assert.equal(EXTRA_MEMORY_TOTAL, 24);
  assert.equal(new Set(ids).size, ids.length);
  const notes = new Set(OBSERVATION_NOTES.map(note => 'note:' + note.kind));
  const tides = new Set(TIDAL_DISCOVERIES.map(tide => 'tide:' + tide.id));
  const specials = new Set(['photo:deliver', 'photo:bathe', 'resonance:moonlit']);
  for (const chapter of MEMORY_CHAPTERS) {
    assert.equal(new Set(chapter.scenes.map(([source]) => source)).size, 2);
    for (const [source, hint, file] of chapter.scenes) {
      assert.ok(notes.has(source) || tides.has(source) || specials.has(source), source);
      assert.ok(hint.trim());
      assert.ok(existsSync(new URL('../public/art/' + file, import.meta.url)), file);
    }
  }
});

test('warm-up and legacy saves earn only the relevant paired stories; no save mutation', () => {
  assert.equal(extraMemoryCount({}), 0);
  const save = {
    observations: { frog: seen, dusk_bird: seen },
    extraMemories: { bird: { deliver: true } },
    tidalBottle: { discoveries: ['hermit'] }
  };
  const before = JSON.stringify(save);
  assert.equal(extraMemoryCount(save), 0);
  assert.equal(JSON.stringify(save), before);
  assert.equal(extraMemoryCount({ ...save, observations: { ...save.observations, after_rain_reflection: seen } }), 1);
  assert.equal(extraMemoryCount({ ...save, tidalBottle: { discoveries: ['hermit', 'snail'] } }), 1);
  assert.equal(extraMemoryCount({ ...save, extraMemories: { bird: { deliver: true, bathe: true } } }), 2);
  assert.equal(extraMemoryCount({ observations: { dewdrop_deer: seen } }), 1);
  assert.ok(!hasMemoryBeat({}, 'note:toString'));
  assert.ok(!hasMemoryBeat({ extraMemories: { bird: { deliver: 'true' } } }, 'photo:deliver'));
});

test('persisted discoveries, actual photos and resonance complete all 24 without wallet or layout conditions', () => {
  const save = {
    observations: Object.fromEntries(OBSERVATION_NOTES.map(note => [note.kind, seen])),
    tidalBottle: { discoveries: TIDAL_DISCOVERIES.map(tide => tide.id) },
    extraMemories: { bird: { deliver: true, bathe: true }},
    cardResonance: { sawMoonlitSpring: true }
  };
  assert.equal(extraMemoryCount(JSON.parse(JSON.stringify(save))), EXTRA_MEMORY_TOTAL);
});

test('new plates omit src until a chapter is revealed; old extra cards keep stable names', () => {
  const markup = readFileSync(new URL('../src/ui/extraMemoryCards.ts', import.meta.url), 'utf8');
  assert.match(markup, /<img data-memory-plate=/);
  assert.doesNotMatch(markup, /<img [^>]*\ssrc=/);
  const hud = readFileSync(new URL('../src/ui/gameHud.ts', import.meta.url), 'utf8');
  assert.match(hud, /data-extra-memory-card="two-dusk-letters"/);
  assert.match(hud, /data-extra-memory-card="after-the-rain"/);
});
