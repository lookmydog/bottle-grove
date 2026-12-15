import { Container, Graphics } from 'pixi.js';
import { VisitorSprite } from './visitorSprite';
import type { FullGardenLightPlan, FullGardenTone } from '@/engine/fullGardenLight';

type Point = { x: number; y: number };
type Project = (x: number, y: number) => Point;

const PALETTE: Record<FullGardenTone, number> = {
  water: 0x60d8ff, warm: 0xffca70, leaf: 0xb8f490, violet: 0xe3bbff
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => n * n * (3 - 2 * n);
const mix = (from: Point, to: Point, t: number) => ({
  x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t
});
const START_MS = 280;
const STEP_MS = 300;

export class FullGardenLightLayer extends Container {
  private id?: string;
  private elapsed = 0;
  private advance?: (elapsed: number) => void;
  private comet?: Container;
  private fairy?: Container;

  constructor() {
    super();
    this.eventMode = 'none';
  }

  get hasScene(): boolean { return this.id !== undefined; }
  get waveVisible(): boolean { return (this.comet?.alpha ?? 0) >= 0.6; }
  get fairyVisible(): boolean { return (this.fairy?.alpha ?? 0) >= 0.65; }

  clear(): void {
    for (const item of this.removeChildren()) item.destroy({ children: true });
    this.id = undefined;
    this.elapsed = 0;
    this.advance = undefined;
    this.comet = undefined;
    this.fairy = undefined;
  }

  revalidate(plan?: FullGardenLightPlan): void {
    if (this.id && this.id !== plan?.id) this.clear();
  }

  update(deltaMs: number): void {
    if (!this.advance || !Number.isFinite(deltaMs)) return;
    this.elapsed += Math.max(0, Math.min(60, deltaMs));
    this.advance(this.elapsed);
  }

  show(plan: FullGardenLightPlan | undefined, project: Project): void {
    this.clear();
    if (!plan || plan.path.length < 2) return;
    this.id = plan.id;
    const stops = plan.path.map(({ x, y, level, tone }) => {
      const p = project(x, y);
      return { x: p.x, y: p.y - (8 + level * 5), tone };
    });

    const wakes = stops.map(({ x, y, tone }) => {
      const pulse = new Graphics();
      pulse.ellipse(0, 0, 17, 8).fill({ color: PALETTE[tone], alpha: 0.3 });
      pulse.ellipse(0, 0, 13, 5.8).stroke({ color: 0xfff4d5, width: 2, alpha: 0.82 });
      pulse.ellipse(0, 0, 9, 4).stroke({ color: PALETTE[tone], width: 2, alpha: 0.9 });
      pulse.position.set(x, y);
      this.addChild(pulse);
      return pulse;
    });

    const comet = new Container();
    this.comet = comet;
    const core = new Graphics();
    core.circle(0, 0, 9).fill({ color: 0xffffff, alpha: 0.2 });
    core.circle(0, 0, 6).fill({ color: 0xffffff, alpha: 0.9 });
    const glint = new Graphics()
      .poly([0, -7, 1.6, -1.6, 6, 0, 1.6, 1.6, 0, 7, -1.6, 1.6, -6, 0, -1.6, -1.6])
      .fill(0xfffae6);
    comet.addChild(core, glint);
    this.addChild(comet);
    const end = stops[stops.length - 1];

    // Open-wing silhouette first; pastel edges, seed lantern and breathing hover
    // are readable on a phone without making the visitor bigger than its host tile.
    const fairy = new Container();
    this.fairy = fairy;
    const colored = PALETTE[end.tone];
    const halo = new Graphics();
    halo.ellipse(0, 4, 22, 18).fill({ color: colored, alpha: 0.2 });
    halo.ellipse(0, 4, 15, 12).fill({ color: 0xffdb97, alpha: 0.13 });
    fairy.addChild(halo);
    const wings = [-1, 1].map(sign => {
      const wing = new Graphics();
      wing.moveTo(0, 1).quadraticCurveTo(-5, -14, -16, -12).quadraticCurveTo(-16, -4, 0, 1)
        .quadraticCurveTo(-11, 2, -12, 9).quadraticCurveTo(-4, 10, 0, 3)
        .closePath().fill({ color: colored, alpha: 0.78 }).stroke({ color: 0xfffae8, width: 1, alpha: 0.92 });
      wing.moveTo(-12, -8).quadraticCurveTo(-6, -5, -1, 0)
        .stroke({ color: 0xffffff, width: 0.75, alpha: 0.85 });
      wing.x = sign * 2;
      fairy.addChild(wing);
      return wing;
    });
    const character = new Graphics();
    character.moveTo(-3, 1).quadraticCurveTo(-4, 7, -7, 12).quadraticCurveTo(0, 15, 7, 12)
      .quadraticCurveTo(4, 8, 3, 1).closePath()
      .fill(0xc69172).stroke({ color: 0xfaf3c6, width: 1 });
    character.moveTo(0, 4).quadraticCurveTo(4, 10, 1, 13).stroke({ color: 0xffda82, width: 1.3 });
    character.circle(0, -3.8, 4.5).fill(0xffe9bc).stroke({ color: 0x624837, width: 0.8 });
    character.moveTo(-4.3, -3.9).quadraticCurveTo(-6, -11, 1, -9).quadraticCurveTo(6, -8, 4.5, -4.5)
      .quadraticCurveTo(1, -7.7, -4.3, -3.9).closePath().fill(0x765164);
    character.circle(1.4, -3.8, 0.64).fill(0x493945);
    character.moveTo(3, 2).lineTo(10, 0).stroke({ color: 0xffe9bc, width: 1.4, cap: 'round' });
    character.circle(11.5, -0.3, 3.4).fill({ color: colored, alpha: 0.6 })
      .circle(11.5, -0.3, 1.75).fill(0xfffae2);
    character.moveTo(-1, 12).lineTo(-3, 16).moveTo(3, 12).lineTo(3.5, 16)
      .stroke({ color: 0xffe0b1, width: 1, cap: 'round' });
    const art = new VisitorSprite('lantern-sprite');
    art.anchor.set(.5);
    const paintedLight = new Graphics().circle(11.5,-.3,3.3).fill({color:colored,alpha:.6})
      .circle(11.5,-.3,1.55).fill(0xfff0bd);
    paintedLight.visible = false;
    fairy.addChild(character,art,paintedLight);
    this.addChild(fairy);

    const motes = Array.from({ length: 5 }, (_, i) => {
      const mote = new Graphics();
      mote.circle(0, 0, 1.7 - i * 0.12).fill(i % 2 ? 0xfff0a8 : colored);
      this.addChild(mote);
      return mote;
    });
    const arrive = START_MS + STEP_MS * (stops.length - 1);
    const finish = arrive + 4600;

    this.advance = elapsed => {
      if (elapsed >= finish) return this.clear();
      const travel = (elapsed - START_MS) / STEP_MS;
      const from = Math.max(0, Math.min(stops.length - 2, Math.floor(travel)));
      const fraction = ease(clamp(travel - from));
      const p = mix(stops[from], stops[from + 1], fraction);
      comet.position.set(p.x, p.y - 5 - Math.sin(Math.PI * fraction) * 6);
      core.tint = PALETTE[stops[Math.min(stops.length - 1, Math.max(0, Math.floor(travel + 0.5)))].tone];
      glint.rotation = elapsed / 370;
      comet.alpha = clamp(elapsed / 200) * clamp((arrive + 240 - elapsed) / 300);
      for (let i = 0; i < wakes.length; i++) {
        const age = elapsed - (START_MS + STEP_MS * i);
        wakes[i].alpha = clamp((age + 110) / 130) * clamp((740 - age) / 580);
        wakes[i].scale.set(0.64 + 0.58 * clamp(age / 740));
      }

      const lift = clamp((elapsed - arrive - 120) / 800);
      fairy.alpha = clamp((elapsed - arrive - 120) / 410) * clamp((finish - elapsed) / 850);
      fairy.position.set(end.x + Math.sin(elapsed / 650) * lift * 6, end.y - 5 - lift * 25 + Math.sin(elapsed / 175) * lift * 2.3);
      const flap = 0.43 + (0.57 + Math.cos(elapsed / 35) * 0.43) * 0.57;
      wings[0].scale.x = flap;
      wings[1].scale.x = -flap;
      paintedLight.visible=art.draw(0,34);
      character.visible=wings[0].visible=wings[1].visible=!paintedLight.visible;
      for (const [i, mote] of motes.entries()) {
        const theta = elapsed / (490 + i * 40) + i * Math.PI * 0.4;
        mote.position.set(fairy.x + Math.cos(theta) * (17 + i * 2), fairy.y + Math.sin(theta) * (11 + i * 2));
        mote.alpha = fairy.alpha * (0.45 + Math.sin(theta * 1.4) ** 2 * 0.55);
      }
    };
    this.advance(0);
  }
}
