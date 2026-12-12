import { Container, Graphics } from 'pixi.js';
import type { FestivalPlan } from '@/engine/mistFestival';

type Point = { x: number; y: number };
type Project = (x: number, y: number) => Point;
const gold = 0xffd392;
const blue = 0x9becfc;
const green = 0xb8eb9f;
const ease = (n: number) => Math.max(0, Math.min(1, n));

/** Local, additive-looking pools of color; leaves the scene and weather layers intact. */
export class MistFestivalLayer extends Container {
  private readonly stageTint = new Graphics();
  private readonly shimmer = new Graphics();
  private readonly focusLight = new Graphics();
  private lamps: Graphics[] = [];
  private duration = 0;
  private time = 0;
  private lastFrame = -100;
  private plan?: FestivalPlan;

  constructor() {
    super();
    this.eventMode = 'none';
    this.visible = false;
    this.addChild(this.stageTint, this.shimmer, this.focusLight);
  }

  clear(): void {
    this.visible = false;
    this.plan = undefined;
    this.stageTint.clear();
    this.shimmer.clear();
    this.focusLight.clear();
    for (const lamp of this.lamps) lamp.destroy();
    this.lamps = [];
  }

  play(plan: FestivalPlan, project: Project, size: number): void {
    this.clear();
    this.plan = plan;
    this.visible = true;
    this.time = 0;
    this.lastFrame = -100;
    const corners = [project(0, 0), project(size, 0), project(size, size), project(0, size)];
    const tint = corners.flatMap(p => [p.x, p.y + 6]);
    this.stageTint.poly(tint).fill({ color: 0x173854, alpha: 0.28 })
      .stroke({ color: 0xbae4e2, alpha: 0.65, width: 2 });
    for (let i = 0; i < 4; i++) {
      const p = corners[i];
      const direction = i % 2 ? 1 : -1;
      for (let j = 0; j < 3; j++) {
        this.stageTint.ellipse(p.x + direction * (12 + j * 7), p.y + 6 + j * 4, 32 - j * 5, 5.5)
          .fill({ color: 0xa6d9de, alpha: 0.065 });
      }
    }
    const f = project(plan.focus.x, plan.focus.y);
    this.focusLight.position.set(f.x, f.y);
    this.lamps = plan.lamps.map((lamp) => {
      const p = project(lamp.x, lamp.y);
      const g = new Graphics();
      g.position.set(p.x, p.y - 6);
      g.ellipse(0, 3, 25, 11).fill({ color: 0xffb56d, alpha: 0.20 });
      g.ellipse(0, 1, 18, 8).stroke({ color: gold, width: 1.8, alpha: 0.84 });
      g.ellipse(0, 1, 10, 5).fill({ color: gold, alpha: 0.31 });
      g.circle(0, -10, 8).fill({ color: gold, alpha: 0.27 });
      g.poly([0, -19, 4, -10, 0, -4, -4, -10]).fill(0xffefb2);
      g.alpha = 0;
      this.addChild(g);
      return g;
    });
    this.duration = 5200 + Math.min(plan.lamps.length, 16) * 115;
    this.update(0);
  }

  update(delta: number): void {
    if (!this.plan || !Number.isFinite(delta)) return;
    this.time += Math.max(0, Math.min(60, delta));
    const t = this.time;
    if (t > this.duration) return this.clear();
    this.alpha = Math.min(ease(t / 260), ease((this.duration - t) / 1000));
    for (const [i, lamp] of this.lamps.entries()) {
      const age = t - 850 - i * Math.min(230, 2300 / Math.max(this.lamps.length, 1));
      lamp.alpha = ease(age / 310) * (0.82 + 0.18 * Math.cos(age / 460));
    }
    if (t - this.lastFrame < 32) return;
    this.lastFrame = t;
    const g = this.focusLight.clear();
    const motif = this.plan.opening;
    const color = motif === 'water' ? blue : motif === 'tree' ? green : gold;
    const openingAlpha = ease((3100 - t) / 950);
    if (motif === 'tree') {
      g.ellipse(0, -21, 21, 15).fill({ color, alpha: 0.24 * openingAlpha });
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4 + t / 620;
        const x = Math.cos(angle) * (17 + 3 * Math.cos(t / 400));
        const y = -20 + Math.sin(angle) * 14;
        g.ellipse(x, y, 3.7, 1.8).fill({ color, alpha: openingAlpha * 0.83 });
      }
    } else {
      if (motif === 'water') g.ellipse(0, 1, 24, 9).fill({ color: blue, alpha: openingAlpha * 0.24 });
      for (let i = 0; i < 3; i++) {
        const phase = ((t + i * 260) % 1040) / 1040;
        const radius = 5 + phase * (motif === 'water' ? 30 : 19);
        g.ellipse(0, 2, radius, radius * 0.34)
          .stroke({ color, width: 2.1, alpha: (1 - phase) * openingAlpha * 0.94 });
      }
    }
    const haze = this.shimmer.clear();
    for (let i = 0; i < 9; i++) {
      const angle = i * Math.PI * 2 / 9;
      const rise = (t % (1700 + i * 130)) / (1700 + i * 130);
      haze.circle(this.focusLight.x + Math.cos(angle) * (17 + rise * 30),
        this.focusLight.y + Math.sin(angle) * 15 - rise * 33, 1.1 + i % 3 * 0.4)
        .fill({ color: i % 3 ? 0xffdd9b : color, alpha: (1 - rise) * 0.72 });
    }
  }
}
