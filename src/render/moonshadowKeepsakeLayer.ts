import { Container, Graphics } from 'pixi.js';
import { sameMoonshadowKeepsake, type MoonshadowKeepsake } from '@/engine/moonshadowKeepsake';

type Point = { x: number; y: number };
const FADE_MS = 500;
const SHIMMER_MS = 3100;

export class MoonshadowKeepsakeLayer extends Container {
  private readonly ground = new Graphics();
  private readonly token = new Graphics();
  private readonly glint = new Graphics();
  private gift?: MoonshadowKeepsake;
  private elapsed = 0;

  constructor() {
    super();
    this.eventMode = 'none';
    this.visible = false;
    this.addChild(this.ground, this.token, this.glint);
  }

  setScene(gift: MoonshadowKeepsake | undefined, position: (x: number, y: number) => Point): void {
    if (sameMoonshadowKeepsake(this.gift, gift)) return;
    this.gift = gift;
    this.visible = Boolean(gift);
    this.elapsed = 0;
    this.alpha = 0;
    this.ground.clear();
    this.token.clear();
    this.glint.clear();
    if (!gift) return;

    const lodge = position(gift.lodge.x, gift.lodge.y);
    // The roof and its window are above and to the right of this spot.
    this.position.set(lodge.x - 10, lodge.y + 9);
    this.ground.ellipse(0, 2.6, 9, 3.3).fill({ color: 0x142e24, alpha: 0.6 });
    if (gift.kind === 'stone') {
      this.ground.ellipse(0, 1.8, 11.5, 5.2).stroke({ color: 0x91dddd, alpha: 0.58, width: 1.15 });
      this.token.poly([-7, 1, -6, -3.8, -1, -6.8, 5, -5.2, 8, -0.6, 5, 2.4, -2, 3.2])
        .fill(0x6aa8a9).stroke({ color: 0x214b4c, width: 1.1 });
      this.token.moveTo(-5, -2).quadraticCurveTo(-0.5, -5.8, 4.7, -3.5)
        .stroke({ color: 0xdefff1, width: 1.35, cap: 'round' });
      this.token.circle(-5.5, -5.4, 1.1).fill(0xc8f6ee);
    } else {
      this.token.moveTo(-8, 1.4).quadraticCurveTo(-6, -6.5, 8.6, -5.8)
        .quadraticCurveTo(9, 1, 1, 2.2).quadraticCurveTo(-4.2, 3.8, -8, 1.4).closePath()
        .fill(0xeab757).stroke({ color: 0x684925, width: 1.05 });
      this.token.moveTo(-9.6, 3.6).quadraticCurveTo(-2.4, -0.2, 6.2, -4.1)
        .moveTo(-1, -0.7).lineTo(-2.5, -3.4).moveTo(2.7, -2.15).lineTo(5, -0.65)
        .stroke({ color: 0x896332, width: 0.9, cap: 'round' });
    }
    const glintColor = gift.kind === 'stone' ? 0xddfff7 : 0xfff1bc;
    this.glint.moveTo(0, -3.4).lineTo(0.8, -0.7).lineTo(3.3, 0).lineTo(0.8, 0.8)
      .lineTo(0, 3.4).lineTo(-0.8, 0.8).lineTo(-3.3, 0).lineTo(-0.8, -0.7).closePath().fill(glintColor);
    this.glint.circle(7.2, -4, 0.95).fill(glintColor);
    this.glint.position.set(1.6, -7);
    this.glint.alpha = 0;
  }

  get revealed(): boolean {
    return this.visible && this.alpha >= 0.82;
  }

  update(deltaMs: number): void {
    if (!this.gift) return;
    this.elapsed += Math.max(0, Math.min(deltaMs, 50));
    this.alpha = Math.min(1, this.elapsed / FADE_MS);
    const phase = (this.elapsed % SHIMMER_MS) / SHIMMER_MS;
    this.glint.alpha = Math.pow(Math.sin(phase * Math.PI), 5) * 0.8;
    this.glint.y = -7 - phase * 3.4;
  }
}
