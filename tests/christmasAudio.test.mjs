import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';

test('Christmas replaces the ambient loop, follows mute/visibility, and restores ordinary ambience', async () => {
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  const oldWindow = globalThis.window;
  try {
    const { TerrariumSoundEngine } = await vite.ssrLoadModule('/src/audio/soundEngine.ts');
    const frequencies = [];
    const gainTargets = [];
    const intervals = new Map();
    let id = 0;
    const parameter = () => ({
      value: 0, setValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {},
      linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}
    });
    const node = () => ({ connect(next) { return next; }, disconnect() {}, start() {}, stop() {} });
    class Context {
      sampleRate = 48; currentTime = 0; state = 'running'; destination = node();
      createGain() {
        const gain = parameter();
        gain.setTargetAtTime = x => gainTargets.push(x);
        return { ...node(), gain };
      }
      createOscillator() {
        const frequency = parameter();
        frequency.setValueAtTime = x => frequencies.push(x);
        return { ...node(), frequency };
      }
      createBuffer(_channels, size) { return { getChannelData: () => new Float32Array(size) }; }
      createBufferSource() { return node(); }
      createBiquadFilter() { return { ...node(), frequency: parameter() }; }
    }
    globalThis.window = {
      AudioContext: Context,
      localStorage: { getItem: () => null, setItem() {} },
      setInterval(fn, ms) { intervals.set(++id, { fn, ms }); return id; },
      clearInterval(key) { intervals.delete(key); },
      setTimeout(fn) { fn(); }
    };
    const engine = new TerrariumSoundEngine();
    engine.setAmbience('rain_night', true);
    assert.equal(frequencies.length, 0, 'must not sound before gesture');
    engine.unlock();
    const melody = frequencies.filter((_, index) => index % 2 === 0)
      .map(hz => Math.round(69 + 12 * Math.log2(hz / 440)));
    assert.deepEqual(melody, [76, 76, 76, 76, 76, 76, 76, 79, 72, 74, 76]);
    assert.deepEqual([...intervals.values()].map(x => x.ms), [20_000]);
    const first = frequencies.length;
    engine.setAmbience('dusk', true);
    assert.equal(frequencies.length, first, 'weather changes must not restart a Christmas phrase');
    engine.setEnabled(false);
    assert.equal(intervals.size, 0);
    assert.equal(gainTargets.at(-1), 0);
    engine.setEnabled(true);
    assert.equal(frequencies.length, first * 2);
    engine.setPageHidden(true);
    assert.equal(intervals.size, 0);
    engine.setPageHidden(false);
    assert.equal(frequencies.length, first * 3);
    engine.setAmbience('dusk', false);
    assert.deepEqual([...intervals.values()].map(x => x.ms), [1900]);
    assert.equal(gainTargets.at(-1), 0, 'old holiday voices fade out');
    assert.ok(gainTargets.includes(.025), 'dusk background bed returns');
  } finally {
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
    await vite.close();
  }
});
