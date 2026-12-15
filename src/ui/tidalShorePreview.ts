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
  const y=(col:number,x:number)=>round(rows[col]+depth+phase*Math.sin(x*2.1+phase*12));
  let d='M0 '+y(0,0);
  for (let col=0; col<TIDAL_SIZE; col++) {
    const edge=col+1;
    if (col===TIDAL_SIZE-1) {
      d += ' L'+edge+' '+y(col,edge);
    } else if (rows[col]===rows[col+1]) {
      d += ' L'+edge+' '+y(col,edge);
    } else {
      const l=round(edge-.16), r=round(edge+.16), a=y(col,l), b=y(col+1,r);
      d+=' L'+l+' '+a+' C'+edge+' '+a+' '+edge+' '+b+' '+r+' '+b;
    }
  }
  return d;
}
const cover = (h:number,p=0) => shorePath(h,p)+' L8 8 L0 8 Z';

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
      '<stop stop-color="#91d8ca" stop-opacity=".79"/><stop offset=".35" stop-color="#5eaea9"/><stop offset="1" stop-color="#285d6d"/></linearGradient>' +
      '<linearGradient id="bg-tidal-shore-wet" x2="0" y2="1"><stop stop-color="#5e6c52" stop-opacity=".48"/><stop offset="1" stop-color="#56716b" stop-opacity=".69"/></linearGradient>' +
      '<clipPath id="bg-tidal-wet-clip"><path data-shore-wet-clip clip-rule="evenodd"/></clipPath><clipPath id="bg-tidal-sea-clip"><path data-shore-sea-clip/></clipPath></defs>' +
      '<path data-shore-wet fill-rule="evenodd" fill="url(#bg-tidal-shore-wet)"/><g clip-path="url(#bg-tidal-wet-clip)" fill="#629491" stroke="#b3ceab" stroke-width=".019">' +
      standingWater + '</g><path data-shore-fill fill="url(#bg-tidal-shore-water)"/>' +
      '<g clip-path="url(#bg-tidal-sea-clip)" fill="none"><path data-shore-shallow stroke="#b2e1c9" stroke-width=".32" opacity=".26"/>' +
      '<path data-shore-ripple stroke="#b1e1d3" stroke-width=".026" stroke-dasharray=".68 .09 .19 .28" opacity=".55"/>' +
      '<path data-shore-deeper stroke="#b0e2d8" stroke-width=".018" stroke-dasharray=".29 .18 .42 .58" opacity=".32"/></g>' +
      '<path data-shore-edge fill="none" stroke="#d3edd5" stroke-width=".032" opacity=".84"/></svg>';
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
