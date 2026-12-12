import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url));
const manifest = JSON.parse(read('public/manifest.json'));
const html = read('index.html').toString();
const worker = read('public/sw.js').toString();
function pngSize(src) {
  const bytes = read('public' + src);
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(bytes.subarray(12, 16).toString(), 'IHDR');
  assert.equal(bytes.readUInt8(25), 2, 'icon is opaque RGB: ' + src);
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

test('standard, maskable, and Apple icons have distinct intended roles and valid images', () => {
  assert.deepEqual(manifest.icons.map(({ sizes, purpose }) => [sizes, purpose]), [
    ['192x192', 'any'], ['512x512', 'any'], ['512x512', 'maskable']
  ]);
  for (const { src, sizes } of manifest.icons) {
    assert.deepEqual(pngSize(src), sizes.split('x').map(Number));
    assert.ok(worker.includes("'" + src + "'"), src);
  }
  const apple = html.match(/rel="apple-touch-icon" sizes="180x180" href="([^"]+)"/)?.[1];
  assert.deepEqual(pngSize(apple), [180, 180]);
  assert.ok(worker.includes("'" + apple + "'"));
  const svg = html.match(/rel="icon" href="([^"]+)" type="image\/svg\+xml"/)?.[1];
  assert.match(read('public' + svg).toString(), /viewBox="0 0 512 512"/);
  assert.ok(worker.includes("'" + svg + "'"));
});

test('maskable and regular large PNGs are distinct', () => {
  const [, standard, maskable] = manifest.icons;
  assert.notDeepEqual(read('public' + standard.src), read('public' + maskable.src));
});
