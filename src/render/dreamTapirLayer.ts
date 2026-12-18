import { Container, Graphics } from 'pixi.js';
import {
  DREAM_TAPIR_MIST_CAPTURE_MS, DREAM_TAPIR_MIST_END_MS, DREAM_TAPIR_MIST_START_MS,
  DreamTapirVisit, dreamTapirTimestep,
  type DreamTapirStage,
} from '@/engine/dreamTapir';
import { VisitorSprite } from './visitorSprite';

type Point = { x: number; y: number };
const clamp = (n: number) => Math.max(0, Math.min(1, n));

export class DreamTapirLayer extends Container {
  private readonly subject = new Container();
  private readonly art = new VisitorSprite('dream-tapir');
  private readonly awakeArt = new VisitorSprite('dream-tapir-awake');
  private readonly fallback = new Graphics()
    .ellipse(-12,-9,17,10).fill(0x675075).stroke({color:0x362247,width:1})
    .ellipse(-10,-10,10,10).fill(0xead9c3)
    .ellipse(5,-9,9.5,8).fill(0x513761)
    .ellipse(0,-16,3.7,5).fill(0x776089)
    .moveTo(10,-14).quadraticCurveTo(18,-11,14,-4).quadraticCurveTo(16,0,19,-4)
    .quadraticCurveTo(22,-1,16,1).quadraticCurveTo(10,1,8,-6).closePath().fill(0x513761)
    .moveTo(5,-9).quadraticCurveTo(8,-7,10,-9).stroke({color:0xf6cddf,width:1.1,cap:'round'});
  private readonly lantern = new Graphics();
  private readonly mist = new Graphics();
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly shade = new Graphics().ellipse(-7,1,25,4.5).fill({color:0x150f22,alpha:.65});
  private active = false;
  private readonly visit = new DreamTapirVisit();
  private drift = 0;
  private scene = '';

  constructor() {
    super();
    this.eventMode = 'none';
    this.visible = false;
    this.art.anchor.set(.58,1);
    this.awakeArt.anchor.copyFrom(this.art.anchor);
    this.subject.addChild(this.fallback,this.art,this.awakeArt);
    this.addChild(this.shade,this.subject,this.lantern,this.mist);
  }

  setScene(key: string, point?: Point): void {
    if (key === this.scene) return;
    this.scene = key;
    this.active = Boolean(point);
    this.visible = this.active;
    this.drift = 0;
    this.visit.resetScene();
    if (point) this.position.set(point.x,point.y);
  }

  /** Quiet-view progress belongs to the current visit, not to real time or an obscured canvas. */
  public advance(
    deltaMs: number, watching: boolean, mainSubjectVisible: boolean, quiet: boolean, alreadySeen: boolean,
  ): DreamTapirStage | undefined {
    const seen = this.active && watching && mainSubjectVisible;
    const witnessed = this.visit.advance(deltaMs,this.active,seen,quiet,alreadySeen);
    if (!this.active) return;
    if (seen) this.drift += dreamTapirTimestep(deltaMs);
    this.paint(this.visit.phase,this.visit.dreaming);
    return witnessed;
  }

  private paint(t: number, dreaming: boolean): void {
    const still = this.reduced.matches;
    const misting = dreaming && t >= DREAM_TAPIR_MIST_START_MS && t <= DREAM_TAPIR_MIST_END_MS;
    const wake = misting && this.awakeArt.draw(0,56);
    if (!misting) this.awakeArt.visible = false;
    const artReady = wake || this.art.draw(0,56);
    if (wake) this.art.visible = false;
    this.fallback.visible = !artReady;
    const lift = still || !misting ? 0 : Math.sin(Math.PI * clamp((t - 360)/3000));
    this.subject.rotation = -lift * .14;
    this.subject.y = still ? 0 : -2 * lift - .5 * (1 + Math.sin(this.drift / 470));
    const pulse = misting ? (t >= DREAM_TAPIR_MIST_CAPTURE_MS ? 1 : .53) : .26;
    this.lantern.clear()
      .circle(31,-7,13).fill({color:0xf4a3f7,alpha:pulse*.13})
      .circle(31,-7,9).fill({color:0xffc7d9,alpha:pulse*.18})
      .roundRect(27,-12,8,10,2).fill(0x6c493d)
      .roundRect(28,-11,6,8,1.5).fill({color:0xffd6b0,alpha:Math.min(1,.35 + pulse)})
      .moveTo(29,-12).quadraticCurveTo(31,-19,33,-12).stroke({color:0xe0a56b,width:1.15})
      .roundRect(26.5,-3,9,2.4,1).fill(0xb2815c);
    this.mist.clear();
    if (!misting) return;
    const f = clamp((t - DREAM_TAPIR_MIST_START_MS)/(DREAM_TAPIR_MIST_CAPTURE_MS - DREAM_TAPIR_MIST_START_MS));
    const glow = t < DREAM_TAPIR_MIST_CAPTURE_MS ? .7 : 1 - clamp((t - DREAM_TAPIR_MIST_CAPTURE_MS)/1100);
    // A bright drift of lilac bends over its nose and down into the lantern.
    const front = still ? .9 : Math.min(1,.23+f*.77);
    const tail = still ? .24 : Math.max(0,front-.55-(1-f)*.13);
    const points = Array.from({length:13},(_,i) => {
      const u = i / 12;
      const p = tail + (front-tail) * u;
      return { x:-22 + 53*p, y:-31 - 29*Math.sin(p*Math.PI) + 23*p };
    });
    for (const [width,color,opacity] of [[8,0xba79ff,.26],[4,0xb69aff,.66],[1.6,0xffdfff,.95]]) {
      this.mist.moveTo(points[0].x,points[0].y);
      for (const {x,y} of points.slice(1)) this.mist.lineTo(x,y);
      this.mist.stroke({width,color,alpha:opacity*glow,cap:'round',join:'round'});
    }
    for (let i = 2; i < points.length; i += 3) {
      const {x,y} = points[i];
      const dy = still ? -3 : -3 + 2*Math.sin(t/210+i);
      this.mist.circle(x,y+dy,i%2 ? 1.45 : 2.15)
        .fill({color:i%2 ? 0xfbdeff : 0xd19bff,alpha:glow*.88});
    }
    this.mist.circle(31,-8,2.9).fill({color:0xffe9ff,alpha:glow});
  }
}
