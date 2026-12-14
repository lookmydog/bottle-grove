import { Graphics } from 'pixi.js';
import type { JournalStudyKind, JournalStudyScene } from '@/engine/journalStudies';

type Project = (x: number, y: number) => { x: number; y: number };
type Running = JournalStudyScene & { age: number; reported: boolean };
const timing = { reveal: 640, record: 1500, finish: 2980 };
const traits: Record<JournalStudyKind, { height: number; dots: number; drift: number }> = {
  fern_scroll: { height: 20, dots: 4, drift: 3 },
  sun_dial: { height: 24, dots: 3, drift: 6 },
  reed_pearls: { height: 21, dots: 7, drift: 8 },
  spore_parasol: { height: 27, dots: 8, drift: 18 },
  ember_seed: { height: 37, dots: 2, drift: 23 },
  lantern_bridge: { height: 35, dots: 5, drift: 13 },
  rain_eave: { height: 28, dots: 3, drift: 7 },
  rain_cups: { height: 20, dots: 4, drift: 11 },
  night_insect: { height: 35, dots: 4, drift: 17 },
  star_windows: { height: 34, dots: 3, drift: 3 },
  aurora_halo: { height: 31, dots: 9, drift: 18 }
};

export class JournalStudyLayer extends Graphics {
  private pending: JournalStudyScene[] = [];
  private played = new Set<JournalStudyKind>();
  private running?: Running;
  private readonly reduceMotion = typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor() {
    super();
    this.eventMode = 'none';
    this.visible = false;
  }

  setScenes(scenes: JournalStudyScene[]): void {
    if (this.running && !this.running.reported && !scenes.some(s =>
      this.running?.kind === s.kind && this.running.x === s.x && this.running.y === s.y)) {
      this.stop();
    }
    this.pending = scenes;
  }

  reset(): void {
    this.played.clear();
    this.pending = [];
    this.stop();
  }

  private stop(): void {
    this.running = undefined;
    this.visible = false;
    this.clear();
  }

  advance(deltaMs: number, watching: boolean, project: Project, observe: (kind: JournalStudyKind) => void): void {
    if (!watching) {
      this.visible = false;
      return;
    }
    if (!this.running) {
      const next = this.pending.find(s => !this.played.has(s.kind));
      if (!next) return;
      this.running = { ...next, age: 0, reported: false };
    }
    const s = this.running;
    s.age += Math.min(50, Math.max(0, deltaMs));
    if (s.age > timing.finish) {
      this.stop();
      return;
    }
    this.visible = s.age > timing.reveal;
    if (!this.visible) return;
    if (!s.reported && s.age >= timing.record) {
      s.reported = true;
      this.played.add(s.kind);
      observe(s.kind);
    }
    const { x, y } = project(s.x, s.y);
    this.paint(s, x, y);
  }

  private paint(s: Running, x: number, y: number): void {
    this.clear();
    const color = Number.parseInt(s.color.slice(1), 16);
    const { height, dots, drift } = traits[s.kind];
    const alpha = Math.min(1, (s.age - timing.reveal) / 310, (timing.finish - s.age) / 560);
    const t = this.reduceMotion ? 0.42 : (s.age - timing.reveal) / (timing.finish - timing.reveal);
    const top = y - height;
    this.ellipse(x, y - 6, 10 + t * 9, 3 + t * 3)
      .stroke({ color, width: 1, alpha: alpha * .4 });
    const f = (dx: number, dy: number) => [x + dx, top + dy] as const;
    switch (s.kind) {
      case 'fern_scroll':
        this.moveTo(...f(-6, 12)).quadraticCurveTo(...f(-11, -8), ...f(2, -8))
          .quadraticCurveTo(...f(14, -4), ...f(5, 2)).quadraticCurveTo(...f(0, 4), ...f(-1, 0));
        break;
      case 'sun_dial':
        this.moveTo(...f(-10, 6)).lineTo(...f(9, 6)).lineTo(...f(3, -6)).lineTo(...f(-2, 6));
        break;
      case 'reed_pearls':
      case 'lantern_bridge':
        this.moveTo(...f(-13, s.kind === 'reed_pearls' ? -5 : 6))
          .quadraticCurveTo(...f(0, s.kind === 'reed_pearls' ? 12 : -15), ...f(13, s.kind === 'reed_pearls' ? -5 : 6));
        break;
      case 'spore_parasol':
        this.moveTo(...f(-11, 3)).quadraticCurveTo(...f(0, -15), ...f(11, 3))
          .lineTo(...f(-11, 3)).moveTo(...f(0, 3)).lineTo(...f(0, 10));
        break;
      case 'ember_seed': {
        const dx = (t - .5) * drift, dy = -4 + t * 12;
        this.moveTo(...f(dx, dy + 3)).quadraticCurveTo(...f(dx - 12, dy + 4), ...f(dx - 9, dy - 3))
          .quadraticCurveTo(...f(dx - 5, dy - 6), ...f(dx, dy + 3))
          .quadraticCurveTo(...f(dx + 12, dy + 4), ...f(dx + 9, dy - 3))
          .quadraticCurveTo(...f(dx + 5, dy - 6), ...f(dx, dy + 3));
        break;
      }
      case 'rain_eave':
      case 'rain_cups':
        this.moveTo(...f(-11, -1)).quadraticCurveTo(...f(0, -11), ...f(11, -1))
          .moveTo(...f(-7, 2)).lineTo(...f(-9, 7)).moveTo(...f(7, 2)).lineTo(...f(9, 7));
        break;
      case 'night_insect': {
        const dx = Math.sin(t * Math.PI * 2) * 7;
        const span = 8 + Math.sin(t * 20) * 3;
        this.moveTo(...f(dx, 1)).quadraticCurveTo(...f(dx - span, -11), ...f(dx - span, 0))
          .quadraticCurveTo(...f(dx - span, 8), ...f(dx, 2))
          .quadraticCurveTo(...f(dx + span, 8), ...f(dx + span, 0))
          .quadraticCurveTo(...f(dx + span, -11), ...f(dx, 1));
        break;
      }
      case 'star_windows':
        this.moveTo(...f(-9, 2)).lineTo(...f(0, -7)).lineTo(...f(9, 2));
        break;
      case 'aurora_halo':
        for (const shift of [-4, 0, 4]) {
          this.moveTo(...f(-13, shift + 2)).bezierCurveTo(...f(-2, shift - 13), ...f(4, shift + 11), ...f(13, shift - 5));
        }
        break;
    }
    this.stroke({ color, width: 1.6, alpha: alpha * .94, cap: 'round', join: 'round' });
    for (let i = 0; i < dots; i++) {
      const p = i / Math.max(1, dots - 1);
      const dx = (p - .5) * (drift + 10) + Math.sin(p * 10 + t * 8) * 3;
      const dy = Math.cos(p * 8 + t * 4) * 9 - t * 6;
      this.circle(x + dx, top + dy, i % 3 === 0 ? 2.1 : 1.3).fill({ color, alpha: alpha * .66 });
    }
  }
}
