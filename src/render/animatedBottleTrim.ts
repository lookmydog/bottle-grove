import { Container, Graphics } from 'pixi.js';
import type { AnimatedStyle } from '@/engine/bottleDecor';

type Point = { x: number; y: number };
type Edge = [Point, Point];
const mix = (a: Point, b: Point, t: number, lift = 0): Point =>
  ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + lift });
const down = (p: Point, n: number) => ({ x: p.x, y: p.y + n });
const xy = (p: Point[]) => p.flatMap(({x,y}) => [x,y]);
const stroke = (g: Graphics, a: Point, b: Point, color: number, width: number, alpha = 1) =>
  g.moveTo(a.x,a.y).lineTo(b.x,b.y).stroke({color,width,alpha,cap:'round'});
const TAU = 2 * Math.PI;
const cycle = (phase: number) => {
  const channel = (offset: number) => Math.round(160 + 80 * Math.cos((phase + offset) * TAU));
  return channel(0) * 65536 + channel(1/3) * 256 + channel(2/3);
};

interface Rail {
  edges: Edge[];
  glows: Graphics;
  style: AnimatedStyle;
  isBase: boolean;
}

/** Canvas decorations sit on the existing isometric trim, never on a playable tile. */
export class AnimatedBottleTrim {
  readonly base = new Container();
  readonly frame = new Container();
  readonly flyover = new Container();
  private readonly baseBody = new Graphics();
  private readonly baseLights = new Graphics();
  private readonly frameBody = new Graphics();
  private readonly frameLights = new Graphics();
  private readonly sleigh = new Graphics();
  private readonly reduced = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined;
  private rails: Rail[] = [];
  private orbit?: Point[];
  private elapsed = 0;
  private paintAt = 0;
  private lastReduced = false;
  private styleKey = '';

  constructor() {
    this.base.eventMode = this.frame.eventMode = this.flyover.eventMode = 'none';
    this.base.addChild(this.baseBody,this.baseLights);
    this.frame.addChild(this.frameBody,this.frameLights);
    this.flyover.addChild(this.sleigh);
    this.sleigh.visible = false;
    this.drawSleigh();
  }

  set(base: AnimatedStyle | undefined, frame: AnimatedStyle | undefined, basePoints: Point[], framePoints: Point[], orbit: Point[]): void {
    const key = `${base ?? ''}:${frame ?? ''}`;
    if (this.styleKey !== key) this.elapsed = 0;
    this.styleKey = key;
    this.rails = [];
    this.orbit = base === 'christmas' || frame === 'christmas' ? orbit : undefined;
    this.sleigh.visible = false;
    this.configure(base, basePoints, this.baseBody, this.baseLights, true);
    this.configure(frame, framePoints, this.frameBody, this.frameLights, false);
    this.drawLights(this.reduced?.matches ?? false);
  }

  replay(): void { this.elapsed = 0; this.paintAt = 0; }

  advance(dt: number, watching: boolean): void {
    if (!this.rails.length) return;
    const reduced = this.reduced?.matches ?? false;
    if (reduced !== this.lastReduced) this.drawLights(reduced);
    if (reduced || !watching) { this.sleigh.visible = false; return; }
    this.elapsed += Math.min(100,dt);
    if (this.elapsed - this.paintAt >= 72) this.drawLights(false);
    const when = (this.elapsed - 1800) % 42000;
    const t = when / 6900;
    this.sleigh.visible = Boolean(this.orbit) && t >= 0 && t <= 1;
    if (!this.sleigh.visible || !this.orbit) return;
    const [,right,front,left] = this.orbit;
    // Follow the outside of the two front rails, below the base and away from playable cells.
    const p = t < .5 ? mix(left,front,t*2) : mix(front,right,(t-.5)*2);
    this.sleigh.position.set(p.x, p.y + 26 + Math.sin(t*Math.PI)*10);
    this.sleigh.alpha = Math.min(1,t*9,(1-t)*9);
    this.sleigh.rotation = (t-.5)*.18;
  }

  private configure(style: AnimatedStyle | undefined, points: Point[], body: Graphics, glows: Graphics, isBase: boolean): void {
    body.clear(); glows.clear();
    if (!style) return;
    const christmas = style === 'christmas';
    const edges: Edge[] = isBase ? [[points[1],points[2]],[points[2],points[3]]] :
      points.map((p,i) => [p,points[(i+1)%4]]);
    if (isBase) {
      body.poly(xy(points.map(p=>down(p,21)))).fill({color:0x091117,alpha:.7});
      edges.forEach(([a,b],i) => {
        body.poly(xy([a,b,down(b,18),down(a,18)])).fill((christmas ? [0x522125,0x743136] : [0x141927,0x252b40])[i]);
        stroke(body,down(a,3),down(b,3),christmas ? 0xd6ad73 : 0x65718f,1.3,.9);
        stroke(body,down(a,16),down(b,16),christmas ? 0x291319 : 0x0b0f17,2);
      });
      body.poly(xy(points)).fill(christmas ? 0x31463b : 0x242b3b)
        .stroke({color:christmas ? 0xd3ad74 : 0x6d7890,width:1.5});
    } else {
      body.poly(xy(points)).stroke({color:christmas ? 0x152f28 : 0x101828,width:9,alpha:.93});
      body.poly(xy(points)).stroke({color:christmas ? 0x5c8166 : 0x333e58,width:4});
    }
    for (const [a,b] of edges) {
      if (!christmas) {
        for (const t of [.08,.92]) {
          const p = mix(a,b,t,isBase ? 10 : 0);
          body.circle(p.x,p.y,3.1).fill(0x131b29).stroke({color:0x8390b5,width:1});
        }
      } else {
        for (let i = 1; i < 15; i++) {
          const p = mix(a,b,i/15,isBase ? 10 : 0);
          const o = i%2 ? 1 : -1;
          body.ellipse(p.x-3,p.y+o*2,5,2.2).fill(i%2 ? 0x5b8d74 : 0x46755c);
          if (i%3 === 0) body.circle(p.x+1,p.y-3,2).fill(0xc85859);
          if (!isBase && i%4 === 0) body.ellipse(p.x+1,p.y-3,6,1.9).fill(0xe4f1e6);
        }
      }
    }
    this.rails.push({ style, edges, glows, isBase });
  }

  private drawLights(reduced: boolean): void {
    this.lastReduced = reduced;
    this.paintAt = this.elapsed;
    const time = reduced ? 0 : this.elapsed;
    for (const {edges,style,glows:g,isBase} of this.rails) {
      g.clear();
      edges.forEach(([a,b],edge) => {
        if (style === 'rgb') {
          const segments = 14;
          for (let i=1;i<segments-1;i++) {
            const p=mix(a,b,i/segments,isBase ? 10 : 0);
            const q=mix(a,b,(i+1)/segments,isBase ? 10 : 0);
            const color=cycle((edge*segments+i)/(edges.length*segments)-time/6200+(isBase ? .17 : 0));
            stroke(g,p,q,color,isBase ? 8 : 7,.17);
            stroke(g,p,q,color,isBase ? 3 : 2.4,.95);
          }
        } else {
          for (let i=0;i<7;i++) {
            const p=mix(a,b,(i+.6)/7.2,isBase ? 10 : 0);
            const wave=.53+.24*Math.cos(time/630+i*.62+edge);
            const color=[0xffcf81,0xffebac,0xfa9084][(i+edge)%3];
            g.circle(p.x,p.y,5).fill({color,alpha:wave*.37});
            g.circle(p.x,p.y,2).fill({color,alpha:wave+.2});
            if (!isBase && i%2===0) {
              const fall = (time/1900 + i*.64 + edge*.28)%1;
              g.circle(p.x+i%3-1,p.y-4-15*(1-fall),.9)
                .fill({color:0xf5fff7,alpha:Math.sin(fall*Math.PI)*.52});
            }
          }
        }
      });
    }
  }

  private drawSleigh(): void {
    const g = this.sleigh;
    g.ellipse(-1,1,37,14).fill({color:0xffce86,alpha:.10});
    for (const [x,y,r] of [[-44,6,1.8],[-39,2,1.25],[-47,0,1.05],[-34,10,1.1],[-31,4,1.45]]) {
      g.circle(x,y,r).fill({color:0xffdc99,alpha:.7});
    }
    g.moveTo(-25,7).quadraticCurveTo(-5,11,0,4).stroke({color:0xf9d487,width:2.3,cap:'round'});
    g.moveTo(-28,-4).quadraticCurveTo(-25,6,-18,6).lineTo(-5,6).quadraticCurveTo(1,3,1,-4)
      .lineTo(-7,0).lineTo(-17,0).lineTo(-23,-5).closePath().fill(0xb33c43).stroke({color:0xffd598,width:1.15});
    g.ellipse(-20,-3,5,4).fill(0x68875b);
    g.ellipse(-11,-4,5.6,5.5).fill(0xd24b4b);
    g.circle(-9,-10,4).fill(0xffdfbf);
    g.poly([-15,-10,-13,-16,-8,-15,-5,-11]).fill(0xc74246);
    g.circle(-14,-15,1.6).fill(0xffefe2);
    g.ellipse(-9,-8,3.5,2).fill(0xfff4e7);
    g.moveTo(-3,-3).quadraticCurveTo(3,1,10,-5).quadraticCurveTo(16,-2,27,-8)
      .stroke({color:0xffd793,width:.9});
    for (const [x,y] of [[10,-4],[25,-8]]) {
      g.ellipse(x,y,5,2.6).fill(0xbd886a);
      g.ellipse(x+5,y-4,3.2,2).fill(0xd29c7a);
      stroke(g,{x:x+2,y},{x:x+7,y:y+3},0xe0ab84,1.3);
      stroke(g,{x:x-2,y:y+1},{x:x-7,y:y+3},0xe0ab84,1.3);
      g.moveTo(x+4,y-5).lineTo(x+1,y-9).lineTo(x+1,y-12)
        .moveTo(x+3,y-7).lineTo(x+6,y-10).stroke({color:0xf4ca9a,width:1.1,cap:'round'});
    }
    g.circle(33,-12,1.5).fill(0xee795d);
  }
}
