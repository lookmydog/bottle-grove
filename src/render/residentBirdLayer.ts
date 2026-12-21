import { Container, Graphics } from 'pixi.js';
import { VisitorSprite } from './visitorSprite';
import { isBirdPhotoMoment, type BirdPhotoActivity, type BirdRoutine, type BirdStop } from '@/engine/duskBirdResident';

type Point = { x: number; y: number };
type Project = (x: number, y: number) => Point;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const ring = (x: number, y: number) => new Graphics().ellipse(0, 0, x, y).stroke({ color: 0x98e7f4, width: 1.55 });
const cloth = 0xf8d39a, edge = 0x705059;

export class ResidentBirdLayer extends Container {
  private readonly bird = new Container();
  private readonly shape = new Container();
  private readonly wing = new Graphics();
  private readonly classic = new Container();
  private readonly art = new VisitorSprite('bird');
  private readonly paintedSleepingEye = new Graphics();
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly eye = new Graphics();
  private readonly sleepingEye = new Graphics();
  private readonly leaf = new Graphics();
  private readonly ripple = [ring(13, 5), ring(9, 3.4)];
  private readonly pin = new Graphics();
  private routine?: BirdRoutine;
  private stops: Array<BirdStop & { stage: Point }> = [];
  private step = 0;
  private age = 0;
  private clock = 0;
  private from: Point = { x: 0, y: 0 };
  private flight = 0;
  private facing = 1;
  private highlight = 0;
  private invitationDone = false;

  constructor() {
    super();
    this.eventMode = 'none';
    this.visible = false;
    this.bird.addChild(this.shape);
    const body = new Graphics()
      .poly([-7, -5, -19, -10, -15, 2, -5, 2]).fill(0x996369).stroke({ color: edge, width: 0.9 })
      .ellipse(-1, -4, 10, 7).fill(0xd48b65).stroke({ color: edge, width: 1.25 })
      .ellipse(1.7, -1.6, 6.5, 4.25).fill(0xffdb9c)
      .circle(5.3, -9.8, 6.2).fill(cloth).stroke({ color: edge, width: 1.2 })
      .poly([9, -10, 16, -7, 9, -6]).fill(0xf7b867).stroke({ color: edge, width: 0.65 })
      .moveTo(-3, 3).lineTo(-3, 6).lineTo(-6, 6)
      .moveTo(2, 3).lineTo(3, 6).lineTo(0, 6).stroke({ color: 0xeab269, width: 1.5 });
    this.wing.moveTo(3, -3).quadraticCurveTo(-6, -17, -15, -10).quadraticCurveTo(-9, 1, 3, -3)
      .fill(0xbb735d).stroke({ color: 0xffd7a0, width: 1.2 });
    this.eye.circle(6.7, -10.9, 1.55).fill(0x392b39).circle(7.1, -11.5, 0.54).fill(0xfff3d8);
    this.sleepingEye.moveTo(4.8, -10.2).quadraticCurveTo(6.7, -8.5, 8.2, -10.1).stroke({ color: edge, width: 1.1 });
    this.classic.addChild(body,this.wing,this.eye,this.sleepingEye);
    // At the painterly folded-wing pose's pupil, in 38px sprite coordinates.
    this.paintedSleepingEye.ellipse(7.34,-13.76,1.76,1.62).fill(0xdeb482)
      .moveTo(6.29,-13.69).quadraticCurveTo(7.36,-12.88,8.37,-13.81)
      .stroke({color:0x65422e,width:.68,cap:'round'});
    this.paintedSleepingEye.visible = false;
    this.shape.addChild(this.classic,this.art,this.paintedSleepingEye);
    this.leaf.ellipse(0, 0, 5.7, 2.8).fill(0xf7bf65).stroke({ color: 0xffdc9a, width: 0.9 });
    this.leaf.moveTo(-4.3, 1).lineTo(4.4, -1).stroke({ color: 0xa56a43, width: 0.8 });
    this.pin.roundRect(-7, -29, 14, 12, 5).fill({ color: 0x243b36, alpha: 0.85 });
    this.pin.poly([0, -19, 3.8, -19, 0, -14, -3.8, -19]).fill(0xffdf8c);
    this.addChild(...this.ripple, this.leaf, this.bird, this.pin);
  }

  clear(): void {
    this.visible = false;
    this.routine = undefined;
    this.highlight = 0;
    this.invitationDone = false;
  }

  setScene(routine: BirdRoutine | undefined, project: Project): void {
    if (routine?.key === this.routine?.key) return;
    if (!routine) return this.clear();
    const continuing = this.visible && !routine.invitation;
    this.invitationDone = false;
    this.routine = routine;
    const center = project(routine.home.x, routine.home.y);
    const nest = { x: center.x + 7, y: center.y - (routine.rim ? 4 : 25) };
    this.stops = routine.stops.map(stop => {
      const p = project(stop.at.x, stop.at.y);
      const stage = stop.activity === 'bathe' ? { x: p.x - 10, y: p.y + 2 }
        : stop.activity === 'deliver' ? { x: p.x + 9, y: p.y + 5 }
        : stop.activity === 'buds' ? { x: p.x, y: p.y - 30 }
        : stop.activity === 'shelter' && !routine.rim ? { x: center.x + 14, y: center.y - 3 } : nest;
      return { ...stop, stage };
    });
    if (!continuing) this.bird.position.set(nest.x, nest.y);
    this.visible = true;
    this.step = 0;
    this.prepare();
    this.advance(0);
  }

  get isInvited(): boolean { return this.routine?.invitation === true; }

  get completedInvitation(): boolean { return this.isInvited && this.invitationDone; }

  get isPresent(): boolean { return this.visible && Boolean(this.routine); }

  get globalBirdPoint(): Point | undefined { return this.isPresent ? this.bird.getGlobalPosition() : undefined; }

  get photoMarker(): Container { return this.pin; }

  isPhotoReady(activity: BirdPhotoActivity): boolean {
    const stop = this.stops[this.step];
    return this.isPresent && !this.isInvited && stop?.activity === activity && isBirdPhotoMoment(activity, this.flight, this.age);
  }

  mark(): Point | undefined {
    if (!this.isPresent) return;
    this.highlight = 2900;
    return { x: this.bird.x, y: this.bird.y };
  }

  private prepare() {
    this.age = 0;
    this.from = { x: this.bird.x, y: this.bird.y };
    const target = this.stops[this.step].stage;
    const distance = Math.hypot(target.x - this.from.x, target.y - this.from.y);
    this.flight = distance > 1 ? Math.min(1350, 420 + distance * 2.7) : 0;
    if (Math.abs(target.x - this.from.x) > 4) this.facing = Math.sign(target.x - this.from.x);
  }

  advance(dt: number): void {
    if (!this.routine || !this.stops.length || this.invitationDone) return;
    const tick = Math.min(55, Math.max(0, dt));
    this.clock += tick;
    this.age += tick;
    this.highlight = Math.max(0, this.highlight - tick);
    const current = this.stops[this.step];
    const { stage: target, activity } = current;
    const flying = this.age < this.flight;
    const flight = this.flight ? clamp(this.age / this.flight) : 1;
    const progress = smooth(flight);
    this.bird.position.set(
      this.from.x + (target.x - this.from.x) * progress,
      this.from.y + (target.y - this.from.y) * progress - Math.sin(Math.PI * flight) * 22
    );
    const pose = Math.max(0, this.age - this.flight);
    const sleeping = !flying && activity === 'roost';
    const peck = !flying && activity === 'buds' && !this.reduced.matches ? Math.max(0, Math.sin(pose / 92)) ** 4 : 0;
    const dipping = !flying && activity === 'bathe' ? (1 + Math.sin(pose / 140)) / 2 : 0;
    this.shape.scale.x = this.facing;
    this.shape.scale.y = sleeping ? 0.86 : 1;
    this.shape.y = dipping * 3 + (flying ? 0 : Math.sin(this.clock / 520) * 0.6);
    this.shape.rotation = (dipping * 0.16 + peck * 0.27) * this.facing +
      (!flying && activity === 'preen' ? Math.sin(pose / 200) * 0.10 : 0);
    this.wing.scale.y = flying ? 0.9 + Math.sin(this.clock / 43) * 0.55 : 0.48 + dipping * 0.38;
    this.eye.visible = !sleeping && (this.clock % 3600 < 3440);
    this.sleepingEye.visible = !this.eye.visible;
    // Roost with folded painted wings and a closed eye, not the legacy icon.
    const frame = sleeping ? 0 : flying && !this.reduced.matches ? Math.floor(this.clock/108)%2 :
      activity==='bathe' && !flying ? 3 : 2;
    this.art.anchor.set(.57, flying ? .72 : .89);
    const painted = this.art.draw(frame,38);
    this.paintedSleepingEye.visible = painted && sleeping;
    this.classic.visible = !painted;
    for (let i = 0; i < this.ripple.length; i++) {
      const phase = ((pose + i * 350) % 830) / 830;
      const wave = this.ripple[i];
      wave.visible = !flying && activity === 'bathe';
      wave.alpha = (1 - phase) * 0.9;
      wave.scale.set(0.45 + phase * 1.2);
      wave.position.set(target.x + 8, target.y + 3);
    }
    this.leaf.visible = activity === 'deliver';
    this.leaf.rotation = -0.38;
    if (flying || pose < 680) {
      this.leaf.position.set(this.bird.x + this.facing * 16, this.bird.y - 6);
    } else {
      this.leaf.position.set(target.x + this.facing * 11, target.y + 5);
    }
    this.pin.visible = this.highlight > 0;
    this.pin.alpha = clamp(this.highlight / 500);
    this.pin.position.set(this.bird.x, this.bird.y - 2 + Math.sin(this.clock / 190) * 2);

    if (pose >= current.ms && this.stops.length > 1) {
      if (this.isInvited && this.step === this.stops.length - 1) {
        this.invitationDone = true;
        return;
      }
      this.step = (this.step + 1) % this.stops.length;
      this.prepare();
    }
  }
}
