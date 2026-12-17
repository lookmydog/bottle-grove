// Just the opening of Jingle Bells on a small bell, with no backing melody.
// [beat, MIDI pitch]; the longer third note is followed by a one-beat rest.
const JINGLE_BELLS = [
  [0, 76], [1, 76], [2, 76],
  [4, 76], [5, 76], [6, 76],
  [8, 76], [9, 79], [10, 72], [11, 74], [12, 76]
] as const;

export const CHRISTMAS_PHRASE_INTERVAL = 20_000;

export function scheduleChristmasPhrase(ctx: AudioContext, output: GainNode): void {
  const start = ctx.currentTime + .08;
  const partial = (when: number, frequency: number, peak: number, duration: number) => {
    const emitter = ctx.createOscillator();
    const envelope = ctx.createGain();
    emitter.type = 'sine';
    emitter.frequency.setValueAtTime(frequency, when);
    envelope.gain.setValueAtTime(.0001, when);
    envelope.gain.linearRampToValueAtTime(peak, when + .012);
    envelope.gain.exponentialRampToValueAtTime(.0001, when + duration);
    emitter.connect(envelope).connect(output);
    emitter.start(when);
    emitter.stop(when + duration + .015);
  };

  for (const [beat, midi] of JINGLE_BELLS) {
    const hz = 440 * 2 ** ((midi - 69) / 12);
    const when = start + beat * .34;
    const ring = beat === 2 || beat === 6 || beat === 12;
    partial(when, hz, ring ? .076 : .064, ring ? .68 : .26);
    partial(when, hz * 2.02, .011, .16);
  }
}
