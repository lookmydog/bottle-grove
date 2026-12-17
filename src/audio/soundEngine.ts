import { AmbienceMode } from '@/config/terrariumConfig';
import { CHRISTMAS_PHRASE_INTERVAL, scheduleChristmasPhrase } from './christmasAudio';

interface AmbienceAudioProfile {
  scale: number[];
  wave: OscillatorType;
  attack: number;
  duration: number;
  volume: number;
  playChance: number;
  intervalMs: number;
  noiseGain: number;
  filterFreq: number;
  harmonicRatio?: number;
}

const STORAGE_KEY = 'bottle_grove_sound_enabled';

const AMBIENCE_PROFILES: Record<AmbienceMode, AmbienceAudioProfile> = {
  day: {
    scale: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5],
    wave: 'triangle',
    attack: 0.015,
    duration: 0.9,
    volume: 0.065,
    playChance: 0.62,
    intervalMs: 1500,
    noiseGain: 0.008,
    filterFreq: 1200
  },
  dusk: {
    scale: [392.0, 440.0, 523.25, 587.33, 659.25, 783.99],
    wave: 'sine',
    attack: 0.08,
    duration: 1.6,
    volume: 0.075,
    playChance: 0.55,
    intervalMs: 1900,
    noiseGain: 0.025,
    filterFreq: 680,
    harmonicRatio: 0.5
  },
  misty_dawn: {
    scale: [493.88, 587.33, 659.25, 739.99, 880.0, 987.77],
    wave: 'sine',
    attack: 0.06,
    duration: 1.9,
    volume: 0.065,
    playChance: 0.5,
    intervalMs: 2100,
    noiseGain: 0.045,
    filterFreq: 860,
    harmonicRatio: 1.5
  },
  night: {
    scale: [659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51],
    wave: 'sine',
    attack: 0.01,
    duration: 1.5,
    volume: 0.05,
    playChance: 0.42,
    intervalMs: 2200,
    noiseGain: 0.015,
    filterFreq: 540
  },
  rain_night: {
    scale: [329.63, 392.0, 493.88, 587.33, 659.25, 783.99],
    wave: 'sine',
    attack: 0.04,
    duration: 1.4,
    volume: 0.055,
    playChance: 0.46,
    intervalMs: 2000,
    noiseGain: 0.13,
    filterFreq: 980,
    harmonicRatio: 0.5
  },
  aurora_night: {
    scale: [440.0, 523.25, 659.25, 783.99, 987.77, 1174.66],
    wave: 'sine',
    attack: 0.14,
    duration: 2.4,
    volume: 0.06,
    playChance: 0.58,
    intervalMs: 2300,
    noiseGain: 0.032,
    filterFreq: 760,
    harmonicRatio: 1.5
  }
};

export class TerrariumSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseGain: GainNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private ambience: AmbienceMode = 'day';
  private christmas = false;
  private ambientVoices: GainNode | null = null;
  private enabled = true;
  private noteTimer: number | null = null;
  private isHidden = false;

  constructor() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === '0') {
        this.enabled = false;
      }
    } catch {
      // ignore storage errors
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(enabled: boolean): void {
    const changed = this.enabled !== enabled;
    this.enabled = enabled;
    try {
      window.localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    this.syncMasterVolume();
    if (changed && this.christmas) this.restartAmbientLoop();
  }

  public toggleEnabled(): boolean {
    this.unlock();
    this.setEnabled(!this.enabled);
    if (this.enabled) {
      this.playSoftClick();
    }
    return this.enabled;
  }

  public setPageHidden(hidden: boolean): void {
    if (this.isHidden === hidden) return;
    this.isHidden = hidden;
    this.syncMasterVolume();
    if (this.christmas) this.restartAmbientLoop();
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled && !this.isHidden ? 0.38 : 0;
      this.masterGain.connect(this.ctx.destination);

      this.setupAmbienceNoiseBed();
      this.applyAmbienceAudioProfile();
      this.restartAmbientLoop();
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setAmbience(ambience: AmbienceMode, christmas = false): void {
    const oldProfile = this.christmas ? 'christmas' : this.ambience;
    this.ambience = ambience;
    this.christmas = christmas;
    if (oldProfile === (christmas ? 'christmas' : ambience)) return;
    this.applyAmbienceAudioProfile();
    this.restartAmbientLoop();
  }

  public playFrogCall(): void {
    if (!this.canPlay() || this.ctx!.state !== 'running' || this.ambience !== 'rain_night') return;
    const ctx = this.ctx!;
    const start = ctx.currentTime;
    const frog = ctx.createOscillator();
    const gain = ctx.createGain();
    frog.type = 'triangle';
    frog.frequency.setValueAtTime(158, start);
    frog.frequency.exponentialRampToValueAtTime(90, start + .31);
    gain.gain.setValueAtTime(.0005, start);
    for (const [offset, value] of [[.033,.046],[.104,.004],[.156,.035],[.31,.0005]]) {
      gain.gain.exponentialRampToValueAtTime(value, start + offset);
    }
    frog.connect(gain).connect(this.masterGain!);
    frog.start(start);
    frog.stop(start + .35);
  }

  public playBubblePop(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(510, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.11);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);

    osc.connect(gain).connect(this.masterGain!);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playBuildChime(): void {
    if (!this.canPlay()) return;
    this.playEnvelopeTone(523.25, 0.015, 0.28, 0.16, 'triangle');
    window.setTimeout(() => {
      this.playEnvelopeTone(783.99, 0.015, 0.36, 0.15, 'triangle');
    }, 75);
  }

  public playSoftClick(): void {
    if (!this.canPlay()) return;
    this.playEnvelopeTone(659.25, 0.008, 0.14, 0.1, 'sine');
  }

  public playUndoReverse(): void {
    if (!this.canPlay()) return;
    this.playEnvelopeTone(659.25, 0.01, 0.18, 0.12, 'triangle');
    window.setTimeout(() => {
      this.playEnvelopeTone(493.88, 0.01, 0.22, 0.11, 'triangle');
    }, 65);
  }

  public playUnlockFanfare(): void {
    if (!this.canPlay()) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playEnvelopeTone(freq, 0.02, 0.55, 0.15, 'sine');
      }, idx * 90);
    });
  }

  private canPlay(): boolean {
    return Boolean(this.enabled && !this.isHidden && this.ctx && this.masterGain);
  }

  private syncMasterVolume(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.enabled && !this.isHidden ? 0.38 : 0;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  private setupAmbienceNoiseBed(): void {
    if (!this.ctx || !this.masterGain) return;

    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.08) * 0.5;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    this.noiseFilter = this.ctx.createBiquadFilter();
    this.noiseFilter.type = 'lowpass';
    this.noiseFilter.frequency.value = 1000;

    this.noiseGain = this.ctx.createGain();
    this.noiseGain.gain.value = 0;

    noise.connect(this.noiseFilter).connect(this.noiseGain).connect(this.masterGain);
    noise.start();
  }

  private applyAmbienceAudioProfile(): void {
    if (!this.ctx || !this.noiseGain || !this.noiseFilter) return;
    const profile = this.christmas ? { noiseGain: .026, filterFreq: 680 } : AMBIENCE_PROFILES[this.ambience];
    const now = this.ctx.currentTime;
    this.noiseFilter.frequency.setTargetAtTime(profile.filterFreq, now, 0.4);
    this.noiseGain.gain.setTargetAtTime(profile.noiseGain, now, 0.55);
  }

  private restartAmbientLoop(): void {
    if (this.noteTimer !== null) {
      window.clearInterval(this.noteTimer);
      this.noteTimer = null;
    }

    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (this.ambientVoices) {
      // The finite scheduled notes may finish, but no longer sound in the next scene.
      this.ambientVoices.gain.cancelScheduledValues(now);
      this.ambientVoices.gain.setTargetAtTime(0, now, .035);
      const old = this.ambientVoices;
      window.setTimeout(() => old.disconnect(), 300);
      this.ambientVoices = null;
    }
    if (this.christmas && !this.canPlay()) return;

    const voices = this.ctx.createGain();
    voices.connect(this.masterGain);
    this.ambientVoices = voices;
    if (this.christmas) {
      const phrase = () => {
        if (this.canPlay() && this.ambientVoices === voices) scheduleChristmasPhrase(this.ctx!, voices);
      };
      phrase();
      this.noteTimer = window.setInterval(phrase, CHRISTMAS_PHRASE_INTERVAL);
      return;
    }

    const profile = AMBIENCE_PROFILES[this.ambience];
    this.noteTimer = window.setInterval(() => {
      if (!this.canPlay()) return;
      if (Math.random() > profile.playChance) return;

      const freq = profile.scale[Math.floor(Math.random() * profile.scale.length)];
      this.playEnvelopeTone(freq, profile.attack, profile.duration, profile.volume, profile.wave, voices);

      if (profile.harmonicRatio && Math.random() < 0.45) {
        this.playEnvelopeTone(
          freq * profile.harmonicRatio,
          profile.attack + 0.03,
          profile.duration * 1.15,
          profile.volume * 0.55,
          'sine',
          voices
        );
      }
    }, profile.intervalMs);
  }

  private playEnvelopeTone(
    freq: number,
    attack: number,
    duration: number,
    volume: number,
    type: OscillatorType,
    output = this.masterGain
  ): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    osc.connect(gain).connect(output!);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }
}
