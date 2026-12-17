import { Assets, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { ornamentArtPath } from '@/config/workshopArt';
import { ANIMATED_STYLES, ornamentSpan, type BottleStyling } from '@/engine/bottleDecor';

import { AnimatedBottleTrim } from './animatedBottleTrim';

import { drawChristmasOrnament } from './christmasOrnamentArt';

type Point = { x: number; y: number };
type Project = (x: number, y: number) => Point;
const xy = (pts: Point[]) => pts.flatMap(({ x, y }) => [x, y]);
const down = (p: Point, n: number) => ({ x: p.x, y: p.y + n });
const mix = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const line = (g: Graphics, a: Point, b: Point, color: number, alpha: number, width = 1) =>
  g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ color, alpha, width });

export class BottleDecorLayer {
  readonly base = new Container();
  readonly frame = new Container();
  readonly ornaments = new Container();
  private readonly baseArt = new Graphics();
  private readonly frameArt = new Graphics();
  private readonly ornamentArt = new Map<string, Texture>();
  private readonly requestedOrnaments = new Map<string, Promise<void>>();
  private readonly animated = new AnimatedBottleTrim();
  readonly flyover = this.animated.flyover;

  advance(dt: number, watching: boolean): void { this.animated.advance(dt,watching); }
  replay(): void { this.animated.replay(); }
  private fingerprint = '';

  constructor() {
    this.base.eventMode = this.frame.eventMode = this.ornaments.eventMode = 'none';
    this.base.addChild(this.baseArt, this.animated.base);
    this.frame.addChild(this.frameArt, this.animated.frame);
  }

  set(style: BottleStyling | undefined, size: number, project: Project): void {
    const current = JSON.stringify([style?.base, style?.frame, style?.ornaments]);
    if (this.fingerprint === current) return;
    this.fingerprint = current;
    this.baseArt.clear();
    this.frameArt.clear();
    this.paintOrnaments(style, project);
    const diamond = (pad: number) => {
      const low = -0.5 - pad, high = size - 0.5 + pad;
      return [project(low, low), project(high, low), project(high, high), project(low, high)];
    };
    const theme = (slot: 'base' | 'frame') =>
      style?.[slot] === ANIMATED_STYLES.christmas[slot] ? 'christmas' :
      style?.[slot] === ANIMATED_STYLES.rgb[slot] ? 'rgb' : undefined;
    this.animated.set(theme('base'), theme('frame'), diamond(.34), diamond(.12), diamond(.32));
    if (!style) return;
    if (style.base === 'wood' || style.base === 'stone') this.drawBase(style.base === 'wood', diamond(0.23));
    if (style.base === 'porcelain' || style.base === 'rootwood') this.drawCraftedBase(style.base, diamond(0.29));
    if (style.base === 'gilt_basalt' || style.base === 'tidal_sandstone') this.drawMineralBase(style.base, diamond(0.32));
    if (style.frame === 'dew_rim' || style.frame === 'maple_rim') this.drawNatureFrame(style.frame, diamond(0));
    if (style.frame === 'mist' || style.frame === 'moon' || style.frame === 'amber' || style.frame === 'ivy' || style.frame === 'prism') {
      this.drawFrame(style.frame, diamond(0));
    }
    const loads = [...new Set(style.ornaments.map(({ id }) => id))].map(id => this.loadOrnament(id));
    if (loads.some(Boolean)) void Promise.all(loads).then(() => {
      if (this.fingerprint === current && !this.ornaments.destroyed) this.paintOrnaments(style, project);
    });
  }

  private loadOrnament(id: string): Promise<void> | undefined {
    if (this.ornamentArt.has(id)) return;
    let load = this.requestedOrnaments.get(id);
    if (!load) {
      load = Assets.load<Texture>(ornamentArtPath(id)).then(texture => {
        this.ornamentArt.set(id, texture);
      }).catch(() => { /* Keep the drawn fallback when unavailable. */ });
      this.requestedOrnaments.set(id, load);
    }
    return load;
  }

  private paintOrnaments(style: BottleStyling | undefined, project: Project): void {
    for (const piece of this.ornaments.removeChildren()) piece.destroy({ children: true });
    const pieces = [...(style?.ornaments ?? [])]
      .sort((a, b) => a.x + a.y + ornamentSpan(a.id) - b.x - b.y - ornamentSpan(b.id));
    for (const { id, x, y } of pieces) {
      const span = ornamentSpan(id);
      const offset = (span - 1) / 2;
      const point = project(x + offset, y + offset);
      const texture = this.ornamentArt.get(id);
      if (!texture) {
        const fallback = new Graphics();
        if (!drawChristmasOrnament(fallback, id, point.x, point.y)) this.drawPiece(fallback, id, point);
        this.ornaments.addChild(fallback);
        continue;
      }
      const art = new Sprite(texture);
      const big = span === 2;
      const festive = id.startsWith('christmas_');
      const low = id === 'step' || id === 'leaf';
      const maxWidth = big ? 98 : festive ? 42 : low ? 27 : 32;
      const maxHeight = big ? 107 : festive ? 36 : low ? 11 : 27;
      art.scale.set(Math.min(maxWidth / texture.width, maxHeight / texture.height));
      art.anchor.set(.5, 1);
      art.position.set(point.x, point.y + (big ? 10 : 5));
      this.ornaments.addChild(art);
    }
  }

  private drawBase(wood: boolean, points: Point[]): void {
    const g = this.baseArt, [, right, front, left] = points;
    const depth = wood ? 16 : 13;
    const rim = wood ? 0xd59e6e : 0xb2c8c6;
    const dark = wood ? 0x2e201a : 0x243c40;
    g.poly(xy(points.map(p => down(p, depth + 4)))).fill({ color: 0x071010, alpha: 0.55 });
    g.poly(xy([right, front, down(front, depth), down(right, depth)])).fill(wood ? 0x5b392b : 0x334a50);
    g.poly(xy([front, left, down(left, depth), down(front, depth)])).fill(wood ? 0x7f5238 : 0x4a6365);
    g.poly(xy(points)).fill(wood ? 0x855b42 : 0x566d72).stroke({ color: rim, width: 1.5 });
    for (const [a, b] of [[right, front], [front, left]]) {
      line(g, down(a, depth), down(b, depth), dark, 0.95, 1.8);
      if (wood) {
        line(g, down(a, 5), down(b, 5), rim, 0.47);
        line(g, down(a, 10), down(b, 10), dark, 0.76);
      }
      for (const t of [0.13, 0.32, 0.57, 0.81]) {
        const p = mix(a, b, t);
        if (wood) g.ellipse(p.x, p.y + 10, 5, 1.4).stroke({ color: rim, alpha: 0.6, width: 1 });
        else line(g, down(p, 2), down(p, depth - 1), dark, 0.75);
      }
    }
  }

  private drawCraftedBase(base: 'porcelain' | 'rootwood', points: Point[]): void {
    const g = this.baseArt, [, right, front, left] = points;
    const clay = base === 'porcelain', depth = clay ? 13 : 19;
    const rim = clay ? 0xbbefdf : 0xc6a576;
    g.poly(xy(points.map(p => down(p, depth + 4)))).fill({ color: 0x071010, alpha: 0.55 });
    g.poly(xy([right, front, down(front, depth), down(right, depth)])).fill(clay ? 0x356761 : 0x4c342b);
    g.poly(xy([front, left, down(left, depth), down(front, depth)])).fill(clay ? 0x51877f : 0x79543a);
    g.poly(xy(points)).fill(clay ? 0x6ba39b : 0x80644a).stroke({ color: rim, width: 1.5 });
    for (const [a,b] of [[right,front],[front,left]]) {
      if (clay) {
        line(g, down(a,4), down(b,4), rim, .55, 2);
        line(g, down(a,depth-2), down(b,depth-2), 0x153f43, .7, 1.5);
      }
      for (const t of [.15,.33,.5,.67,.85]) {
        const q = mix(a,b,t);
        if (clay) g.ellipse(q.x,q.y+8,3,1.4).fill({color:rim,alpha:.7});
        else {
          g.moveTo(q.x-9,q.y-1).quadraticCurveTo(q.x-2,q.y+4,q.x+3,q.y+12)
            .quadraticCurveTo(q.x+6,q.y+18,q.x+13,q.y+18).stroke({color:0x2e281d,width:3.8,alpha:.75});
          g.moveTo(q.x-8,q.y-1).quadraticCurveTo(q.x,q.y+3,q.x+5,q.y+12)
            .stroke({color:rim,width:1.1,alpha:.72});
        }
      }
    }
  }

  private drawMineralBase(base: 'gilt_basalt' | 'tidal_sandstone', points: Point[]): void {
    const g = this.baseArt, [, right, front, left] = points;
    const basalt = base === 'gilt_basalt', depth = basalt ? 18 : 15;
    const rim = basalt ? 0xe2b868 : 0xffdbab;
    g.poly(xy(points.map(p => down(p, depth + 3)))).fill({ color: 0x091313, alpha: 0.58 });
    for (const [i, [a,b]] of [[right,front],[front,left]].entries()) {
      g.poly(xy([a,b,down(b,depth),down(a,depth)])).fill((basalt ? [0x292736,0x3b3546] : [0x997158,0xbd9470])[i]);
      if (basalt) {
        for (const [j,t] of [0.14,0.37,0.63,0.82].entries()) {
          const q = mix(a,b,t), mid = mix(a,b,t + (j%2 ? 0.042 : -0.04));
          const r = mix(a,b,t + (j%2 ? 0.065 : -0.066));
          g.moveTo(q.x,q.y+1).lineTo(mid.x,mid.y+7).lineTo(q.x,q.y+11).lineTo(r.x,r.y+depth-1)
            .stroke({color:rim,width:1.4,alpha:0.9});
          line(g,down(q,11),down(mix(a,b,t+.045),12),rim,.55,.8);
        }
      } else {
        for (const [j,offset] of [3,7,11].entries()) {
          const p = down(a,offset), m = down(mix(a,b,0.50),offset + (j%2 ? 3 : 0)), q = down(b,offset);
          g.moveTo(p.x,p.y).quadraticCurveTo(m.x,m.y+4,q.x,q.y)
            .stroke({color:j===1 ? 0x75cbbe : rim,width:j===1 ? 2.2 : 1.0,alpha:0.86});
        }
      }
    }
    g.poly(xy(points)).fill(basalt ? 0x514657 : 0xd3af88).stroke({color:rim,width:1.6});
  }

  private drawNatureFrame(frame: 'dew_rim' | 'maple_rim', points: Point[]): void {
    const g = this.frameArt, dew = frame === 'dew_rim';
    const tint = dew ? 0x64c7cd : 0xb85d39, rim = dew ? 0xc1fff2 : 0xf7bc74;
    g.poly(xy(points)).stroke({color:tint,alpha:0.34,width:8});
    g.poly(xy(points)).stroke({color:tint,alpha:0.94,width:3.6});
    g.poly(xy(points)).stroke({color:rim,alpha:0.91,width:1.2});
    // Raised beads and leaves stay recognizable against a fully occupied bottle.
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i+1) % points.length];
      for (const [j,t] of [.14,.31,.49,.68,.86].entries()) {
        const {x,y} = down(mix(a,b,t), i === 1 || i === 2 ? 3 : -2);
        if (dew) {
          g.moveTo(x,y-5).quadraticCurveTo(x+7,y+2,x,y+4).quadraticCurveTo(x-7,y+2,x,y-5)
            .fill(0x52afb9).stroke({color:rim,width:1.1});
          g.circle(x-1,y-1,1.2).fill(0xf0fff8);
        } else {
          const color = [0xef744d,0xf6ac64,0xd97b46][(i+j)%3];
          g.poly([x,y+5,x-6,y+1,x-3,y-1,x-5,y-4,x-1,y-2,x,y-6,x+2,y-2,x+6,y-4,x+4,y-1,x+6,y+1])
            .fill(color).stroke({color:rim,width:.7});
          line(g,{x,y:y+6},{x,y:y-3},0x7c3d32,.8,.75);
        }
      }
    }
  }

  private drawFrame(frame: 'mist' | 'moon' | 'amber' | 'ivy' | 'prism', points: Point[]): void {
    const g = this.frameArt;
    const [tint, edge] = {
      mist: [0x84c9c7, 0xd6fff5], moon: [0x9d8ed0, 0xf2d4a6], amber: [0xc4814f, 0xffd197], ivy: [0x72955b, 0xd3e0a1], prism: [0xa5a6e6, 0xffe1ee]
    }[frame];
    g.poly(xy(points)).stroke({ color: tint, width: 8, alpha: 0.26 });
    g.poly(xy(points)).stroke({ color: tint, width: 4.5, alpha: 0.9 });
    g.poly(xy(points)).stroke({ color: edge, width: 1.4, alpha: 0.95 });
    for (let i = 0; i < points.length; i += 1) {
      const a = points[i], b = points[(i + 1) % points.length];
      line(g, mix(a, b, 0.12), mix(a, b, 0.32), 0xffffff, 0.55, 1.3);
      if (frame === 'ivy' || frame === 'prism') {
        for (const [j,t] of [.2,.36,.52,.68,.84].entries()) {
          const q = mix(a,b,t);
          if (frame === 'ivy') {
            const d = j % 2 ? 1 : -1;
            g.moveTo(q.x,q.y).quadraticCurveTo(q.x-2,q.y+d*5,q.x+5,q.y+d*5)
              .quadraticCurveTo(q.x+7,q.y+d*1.5,q.x,q.y).fill(j%2 ? edge : 0x99b77a);
          } else g.poly([q.x-3,q.y,q.x,q.y-3,q.x+3,q.y,q.x,q.y+3])
            .fill([0xf5b1d2,0xabaeec,0x87d9d0][(j+i)%3]);
        }
      }
    }
    const { x, y } = down(points[2], -1);
    if (frame === 'moon') {
      g.circle(x, y, 8).fill(0x393759).stroke({ color: edge, width: 1.2 });
      g.moveTo(x + 2, y - 5).quadraticCurveTo(x - 5, y - 2, x - 1, y + 4)
        .quadraticCurveTo(x + 2, y + 6, x + 4, y + 2).quadraticCurveTo(x - 1, y + 3, x + 2, y - 5).fill(edge);
    } else if (frame === 'amber') {
      g.circle(x, y, 8).fill(0x663e2b).stroke({ color: edge, width: 1.2 });
      g.moveTo(x - 4, y + 4).quadraticCurveTo(x - 5, y - 5, x + 5, y - 5)
        .quadraticCurveTo(x + 5, y + 3, x - 4, y + 4).fill(edge);
      line(g, { x: x - 4, y: y + 4 }, { x: x + 3, y: y - 3 }, 0x965930, 0.9, 1.1);
    } else if (frame === 'ivy') {
      g.circle(x,y,7).fill(0x354d34).stroke({color:edge,width:1.2});
      for (const [dx,dy] of [[-2,-1],[2,-2],[0,2]]) g.circle(x+dx,y+dy,1.8).fill(edge);
    } else if (frame === 'prism') {
      g.poly([x,y-7,x+7,y,x,y+7,x-7,y]).fill(0x87d9d0).stroke({color:edge,width:1.2});
      g.poly([x,y-7,x+7,y,x,y+2]).fill(0xffbdd9);
      g.poly([x-7,y,x,y+2,x,y+7]).fill(0x9a9ede);
    } else {
      g.poly([x, y - 5, x + 6, y, x, y + 5, x - 6, y]).fill(tint).stroke({ color: edge, width: 1 });
    }
  }

  private drawPiece(g: Graphics, id: string, { x, y }: Point): void {
    if (id === 'blue_hydrangea') {
      g.ellipse(x,y+4,13,5).fill({color:0x0f2523,alpha:.55});
      for (const [dx,dy] of [[-8,0],[5,1],[0,-3]]) {
        g.moveTo(x+dx-5,y+dy).quadraticCurveTo(x+dx+1,y+dy-8,x+dx+7,y+dy-4)
          .quadraticCurveTo(x+dx+4,y+dy+4,x+dx-5,y+dy).fill(0x468567);
      }
      for (const [dx,dy,r] of [[-6,-9,5],[6,-8,5],[0,-14,6]]) {
        g.circle(x+dx,y+dy,r).fill(0x7473bd).stroke({color:0xc3c7fc,width:.8});
        for (const [a,b] of [[-2,0],[2,-1],[0,-3],[0,2]]) {
          g.circle(x+dx+a,y+dy+b,1.55).fill(b < 0 ? 0xc8d8ff : 0xa2a5ed);
          g.circle(x+dx+a,y+dy+b,.45).fill(0xf5e4ff);
        }
      }
    } else if (id === 'rain_gauge') {
      g.ellipse(x,y+5,11,4).fill({color:0x11272b,alpha:.55});
      g.roundRect(x-6,y+1,12,4,1.5).fill(0x697776).stroke({color:0xabc4ba,width:.8});
      g.roundRect(x-1.4,y-14,2.8,17,1).fill(0xb87954);
      g.poly([x-6,y-17,x+6,y-17,x+3,y-11,x-3,y-11]).fill(0xc58b5b).stroke({color:0x81563b,width:1});
      g.ellipse(x,y-17,6,2.8).fill(0x6bbcbf).stroke({color:0xffd2a2,width:1.3});
      g.moveTo(x-2,y-18).lineTo(x+2,y-18).stroke({color:0xd1f9eb,width:.75});
      for (const yOffset of [-10,-7,-4]) line(g,{x:x+1,y:y+yOffset},{x:x+4,y:y+yOffset},0xefd3ac,.9,.8);
    } else if (id === 'acorn_feeder') {
      g.ellipse(x,y+5,12,4.5).fill({color:0x221f18,alpha:.55});
      g.roundRect(x-1.5,y-9,3,14,1).fill(0x9f6f48);
      g.ellipse(x,y-8,11,4.5).fill(0xa87547).stroke({color:0x634330,width:1.15});
      g.ellipse(x,y-9,10.5,3.8).fill(0xdaae72).stroke({color:0xe4c18a,width:1});
      for (const [dx,dy,c] of [[-5,0,0x825032],[-1,-1,0x915b3b],[3,1,0xaa7749],[6,-1,0x76633e]]) {
        g.ellipse(x+dx,y+dy-9,2,1.15).fill(c);
        g.ellipse(x+dx-0.6,y+dy-10,1,0.65).fill(0xf1cf8d);
      }
    } else if (id === 'driftwood_boat') {
      g.ellipse(x,y+4,15,4).fill({color:0x172924,alpha:.53});
      g.poly([x-14,y-2,x-6,y-6,x+13,y-4,x+8,y+2,x-9,y+4]).fill(0x946846).stroke({color:0x5c4232,width:1.1});
      g.poly([x-12,y-2,x-6,y-5,x+10,y-4,x+4,y,x-9,y+1]).fill(0xd1a36d).stroke({color:0xf1ca91,width:.8});
      line(g,{x:x+1,y:y},{x:x+1,y:y-18},0x775139,1,1.5);
      g.poly([x+2,y-17,x+10,y-5,x+2,y-6]).fill(0xf2d9ac).stroke({color:0xc99363,width:.8});
      g.poly([x,y-14,x-6,y-6,x,y-7]).fill(0xd6ad78);
    } else if (id === 'step') {
      g.ellipse(x, y + 3, 13, 6).fill({ color: 0x0b2121, alpha: 0.55 });
      g.poly([x - 12, y + 1, x - 6, y - 4, x + 5, y - 6, x + 12, y - 1, x + 8, y + 5, x - 7, y + 5])
        .fill(0xa1b2a4).stroke({ color: 0x3a5c53, width: 1.4 });
      g.moveTo(x - 9, y + 1).lineTo(x - 5, y - 1).lineTo(x - 3, y + 1).stroke({ color: 0xe4dcc4, width: 1 });
    } else if (id === 'leaf') {
      for (const [dx, dy, color] of [[-6, 1, 0xcf9b52], [5, 2, 0xdb784e], [2, -4, 0xe1bd68]]) {
        const a = { x: x + dx - 4, y: y + dy }, b = { x: x + dx + 5, y: y + dy };
        g.moveTo(a.x, a.y).quadraticCurveTo(a.x + 4, a.y - 5, b.x, b.y)
          .quadraticCurveTo(a.x + 3, a.y + 4, a.x, a.y).fill(color);
        line(g, a, b, 0x664637, 0.75, 0.75);
      }
    } else if (id === 'sign') {
      g.ellipse(x, y + 4, 8, 3.5).fill({ color: 0x091d1b, alpha: 0.5 });
      g.roundRect(x - 2, y - 7, 4, 12, 1).fill(0x9f744d);
      g.poly([x - 9, y - 11, x + 5, y - 11, x + 10, y - 7, x + 5, y - 3, x - 9, y - 3])
        .fill(0xd5aa73).stroke({ color: 0x5c3e2b, width: 1 });
      g.poly([x - 4, y - 7, x, y - 10, x + 3, y - 7, x, y - 4]).fill(0x57785b);
    } else if (id === 'lily_bowl') {
      g.ellipse(x, y + 4, 14, 5).fill({ color: 0x071c22, alpha: 0.45 });
      g.moveTo(x - 13, y - 4).quadraticCurveTo(x - 11, y + 8, x, y + 8)
        .quadraticCurveTo(x + 11, y + 8, x + 13, y - 4).fill(0x41666c);
      g.ellipse(x, y - 4, 13, 6).fill(0x498c99).stroke({ color: 0xd2e7db, width: 1.3 });
      g.poly([x - 10, y - 3, x - 8, y - 7, x - 1, y - 8, x - 3, y - 4, x + 1, y - 5, x, y - 1, x - 7, y])
        .fill(0x79bb70);
      for (const [dx, dy] of [[3, -7], [7, -7], [5, -10]]) {
        g.ellipse(x + dx, y + dy, 2.7, 2.5).fill(0xf2b5c4);
      }
      g.circle(x + 5, y - 7, 1.3).fill(0xffdfa2);
    } else if (id === 'persimmon_basket') {
      g.ellipse(x, y + 5, 13, 4).fill({ color: 0x201510, alpha: 0.45 });
      g.ellipse(x, y, 12, 6).fill(0x9d6642).stroke({ color: 0xe2b982, width: 1.1 });
      g.moveTo(x - 9, y + 1).quadraticCurveTo(x, y - 23, x + 9, y + 1)
        .stroke({ color: 0xd5a36a, width: 1.8 });
      for (const [dx, dy] of [[-6, -2], [5, -3], [0, -6]]) {
        g.circle(x + dx, y + dy, 3.5).fill(0xe98b43).stroke({ color: 0x944a37, width: 0.7 });
        g.ellipse(x + dx, y + dy - 2.4, 2, 0.8).fill(0x67714a);
      }
      g.moveTo(x - 10, y + 2).quadraticCurveTo(x, y + 7, x + 10, y + 2)
        .stroke({ color: 0xe1af77, width: 1.3 });
    } else if (id === 'fern_pot') {
      g.ellipse(x,y+5,9,4).fill({color:0x132822,alpha:.64});
      g.poly([x-7,y-2,x+7,y-2,x+5,y+6,x-5,y+6]).fill(0xb37456);
      g.ellipse(x,y-2,7,2.5).fill(0x624d3e).stroke({color:0xe0ad81,width:1});
      for (const [dx,dy] of [[-8,-13],[1,-18],[8,-11]]) {
        g.moveTo(x,y-2).quadraticCurveTo(x+dx*.3,y+dy,x+dx,y+dy).stroke({color:0xb6cc78,width:1.4});
        for (const t of [.48,.7,.9]) {
          g.ellipse(x+dx*t-1.5,y+dy*t+1.3,2.5,1.4).fill(0x7fba6e);
          g.ellipse(x+dx*t+2,y+dy*t-.6,2.5,1.3).fill(0xa9ca77);
        }
      }
    } else if (id === 'birch_bench') {
      g.ellipse(x,y+6,12,4).fill({color:0x19241e,alpha:.54});
      for (const dx of [-8,8]) g.roundRect(x+dx-1,y,3,6,1).fill(0x7c6452);
      g.poly([x-10,y-2,x+6,y-6,x+11,y-2,x-5,y+3]).fill(0xd7b78f).stroke({color:0x694f43,width:1});
      g.poly([x-10,y-9,x+6,y-13,x+6,y-8,x-10,y-4]).fill(0xf0d4ae).stroke({color:0x947464,width:1});
      line(g,{x:x-6,y:y-7},{x:x+4,y:y-10},0x99765d,.85,1);
    } else if (id === 'ceramic_basin') {
      g.ellipse(x,y+4,13,6).fill({color:0x152933,alpha:.55});
      g.roundRect(x-10,y-4,20,10,4).fill(0x346e79).stroke({color:0xadd9cc,width:1.2});
      g.ellipse(x,y-4,10,4).fill(0x5ba5a1).stroke({color:0xd6ebe2,width:1});
      g.ellipse(x+2,y-4,4.2,1.7).stroke({color:0xc6eee6,width:1,alpha:.8});
      g.circle(x-5,y-5,1).fill(0xe3f5ea);
    } else if (id === 'wind_chimes') {
      g.ellipse(x,y+6,10,4).fill({color:0x0e231d,alpha:.5});
      g.moveTo(x-8,y+5).lineTo(x-8,y-17).lineTo(x+9,y-17).stroke({color:0x9e7753,width:2.5});
      for (const [dx,length] of [[-3,6],[1,9],[5,7]]) {
        line(g,{x:x+dx,y:y-17},{x:x+dx,y:y-12},0xe7d2ad,.9);
        g.roundRect(x+dx-1,y-12,2,length,1).fill(0xddb679);
      }
      g.poly([x+1,y-1,x+3,y+1,x+1,y+4,x-1,y+1]).fill(0x8cbaad);
    } else if (id === 'mushroom_stones') {
      g.ellipse(x,y+4,13,5).fill({color:0x17302a,alpha:.55});
      g.ellipse(x-1,y+2,10,3.5).fill(0x778c7d).stroke({color:0xa7b7a3,width:.9});
      for (const [dx,dy,radius] of [[-5,-5,4],[2,-10,5],[7,-3,3]]) {
        g.roundRect(x+dx-1,y+dy,2,2-dy,1).fill(0xe6cbab);
        g.moveTo(x+dx-radius,y+dy).quadraticCurveTo(x+dx,y+dy-radius*1.8,x+dx+radius,y+dy)
          .quadraticCurveTo(x+dx,y+dy+2,x+dx-radius,y+dy).fill(0xcd7d81);
        g.circle(x+dx,y+dy-1.7,.9).fill(0xffddc1);
      }
    } else if (id === 'paper_lantern') {
      g.ellipse(x,y+4,13,5).fill({color:0xe3a859,alpha:.28});
      g.roundRect(x-2,y-5,3,11,1).fill(0x92714e);
      g.roundRect(x-8,y-15,16,12,4).fill(0xf2be78).stroke({color:0x9b675a,width:1});
      for (const dx of [-5,5]) line(g,{x:x+dx,y:y-13},{x:x+dx,y:y-5},0xc8846b,.75);
      g.poly([x,y-13,x+1,y-10,x+4,y-9,x+1,y-8,x,y-5,x-1,y-8,x-4,y-9,x-1,y-10]).fill(0xffefb5);
    } else if (id === 'frost_twigs') {
      g.ellipse(x, y + 5, 10, 4).fill({ color: 0x0b1c25, alpha: 0.5 });
      g.poly([x - 7, y - 2, x + 7, y - 2, x + 5, y + 6, x - 5, y + 6]).fill(0x536984);
      g.ellipse(x, y - 2, 7, 2.7).fill(0x8aadc6).stroke({ color: 0xcbeaf4, width: 0.9 });
      for (const [dx, dy] of [[-8, -13], [-3, -21], [5, -17], [10, -11]]) {
        line(g, { x, y: y - 2 }, { x: x + dx, y: y + dy }, 0xbad5e6, 0.96, 1.4);
        g.poly([x + dx, y + dy - 3, x + dx + 1.8, y + dy, x + dx, y + dy + 2, x + dx - 1.8, y + dy])
          .fill(0xe5f8f6);
      }
    }
  }
}
