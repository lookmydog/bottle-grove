import assert from 'node:assert/strict';
import test from 'node:test';
import { rippleLight, TIDAL_RIPPLE_MS } from '../src/engine/tidalRipple.ts';

const tap = { kind: 'tap', x: 0, y: 0, strength: .85, start: 0 };
const shake = { kind: 'shake', x: .7, y: .15, strength: .5, start: 0 };

test('tap creates a local front that travels outward, not an instant full-board pulse', () => {
  const early = Math.abs(rippleLight(tap, .58, .69, 15, false, false));
  assert.ok(early > .005);
  assert.equal(rippleLight(tap, 0, .69, 15, false, false), 0);
  assert.ok(Math.abs(rippleLight(tap, 0, .69, 660, false, false)) > .01);
  assert.equal(rippleLight(tap, 0, .69, 660, true, false), 0);
});

test('shake direction and isolated pools have directional highlights; after settling the signal is zero', () => {
  const reverse = { ...shake, x: -shake.x, y: -shake.y };
  const light = rippleLight(shake, .1, .5, 260, false, false);
  assert.notEqual(light, rippleLight(reverse, .1, .5, 260, false, false));
  assert.ok(Math.abs(rippleLight(shake, .4, .5, 285, true, false)) > .001);
  for (const mode of [false, true]) {
    assert.equal(rippleLight(shake, .4, .5, TIDAL_RIPPLE_MS, false, mode), 0);
  }
});

test('reduced motion holds the peak in the same spot and only fades its brightness', () => {
  const sample = [180, 320, 560].map(t => rippleLight(tap, .58, .69, t, false, true));
  assert.ok(sample[0] !== 0);
  assert.equal(Math.sign(sample[0]), Math.sign(sample[2]));
  assert.ok(Math.abs(sample[0]) > Math.abs(sample[1]));
  assert.ok(Math.abs(sample[1]) > Math.abs(sample[2]));
});
