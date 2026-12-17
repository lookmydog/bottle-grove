// An original, sparse music-box phrase, with short clusters of sleigh bells.
// Tuples are seconds from start, MIDI note, strength.
const MUSIC_BOX = [
  [0.08, 76, 1], [0.53, 79, .85], [0.98, 84, .95], [1.61, 81, .78],
  [2.06, 79, .73], [2.74, 74, .8], [3.19, 76, .85], [3.85, 72, .72],
  [5.32, 77, .78], [5.77, 81, .85], [6.22, 84, .9], [6.9, 79, .72],
  [7.53, 74, .8], [7.98, 76, .78], [8.43, 72, .85]
] as const;

const SLEIGH = [
  [.24, 1460, 1], [.37, 1310, .82], [.54, 1570, .74],
  [2.38, 1410, .75], [2.53, 1530, .65],
  [5.4, 1460, .9], [5.55, 1310, .72], [5.71, 1570, .66],
  [8.90, 1370, .76], [9.05, 1490, .62]
] as const;

export const CHRISTMAS_PHRASE_INTERVAL = 18_000;

export function scheduleChristmasPhrase(ctx: AudioContext, output: GainNode): void {
  const start = ctx.currentTime;
  const partial = (delay: number, frequency: number, peak: number, duration: number, attack: number) => {
    const when = start + delay;
    const emitter = ctx.createOscillator();
    const envelope = ctx.createGain();
    emitter.type = 'sine';
    emitter.frequency.setValueAtTime(frequency, when);
    envelope.gain.setValueAtTime(.0001, when);
    envelope.gain.linearRampToValueAtTime(peak, when + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, when + duration);
    emitter.connect(envelope).connect(output);
    emitter.start(when);
    emitter.stop(when + duration + .015);
  };

  for (const [delay, midi, strength] of MUSIC_BOX) {
    const hz = 440 * 2 ** ((midi - 69) / 12);
    partial(delay, hz, .057 * strength, .83, .018);
    partial(delay, hz * 2.01, .017 * strength, .31, .012);
    partial(delay, hz * 3.02, .006 * strength, .18, .009);
  }
  for (const [delay, hz, strength] of SLEIGH) {
    partial(delay, hz, .013 * strength, .28, .012);
    partial(delay, hz * 1.48, .007 * strength, .18, .008);
    partial(delay + .012, hz * 1.93, .004 * strength, .13, .008);
  }
}
