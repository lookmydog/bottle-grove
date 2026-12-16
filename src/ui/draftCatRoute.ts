import { MOONSHADOW_ROUTINE_TITLES, type MoonshadowRoutine } from '@/engine/moonshadowRoutine';

const NS = 'http://www.w3.org/2000/svg';
const svg = <K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string,string>) => {
  const el = document.createElementNS(NS, name);
  for (const [key,value] of Object.entries(attrs)) el.setAttribute(key, value);
  return el;
};

export class DraftCatRoute {
  private route?: MoonshadowRoutine;
  private marker?: HTMLElement;
  private animation?: Animation;
  private media = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private readonly size: number) {}

  clear(): void {
    this.animation?.cancel();
    this.animation = undefined;
    this.route = undefined;
    this.marker = undefined;
  }

  draw(route: MoonshadowRoutine): HTMLElement {
    this.clear();
    this.route = route;
    const overlay = document.createElement('div');
    overlay.className = 'bg-draft-cat-overlay';
    overlay.dataset.catRoute = route.kind;
    overlay.setAttribute('aria-hidden', 'true');

    // Tile centers are whole logical coordinates; .5 points run along the seams.
    const lines = svg('svg', {viewBox: `-.5 -.5 ${this.size} ${this.size}`, preserveAspectRatio: 'none'});
    const points = route.path.map(({x,y}) => `${x},${y}`).join(' ');
    lines.append(
      svg('polyline', {points, class: 'bg-draft-cat-trail-shadow', 'vector-effect': 'non-scaling-stroke'}),
      svg('polyline', {points, class: 'bg-draft-cat-trail', 'vector-effect': 'non-scaling-stroke'})
    );
    const start = route.path[0], end = route.path[route.path.length - 1];
    for (const {x,y} of [start,end]) lines.append(svg('circle', {cx:String(x), cy:String(y), r:'.105', 'vector-effect': 'non-scaling-stroke'}));
    overlay.append(lines);

    const marker = document.createElement('span');
    marker.className = 'bg-draft-cat-marker';
    // Crop the painted cat’s resting frame out of the existing atlas, without duplicating it.
    const art = svg('svg', {viewBox: '19 56 201 123'});
    art.append(svg('image', {
      href: import.meta.env.BASE_URL + 'art/visitors/cat.webp', x:'0', y:'0', width:'480', height:'474'
    }));
    marker.append(art);
    Object.assign(marker.style, this.position(end));
    this.marker = marker;
    overlay.append(marker);
    return overlay;
  }

  get canReplay(): boolean { return Boolean(this.marker?.animate) && !this.media.matches; }

  replay(): void {
    if (!this.route || !this.marker || !this.canReplay) return;
    this.animation?.cancel();
    this.animation = this.marker.animate(this.route.path.map(point => this.position(point)), {
      duration: Math.min(3800, Math.max(1250, (this.route.path.length - 1) * 365)),
      easing: 'linear'
    });
  }

  private position({x,y}: {x: number;y: number}) {
    const pc = (v: number) => ((v + .5) * 100 / this.size) + '%';
    return {left:pc(x), top:pc(y)};
  }
}

export const catRouteHint = (route: MoonshadowRoutine | null, night: boolean): string => {
  if (!night) return '切到「星夜靜謐」看月影貓走夜路。';
  if (!route) return '先留一株古木和一盞暖燈。讓最靠近古木的暖燈到泉眼或古木樹洞屋不超過兩格（上下左右計算）。';
  const coordinate = ({x,y}: {x: number;y: number}) => `第 ${y + 1} 列第 ${x + 1} 欄`;
  return `月影貓從古木（${coordinate(route.tree)}）循暖燈走到${MOONSHADOW_ROUTINE_TITLES[route.kind]}（${coordinate(route.target)}）。格間也能走，滿 64 格不用拆。`;
};
