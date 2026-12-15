import { Container, Graphics } from 'pixi.js';
import { VisitorSprite } from './visitorSprite';
import type { SkyVisitor } from '@/engine/skyVisitors';

type Point = { x: number; y: number };
type Project = (x: number, y: number) => Point;

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const lerp = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t
});
const face = (a: Point, b: Point) => Math.sign(b.x - a.x) || 1;

export class SkyVisitorLayer extends Container {
  private sceneId = '';
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private elapsed = 0;
  private animate?: (ms: number) => void;
  private subject: Container | null = null;
  private kind: SkyVisitor['kind'] | null = null;

  get visibleKind(): SkyVisitor['kind'] | null {
    return (this.subject?.alpha ?? 0) > 0.55 ? this.kind : null;
  }

  get globalBirdPoint(): Point | undefined {
    return this.kind === 'dusk_bird' ? this.subject?.getGlobalPosition() : undefined;
  }

  get birdHasLanded(): boolean {
    const t = this.elapsed % 13500;
    return this.kind === 'dusk_bird' && t >= 2500 && t < 3200 && this.visibleKind === 'dusk_bird';
  }

  constructor() {
    super();
    this.eventMode = 'none';
  }

  setScene(scene: SkyVisitor | null, position: Project): void {
    if ((scene?.id ?? '') === this.sceneId) return;
    this.clearScene();
    if (!scene) return;
    this.sceneId = scene.id;
    this.kind = scene.kind;
    this.animate = scene.kind === 'dusk_bird'
      ? this.addBird(scene, position)
      : this.addRay(scene, position);
    this.animate(0);
  }

  clearScene(): void {
    for (const child of this.removeChildren()) child.destroy({ children: true });
    this.sceneId = '';
    this.elapsed = 0;
    this.animate = undefined;
    this.subject = null;
    this.kind = null;
  }

  advance(deltaMs: number): void {
    if (!this.animate) return;
    this.elapsed += Math.max(0, Math.min(50, deltaMs));
    this.animate(this.elapsed);
  }

  private addBird(plan: Extract<SkyVisitor, { kind: 'dusk_bird' }>, project: Project): (ms: number) => void {
    const tree = project(plan.tree.x, plan.tree.y);
    const clearing = project(plan.clearing.x, plan.clearing.y);
    const lamp = plan.lamp ? project(plan.lamp.x, plan.lamp.y) : null;
    const landing = { x: clearing.x, y: clearing.y + 4 };
    const start = { x: tree.x, y: tree.y - 19 };
    const nearLamp = lamp ? lerp(landing, { x: lamp.x, y: lamp.y + 5 }, 0.64) : landing;
    const exit = { x: nearLamp.x + face(start, nearLamp) * 37, y: nearLamp.y - 40 };

    const leaf = new Graphics();
    leaf.ellipse(0, 0, 4.6, 2.2).fill(0xfbc574).stroke({ color: 0xfff0af, width: 0.7 });
    leaf.moveTo(-4, 1).lineTo(3, -1).stroke({ color: 0xb87034, width: 0.8 });
    leaf.rotation = -0.36;
    this.addChild(leaf);

    const bird = new Container();
    const body = new Graphics();
    body.poly([-5, -4, -14, -8, -11, 0, -4, 1]).fill(0x9c5d5f);
    body.ellipse(-1, -3, 8, 5.5).fill(0xf5b976).stroke({ color: 0x704555, width: 1.1 });
    body.circle(5, -7, 4.8).fill(0xfad798).stroke({ color: 0x704555, width: 1 });
    body.poly([8, -7, 13, -5, 8, -4]).fill(0xffe49d);
    body.circle(6.1, -7.8, 1.2).fill(0x422b3d);
    const wing = new Graphics();
    wing.moveTo(2, -3).quadraticCurveTo(-4, -15, -13, -10).quadraticCurveTo(-8, -1, 2, -3)
      .fill(0xcd8068).stroke({ color: 0xf7c39a, width: 1.1 });
    const art = new VisitorSprite('bird');
    art.anchor.set(.57,.89);
    bird.addChild(body,wing,art);
    this.addChild(bird);
    this.subject = bird;

    const fly = (a: Point, b: Point, t: number, arc: number, ms: number) => {
      const p = lerp(a, b, t);
      bird.position.set(p.x, p.y - Math.sin(t * Math.PI) * arc);
      bird.scale.x = face(a, b);
      art.anchor.y = .72;
      body.visible = wing.visible = !art.draw(this.reduced.matches ? 2 : Math.floor(ms/110)%2,33);
      wing.scale.y = 0.62 + Math.sin(ms / 52) * 0.45;
    };
    return elapsed => {
      const t = elapsed % 13500;
      bird.alpha = 0;
      leaf.alpha = 0;
      if (t < 500) return;
      const age = t - 500;
      bird.alpha = clamp(age / 270);
      art.anchor.y = .89;
      body.visible = wing.visible = !art.draw(2,33);
      leaf.alpha = clamp(age / 350);
      leaf.position.set(landing.x + face(start, landing) * 13, landing.y);
      if (age < 1250) {
        fly(start, landing, age / 1250, 13, age);
      } else if (age < 2850) {
        const dip = clamp((age - 2160) / 470);
        bird.position.set(landing.x + bird.scale.x * dip * 2, landing.y + dip * 1.5);
        wing.scale.y = 0.5;
        if (dip > 0.9) leaf.position.set(bird.x + bird.scale.x * 12, bird.y - 3);
      } else if (lamp && age < 4250) {
        fly(landing, nearLamp, clamp((age - 2850) / 930), 9, age);
        leaf.position.set(bird.x + bird.scale.x * 12, bird.y - 4);
      } else {
        const lift = lamp ? 4900 : 2850;
        const out = clamp((age - lift) / 1150);
        fly(nearLamp, exit, out, 8, age);
        bird.alpha = clamp((1 - out) / 0.65);
        if (lamp) {
          leaf.position.set(nearLamp.x, nearLamp.y + 5);
          leaf.alpha = clamp((9900 - age) / 2600) * (0.92 + Math.sin(age / 310) * 0.08);
          if (age < lift) {
            wing.scale.y = 0.5;
            bird.rotation = Math.sin(age / 110) * 0.07;
            return;
          }
        } else {
          leaf.position.set(bird.x + bird.scale.x * 12, bird.y - 4);
          leaf.alpha = bird.alpha;
        }
      }
      bird.rotation = 0;
    };
  }

  private addRay(plan: Extract<SkyVisitor, { kind: 'aurora_ray' }>, project: Project): (ms: number) => void {
    const path = plan.path.map(({ x, y }) => project(x, y));
    const travelMs = (path.length - 1) * 540;
    const pathPoint = (t: number) => {
      const n = clamp(t / travelMs) * (path.length - 1);
      const index = Math.min(path.length - 2, Math.floor(n));
      return lerp(path[index], path[index + 1], n - index);
    };

    const ripple = [path[0], path[path.length - 1]].map(p => {
      const ring = new Graphics();
      ring.ellipse(0, 0, 16, 6).stroke({ color: 0xadefe8, width: 1.2 });
      ring.ellipse(0, 0, 10, 3.7).stroke({ color: 0xd4b8fa, width: 0.8 });
      ring.position.set(p.x, p.y - 5);
      this.addChild(ring);
      return ring;
    });
    const wake = Array.from({ length: 13 }, (_, i) => {
      const star = new Graphics();
      star.circle(0, 0, i % 4 === 0 ? 2.2 : 1.1).fill(i % 2 ? 0xa9ffe5 : 0xe0cbff);
      if (i % 4 === 0) star.moveTo(-3.5, 0).lineTo(3.5, 0).moveTo(0, -3.5).lineTo(0, 3.5)
        .stroke({ color: 0xd8fff4, width: 0.7 });
      this.addChild(star);
      return star;
    });

    const ray = new Container();
    const outline = new Graphics();
    outline.moveTo(-5, 0).quadraticCurveTo(-12, 1, -20, 7).quadraticCurveTo(-18, 3, -9, -1)
      .stroke({ color: 0xc7b1fa, width: 1.35, alpha: 0.85 });
    const fins = new Graphics();
    fins.moveTo(9, 0).quadraticCurveTo(1, -9, -2, -15).quadraticCurveTo(-4, -8, -10, -2)
      .quadraticCurveTo(-4, 3, -1, 13).quadraticCurveTo(0, 7, 9, 0).closePath()
      .fill({ color: 0x89ebdc, alpha: 0.56 }).stroke({ color: 0xd9fff7, width: 1.1 });
    fins.moveTo(-6, -1).quadraticCurveTo(-1, -2, 7, 0).stroke({ color: 0xf1e1ff, width: 1 });
    fins.circle(4, -1, 1.4).fill(0xfaf1ff);
    fins.circle(-2, -5, 0.85).fill(0xcdb3fb);
    const art = new VisitorSprite('ray');
    art.position.set(-2,0);
    ray.addChild(outline,fins,art);
    this.addChild(ray);
    this.subject = ray;

    return elapsed => {
      const t = (elapsed % (travelMs + 9250)) - 1350;
      const here = pathPoint(t);
      const segment = Math.min(path.length - 2, Math.floor(clamp(t / travelMs) * (path.length - 1)));
      ray.alpha = clamp(t / 360) * clamp((travelMs + 380 - t) / 550);
      ray.position.set(here.x, here.y - 11 - Math.sin(clamp(t / travelMs) * Math.PI) * 11);
      ray.scale.x = face(path[segment], path[segment + 1]);
      fins.scale.y = 0.66 + Math.cos(t / 135) * 0.27;
      const wave = this.reduced.matches ? 1 : Math.cos(t / 135);
      const frame = wave >= -.16 ? 0 : 1;
      art.anchor.set(.68,frame===0 ? .41 : .265);
      art.rotation = this.reduced.matches ? 0 : Math.sin(t / 155) * .075;
      outline.visible = fins.visible = !art.draw(frame,46,.91+.08*wave);
      for (const [index, star] of wake.entries()) {
        const delay = 85 + index * 88;
        const past = pathPoint(t - delay);
        star.position.set(past.x + Math.sin(index) * 3, past.y - 5 + (index % 2) * 3);
        star.alpha = clamp((t - delay) / 230) * clamp((travelMs + 1800 - t - delay * 0.35) / 750) *
          (0.95 - index * 0.042);
      }
      for (const [index, ring] of ripple.entries()) {
        const age = t - (index ? travelMs : -280);
        const phase = clamp(age / 1500);
        ring.alpha = clamp(age / 120) * (1 - phase) * 0.9;
        ring.scale.set(0.6 + phase * 0.85);
      }
    };
  }
}
