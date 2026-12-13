import { Container, Graphics } from 'pixi.js';
import type { CommissionPlan } from '@/engine/gardenCommission';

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
  private plan?: CommissionPlan;
  private projectedLinks: { from: Point; to: Point }[] = [];
  private projectedNodes: Point[] = [];
  private chorus: { p: Point; delay: number }[] = [];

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
    this.projectedLinks = [];
    this.projectedNodes = [];
    this.chorus = [];
  }

  play(plan: CommissionPlan, project: Project, size: number): void {
    this.clear();
    this.plan = plan;
    this.visible = true;
    this.time = 0;
    this.lastFrame = -100;
    if (plan.commission !== 'mist') {
      this.projectedNodes = plan.lamps.map(({ x, y }) => project(x, y));
      this.chorus = plan.waveGroups?.flatMap((group, i) => group.map(({ x, y }) => ({ p: project(x, y), delay: i * 550 }))) ?? [];
      this.projectedLinks = plan.links.map(({ from, to }) => ({ from: project(from.x, from.y), to: project(to.x, to.y) }));
      this.duration = plan.waveGroups ? 4200 + plan.waveGroups.length * 550 :
        plan.commission === 'rain' ? Math.max(4600, 2150 + this.projectedNodes.length * 410) : 5900;
      this.update(0);
      return;
    }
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
    if (this.plan.commission !== 'mist') {
      if (t - this.lastFrame < 30) return;
      this.lastFrame = t;
      if (this.plan.commission === 'rain') this.drawRain(t);
      else this.drawSpores(t);
      return;
    }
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

  private drawRain(time: number): void {
    const g = this.shimmer.clear();
    const ice = this.chorus.length ? 0xb9fff0 : 0x9bf1ff;
    const pulses = this.chorus.length ? this.chorus : this.projectedNodes.map((p, i) => ({ p, delay: i * 410 }));
    for (const { p, delay } of pulses) {
      const age = time - 300 - delay;
      if (age < 0 || age > 1900) continue;
      const a = ease(age / 170) * ease((1900 - age) / 430);
      // The rings sit on top of the painted water, not behind the floor grid.
      const y = p.y - 2;
      g.ellipse(p.x, y, 23, 9).fill({ color: ice, alpha: 0.27 * a });
      for (let j = 0; j < 3; j++) {
        const phase = (age + j * 270) / 950 % 1;
        const w = 5 + phase * 34;
        g.ellipse(p.x, y, w, w * 0.43).stroke({ width: 2.1, color: j ? ice : 0xf3fcff, alpha: a * (1 - phase) });
      }
      g.circle(p.x, y, 2.4).fill({ color: 0xf3fcff, alpha: a });
    }
    for (const [i, { from, to }] of this.projectedLinks.entries()) {
      const u = (time - 380 - i * 410) / 500;
      if (u < 0 || u > 1) continue;
      for (let j = 0; j < 9; j++) {
        const q = ease(u - j * 0.032);
        const x = from.x + (to.x - from.x) * q;
        const y = from.y - 4 + (to.y - from.y) * q - Math.sin(q * Math.PI) * 20;
        g.circle(x, y, 2.9 - j * 0.21).fill({ color: j > 1 ? ice : 0xf7fdff, alpha: (1 - j / 10) * ease((1 - u) * 8) });
      }
    }
  }

  private drawSpores(time: number): void {
    const g = this.shimmer.clear();
    const orchid = 0xe1a4ff;
    for (const [i, p] of this.projectedNodes.entries()) {
      const age = time - 250 - i * 260;
      if (age < 0 || age > 2200) continue;
      const a = ease(age / 300) * ease((2200 - age) / 500);
      g.ellipse(p.x, p.y - 12, 19, 10).fill({ color: orchid, alpha: 0.26 * a });
      for (let j = 0; j < 9; j++) {
        const d = (age / 1200 + j / 9) % 1;
        const torus = j * 2.4 + age / 500;
        g.circle(p.x + Math.cos(torus) * (5 + d * 16), p.y - 12 - 25 * d, 1.4 + j % 3 * 0.48)
          .fill({ color: j % 3 ? orchid : gold, alpha: a * (1 - d * 0.6) });
      }
    }
    for (const [i, { from, to }] of this.projectedLinks.entries()) {
      const u = (time - 575 - i * 300) / 1500;
      if (u < 0 || u > 1.45) continue;
      if (u > 0.74) {
        const a = ease((u - 0.74) * 4) * ease((1.45 - u) * 4);
        g.ellipse(to.x, to.y - 36, 23, 14).fill({ color: orchid, alpha: a * 0.24 });
        g.ellipse(to.x, to.y - 39, 12, 7).fill({ color: gold, alpha: a * 0.22 });
      }
      for (let j = 0; j < 12; j++) {
        const q = u - j * 0.036;
        if (q < 0 || q > 1) continue;
        const x = from.x + (to.x - from.x) * q + Math.sin(q * 8 + i) * 4;
        const y = from.y - 15 + (to.y - 25 - from.y) * q - Math.sin(q * Math.PI) * 27;
        const r = 1.5 + j % 3 * 0.55;
        g.circle(x, y, r * 2.3).fill({ color: orchid, alpha: 0.2 });
        g.circle(x, y, r).fill({ color: j % 3 ? orchid : 0xffedb9, alpha: 0.88 });
      }
    }
  }

}
