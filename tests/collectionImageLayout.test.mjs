import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { createServer } from 'vite';

let vite, markup;
before(async () => {
  vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] }, appType: 'custom' });
  ({ EXTRA_MEMORY_CHAPTERS_MARKUP: markup } = await vite.ssrLoadModule('/src/ui/extraMemoryCards.ts'));
});
after(async () => { await vite?.close(); });

const chapter = (id) => markup.split(`data-extra-memory-card="${id}"`)[1].split('</article>')[0];

test('wide and portrait memory plates declare their natural proportions before lazy loading', () => {
  const rain = chapter('second-ripple');
  assert.match(rain, /data-pair-layout="panorama"/);
  assert.equal([...rain.matchAll(/data-memory-layout="wide"/g)].length, 2);
  assert.equal([...rain.matchAll(/width="640" height="380"/g)].length, 2);
  const tide = chapter('shell-exchange');
  assert.match(tide, /data-pair-layout="portraits"/);
  assert.equal([...tide.matchAll(/width="480" height="600"/g)].length, 2);
  const mixed = chapter('reed-holiday');
  assert.match(mixed, /data-pair-layout="mixed"/);
  assert.match(mixed, /data-memory-layout="wide"[\s\S]+data-memory-layout="portrait"/);
  assert.doesNotMatch(markup, /<img[^>]+\ssrc=/); // still load only already collected, open panels
});
