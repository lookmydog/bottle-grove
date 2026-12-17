import { canReadNestTale, NEST_TALE, NEST_TALE_TITLE, planCloudNest, rememberCloudLanding,
  type LeafSocket, type NestChoice, type NestLanding, type NestWind } from '@/engine/cloudNest';
import { NEST_PATHS, NEST_SCENE } from './cloudNestScene';
import './cloudNest.css';

const LANDINGS = { lantern:'對岸暖燈 · 梳毛', eave:'近處屋簷 · 探頭' } as const;
const ORIGIN={x:118,y:221};
const SOCKETS={eave:[112,248],gap:[190,223]} as const;
const SPRITE_RECTS=['0 0 180 132','180 0 180 132','0 132 180 132','180 132 180 132'] as const;

export class CloudNestPanel {
  private readonly dialog=document.createElement('dialog');
  private readonly scene: SVGSVGElement;
  private readonly path: SVGPathElement;
  private readonly squirrel: SVGSVGElement;
  private readonly leafShape: SVGGElement;
  private readonly status: HTMLParagraphElement;
  private readonly tale: HTMLElement;
  private readonly controls: HTMLButtonElement[];
  private readonly fly: HTMLButtonElement;
  private readonly storyButton: HTMLButtonElement;
  private wind:NestWind='outbound';
  private leaf:LeafSocket='eave';
  private seen:readonly NestLanding[]=[];
  private landing?:NestLanding;
  private flying=false;
  private raf?:number;
  private taleStep=-1;
  private priorFocus?:HTMLElement;
  private readonly reduce=window.matchMedia('(prefers-reduced-motion: reduce)');

  constructor(root:HTMLElement) {
    const d=this.dialog;
    d.className='bg-cloud-nest';
    d.setAttribute('aria-labelledby','cloud-nest-title');
    d.innerHTML=`
      <header class="bg-nest-top">
        <div><span class="bg-nest-kicker">瓶景探索 ・ 試作</span><h2 id="cloud-nest-title">雲巢瓶</h2></div>
        <button type="button" data-nest-close aria-label="關閉雲巢瓶">關閉</button>
      </header>
      <section class="bg-nest-inner">
        <p class="bg-nest-intro">風從兩岸經過。挪一片擋風葉，看看燈帽小飛鼠會去哪裡。</p>
        <div class="bg-nest-stage" data-nest-wind="outbound">${NEST_SCENE}</div>
        <div class="bg-nest-instructions">
          <div role="group" aria-label="風向">
            <span>風向</span>
            <button type="button" data-wind="outbound">順風 →</button>
            <button type="button" data-wind="returning">← 回風</button>
          </div>
          <div role="group" aria-label="擋風葉位置">
            <span>擋風葉</span>
            <button type="button" data-leaf="eave">屋簷側</button>
            <button type="button" data-leaf="gap">雲縫口</button>
          </div>
        </div>
        <button type="button" data-nest-fly class="bg-nest-fly">讓飛鼠出發</button>
        <p class="bg-nest-status" data-nest-status role="status" aria-live="polite"></p>
        <div class="bg-nest-log" aria-label="已看見的落點">
          <span data-nest-seen="eave">○ 近處探頭</span><span data-nest-seen="lantern">○ 對岸梳毛</span>
        </div>
        <button type="button" data-nest-story class="bg-nest-story-button" hidden>閱讀短篇《${NEST_TALE_TITLE}》</button>
        <section class="bg-nest-story" data-nest-tale hidden aria-label="飛鼠短篇"></section>
        <p class="bg-nest-foot">不扣 BE、不改原本的瓶景。看見兩個落點即可閱讀短篇。</p>
      </section>`;
    const q=<T extends Element>(s:string)=>d.querySelector<T>(s)!;
    this.scene=q<SVGSVGElement>('.bg-nest-scene');
    this.path=q<SVGPathElement>('[data-nest-route]');
    this.squirrel=q<SVGSVGElement>('[data-nest-squirrel]');
    this.leafShape=q<SVGGElement>('[data-nest-leaf]');
    this.status=q<HTMLParagraphElement>('[data-nest-status]');
    this.tale=q<HTMLElement>('[data-nest-tale]');
    this.controls=[...d.querySelectorAll<HTMLButtonElement>('[data-wind],[data-leaf]')];
    this.fly=q<HTMLButtonElement>('[data-nest-fly]');
    this.storyButton=q<HTMLButtonElement>('[data-nest-story]');
    this.controls.forEach(b=>b.addEventListener('click',()=>{
      if(this.flying)return;
      if(b.dataset.wind)this.wind=b.dataset.wind as NestWind;
      if(b.dataset.leaf)this.leaf=b.dataset.leaf as LeafSocket;
      this.taleStep=-1;
      this.tale.hidden=true;
      this.landing=undefined;
      this.setPosition(ORIGIN.x,ORIGIN.y,1);
      this.render();
    }));
    this.fly.addEventListener('click',()=>this.takeFlight());
    this.storyButton.addEventListener('click',()=>{
      if(!canReadNestTale(this.seen))return;
      this.taleStep=0;
      this.showTale();
    });
    q<HTMLButtonElement>('[data-nest-close]').addEventListener('click',()=>d.close());
    d.addEventListener('close',()=>{
      if(this.raf!==undefined)cancelAnimationFrame(this.raf);
      this.raf=undefined;
      this.flying=false;
      if(this.priorFocus?.isConnected)this.priorFocus.focus();
    });
    root.append(d);
    this.setPosition(ORIGIN.x,ORIGIN.y,1);
  }

  isOpen():boolean {return this.dialog.open;}

  open():void {
    if(this.dialog.open)return;
    this.priorFocus=document.activeElement instanceof HTMLElement?document.activeElement:undefined;
    this.landing=undefined;
    this.taleStep=-1;
    this.tale.hidden=true;
    this.setPosition(ORIGIN.x,ORIGIN.y,1);
    this.render();
    this.dialog.showModal();
    this.dialog.scrollTop=0;
  }

  private setPosition(x:number,y:number,pose:0|1|2|3):void {
    this.squirrel.setAttribute('x',String(x-28));
    this.squirrel.setAttribute('y',String(y-33));
    this.squirrel.setAttribute('viewBox',SPRITE_RECTS[pose]);
  }

  private render():void {
    const plan=planCloudNest(this.wind,this.leaf);
    this.scene.parentElement!.dataset.nestWind=this.wind;
    this.scene.parentElement!.dataset.leafSocket=this.leaf;
    const [x,y]=SOCKETS[this.leaf];
    this.leafShape.setAttribute('transform',`translate(${x} ${y})`);
    this.path.setAttribute('d',NEST_PATHS[plan.landing]);
    this.path.classList.toggle('bg-nest-route-active',this.flying);
    for(const b of this.controls) {
      b.setAttribute('aria-pressed',String((b.dataset.wind===this.wind)||(b.dataset.leaf===this.leaf)));
      b.disabled=this.flying;
    }
    for(const key of ['eave','lantern'] as const) {
      this.scene.querySelector(`[data-site="${key}"]`)!.classList.toggle('arrived',key===this.landing);
      const badge=this.dialog.querySelector<HTMLElement>(`[data-nest-seen="${key}"]`)!;
      const yes=this.seen.includes(key);
      badge.textContent=(yes?'✓ ':'○ ')+(key==='eave'?'近處探頭':'對岸梳毛');
      badge.classList.toggle('seen',yes);
    }
    this.status.textContent=this.flying?'飛鼠出發了…':this.landing?`看見了：${LANDINGS[this.landing]}。`:plan.note;
    this.status.dataset.nestLanding=this.landing??'';
    this.fly.disabled=this.flying;
    this.fly.textContent=this.flying?'滑翔中…':this.landing?'再飛一次':'讓飛鼠出發';
    this.storyButton.hidden=!canReadNestTale(this.seen);
    this.storyButton.disabled=this.flying;
  }

  private takeFlight():void {
    if(this.flying||!this.dialog.open)return;
    this.tale.hidden=true;
    this.taleStep=-1;
    this.landing=undefined;
    const {landing}=planCloudNest(this.wind,this.leaf);
    this.flying=true;
    this.render();
    const travel=landing==='lantern'?2220:1350;
    const distance=this.path.getTotalLength();
    const mood=landing==='lantern'?2:3;
    const end=this.path.getPointAtLength(distance);
    const finish=()=>{
      this.raf=undefined;
      this.flying=false;
      this.landing=landing;
      this.seen=rememberCloudLanding(this.seen,landing);
      this.setPosition(end.x,end.y,mood);
      this.render();
    };
    if(this.reduce.matches){finish();return;}
    let elapsed=0,previous:number|undefined;
    const tick=(now:number)=>{
      if(!this.dialog.open)return;
      if(!document.hidden&&previous!==undefined)elapsed+=Math.min(90,now-previous);
      previous=now;
      if(elapsed<travel) {
        const p=this.path.getPointAtLength(distance*Math.min(1,elapsed/travel));
        this.setPosition(p.x,p.y,0);
      } else if(elapsed<travel+680) {
        const pose=elapsed-travel<180?1:mood;
        this.setPosition(end.x,end.y,pose);
      } else {
        finish();
        return;
      }
      this.raf=requestAnimationFrame(tick);
    };
    this.raf=requestAnimationFrame(tick);
  }

  private showTale(choice?:NestChoice):void {
    const tale=this.tale;
    tale.hidden=false;
    tale.replaceChildren();
    const heading=document.createElement('h3');
    heading.textContent=`《${NEST_TALE_TITLE}》`;
    heading.tabIndex=-1;
    tale.append(heading);
    const write=(text:string)=>{
      const p=document.createElement('p');
      p.textContent=text;
      tale.append(p);
    };
    const button=(label:string,action:()=>void)=>{
      const b=document.createElement('button');
      b.type='button';
      b.textContent=label;
      b.addEventListener('click',action);
      tale.append(b);
    };
    if(choice) {
      NEST_TALE.ending[choice].forEach(write);
      button('重讀短篇',()=>{this.taleStep=0;this.showTale();});
    } else {
      write(NEST_TALE.opening[this.taleStep]);
      if(this.taleStep<NEST_TALE.opening.length-1)button('繼續',()=>{this.taleStep++;this.showTale();});
      else {
        button('輕敲欄杆',()=>this.showTale('invite'));
        button('陪牠坐一會兒',()=>this.showTale('wait'));
      }
    }
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'center'});
  }
}
