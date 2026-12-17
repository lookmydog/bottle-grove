import { Container, Graphics } from 'pixi.js';
import { VisitorSprite } from './visitorSprite';
import { nextVisitorWitnessMs, VISITOR_WITNESS_MS } from './visitorWitness';
import type { GardenVisitor, GardenVisitorKind } from '@/engine/gardenVisitors';

type Point = {x:number;y:number};
type Project = (x:number,y:number) => Point;
const clamp = (n:number) => Math.max(0, Math.min(1,n));
const mix = (a:Point,b:Point,t:number): Point => ({ x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t });
const easing = (t:number) => t*t*(3-2*t);

export class GardenVisitorLayer extends Container {
  private plan?: GardenVisitor;
  private run?: (ms:number) => void;
  private age = 0;
  private introVisible = false;
  private replayed = false;
  private subject?: Container;
  private witnessedMs = 0;
  private reported = false;
  get isIntroducing(): boolean {
    return this.introVisible;
  }
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  constructor() {
    super();
    this.eventMode = 'none';
  }

  clearScene(): void {
    for (const child of this.removeChildren()) child.destroy({children:true});
    this.plan = undefined;
    this.run = undefined;
    this.age = 0;
    this.subject = undefined;
    this.witnessedMs = 0;
    this.reported = false;
    this.introVisible = false;
    this.replayed = false;
  }

  setScene(plan: GardenVisitor | null, project: Project): void {
    if (this.plan?.id === plan?.id) return;
    this.clearScene();
    if (!plan) return;
    this.plan = plan;
    const from = project(plan.from.x,plan.from.y);
    const to = project(plan.to.x,plan.to.y);
    this.run = plan.kind === 'glasswing_dragonfly' ? this.dragonfly(from,to) :
      plan.kind === 'mist_seed_fairy' ? this.fairy(from,to) : this.gecko(from,to);
    this.run(this.reduced.matches ? 2600 : 0);
  }

  public replay(): void {
    this.replayed = true;
    this.age = 0;
    this.witnessedMs = 0;
    this.introVisible = false;
    this.run?.(this.reduced.matches ? 2600 : 0);
  }

  advance(deltaMs:number, watching:boolean, onscreen:(point:Point)=>boolean): GardenVisitorKind | undefined {
    this.introVisible = false;
    if (!watching || !this.plan || !this.run || !this.subject) {
      this.witnessedMs = 0;
      return;
    }
    this.age += Math.max(0,Math.min(50,deltaMs));
    const rest = this.reduced.matches;
    const t = rest ? 2600 : this.age % 10400;
    this.run(t);
    const intro = this.age < 3300 && (!rest || this.replayed);
    const window = !this.reported && t >= 2450 && t <= 3950;
    const visible = (intro || window) && this.subject.alpha >= .72 && onscreen(this.subject.position);
    this.introVisible = intro && visible;
    this.witnessedMs = nextVisitorWitnessMs(this.witnessedMs, deltaMs, watching, t, window && visible);
    if (!this.reported && this.witnessedMs >= VISITOR_WITNESS_MS) {
      this.reported = true;
      return this.plan.kind;
    }
  }

  private dragonfly(from:Point,to:Point): (t:number) => void {
    const shadow = new Graphics().ellipse(0,0,7,3).fill({color:0x102c2a,alpha:.45});
    const rings = new Graphics().ellipse(0,0,12,5).stroke({color:0xbcfff1,width:1.6})
      .ellipse(0,0,6,2.6).stroke({color:0x75dfcb,width:1.1});
    const body = new Graphics()
      .roundRect(-12,-2,17,4,2).fill(0x36aeb1).stroke({color:0x12564f,width:1})
      .circle(5,0,3.5).fill(0x7befcf).circle(6,-1,1.2).fill(0x16443d);
    const wings = new Graphics()
      .ellipse(-2,-6,4.5,8).ellipse(-6,-4,3.8,6.5)
      .ellipse(-2,6,4.5,8).ellipse(-6,4,3.8,6.5)
      .fill({color:0xc9ffed,alpha:.8}).stroke({color:0x518f88,width:.8});
    const subject = this.subject = new Container();
    const art = new VisitorSprite('dragonfly');
    art.anchor.set(.61,.52);
    subject.addChild(wings,body,art);
    rings.position.set(to.x,to.y-1);
    this.addChild(shadow,rings,subject);
    const facing = Math.sign(to.x-from.x) || 1;
    return t => {
      const out = easing(clamp((t-550)/1550));
      const back = easing(clamp((t-4200)/1250));
      const p = mix(from,to,out-back);
      const dip = Math.max(0,1-Math.abs(t-2430)/410);
      const alpha = clamp((t-220)/250)*clamp((5600-t)/330);
      subject.position.set(p.x,p.y-21+dip*14+Math.sin(t/190)*1.5);
      subject.scale.set((back>0 ? -facing : facing)*1.14,1.14);
      subject.alpha = alpha;
      wings.scale.y = .53+Math.abs(Math.sin(t/44))*.48;
      const beat = this.reduced.matches ? .65 : Math.abs(Math.sin(t/52));
      const frame = beat > .52 ? 0 : 1;
      art.anchor.y = frame === 0 ? .53 : .55;
      art.rotation = this.reduced.matches ? 0 : Math.sin(t/125)*.07;
      body.visible = wings.visible = !art.draw(frame,36,.92+.13*beat);
      shadow.position.set(p.x,p.y+2);
      shadow.alpha = alpha*.65;
      const ripple = clamp((t-2330)/1150);
      rings.scale.set(.52+ripple*.8);
      rings.alpha = t<2330 ? 0 : (1-ripple)*.92;
    };
  }

  private fairy(from:Point,to:Point): (t:number) => void {
    const start = {x:from.x,y:from.y-24}, end = {x:to.x+7,y:to.y-17};
    const subject = this.subject = new Container();
    const wings = new Graphics().ellipse(-5,-6,3.5,8).ellipse(5,-6,3.5,8)
      .fill({color:0xb1fae4,alpha:.82}).stroke({color:0xd8ffea,width:1});
    const coat = new Graphics().poly([0,-7,7,5,0,8,-7,5]).fill(0x61b88a).stroke({color:0x264846,width:1})
      .circle(0,-9,4).fill(0xfed9ac).moveTo(-5,-11).quadraticCurveTo(3,-19,5,-11).lineTo(-5,-11).fill(0x79c187)
      .circle(-1,-9,0.8).fill(0x42332e).circle(2,-9,0.8).fill(0x42332e);
    const seed = new Graphics().circle(0,0,7).fill({color:0xffd67e,alpha:.22})
      .ellipse(0,0,3.6,2.6).fill(0xffdd8e).stroke({color:0xfff6c4,width:1});
    const art = new VisitorSprite('mist-seed-fairy');
    art.anchor.set(.5);
    subject.addChild(wings,coat,art);
    subject.scale.set(1.16);
    this.addChild(subject,seed);
    return t => {
      const approach = easing(clamp((t-400)/1820));
      const depart = easing(clamp((t-3700)/1250));
      const p = mix(start,end,approach);
      const y = p.y-Math.sin(Math.PI*approach)*17+Math.sin(t/210)*2;
      subject.position.set(p.x+depart*8,y-depart*31);
      subject.alpha = clamp((t-190)/300)*(1-depart);
      wings.scale.x = .56+Math.abs(Math.sin(t/78))*.43;
      wings.visible = coat.visible = !art.draw(0,25);
      if (!this.reduced.matches) art.scale.x *= .88+Math.abs(Math.sin(t/78))*.12;
      const drop = easing(clamp((t-2240)/280));
      seed.position.set(p.x+4,y+2);
      if (drop>0) seed.position.set(end.x+4,end.y+5);
      seed.alpha = t<2520 ? subject.alpha : clamp((7200-t)/750);
      seed.scale.set(1+Math.sin(t/230)*.14);
    };
  }

  private gecko(from:Point,to:Point): (t:number) => void {
    const foot = {x:to.x+7,y:to.y+7};
    const sill = {x:to.x+10,y:to.y-13};
    const start = {x:from.x,y:from.y+5};
    const subject = this.subject = new Container();
    const paws = new Graphics().moveTo(3,-2).lineTo(1,-8).lineTo(5,-8)
      .moveTo(4,2).lineTo(3,7).lineTo(8,7)
      .moveTo(-4,-2).lineTo(-7,-7).lineTo(-10,-7)
      .moveTo(-4,2).lineTo(-7,7).lineTo(-10,6).stroke({color:0xf2d6a0,width:1.5,cap:'round'});
    const tail = new Graphics().moveTo(-5,0).quadraticCurveTo(-17,8,-20,4)
      .quadraticCurveTo(-24,1,-21,-2).stroke({color:0xd6a973,width:2,cap:'round'});
    const body = new Graphics().ellipse(-1,0,8,3.3).fill(0xe9cc9b)
      .ellipse(7,0,4.8,3.9).fill(0xffdfab).circle(8,-1.5,1.1).fill(0x4d3f3a);
    const art = new VisitorSprite('gecko');
    art.anchor.set(.67,.51);
    const shade = new Graphics().ellipse(-1,3.5,9,2.7).fill({color:0x1b1212,alpha:.36});
    shade.visible = false;
    subject.addChild(tail,paws,body,shade,art);
    this.addChild(subject);
    const face = Math.sign(foot.x-start.x) || 1;
    return t => {
      const run = easing(clamp((t-420)/850));
      const climb = easing(clamp((t-1430)/225))*.53 + easing(clamp((t-1800)/450))*.47;
      const back = easing(clamp((t-4650)/1050));
      const target = run < 1 ? mix(start,foot,run) : mix(foot,sill,climb);
      const p = mix(target,foot,back);
      subject.position.set(p.x,p.y);
      subject.scale.set((t>2500 ? -face : face)*1.15,1.15);
      subject.rotation = t>1430&&t<2250 ? -face*1.03 : 0;
      subject.alpha = clamp((t-200)/290)*clamp((5750-t)/480);
      paws.scale.y = run<1||climb<1 ? .84+Math.abs(Math.sin(t/43))*.2 : 1;
      tail.rotation = Math.sin(t/145)*(t>2300&&t<3750 ? .27 : .1);
      const moving = (t>420&&t<1270) || (t>1430&&t<2250) || (t>4650&&t<5700);
      const frame = this.reduced.matches ? 2 : moving ? Math.floor(t/115)%2 : 2+Math.floor(t/440)%2;
      shade.visible = art.draw(frame,34);
      tail.visible = paws.visible = body.visible = !shade.visible;
    };
  }
}
