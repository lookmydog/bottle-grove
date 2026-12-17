import { TIDAL_SIZE, tideCovers, type Tide } from '@/engine/tidalBottle';

const shoreline = (tide: Tide) => Array.from({length:TIDAL_SIZE}, (_,x) => {
  for (let y=0; y<TIDAL_SIZE; y++) if (tideCovers({x,y},tide)) return y;
  return TIDAL_SIZE;
});
const low = shoreline('low'), high = shoreline('high');
const mix = (a: number,b: number,t: number) => a + (b-a)*t;
const round = (n: number) => Math.round(n*1000)/1000;
const cap = (n: number) => Math.min(1,Math.max(0,n));

export function shoreRows(height: number): number[] {
  return low.map((y,x) => mix(y,high[x],cap(height)));
}

/** A softly rounded version of the same grid shoreline used by the discovery rules. */
export function shorePath(height: number, phase=0, depth=0): string {
  const rows=shoreRows(height);
  // Tiny irregularities read like a painted edge but stay well within the same wet cells.
  const y=(col:number,x:number)=>round(rows[col]+depth + .024*Math.sin(x*2.3)
    + .018*Math.sin(x*5.7) + phase*Math.sin(x*2.1+phase*12));
  let d='M0 '+y(0,0);
  for (let col=0; col<TIDAL_SIZE; col++) {
    const edge=col+1;
    if (col===TIDAL_SIZE-1) {
      d += ' L'+edge+' '+y(col,edge);
    } else if (rows[col]===rows[col+1]) {
      d += ' L'+edge+' '+y(col,edge);
    } else {
      const l=round(edge-.26), r=round(edge+.26), a=y(col,l), b=y(col+1,r);
      d+=' L'+l+' '+a+' C'+edge+' '+a+' '+edge+' '+b+' '+r+' '+b;
    }
  }
  return d;
}
const cover = (h:number,p=0) => shorePath(h,p)+' L8 8 L0 8 Z';

// A few brush marks anchored to the sea, clipped by the live tide mask.
const washStrokes = [
  'M.05 7.73q.31 -.035 .54 -.09t.66 -.02', 'M1.39 7.36q.18 -.09 .59 -.095',
  'M1.95 6.52q.24 -.05 .43 -.02t.51 -.09', 'M2.49 7.57q.33 .02 .58 -.11t.66 -.08',
  'M3.09 5.25q.24 -.095 .75 -.105', 'M3.79 6.2q.39 -.1 .71 -.04t.52 -.07',
  'M4.39 7.15q.32 -.08 .56 -.065', 'M5.08 6.85q.2 -.13 .49 -.12t.53 -.12',
  'M6.29 7.61q.38 -.16 .68 -.16t.63 -.11', 'M6.93 6.47q.19 -.14 .54 -.14t.55 -.16',
  'M5.63 5.22q.16 -.06 .43 -.1', 'M7.16 4.78q.33 -.07 .67 -.16'
].map((path,i) => '<path d="'+path+'" stroke-width="'+(i % 3 === 1 ? '.045' : '.023')+'" opacity="'+
  (i % 3 === 0 ? '.29' : '.19')+'"/>').join('');

const standingWater = Array.from({length:8}, (_,x) => {
  const y=low[x]-.35-(x%3)*.19;
  return '<ellipse cx="'+round(x+.36+(x%3)*.13)+'" cy="'+round(y)+'" rx="'+(.14+(x%2)*.10)+'" ry=".085"/>';
}).join('');

export class TidalShorePreview {
  private current=0;
  private peak=0;
  private target=0;
  private loop=0;

  reset(tide:Tide):void {
    this.stop();
    this.current=this.peak=this.target=tide==='high'?1:0;
  }

  stop():void {
    if(this.loop) cancelAnimationFrame(this.loop);
    this.loop=0;
  }

  markup():string {
    return '<svg class="bg-tidal-shore" viewBox="0 0 8 8" aria-hidden="true">' +
      '<defs><linearGradient id="bg-tidal-shore-water" x2="0" y2="1" gradientUnits="objectBoundingBox">' +
      '<stop stop-color="#8aafa0" stop-opacity=".93"/><stop offset=".28" stop-color="#658f8c"/><stop offset="1" stop-color="#294f5e"/></linearGradient>' +
      '<linearGradient id="bg-tidal-shore-wet" x2="0" y2="1"><stop stop-color="#7d7358" stop-opacity=".31"/><stop offset="1" stop-color="#716b57" stop-opacity=".59"/></linearGradient>' +
      '<clipPath id="bg-tidal-wet-clip"><path data-shore-wet-clip clip-rule="evenodd"/></clipPath><clipPath id="bg-tidal-sea-clip"><path data-shore-sea-clip/></clipPath></defs>' +
      '<path data-shore-wet fill-rule="evenodd" fill="url(#bg-tidal-shore-wet)"/><g clip-path="url(#bg-tidal-wet-clip)" fill="#629491" stroke="#b3ceab" stroke-width=".019">' +
      standingWater + '</g><path data-shore-fill fill="url(#bg-tidal-shore-water)"/>' +
      '<g clip-path="url(#bg-tidal-sea-clip)" fill="none">' +
      // Composite grain normally inside the sea clip. Blend modes on SVG images can
      // sample stale tiles behind the scrolled, translucent tide dialog in Chromium.
      '<image href="/art/tidal-scene/water-grain.webp" width="8" height="8" opacity=".20"/>' +
      '<g stroke="#d4e1c7" stroke-linecap="round">' + washStrokes + '</g>' +
      '<path data-shore-shallow stroke="#d1ddbb" stroke-width=".29" opacity=".28"/>' +
      '<path data-shore-ripple stroke="#dae8ca" stroke-width=".026" stroke-linecap="round" stroke-dasharray=".52 .12 .15 .26 .8 .34" opacity=".44"/>' +
      '<path data-shore-deeper stroke="#d6e5cb" stroke-width=".020" stroke-linecap="round" stroke-dasharray=".37 .24 .58 .24 .18 .36" opacity=".22"/></g>' +
      '<path data-shore-edge fill="none" stroke="#e7edd2" stroke-width=".032" stroke-linecap="round" opacity=".85"/></svg>';
  }

  draw(root: ParentNode,tide:Tide):void {
    this.stop();
    this.target=tide==='high'?1:0;
    const svg=root.querySelector<SVGSVGElement>('.bg-tidal-shore');
    if(!svg) return;
    const nodes=Object.fromEntries(['fill','wet','wet-clip','sea-clip','shallow','ripple','deeper','edge']
      .map(k=>[k,svg.querySelector('[data-shore-'+k+']')]));
    const set=(k:string,d:string)=>nodes[k]?.setAttribute('d',d);
    const start=this.current, end=this.target, change=Math.abs(end-start);
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1300*change;
    const paint=(progress:number)=>{
      const ease=progress*progress*(3-2*progress);
      this.current=mix(start,end,ease);
      this.peak=Math.max(this.current,this.peak);
      const phase=.075*Math.sin(Math.PI*progress);
      const active=cover(this.current,phase);
      const wet=this.peak>this.current+.005 ? cover(this.peak)+' '+active : '';
      set('wet',wet); set('wet-clip',wet);
      set('fill',active); set('sea-clip',active);
      set('edge',shorePath(this.current,phase));
      set('shallow',shorePath(this.current,phase,.13));
      set('ripple',shorePath(this.current,phase,.27));
      set('deeper',shorePath(this.current,phase,.54));
      svg.dataset.shoreHeight=String(round(this.current));
      svg.dataset.shoreTrace=this.peak>this.current+.015?'wet':'none';
    };
    if(!duration){paint(1);return;}
    const began=performance.now();
    const tick=(now:number)=>{
      this.loop=0;
      if(!svg.isConnected) return;
      const fraction=cap((now-began)/duration);
      paint(fraction);
      if(fraction<1) this.loop=requestAnimationFrame(tick);
    };
    paint(0);
    this.loop=requestAnimationFrame(tick);
  }
}
