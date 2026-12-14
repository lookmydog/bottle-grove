import assert from 'node:assert/strict';
import test from 'node:test';
import { TidalWaterMotion } from '../src/engine/tidalWaterMotion.ts';

test('ignores missing or tiny samples, then responds to a gentle shake and settles', () => {
  const water = new TidalWaterMotion();
  assert.deepEqual(water.sample(null, { x: null, y: null, z: NaN }, 0), { available: false, wave: false });
  assert.deepEqual(water.sample({ x: 0.06, y: 0.04 }, null, 20), { available: true, wave: false });
  assert.deepEqual(water.sample({ x: 0.30 }, null, 40), { available: true, wave: true });
  assert.ok(water.frame(40).x > 0);
  assert.ok(water.frame(460).amount < water.frame(40).amount);
  assert.deepEqual(water.frame(1290), { x: 0, y: 0, amount: 0 });
});

test('gravity-only input learns rest and detects small rocking; screen rotation changes direction', () => {
  const water = new TidalWaterMotion();
  const rest = { x: 0, y: 0, z: 9.81 };
  assert.equal(water.sample(null, rest, 0).wave, false);
  assert.equal(water.sample(null, rest, 100).wave, false);
  assert.equal(water.sample(null, { ...rest, x: 0.70 }, 200, 90).wave, true);
  const frame = water.frame(200);
  assert.ok(Math.abs(frame.x) < 0.001);
  assert.ok(frame.y > 0);
  water.reset();
  assert.equal(water.sample(null, { x: 3.2, y: 0, z: 9.2 }, 215).wave, false);
});

test('hard shakes are capped, rapid sensor frames are throttled, and manual ripples need no sensor', () => {
  const water = new TidalWaterMotion();
  assert.equal(water.sample({ x: 70, y: -74 }, null, 10).wave, true);
  assert.ok(water.frame(10).x <= 4.2);
  assert.ok(water.frame(10).y <= 3.4);
  assert.ok(water.frame(10).amount <= 0.68);
  assert.equal(water.sample({ x: 10 }, null, 30).wave, false);
  water.reset();
  water.tap(40);
  assert.ok(water.frame(40).amount > 0.2);
  assert.ok(water.frame(40).x < 0);
  water.tap(150);
  assert.ok(water.frame(150).x > 0);
});
