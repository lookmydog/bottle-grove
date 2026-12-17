import { Assets, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { STRIDER_SPRITE_PATH } from '@/config/workshopArt';
import { VisitorSprite } from './visitorSprite';
import type { PairScene } from '@/engine/cardResonance';

type Point = { x: number; y: number };
type Project = (x: number, y: number) => Point;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Board-space animations only; they neither intercept taps nor touch the economy. */
export class PairResonanceLayer extends Container {
  private readonly art = new Graphics();
  private readonly strider = new Sprite(Texture.EMPTY);
  private readonly tit = new VisitorSprite('tit');
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private scene?: { key: string; kind: PairScene['kind']; tree: Point; feature: Point };
  private age = 0;

  constructor() {
    super();
    this.eventMode = 'none';
    this.visible = false;
    this.strider.anchor.set(.5);
    this.strider.visible = false;
    this.addChild(this.tit, this.art, this.strider);
  }

  setScene(plan: PairScene | undefined, project: Project): void {
    const key = plan && `${plan.kind}:${plan.tree.x},${plan.tree.y}:${plan.feature.x},${plan.feature.y}`;
    if (this.scene?.key === key) return;
    this.scene = plan && key ? {
      key, kind: plan.kind,
      tree: project(plan.tree.x, plan.tree.y),
      feature: project(plan.feature.x, plan.feature.y)
    } : undefined;
    this.age = 0;
    this.visible = Boolean(this.scene);
    this.tit.visible = false;
    this.strider.visible = false;
    if (plan?.kind === 'rain_duet' && this.strider.texture === Texture.EMPTY) {
      void Assets.load<Texture>(STRIDER_SPRITE_PATH).then(texture => {
        if (!this.destroyed) this.strider.texture = texture;
      }).catch(() => { /* The drawn silhouette remains an offline fallback. */ });
    }
    this.art.clear();
  }

  advance(deltaMs: number): void {
    const scene = this.scene;
    if (!scene) return;
    this.age = (this.age + Math.min(50, Math.max(0, deltaMs))) % 7200;
    this.art.clear();
    if (scene.kind === 'rain_duet') this.drawRainDuet(scene.feature);
    else this.drawDuskSong(scene.tree, scene.feature);
  }

  private drawRainDuet(spring: Point): void {
    const g = this.art;
    const t = this.age;
    const glide = clamp((t - 430) / 2600);
    const fade = clamp((t - 280) / 480) * clamp((4140 - t) / 680);
    const smooth = glide * glide * (3 - 2 * glide);
    const x = spring.x + mix(-16, 16, smooth);
    const y = spring.y - 14 + Math.sin(glide * Math.PI) * 4;
    // Two alternating rain accents, launched from opposite sides of the water.
    for (const [start, dx, dy, color] of [
      [550, -7, 1, 0xb0f2ca], [1180, -11, -12, 0x99e9ff], [2390, 0, 1, 0xb0f2ca], [3020, 11, -10, 0x99e9ff]
    ]) {
      if (t < start || t >= start + 1080) continue;
      const p = (t - start) / 1080;
      g.ellipse(spring.x + dx, spring.y + dy, 3 + 11 * p, 1.5 + p * 4)
        .stroke({ color, width: 1.5, alpha: (1 - p) * .88 });
    }
    const painted = this.strider.texture !== Texture.EMPTY;
    this.strider.visible = painted && fade > 0;
    if (this.strider.visible) {
      this.strider.position.set(this.reduced.matches ? spring.x : x, this.reduced.matches ? spring.y - 14 : y);
      this.strider.scale.set(28 / this.strider.texture.width);
      this.strider.rotation = this.reduced.matches ? 0 : Math.sin(t / 400) * .09;
      this.strider.alpha = fade;
    }
    if (!fade || painted) return;
    for (const sign of [-1, 1]) {
      for (const [base, end, length] of [[-3, -7, 5], [0, -2, 9], [3, 8, 7]]) {
        g.moveTo(x + base, y).lineTo(x + base + 1, y + sign * length * .5)
          .lineTo(x + end, y + sign * length)
          .stroke({ color: 0x163846, alpha: fade, width: 1.7, cap: 'round' });
        g.circle(x + end, y + sign * length, .8).fill({ color: 0xb6faff, alpha: fade * .9 });
      }
    }
    g.ellipse(x, y, 5.3, 2.5).fill({ color: 0x254c54, alpha: fade })
      .stroke({ color: 0xc5f3e9, alpha: fade, width: 1.1 });
    g.circle(x + 4, y - .3, 1.4).fill({ color: 0xf9e6bd, alpha: fade });
  }

  private drawDuskSong(tree: Point, lantern: Point): void {
    const g = this.art;
    const t = this.age;
    const side = Math.sign(lantern.x - tree.x) || 1;
    const perch = { x: tree.x + side * 8, y: tree.y - 34 };
    const fly = clamp(t / 850);
    const depart = clamp((t - 4550) / 950);
    const x = perch.x + side * (28 * (1 - fly) - 25 * depart);
    const y = perch.y - 15 * (1 - fly) - 17 * depart + Math.sin(t / 140) * (fly === 1 && !depart ? .35 : 2);
    const fade = clamp(t / 260) * clamp((5500 - t) / 360);
    const airborne = fly < 1 || depart > 0;
    this.tit.position.set(x, y + 3);
    this.tit.alpha = fade;
    const frame = airborne && !this.reduced.matches ? Math.floor(t / 115) % 2 : 2;
    this.tit.anchor.set(.63, [.69, .47, .9][frame]);
    const painted = fade > 0 && this.tit.draw(frame, 33);
    this.tit.visible = painted;
    this.tit.scale.x = -side * Math.abs(this.tit.scale.x);
    if (fade && !painted) {
      g.poly([x - side * 3, y + 1, x + side * 10, y - 4, x + side * 7, y + 3])
        .fill({ color: 0x493850, alpha: fade });
      g.ellipse(x, y, 6, 4).fill({ color: 0xf0bc6e, alpha: fade })
        .stroke({ color: 0x493850, alpha: fade, width: 1 });
      const flapping = (fly < 1 || depart > 0) ? Math.sin(t / 58) * 4 - 3 : -1;
      g.ellipse(x + side * 2, y + flapping, 4.5, 2.5).fill({ color: 0x735f93, alpha: fade });
      g.circle(x - side * 4.6, y - 3, 3.4).fill({ color: 0x47415f, alpha: fade });
      g.circle(x - side * 5.2, y - 3.5, .8).fill({ color: 0xffead1, alpha: fade });
      g.poly([x - side * 7, y - 3, x - side * 10, y - 2, x - side * 7, y - 1])
        .fill({ color: 0xf2d69c, alpha: fade });
    }
    // Small song pulses rising over the branch, then a leaf drifts into the lamp.
    for (const start of [1160, 1590, 2110]) {
      if (t < start || t >= start + 720) continue;
      const p = (t - start) / 720;
      g.ellipse(perch.x - side * (8 + p * 6), perch.y - 6 - p * 13, 2 + p * 4, 1.4 + p * 2)
        .stroke({ color: 0xffd6a3, alpha: (1 - p) * .88, width: 1.1 });
    }
    if (t >= 2260 && t < 5650) {
      const p = clamp((t - 2260) / 2760);
      const lx = mix(perch.x + 2, lantern.x, p) + Math.sin(p * 13) * 5;
      const ly = mix(perch.y - 8, lantern.y - 15, p);
      const leafAlpha = clamp((t - 2260) / 320) * clamp((5650 - t) / 540);
      g.moveTo(lx - 5, ly + 2).quadraticCurveTo(lx - 4, ly - 4, lx + 5, ly - 3)
        .quadraticCurveTo(lx + 5, ly + 3, lx - 5, ly + 2)
        .fill({ color: 0xffbc69, alpha: leafAlpha });
      g.moveTo(lx - 5, ly + 2).lineTo(lx + 3, ly - 2.4)
        .stroke({ color: 0xfff0ad, alpha: leafAlpha, width: .8 });
      if (p > .72) {
        g.ellipse(lantern.x, lantern.y - 17, 13, 7)
          .stroke({ color: 0xffb667, alpha: leafAlpha * (p - .72) * 2, width: 1.6 });
      }
    }
  }
}
