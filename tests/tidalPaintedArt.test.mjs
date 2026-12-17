import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TIDAL_OBJECTS } from '../src/engine/tidalBottle.ts';

test('watercolor props cover all eight builders; painted layers stay compact for mobile', () => {
  const css = readFileSync(new URL('../src/ui/tidalBottle.css', import.meta.url), 'utf8');
  const panel = readFileSync(new URL('../src/ui/tidalBottle.ts', import.meta.url), 'utf8');
  const shore = readFileSync(new URL('../src/ui/tidalShorePreview.ts', import.meta.url), 'utf8');
  for (const object of Object.keys(TIDAL_OBJECTS)) {
    assert.ok(css.includes('[data-tidal-prop="' + object + '"]'));
  }
  assert.ok(panel.includes("sprite(tile.kind, 'bg-tidal-object')"));
  assert.ok(panel.includes('sprite(kind) + option.name'));
  assert.ok(css.includes('.bg-tidal-grid.shows-grid::after'));
  assert.ok(shore.includes('clip-path="url(#bg-tidal-sea-clip)"'));
  for (const file of ['sand.webp', 'objects.webp', 'water-grain.webp']) {
    const bytes = readFileSync(new URL('../public/art/tidal-scene/' + file, import.meta.url));
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert.ok(bytes.length > 1000 && bytes.length < 75_000);
  }
});
