import { Container, Graphics } from 'pixi.js';
import type { BottleStyling } from '@/engine/bottleDecor';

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
  private readonly pieces = new Graphics();
  private fingerprint = '';

  constructor() {
    this.base.eventMode = this.frame.eventMode = this.ornaments.eventMode = 'none';
    this.base.addChild(this.baseArt);
    this.frame.addChild(this.frameArt);
    this.ornaments.addChild(this.pieces);
  }

  set(style: BottleStyling | undefined, size: number, project: Project): void {
    const current = JSON.stringify([style?.base, style?.frame, style?.ornaments]);
    if (this.fingerprint === current) return;
    this.fingerprint = current;
    this.baseArt.clear();
    this.frameArt.clear();
    this.pieces.clear();
    if (!style) return;
    const diamond = (pad: number) => {
      const low = -0.5 - pad, high = size - 0.5 + pad;
      return [project(low, low), project(high, low), project(high, high), project(low, high)];
    };
    if (style.base === 'wood' || style.base === 'stone') this.drawBase(style.base === 'wood', diamond(0.23));
    if (style.frame === 'mist' || style.frame === 'moon' || style.frame === 'amber') this.drawFrame(style.frame, diamond(0));
    for (const { id, x, y } of style.ornaments) this.drawPiece(id, project(x, y));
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

  private drawFrame(frame: 'mist' | 'moon' | 'amber', points: Point[]): void {
    const g = this.frameArt;
    const [tint, edge] = {
      mist: [0x84c9c7, 0xd6fff5], moon: [0x9d8ed0, 0xf2d4a6], amber: [0xc4814f, 0xffd197]
    }[frame];
    g.poly(xy(points)).stroke({ color: tint, width: 8, alpha: 0.26 });
    g.poly(xy(points)).stroke({ color: tint, width: 4.5, alpha: 0.9 });
    g.poly(xy(points)).stroke({ color: edge, width: 1.4, alpha: 0.95 });
    for (let i = 0; i < points.length; i += 1) {
      const a = points[i], b = points[(i + 1) % points.length];
      line(g, mix(a, b, 0.12), mix(a, b, 0.32), 0xffffff, 0.55, 1.3);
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
    } else {
      g.poly([x, y - 5, x + 6, y, x, y + 5, x - 6, y]).fill(tint).stroke({ color: edge, width: 1 });
    }
  }

  private drawPiece(id: string, { x, y }: Point): void {
    const g = this.pieces;
    if (id === 'step') {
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
