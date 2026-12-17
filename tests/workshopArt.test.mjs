import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { FACILITY_SKINS } from '../src/engine/bottleDecor.ts';
import { facilitySkinPath, STRIDER_SPRITE_PATH } from '../src/config/workshopArt.ts';

test('all three workshop skins have three distinct transparent boardside assets', async () => {
  const frames = FACILITY_SKINS.flatMap(({ id }) => [1, 2, 3].map(level => facilitySkinPath(id, level)));
  assert.equal(new Set(frames).size, 9);
  for (const path of [...frames, STRIDER_SPRITE_PATH]) {
    const image = await readFile(new URL(`../public${path}`, import.meta.url));
    assert.equal(image.toString('ascii', 8, 16), 'WEBPVP8X');
    assert.ok(image[20] & 0x10, `alpha missing: ${path}`);
    assert.ok(image.length < 28_000, `mobile sprite is too large: ${path}`);
  }
});
