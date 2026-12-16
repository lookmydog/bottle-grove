import { SQUIRREL_LANDINGS, type SquirrelGlide, type SquirrelPoint } from '@/engine/lanternSquirrel';
import { squirrelSVG } from '@/render/squirrelArt';

export class DraftSquirrelGlide {
  private marker?: HTMLElement;
  private plan?: SquirrelGlide;
  private animation?: Animation;
  private readonly reduce = matchMedia('(prefers-reduced-motion: reduce)');
  constructor(private readonly size:number) {}
  get canReplay(): boolean {return Boolean(this.marker?.animate) && !this.reduce.matches;}
  clear(): void {this.animation?.cancel(); this.animation=undefined; this.marker=undefined; this.plan=undefined;}
  private position({x,y}:SquirrelPoint) {
    return {left:(x+.5)*100/this.size+'%',top:(y+.5)*100/this.size+'%'};
  }
  draw(plan:SquirrelGlide): HTMLElement {
    this.clear();
    this.plan=plan;
    const overlay=document.createElement('div');
    overlay.className='bg-draft-cat-overlay bg-draft-squirrel-overlay';
    overlay.dataset.squirrelLanding=plan.kind;
    overlay.setAttribute('aria-hidden','true');
    const {tree,landing}=plan;
    const x=(tree.x+landing.x)/2,y=(tree.y+landing.y)/2-.8;
    overlay.innerHTML=`<svg viewBox="-.5 -.5 ${this.size} ${this.size}" preserveAspectRatio="none">
      <path d="M${tree.x} ${tree.y} Q${x} ${y} ${landing.x} ${landing.y}" vector-effect="non-scaling-stroke"/>
      <circle cx="${tree.x}" cy="${tree.y}" r=".10" vector-effect="non-scaling-stroke"/>
      <circle cx="${landing.x}" cy="${landing.y}" r=".10" vector-effect="non-scaling-stroke"/></svg>`;
    const marker=document.createElement('span');
    marker.className='bg-draft-cat-marker bg-draft-squirrel-marker';
    marker.innerHTML=squirrelSVG('perch');
    Object.assign(marker.style,this.position(landing));
    if(landing.x<tree.x)marker.style.scale='-1 1';
    overlay.append(marker);
    this.marker=marker;
    return overlay;
  }
  replay(): void {
    if(!this.marker||!this.plan||!this.canReplay)return;
    this.animation?.cancel();
    const marker=this.marker, {tree,landing}=this.plan;
    marker.innerHTML=squirrelSVG('glide');
    const mid={x:(tree.x+landing.x)/2,y:(tree.y+landing.y)/2-.4};
    const anim=marker.animate([this.position(tree),this.position(mid),this.position(landing)],{duration:1400,easing:'ease-in-out'});
    this.animation=anim;
    anim.onfinish=()=>{if(this.animation===anim)marker.innerHTML=squirrelSVG('perch');};
  }
}

export function squirrelDraftHint(plan:SquirrelGlide|null,night:boolean): string {
  if(!night)return '先將預覽天候切到「星夜靜謐」。';
  if(!plan)return '讓古木和暖燈相距一至兩格（按上下左右步數）。暖燈旁貼著生態小屋時，牠會改落屋簷。';
  const {landing}=plan;
  return `燈帽小飛鼠從古木滑翔 → ${SQUIRREL_LANDINGS[plan.kind]}（第 ${landing.y+1} 列第 ${landing.x+1} 欄）。`;
}
