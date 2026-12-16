import { SQUIRREL_NOTE } from '../src/engine/lanternSquirrel.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GARDEN_VISITOR_NOTES } from '../src/engine/gardenVisitors.ts';
import { JOURNAL_STUDIES } from '../src/engine/journalStudies.ts';
import { OBSERVATION_NOTES } from '../src/engine/observationJournal.ts';
import { plateTitle, plateClue, plateMarkup, renderPlate } from '../src/ui/observationArt.ts';

const makeImage = () => ({
  attributes: new Map(),
  getAttribute(key) { return this.attributes.get(key) ?? null; },
  hasAttribute(key) { return this.attributes.has(key); },
  removeAttribute(key) { this.attributes.delete(key); },
  set src(value) { this.attributes.set('src', value); }
});

function fixture() {
  const images = [makeImage(), makeImage()];
  const label = { textContent: '' };
  const motif = {
    revealed: false,
    classList: { toggle(name, on) { assert.equal(name, 'is-revealed'); motif.revealed = on; } }
  };
  const details = { open: true, hidden: false, querySelectorAll: () => images };
  return {
    images, label, details, motif,
    card: { querySelector: (selector) => ({
      '[data-ref="observationTitle"]': label,
      '.bg-observation-motif': motif,
      '[data-ref="observationPlate"]': details
    })[selector] }
  };
}

test('every observation has a unique local illustration; locked plates disclose no URL and remove prior art', () => {
  const unique = new Set();
  const newStudies = new Set([...JOURNAL_STUDIES, ...GARDEN_VISITOR_NOTES,SQUIRREL_NOTE].map(study => study.kind));
  for (const note of OBSERVATION_NOTES) {
    const title = plateTitle(note.kind, 'missing');
    assert.notEqual(title, 'missing');
    assert.match(plateClue(note.kind), /bg-observation-motif/);
    assert.match(plateMarkup(note.kind), /<details[^>]* hidden>/);
    assert.doesNotMatch(plateMarkup(note.kind), /\bsrc=|\.svg|\.webp/);
    const { card, images, label, details, motif } = fixture();

    // A newly loaded save can reveal any already-recorded observation.
    renderPlate(card, note, true);
    const url = images[1].getAttribute('src');
    assert.match(url, /^\/art\/observations\/[a-z-]+\.webp$/);
    assert.equal(images[0].getAttribute('src'), url);
    assert.equal(label.textContent, note.icon + ' ' + note.title);
    assert.equal(details.hidden, false);
    assert.equal(motif.revealed, true);
    assert.equal(details.open, true);
    assert.ok(images[1].alt);
    const webp = readFileSync(new URL('../public' + url, import.meta.url));
    assert.equal(webp.toString('ascii', 8, 12), 'WEBP');
    assert.ok(webp.byteLength < 160_000);
    images[1].onerror();
    const raster = newStudies.has(note.kind);
    const fallback = url.replace(/\.webp$/, raster ? '.jpg' : '.svg');
    assert.equal(images[1].getAttribute('src'), fallback);
    renderPlate(card, note, true);
    assert.equal(images[1].getAttribute('src'), fallback);
    const fallbackFile = readFileSync(new URL('../public' + fallback, import.meta.url));
    if (raster) {
      assert.equal(fallbackFile.readUInt16BE(0), 0xffd8);
      assert.ok(fallbackFile.byteLength < 160_000);
      assert.throws(() => readFileSync(new URL('../public' + url.replace(/\.webp$/, '.svg'), import.meta.url)), { code: 'ENOENT' });
    } else {
      const svg = fallbackFile.toString('utf8');
      assert.match(svg, /viewBox="0 0 640 380"/);
      assert.ok(fallbackFile.byteLength < 80_000);
      assert.doesNotMatch(svg, /<script|<image|\bhref="[^#]/);
    }

    // Importing a different save without this sighting restores the clue.
    renderPlate(card, note, false);
    assert.equal(label.textContent, title);
    assert.equal(motif.revealed, false);
    assert.equal(details.hidden, true);
    assert.equal(details.open, false);
    assert.ok(images.every(image => !image.hasAttribute('src')));
    unique.add(url);
  }
  assert.equal(unique.size, OBSERVATION_NOTES.length);
});
