import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { VisitorSprite } from './visitorSprite';
import { frogShelterPose } from './frogShelterMotion';

type Point = { x: number; y: number };
type Plan = { kind: 'spring' | 'eaves'; lantern: Point; target: Point };
type Project = (x: number, y: number) => Point;
type Look = { lanternLevel: number; targetLevel: number; lodge: boolean };
const duration = 12_000;
const warm = 0xffcf84, pale = 0xffe5b5;
const limit = (n: number) => Math.max(0, Math.min(1, n));
const lerp = (start: number, end: number, t: number) => start + (end - start) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
let radiance: Texture | undefined;

function gradTexture(): Texture {
  if (radiance) return radiance;
  const c = document.createElement('canvas');
  c.width = c.height = 100;
  const ctx = c.getContext('2d')!;
  const radial = ctx.createRadialGradient(50, 50, 0, 50, 50, 50);
  radial.addColorStop(0, 'rgba(255,247,201,0.94)');
  radial.addColorStop(.18, 'rgba(255,223,156,0.80)');
  radial.addColorStop(.46, 'rgba(255,185,101,0.43)');
  radial.addColorStop(.78, 'rgba(255,168,79,0.12)');
  radial.addColorStop(1, 'rgba(255,155,68,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, 100, 100);
  radiance = Texture.from(c);
  return radiance;
}

function glow(): Sprite {
  const s = new Sprite(gradTexture());
  s.anchor.set(.5);
  s.blendMode = 'add';
  return s;
}

// Only draws a commissioned midnight scene. It has no connection to the sighting journal,
// currency, or placement controls.
export class RainLanternLayer extends Container {
  private readonly paint = new Graphics();
  private readonly maskWater = new Graphics();
  private readonly lampGlow = glow();
  private readonly placeGlow = glow();
  private readonly groundGlow = glow();
  private readonly body = new Container();
  private readonly shadow = new Graphics().ellipse(0, 0, 12, 3.4).fill({color:0x110c1a,alpha:.53});
  private readonly ink = new Graphics();
  private readonly cat = new VisitorSprite('cat');
  private readonly reflection = new VisitorSprite('cat');
  private readonly frog = new VisitorSprite('frog');
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private age = 0;
  private lastPaint = -100;
  private scene?: { kind: Plan['kind']; dest: Point; gor: Point; pool: Point; edge: Point; from: Point };

  constructor() {
    super();
    this.eventMode = 'none';
    this.visible = false;
    this.cat.anchor.set(.5, .88);
    this.frog.anchor.set(.5, .90);
    this.reflection.anchor.set(.50, .89);
    this.reflection.mask = this.maskWater;
    this.body.addChild(this.ink, this.cat, this.frog);
    this.addChild(this.groundGlow,this.placeGlow, this.lampGlow, this.paint, this.maskWater, this.reflection, this.shadow, this.body);
  }

  get kind(): Plan['kind'] | undefined { return this.visible ? this.scene?.kind : undefined; }

  play(plan: Plan, project: Project, look: Look): void {
    this.clear();
    const a = project(plan.lantern.x, plan.lantern.y), b = project(plan.target.x, plan.target.y);
    const side = Math.sign(a.x - b.x) || 1;
    const lamp = {x:a.x + (look.lanternLevel === 1 ? 9 : -1), y:a.y - (look.lanternLevel === 3 ? 38 : 24)};
    const pool = {x:b.x + 2, y:b.y + (look.targetLevel === 1 ? -6 : look.targetLevel === 2 ? -4 : 0)};
    const edge = plan.kind === 'spring'
      ? {x:b.x + 27 * side, y:b.y + 9}
      : {x:b.x + 11 * side, y:b.y + 11};
    const dest = plan.kind === 'spring' ? pool
      : {x:b.x + (look.lodge ? -9 : look.targetLevel === 3 ? 16 : 1), y:b.y - (look.targetLevel === 2 ? 24 : 12)};
    const from = {x:lerp(edge.x, a.x, .56), y:lerp(edge.y + 12, a.y + 9, .55)};
    this.scene = {kind:plan.kind,dest,gor:b,pool,edge,from};
    this.lampGlow.position.set(lamp.x,lamp.y);
    this.lampGlow.width = 102; this.lampGlow.height = 103;
    this.groundGlow.position.set(a.x,a.y+4);
    this.groundGlow.width=65;this.groundGlow.height=28;
    this.placeGlow.position.set(dest.x,dest.y);
    this.placeGlow.width = plan.kind === 'spring' ? 84 : 80;
    this.placeGlow.height = plan.kind === 'spring' ? 41 : 67;
    this.maskWater.clear().ellipse(pool.x,pool.y,15,6).fill(0xffffff);
    this.visible = true;
    this.advance(0);
  }

  clear(): void {
    this.visible = false;
    this.scene = undefined;
    this.age = 0;
    this.lastPaint = -100;
    this.paint.clear();
  }

  advance(milliseconds: number): void {
    if (!this.scene || !this.visible || document.hidden) return;
    this.age += Math.max(0,Math.min(milliseconds,50));
    if (this.age > duration) { this.clear(); return; }
    if (this.age - this.lastPaint < 28) return;
    this.lastPaint = this.age;
    const {kind,dest,gor,pool,edge,from}=this.scene;
    const still = this.reduced.matches;
    const staticAge = 4200;
    const age = still ? staticAge : this.age;
    const pulse = still ? 1 : .9 + .10*Math.sin(age/440);
    this.alpha = limit(this.age/520) * limit((duration-this.age)/1800);
    this.lampGlow.alpha = .69*pulse;
    this.groundGlow.alpha = .43*pulse;
    this.placeGlow.alpha = (kind==='spring' ? .48 : .57)*pulse;
    const g = this.paint.clear();

    if (kind === 'spring') {
      const wave = (still ? .64 : (age/1900)%1);
      g.ellipse(pool.x,pool.y,14,5.7).fill({color:0x6b9ca4,alpha:.28});
      g.ellipse(pool.x,pool.y,11,4.8).fill({color:warm,alpha:.23*pulse});
      for (let i=0;i<6;i++) {
        const len = 2 + 7*Math.sin((i+1)*Math.PI/7);
        const y = pool.y-3.5+i*1.4;
        const x = pool.x + Math.sin(age/270+i*.86)*1.6;
        g.moveTo(x-len,y).quadraticCurveTo(x-1,y+.8,x+len*.67,y-.16)
          .stroke({color:i%3 ? warm : pale,width:i%3 ? .86 : 1.3,alpha:(.44-i*.025)*pulse,cap:'round'});
      }
      g.ellipse(pool.x,pool.y,4+wave*10,1.4+wave*4.2)
        .stroke({color:0xe6efdb,alpha:.65*(1-wave),width:1.05});
      // The inverted cat is limited to the actual spring's reflective pool.
      const t = ease(limit((age-450)/1450));
      const x=lerp(from.x,edge.x,t), y=lerp(from.y,edge.y,t);
      const face = Math.sign(pool.x-edge.x) || 1;
      this.body.position.set(x,y);
      this.body.scale.set(face, 1);
      const bob = t < 1 ? Math.sin(age/110)*.9 : Math.sin(age/680)*.35;
      this.cat.y = -bob;
      this.cat.rotation = t < 1 ? 0 : .1;
      this.frog.visible = false;
      this.ink.visible = !this.cat.draw(t < 1 ? Math.floor(age/125)%4 : 0, 34);
      if (this.ink.visible) this.drawCatFallback();
      this.shadow.position.set(x,y+2);
      this.reflection.draw(0,21,.61);
      this.reflection.scale.set(this.reflection.scale.x*face, -this.reflection.scale.y);
      this.reflection.position.set(pool.x + Math.sign(edge.x-pool.x)*3 + Math.sin(age/240)*.95,pool.y+.4);
      this.reflection.tint = 0xc4a9c5;
      this.reflection.rotation = still ? 0 : Math.sin(age/280)*.075;
      this.reflection.alpha = t < 1 ? 0 : .69 + Math.sin(age/330)*.14;
    } else {
      this.reflection.visible = false;
      g.ellipse(dest.x+1,gor.y+11,22,9).fill({color:warm,alpha:.22*pulse});
      g.ellipse(dest.x+1,gor.y+10,13,4.9).fill({color:pale,alpha:.12*pulse});
      for (let i=0;i<12;i++) {
        const phase = still ? (i*.381)%1 : (age/(1080+i*31)+i*.381)%1;
        const x = dest.x - 19 + (i*17)%39 + phase*4;
        const start = dest.y + (i%4)*2;
        const y = lerp(start,gor.y+9,phase);
        if (phase<.90) {
          const shine = .39 + .50 * Math.sin(Math.PI*phase);
          g.moveTo(x-1.3,y-4).lineTo(x,y+1)
            .stroke({color:i%3 ? warm : pale,width:i%3 ? .9 : 1.3,alpha:shine,cap:'round'});
        } else {
          g.ellipse(x,gor.y+9,2+(phase-.9)*28,.9).stroke({color:warm,alpha:(1-phase)*3.7,width:.7});
        }
      }
      const pose = frogShelterPose(from,edge,age);
      this.body.position.set(pose.x,pose.y);
      this.body.scale.set((Math.sign(edge.x-from.x) || 1)*pose.scaleX, pose.scaleY);
      this.cat.visible = false;
      this.frog.y = pose.arrived && !still ? -((Math.sin(age/480))**2)*.53 : 0;
      this.ink.visible = !this.frog.draw(0,26);
      if (this.ink.visible) this.drawFrogFallback();
      this.shadow.position.set(pose.x,pose.arrived ? pose.y+2 : lerp(from.y,edge.y,limit(age/1540))+2);
    }
  }

  private drawCatFallback(): void {
    this.ink.clear().moveTo(-12,-3).quadraticCurveTo(-20,-6,-16,-13)
      .stroke({color:0x83729e,width:2.6,cap:'round'})
      .ellipse(-4,-5,10,5.2).fill(0x827197).circle(7,-8,5).fill(0x9a85b2)
      .poly([3,-10,4,-17,8,-12,12,-16,12,-8]).fill(0x9a85b2).circle(10,-8,1).fill(pale);
  }

  private drawFrogFallback(): void {
    this.ink.clear().ellipse(0,-4,13,7).fill(0x819e47).ellipse(5,-8,7,4.5).fill(0xa5bb57)
      .circle(7,-13,3.2).fill(0xbecf72).circle(8,-13,1.2).fill(0x273521)
      .ellipse(-7,1,6,1.8).fill(0x5f7e39);
  }
}
