import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bindPostcardArt, postcardArtMarkup } from '../src/ui/postcardArt.ts';

const catalogSource = readFileSync(new URL('../src/engine/postcardSystem.ts', import.meta.url), 'utf8');
const catalogIds = [...catalogSource.matchAll(/id: '(pc_[^']+)'/g)].map(([, id]) => id);

test('all nine uncollected postcards show only a seal, with no image to fetch', () => {
  assert.equal(catalogIds.length, 9);
  for (const id of catalogIds) {
    const markup = postcardArtMarkup(id, false, true);
    assert.match(markup, /bg-postcard-seal/);
    assert.doesNotMatch(markup, /<img|<details|\.svg/);
  }
});

test('every collected postcard can flip; only previously open cards restore as open', () => {
  for (const id of catalogIds) {
    const closed = postcardArtMarkup(id, true, false);
    assert.match(closed, /翻看插畫面/);
    assert.match(closed, /width="720" height="420"/);
    assert.doesNotMatch(closed, /src=| open>/);
    assert.match(postcardArtMarkup(id, true, true), / open>/);
  }
  assert.equal(postcardArtMarkup('unknown', false, false), '');
});

test('every plate is a distinct local landscape SVG, fetched only when flipped', () => {
  const urls = new Set();
  for (const id of catalogIds) {
    const image = { hasAttribute: (name) => Boolean(image[name]) };
    const entry = {
      open: false,
      dataset: { postcardArt: id },
      querySelector: () => image,
      addEventListener: (event, action) => { assert.equal(event, 'toggle'); entry.flip = action; }
    };
    bindPostcardArt({ querySelectorAll: () => [entry] }, '/game/');
    assert.equal(image.src, undefined);
    entry.open = true;
    entry.flip();
    assert.match(image.src, /^\/game\/art\/postcards\/[a-z-]+\.svg$/);
    const svg = readFileSync(new URL('../public' + image.src.slice(5), import.meta.url), 'utf8');
    assert.match(svg, /viewBox="0 0 720 420"/);
    urls.add(image.src);
  }
  assert.equal(urls.size, catalogIds.length);
});
