import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gardenFocusScreenY, nextVisitorWitnessMs, VISITOR_WITNESS_MS } from '../src/render/visitorWitness.ts';

test('an off-screen visitor never counts in the recorded scene window', () => {
  let seen = 0;
  for (let t = 2450; t <= 3950; t += 25) seen = nextVisitorWitnessMs(seen, 25, true, t, false);
  assert.equal(seen, 0);
});

test('a visitor needs 400 ms continuously in view and cannot count background time', () => {
  let seen = 0;
  for (let t = 2450; t < 2850; t += 25) seen = nextVisitorWitnessMs(seen, 25, true, t, true);
  assert.equal(seen, VISITOR_WITNESS_MS);
  for (const [watching, time, visible] of [[false, 2800, true], [true, 2800, false], [true, 4400, true]]) {
    assert.equal(nextVisitorWitnessMs(seen, 25, watching, time, visible), 0);
  }
  assert.equal(nextVisitorWitnessMs(0, 5000, true, 2600, true), 50);
  assert.equal(nextVisitorWitnessMs(25, -50, true, 2600, true), 25);
});

test('visitor focus targets the open space between the actual HUD bars', () => {
  assert.equal(gardenFocusScreenY({ top: 0, bottom: 568, height: 568 }, { top: 260, bottom: 453 }, 568), 356.5);
  assert.equal(gardenFocusScreenY({ top: 20, bottom: 304, height: 284 }, { top: 160, bottom: 260 }, 568), 380);
  assert.equal(gardenFocusScreenY({ top: 0, bottom: 500, height: 500 }, { top: 490, bottom: 350 }, 500), 310);
});
