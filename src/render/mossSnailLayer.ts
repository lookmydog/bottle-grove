import { Container, Graphics } from 'pixi.js';
import { VisitorSprite } from './visitorSprite';
import type { MossSnailScene } from '@/engine/mossSnail';

type Point = { x: number; y: number };
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const PEEK_MS = 900;
const CRAWL_END_MS = 7000;
const HIDE_MS = 8900;
const CYCLE_MS = 16800;

export class MossSnailLayer extends Container {
  private sceneId = '';
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private elapsed = 0;
  private model: {
    shell: Graphics;
    eyes: Graphics;
    art: VisitorSprite;
    shade: Graphics;
    snail: Container;
    mist: Graphics[];
    trail: Graphics[];
    start: Point;
    finish: Point;
  } | null = null;

  constructor() {
    super();
    this.eventMode = 'none';
  }

  setScene(scene: MossSnailScene | null, position: (x: number, y: number) => Point): void {
    if ((scene?.id ?? '') === this.sceneId) return;
    this.clearScene();
    if (!scene) return;
    this.sceneId = scene.id;

    const mushroom = position(scene.mushroom.x, scene.mushroom.y);
    const clear = position(scene.clearing.x, scene.clearing.y);
    const start = mix(mushroom, clear, 0.32);
    const finish = mix(mushroom, clear, 1.19);
    const trail = Array.from({ length: 12 }, (_, index) => {
      const a = mix(start, finish, index / 12);
      const b = mix(start, finish, (index + 1) / 12);
      const line = new Graphics();
      line.moveTo(a.x, a.y + 4).lineTo(b.x, b.y + 4)
        .stroke({ color: 0xb8e9df, width: 1.4, cap: 'round' });
      line.circle(b.x, b.y + 4, index % 3 ? 0.75 : 1.3).fill(0xe6fff5);
      line.alpha = 0;
      this.addChild(line);
      return line;
    });

    const snail = new Container();
    const shell = new Graphics();
    shell.ellipse(-2, 5, 12, 3.4).fill({ color: 0x0b2525, alpha: 0.5 });
    shell.ellipse(-2, 2, 11, 3.2).fill(0xa8d9ae).stroke({ color: 0x173d32, width: 1 });
    shell.circle(7, 0, 3.5).fill(0xa8d9ae);
    shell.circle(-4, -3, 6.5).fill(0x4d8567).stroke({ color: 0xcbefd1, width: 1.2 });
    shell.moveTo(-1, -3).quadraticCurveTo(-4, -7, -7, -4).quadraticCurveTo(-8, 0, -3, 0)
      .stroke({ color: 0xa3dbad, width: 1.15, cap: 'round' });
    shell.moveTo(-12, -6).quadraticCurveTo(-6, -17, 2, -10).lineTo(4, -6).closePath()
      .fill(0x5bd3b2).stroke({ color: 0xbbf7d8, width: 1 });
    shell.circle(-6, -10, 1.15).fill(0xf1ffcc);
    shell.circle(-1, -9, 0.75).fill(0xf1ffcc);

    const eyes = new Graphics();
    eyes.moveTo(5, 0).lineTo(6, -8).moveTo(8, 0).lineTo(11, -6)
      .stroke({ color: 0xcdeec7, width: 1.3, cap: 'round' });
    eyes.circle(6, -8, 1.55).fill(0xe5f4ae);
    eyes.circle(11, -6, 1.55).fill(0xe5f4ae);
    const art = new VisitorSprite('snail');
    art.anchor.set(.55,.95);
    art.position.set(0,4);
    const shade = new Graphics().ellipse(-2,5,11,2.8).fill({ color:0x0b2525, alpha:.45 });
    shade.visible = false;
    snail.addChild(shell,eyes,shade,art);
    snail.scale.x = Math.sign(finish.x - start.x) || 1;
    this.addChild(snail);

    const mist = [-1, 1].map(() => {
      const cloud = new Graphics();
      cloud.ellipse(0, 0, 18, 7).fill({ color: 0xb3ddd4, alpha: 0.42 });
      cloud.ellipse(-6, -2, 10, 5).fill({ color: 0xe3f5e9, alpha: 0.19 });
      this.addChild(cloud);
      return cloud;
    });

    this.model = { shell, eyes, art, shade, snail, mist, trail, start, finish };
    this.advance(0);
  }

  get snailVisible(): boolean {
    return (this.model?.shell.alpha ?? 0) > 0.55;
  }

  advance(deltaMs: number): void {
    if (!this.model) return;
    this.elapsed = (this.elapsed + Math.min(50, Math.max(0, deltaMs))) % CYCLE_MS;
    const { snail, shell, eyes, art, shade, mist, trail, start, finish } = this.model;
    const active = this.elapsed - 550;
    const progress = clamp((active - PEEK_MS) / (CRAWL_END_MS - PEEK_MS));
    const current = mix(start, finish, progress * progress * (3 - 2 * progress));
    snail.position.set(current.x, current.y + Math.sin(progress * Math.PI * 10) * 0.65);
    const visible = clamp(active / 260) * clamp((HIDE_MS - active) / 780);
    eyes.alpha = visible;
    shell.alpha = visible * clamp((active - 350) / 680);
    eyes.y = Math.sin(active / 235) * 0.35;
    const frame = active < PEEK_MS ? 0 : active >= CRAWL_END_MS || this.reduced.matches ? 3 :
      1 + Math.floor((active - PEEK_MS) / 560) % 2;
    shade.visible = art.draw(frame,25);
    art.alpha = visible * clamp((active - 120) / 650);
    shade.alpha = shell.alpha;
    shell.visible = eyes.visible = !shade.visible;

    const split = clamp((active - 300) / 3600);
    for (const [index, cloud] of mist.entries()) {
      const side = index ? 1 : -1;
      cloud.position.set(current.x + side * (5 + split * 19), current.y + 1 + split * side * 3);
      cloud.alpha = clamp((active + 350) / 350) * (1 - split) * 0.72;
    }
    const trailProgress = progress * progress * (3 - 2 * progress) * trail.length;
    for (const [index, sparkle] of trail.entries()) {
      const reveal = clamp(trailProgress - index);
      sparkle.alpha = reveal * clamp((CYCLE_MS - 2700 - this.elapsed) / 4900) *
        (0.75 + Math.sin(active / 285 + index * 0.9) * 0.2);
    }
  }

  clearScene(): void {
    for (const child of this.removeChildren()) child.destroy({ children: true });
    this.sceneId = '';
    this.elapsed = 0;
    this.model = null;
  }
}
