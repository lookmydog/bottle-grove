import { Container, Graphics } from 'pixi.js';
import { VisitorSprite } from './visitorSprite';
import type { ReflectionPuddle } from '@/engine/afterRain';

const SCENE_MS = 26_000;
const DEER_START = 2400;
const DEER_END = 12_000;
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

interface PuddleSprite {
  plan: ReflectionPuddle;
  root: Container;
  ripple: Graphics;
  treeReflection: Graphics;
  deer: { root:Container; fallback:Graphics; art:VisitorSprite } | null;
  memory?: Graphics;
}

export class AfterRainLayer extends Container {
  private sprites: PuddleSprite[] = [];
  private elapsed = 0;

  constructor() {
    super();
    this.eventMode = 'none';
  }

  get reflectionVisible(): boolean {
    return this.sprites.some(sprite => sprite.root.alpha > 0.55);
  }

  get deerVisible(): boolean {
    return this.sprites.some(sprite => (sprite.deer?.root.alpha ?? 0) * sprite.root.alpha > 0.55);
  }

  get hasPuddles(): boolean {
    return this.sprites.length > 0;
  }

  show(puddles: readonly ReflectionPuddle[], position: (x: number, y: number) => { x: number; y: number }): void {
    this.clearReflections();
    for (const plan of puddles) {
      const root = new Container();
      const center = position(plan.x, plan.y);
      root.position.set(center.x, center.y + 1);
      root.alpha = 0;

      const water = new Graphics();
      const edge = [-23, 0, -17, -7, -5, -11, 8, -10, 21, -5, 25, 1, 16, 8, 4, 11, -10, 9, -21, 5];
      water.poly(edge).fill({ color: 0x153d4a, alpha: 0.95 })
        .stroke({ color: plan.lanternLit ? 0xf5d398 : 0xa2e6e8, alpha: 0.85, width: 1 });
      water.ellipse(1, 0, 17, 6.8).fill({ color: 0x539eaa, alpha: 0.46 });
      water.moveTo(-14, 2).lineTo(-8, 2).moveTo(10, -4).lineTo(16, -4)
        .stroke({ color: 0xc4f5ed, alpha: 0.75, width: 1 });
      if (plan.lanternLit) {
        water.ellipse(9, 0, 10, 3.5).fill({ color: 0xffd78c, alpha: 0.22 });
      }

      const treeReflection = new Graphics();
      treeReflection.moveTo(-7, -6).lineTo(-7, 6)
        .stroke({ color: 0x173e3b, alpha: 0.8, width: 1.5 });
      // Upside-down branches appear inside the water, not as another object on the tile.
      treeReflection.poly([-16, -4, 2, -4, -7, 5])
        .fill({ color: 0x163b36, alpha: 0.78 });
      treeReflection.poly([-13, 0, -1, 0, -7, 7])
        .fill({ color: 0x255c51, alpha: 0.8 });

      const ripple = new Graphics();
      ripple.ellipse(0, 0, 18, 6)
        .stroke({ color: 0xb6f7ee, alpha: 0.82, width: 1 });
      root.addChild(water, treeReflection, ripple);

      const deer = plan.deer ? this.drawDeer() : null;
      if (deer) {
        deer.root.alpha = 0;
        root.addChild(deer.root);
      }
      let memory: Graphics | undefined;
      if (plan.memoryGlow) {
        memory = new Graphics();
        memory.alpha = 0;
        root.addChild(memory);
      }
      this.addChild(root);
      this.sprites.push({ plan, root, ripple, treeReflection, deer, memory });
    }
  }

  private drawDeer() {
    const deer = new Graphics();
    const ink = 0xffe6ae;
    // The herd's first visitor is only a tiny silhouette reflected in this puddle.
    deer.ellipse(3, 1, 6, 2.6).fill(ink);
    deer.circle(10.5, -3, 2.2).fill(ink);
    deer.moveTo(6.8, 0).lineTo(9.5, -2.6)
      .moveTo(-0.5, 2).lineTo(-1.5, 6)
      .moveTo(3, 2).lineTo(4, 5.5)
      .moveTo(6.3, 2).lineTo(7.5, 5.6)
      .moveTo(-2, 0).lineTo(-5, -1)
      .moveTo(10, -5).lineTo(9.5, -8).lineTo(7.5, -9)
      .moveTo(10.8, -5).lineTo(12.2, -8).lineTo(14.5, -9)
      .moveTo(12, -7).lineTo(14, -7)
      .stroke({ color: ink, width: 1.2, cap: 'round' });
    deer.circle(11.4, -3.3, 0.6).fill(0x4a3423);
    const root = new Container();
    const art = new VisitorSprite('dewdrop-deer');
    art.anchor.set(.5);
    art.position.set(3.5,.2);
    art.alpha = .83;
    root.addChild(deer,art);
    return {root,fallback:deer,art};
  }

  revalidate(eligible: readonly ReflectionPuddle[]): void {
    this.sprites = this.sprites.filter((sprite) => {
      const current = eligible.find(({ x, y }) => x === sprite.plan.x && y === sprite.plan.y);
      if (!current) {
        sprite.root.destroy({ children: true });
        return false;
      }
      if (sprite.deer && !current.lanternLit) {
        sprite.deer.root.destroy({children:true});
        sprite.deer = null;
      }
      if (sprite.memory && (!current.twinSpring || !current.lanternLit)) {
        sprite.memory.destroy();
        sprite.memory = undefined;
      }
      return true;
    });
  }

  advance(deltaMs: number): void {
    if (!this.hasPuddles) return;
    this.elapsed += deltaMs;
    if (this.elapsed >= SCENE_MS) {
      this.clearReflections();
      return;
    }
    const fade = clamp01(this.elapsed / 330) * clamp01((SCENE_MS - this.elapsed) / 3800);
    const phase = (this.elapsed % 2350) / 2350;
    for (const sprite of this.sprites) {
      sprite.root.alpha = fade;
      sprite.ripple.scale.set(0.5 + phase * 0.65);
      sprite.ripple.alpha = (1 - phase) * 0.74;
      sprite.treeReflection.alpha = 0.86 + Math.sin(this.elapsed / 460) * 0.12;
      if (sprite.memory) {
        const pulse = (this.elapsed % 1800) / 1800;
        sprite.memory.alpha = clamp01((this.elapsed - 2800) / 800) * clamp01((DEER_END - this.elapsed) / 1400);
        const g = sprite.memory.clear();
        g.ellipse(0, 0, 27, 12).fill({ color: 0xa5f5df, alpha: 0.18 });
        for (const [i, x] of [-11, 11].entries()) {
          const wave = (pulse + i * 0.5) % 1, r = 4 + 20 * wave;
          g.ellipse(x, 1, r, r * 0.4).stroke({ color: i ? 0xffe6ae : 0xc4fff1, width: 1.65, alpha: 1 - wave });
          g.circle(x, 0, 1.6).fill(0xfff1c9);
        }
      }
      if (sprite.deer) {
        sprite.deer.root.alpha = clamp01((this.elapsed - DEER_START) / 800) *
          clamp01((DEER_END - this.elapsed) / 2000);
        sprite.deer.root.y = Math.sin(this.elapsed / 600) * 0.65;
        sprite.deer.fallback.visible = !sprite.deer.art.draw(0,19,.68);
      }
    }
  }

  clearReflections(): void {
    for (const sprite of this.sprites) sprite.root.destroy({ children: true });
    this.sprites = [];
    this.elapsed = 0;
  }
}
