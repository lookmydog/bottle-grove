import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rememberView, recallView } from '../src/engine/viewBookmark.ts';

test('repeated visitor focus preserves the first camera coordinates', () => {
  const center = { x: 160, y: 156 }, camera = { x: 204, y: 269 };
  const mark = rememberView(undefined, 'original', camera, center);
  assert.strictEqual(rememberView(mark, 'original', { x: 111, y: 242 }, center), mark);
  assert.deepEqual(recallView(mark, 'original', center), camera);
});

test('restoring after rotation keeps the offset and does not use another bottle’s view', () => {
  const mark = rememberView(undefined, 'original', { x: 185, y: 141 }, { x: 160, y: 156 });
  assert.deepEqual(recallView(mark, 'original', { x: 300, y: 116 }), { x: 325, y: 101 });
  assert.equal(recallView(mark, 'second', { x: 300, y: 116 }), undefined);
  assert.equal(recallView(undefined, 'original', { x: 300, y: 116 }), undefined);
});
