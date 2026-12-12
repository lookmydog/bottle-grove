import { Container, Graphics } from 'pixi.js';
import type { BorrowedGlowPlan } from '@/engine/borrowedGlow';

type Position = (x: number, y: number) => { x: number; y: number };

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** A little upside-down lantern, followed by ripples anchored to the spring. */
export class BorrowedGlowLayer extends Container {
  private planId?: string;
  private elapsed = 0;
  private readonly impression = new Container();
  private readonly glass = new Graphics();
  private readonly shimmer = new Container();
  private readonly rings: Graphics[] = [];
  private readonly sparks: Graphics[] = [];
  private reflectionX = 0;
  private reflectionY = 0;
  private phase = 0;

  constructor() {
    super();
    this.eventMode = 'none';
    this.visible = false;

    const spill = new Graphics()
      .ellipse(0, 0, 14, 6.4).fill({ color: 0xf8bc57, alpha: 0.17 })
      .ellipse(0, 0, 10, 4.9).fill({ color: 0xffdc8c, alpha: 0.14 });
    this.addChild(spill);

    for (let i = 0; i < 2; i++) {
      const ring = new Graphics().ellipse(0, 0, 13.5, 5.6)
        .stroke({ color: i === 0 ? 0xffe098 : 0xfff4c8, width: 0.95 });
      this.rings.push(ring);
      this.addChild(ring);
    }

    this.glass
      .ellipse(0, -0.6, 8.6, 4).fill({ color: 0xf6c368, alpha: 0.35 })
      .moveTo(-4.8, -2.5).lineTo(4.8, -2.5).lineTo(3.3, 1.7).lineTo(-3.3, 1.7).closePath()
      .fill({ color: 0xffe39d, alpha: 0.92 })
      .stroke({ color: 0xfff3c6, width: 0.75, join: 'round' })
      .moveTo(-4.2, -2.5).lineTo(4.2, -2.5).moveTo(-2.8, 1.8).lineTo(0, 3.9).lineTo(2.8, 1.8)
      .moveTo(0, -2.3).lineTo(0, 1.5)
      .stroke({ color: 0xb57339, width: 0.7, cap: 'round' });
    this.shimmer.addChild(this.glass);
    for (const [i, [x, y]] of [[4, 3.6], [-5, 2.1], [-7, -2.8], [5.7, -1.6]].entries()) {
      const spark = new Graphics()
        .moveTo(-1.6, 0).lineTo(1.6, 0)
        .stroke({ color: 0xffedb3, width: i % 2 ? 0.75 : 1, cap: 'round' });
      spark.position.set(x, y);
      this.sparks.push(spark);
      this.shimmer.addChild(spark);
    }
    this.impression.addChild(this.shimmer);
    this.addChild(this.impression);
  }

  setScene(plan: BorrowedGlowPlan | undefined, position: Position): void {
    if (plan?.id === this.planId) return;
    this.planId = plan?.id;
    this.elapsed = 0;
    this.alpha = 0;
    this.visible = !!plan;
    if (!plan) return;
    const spring = position(plan.spring.x, plan.spring.y);
    // Keep the reflection on the face of raised springs, not below the facility.
    this.position.set(spring.x, spring.y - (8 + plan.spring.level * 5) + 7.2);
    this.reflectionX = plan.reflectionX;
    this.reflectionY = plan.reflectionY;
    this.phase = plan.lantern.x * 0.57 + plan.lantern.y * 1.12;
    this.advance(0);
  }

  get revealed(): boolean {
    return this.visible && this.alpha > 0.72;
  }

  update(deltaMs: number): void {
    if (this.visible) this.advance(deltaMs);
  }

  private advance(deltaMs: number): void {
    this.elapsed += Math.max(0, Math.min(deltaMs, 50));
    const t = this.elapsed;
    this.alpha = clamp((t - 380) / 1100);
    const drift = Math.sin(t / 685 + this.phase);
    this.impression.position.set(this.reflectionX + 0.55 * drift, this.reflectionY);
    this.shimmer.scale.x = 1 + 0.08 * drift;
    this.glass.alpha = 0.82 + 0.16 * Math.sin(t / 470);
    for (const [i, ring] of this.rings.entries()) {
      const burst = (t / 2150 + i * 0.5) % 1;
      ring.scale.set(0.30 + burst * 0.70);
      ring.alpha = Math.sin(Math.PI * burst) * (i === 0 ? 0.56 : 0.38);
      ring.position.set(this.reflectionX * 0.22, this.reflectionY * 0.22);
    }
    for (const [i, spark] of this.sparks.entries()) {
      spark.alpha = 0.17 + 0.72 * Math.pow((1 + Math.sin(t / 285 + i * 1.4 + this.phase)) / 2, 3);
    }
  }
}
