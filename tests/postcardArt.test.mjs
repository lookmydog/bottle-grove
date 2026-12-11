import assert from 'node:assert/strict';
import test from 'node:test';
import { postcardArtMarkup } from '../src/ui/postcardArt.ts';

test('uncollected illustrated postcards show a seal but do not expose or request the full art', () => {
  for (const id of ['pc_firefly_lantern', 'pc_mist_brook_song', 'pc_aurora_bottle_night']) {
    const markup = postcardArtMarkup(id, false, true);
    assert.match(markup, /bg-postcard-seal/);
    assert.doesNotMatch(markup, /<img|<details|\.svg/);
  }
});

test('collected postcard can be flipped, and restores open state only when already open', () => {
  const id = 'pc_mist_brook_song';
  const closed = postcardArtMarkup(id, true, false);
  assert.match(closed, /翻看插畫面/);
  assert.match(closed, /width="720" height="420"/);
  assert.doesNotMatch(closed, /src=| open>/);
  assert.match(postcardArtMarkup(id, true, true), / open>/);
});

test('postcards outside the three-card pilot retain their existing UI', () => {
  assert.equal(postcardArtMarkup('pc_moonshadow_pawprint', false, false), '');
  assert.equal(postcardArtMarkup('pc_hedgehog_moss', true, true), '');
});
