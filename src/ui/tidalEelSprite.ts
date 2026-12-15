import { VISITOR_ATLAS, visitorAtlasUrl } from '@/render/visitorAtlas';

const CYCLE_MS = 6800;
const smooth = (x:number) => {
  const t = Math.max(0,Math.min(x,1));
  return t*t*(3-2*t);
};
const eelPoses = [
  { x:81, y:176, scale:.65, offset:-540, facing:-1 },
  { x:148, y:181, scale:1, offset:0, facing:1 },
] as const;

/** Paints an optional visual at the existing discovery point; never changes sightings. */
export class TidalEelSprite {
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private art?: HTMLImageElement;
  private canvas?: HTMLCanvasElement;
  private request?: number;
  private start = 0;

  constructor() {
    this.reduced.addEventListener('change',this.restart);
  }

  bind(anchor?: HTMLElement | null): void {
    if (this.request !== undefined) cancelAnimationFrame(this.request);
    this.request = undefined;
    this.canvas?.remove();
    this.canvas = undefined;
    if (!anchor) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'bg-tidal-eel';
    canvas.width = canvas.height = 224;
    canvas.setAttribute('aria-hidden','true');
    this.canvas = canvas;
    anchor.append(canvas);
    if (!this.art) {
      this.art = new Image();
      this.art.addEventListener('load',this.restart,{once:true});
      this.art.src = visitorAtlasUrl('eel');
    }
    this.restart();
  }

  private readonly restart = ():void => {
    if (this.request !== undefined) cancelAnimationFrame(this.request);
    this.request = undefined;
    if (!this.canvas || !this.art?.complete || !this.art.naturalWidth) return;
    this.start = performance.now();
    this.frame(this.start);
  };

  private readonly frame = (now:number):void => {
    this.request = undefined;
    const canvas = this.canvas;
    if (!canvas?.isConnected || !this.art) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const reduced = this.reduced.matches;
    for (const {x,y,scale,offset,facing} of eelPoses) {
      const t = reduced ? 3300 : (now-this.start+offset+CYCLE_MS)%CYCLE_MS;
      const rise = smooth((t-240)/1450)*(1-smooth((t-5030)/840));
      if (rise < .035) continue;
      const frame = t<1000 || t>5470 ? 0 : t<2370 ? 1 : t<3720 ? 2 : t<4680 ? 3 : 1;
      const [sx,sy,sw,sh] = VISITOR_ATLAS.eel[frame];
      const h = (frame===0?82:142)*scale;
      const w = h*sw/sh;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,0,canvas.width,y);
      ctx.clip();
      ctx.translate(x,y);
      ctx.scale(facing,1);
      ctx.rotate(reduced ? 0 : Math.sin(t/610)*.09*rise);
      const anchor = [.21,.21,.22,.36][frame];
      ctx.drawImage(this.art,sx,sy,sw,sh,-w*anchor,-Math.min(h,142*scale*rise),w,h);
      ctx.restore();
    }
    if (!reduced) this.request = requestAnimationFrame(this.frame);
  };
}
