import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { boardPointToCell, layoutArtOpacity } from '../src/render/isoGround.ts';

test('the center and four interior edges of all 64 visible diamonds hit the drawn tile', () => {
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
    const px = (x - y) * 32, py = (x + y) * 16;
    for (const [dx, dy] of [[0, 0], [30, 0], [-30, 0], [0, 14], [0, -14], [-14, -7], [14, 7]]) {
      assert.deepEqual(boardPointToCell(px + dx, py + dy, 64, 32, 8), { x, y });
    }
  }
  assert.equal(boardPointToCell(0, -17, 64, 32, 8), null);
  assert.equal(boardPointToCell(0, 241, 64, 32, 8), null);
});

test('moving 2 px past a drawn edge switches target with no sprite hit regions', () => {
  assert.deepEqual(boardPointToCell(0, 94, 64, 32, 8), { x: 3, y: 3 });
  assert.deepEqual(boardPointToCell(16, 87, 64, 32, 8), { x: 3, y: 2 });
  assert.deepEqual(boardPointToCell(16, 89, 64, 32, 8), { x: 3, y: 3 });
});

test('edit mode prioritizes grid visibility without changing normal art', () => {
  assert.equal(layoutArtOpacity('ancient_tree', 3, false, false), 1);
  assert.ok(layoutArtOpacity('ancient_tree', 3, true, false) < 0.5);
  assert.ok(layoutArtOpacity('ancient_tree', 3, true, true) > 0.55);
  assert.ok(layoutArtOpacity('spring', 3, true, false) > 0.8);
});

test('painted facilities share one small WebP sheet', () => {
  const img = readFileSync(new URL('../public/art/facilities/grove-facilities-v2.webp', import.meta.url));
  assert.equal(img.subarray(0, 4).toString(), 'RIFF');
  assert.equal(img.subarray(8, 12).toString(), 'WEBP');
  assert.ok(img.byteLength < 180_000);
});

test('painted cottages and tree lodges do not hide back tiles while arranging', () => {
  for (const facility of ['sanctuary', 'bp_hollow_oak_lodge']) {
    assert.equal(layoutArtOpacity(facility, 3, false, false), 1);
    assert.ok(layoutArtOpacity(facility, 3, true, false) < 0.5);
    assert.ok(layoutArtOpacity(facility, 3, true, true) >= 0.7);
  }
  assert.ok(layoutArtOpacity('bp_glowshroom_cluster', 1, true, false) > 0.8);
});

test('the optional Lv.2 greenhouse frame keeps the shared facility anchor and transparency', () => {
  const img = readFileSync(new URL('../public/art/facilities/greenhouse-lv2.webp', import.meta.url));
  assert.equal(img.toString('ascii', 8, 16), 'WEBPVP8X');
  assert.ok(img[20] & 0x10);
  assert.equal(img.readUIntLE(24, 3) + 1, 160);
  assert.equal(img.readUIntLE(27, 3) + 1, 176);
  assert.ok(img.byteLength < 18_000);
});
