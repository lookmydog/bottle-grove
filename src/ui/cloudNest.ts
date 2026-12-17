import { canReadNestTale, NEST_DEFAULT, NEST_LANDINGS, NEST_PRESETS, NEST_TALES, nextNestWind,
  normalizeCloudNest, planCloudNest, rememberCloudLanding, type CloudNestSave, type NestChoice,
  type NestLanding, type NestTaleId, type NestWind } from '@/engine/cloudNest';
import { planSeedDelivery, type SeedRoute } from '@/engine/cloudNestDelivery';
import { NEST_PATHS, NEST_SCENE, SEED_PATHS } from './cloudNestScene';
import './cloudNest.css';

const TITLES={lantern:'對岸梳毛',eave:'近處探頭',cloud:'蹭雲休息',crown:'在高枝碰鈴'} as const;
const SITES={lantern:'對岸暖燈',eave:'近處屋簷',cloud:'棉雲島',crown:'高枝風口'} as const;
const ORIGIN={x:118,y:221};
const POS={eave:[112,248],gap:[190,226],shore:[133,244],cloud:[209,213],valley:[295,213],crown:[342,144]} as const;
const SPRITE=['0 0 180 132','180 0 180 132','0 132 180 132','180 132 180 132'] as const;
const TALE_IDS=Object.keys(NEST_TALES) as NestTaleId[];
const AIR_TIME={eave:1380,lantern:2220,cloud:1600,crown:2440};
const SETTLE_TIME={eave:570,lantern:680,cloud:810,crown:680};
type Hooks={read:()=>CloudNestSave|undefined; save:(state:CloudNestSave)=>void};

export class CloudNestPanel {
  private readonly d=document.createElement('dialog');
  private state:CloudNestSave={wind:NEST_DEFAULT.wind,layout:NEST_DEFAULT.layout,seen:[]};
  private readonly q=<T extends Element>(s:string)=>this.d.querySelector<T>(s)!;
  private readonly reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  private stage!:HTMLElement;
  private path!:SVGPathElement;
  private squirrel!:SVGSVGElement;
  private status!:HTMLParagraphElement;
  private tale!:HTMLElement;
  private fly!:HTMLButtonElement;
  private watch!:HTMLButtonElement;
  private setup:HTMLButtonElement[]=[];
  private arrived?:NestLanding;
  private phase:'idle'|'out'|'return'='idle';
  private observing=false;
  private mode:'seed'|'daily'='seed';
  private seedWind:NestWind='returning';
  private seedLayout:CloudNestSave['layout']={...NEST_DEFAULT.layout};
  private seedResult?:SeedRoute;
  private seedNote='';
  private get arrangement(){return this.mode==='seed'?this.seedLayout:this.state.layout;}
  private get wind(){return this.mode==='seed'?this.seedWind:this.state.wind;}
  private raf?:number;
  private timer?:ReturnType<typeof setTimeout>;
  private priorFocus?:HTMLElement;
  private chapter?:NestTaleId;
  private step=0;

  constructor(root:HTMLElement,private hooks:Hooks) {
    const d=this.d;
    d.className='bg-cloud-nest';
    d.setAttribute('aria-labelledby','cloud-nest-title');
    d.innerHTML=`
      <header class="bg-nest-top">
        <div><span class="bg-nest-kicker">瓶景探索</span><h2 id="cloud-nest-title">雲巢瓶</h2></div>
        <button type="button" data-nest-close aria-label="關閉雲巢瓶">關閉</button>
      </header>
      <section class="bg-nest-inner">
        <div class="bg-nest-modes" role="group" aria-label="雲巢瓶玩法">
          <button type="button" data-nest-mode="seed">送一顆種子</button>
          <button type="button" data-nest-mode="daily">飛鼠日常</button>
        </div>
        <p class="bg-nest-intro" data-nest-intro></p>
        <div class="bg-nest-stage">${NEST_SCENE}<span class="bg-nest-delivery-label" data-nest-delivery-label aria-hidden="true"></span></div>
        <div class="bg-nest-winds" role="group" aria-label="風向">
          <button type="button" data-wind="outbound">順風 →</button>
          <button type="button" data-wind="returning">← 回風</button>
          <button type="button" data-wind="rising">↑ 上升風</button>
        </div>
        <div class="bg-nest-actions">
          <button type="button" data-nest-fly class="bg-nest-fly">讓飛鼠出發</button>
          <button type="button" data-nest-watch aria-pressed="false">靜候日常</button>
        </div>
        <p class="bg-nest-status" data-nest-status role="status" aria-live="polite"></p>
        <details class="bg-nest-layout" open>
          <summary>布置風路</summary>
          <div class="bg-nest-instructions">
            <div class="bg-nest-presets" role="group" aria-label="風路範例">
              <span>免費套用範例</span>
              ${Object.entries(NEST_PRESETS).map(([id,p])=>`<button type="button" data-nest-preset="${id}">${p.title}</button>`).join('')}
            </div>
            <div role="group" aria-label="擋風葉位置"><span>擋風葉</span>
              <button type="button" data-leaf="eave">屋簷側</button><button type="button" data-leaf="gap">雲縫口</button>
            </div>
            <div role="group" aria-label="引風鈴位置"><span>引風鈴</span>
              <button type="button" data-bell="valley">谷邊</button><button type="button" data-bell="crown">高枝</button>
            </div>
            <div role="group" aria-label="棉雲墊位置"><span>棉雲墊</span>
              <button type="button" data-pad="shore">岸上</button><button type="button" data-pad="cloud">雲島</button>
            </div>
          </div>
        </details>
        <section class="bg-nest-journal" data-nest-journal>
          <h3>飛鼠小札</h3>
          <div class="bg-nest-log" aria-label="已看見的日常">${NEST_LANDINGS.map(k=>`<span data-nest-seen="${k}"></span>`).join('')}</div>
          <div class="bg-nest-tales">${TALE_IDS.map(k=>`<button type="button" data-nest-story="${k}" hidden>閱讀《${NEST_TALES[k].title}》</button>`).join('')}</div>
          <section class="bg-nest-story" data-nest-tale hidden aria-label="飛鼠短篇"></section>
        </section>
        <p class="bg-nest-foot" data-nest-foot></p>
      </section>`;
    this.stage=this.q('.bg-nest-stage');
    this.path=this.q('[data-nest-route]');
    this.squirrel=this.q('[data-nest-squirrel]');
    this.status=this.q('[data-nest-status]');
    this.tale=this.q('[data-nest-tale]');
    this.fly=this.q('[data-nest-fly]');
    this.watch=this.q('[data-nest-watch]');
    d.querySelectorAll<HTMLButtonElement>('[data-nest-mode]').forEach(b=>b.addEventListener('click',()=>{
      const mode=b.dataset.nestMode as 'seed'|'daily';
      if(this.phase!=='idle'||this.mode===mode)return;
      this.stopWatch();this.mode=mode;this.clearFlight();this.render();
    }));
    this.setup=[...d.querySelectorAll<HTMLButtonElement>('[data-wind],[data-leaf],[data-bell],[data-pad],[data-nest-preset]')];
    this.setup.forEach(b=>b.addEventListener('click',()=>{
      if(this.phase!=='idle')return;
      const preset=b.dataset.nestPreset as keyof typeof NEST_PRESETS|undefined;
      if(preset){const p=NEST_PRESETS[preset];this.configure(p.wind,p.layout);return;}
      const layout={...this.arrangement};
      for(const slot of ['leaf','bell','pad'] as const) if(b.dataset[slot]) {
        const next=normalizeCloudNest({wind:this.wind,layout:{...layout,[slot]:b.dataset[slot]},seen:this.state.seen})!;
        this.configure(next.wind,next.layout);return;
      }
      if(b.dataset.wind)this.configure(b.dataset.wind as NestWind,layout);
    }));
    for(const [slot,next] of [
      ['leaf',()=>({leaf:this.arrangement.leaf==='eave'?'gap':'eave'})],
      ['bell',()=>({bell:this.arrangement.bell==='valley'?'crown':'valley'})],
      ['pad',()=>({pad:this.arrangement.pad==='shore'?'cloud':'shore'})],
    ] as const) this.q(`[data-nest-${slot}]`).addEventListener('click',()=>{
      if(this.phase!=='idle')return;
      this.configure(this.wind,normalizeCloudNest({layout:{...this.arrangement,...next()}})!.layout);
    });
    TALE_IDS.forEach(id=>this.q(`[data-nest-story="${id}"]`).addEventListener('click',()=>{
      if(this.phase!=='idle'||!canReadNestTale(this.state.seen,id))return;
      this.stopWatch();
      this.chapter=id;this.step=0;this.showTale();
    }));
    this.fly.addEventListener('click',()=>{
      if(this.mode==='seed'){this.beginSeedDelivery();return;}
      this.stopWatch();if(this.arrived)this.returnFlight(true);else this.beginFlight();
    });
    this.watch.addEventListener('click',()=>{
      if(this.observing){this.stopWatch();return;}
      if(this.phase!=='idle')return;
      this.observing=true;
      if(this.arrived)this.returnFlight();else this.beginFlight();
    });
    this.q('[data-nest-close]').addEventListener('click',()=>d.close());
    d.addEventListener('close',()=>this.resetMotion());
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&this.observing)this.stopWatch();
    });
    root.append(d);
  }

  isOpen():boolean{return this.d.open;}

  open():void {
    if(this.d.open)return;
    this.state=this.hooks.read()??{wind:NEST_DEFAULT.wind,layout:NEST_DEFAULT.layout,seen:[]};
    this.priorFocus=document.activeElement instanceof HTMLElement?document.activeElement:undefined;
    this.clearFlight();
    this.render();
    this.d.showModal();
    this.d.scrollTop=0;
  }

  private configure(wind:NestWind,layout:CloudNestSave['layout']):void {
    this.stopWatch();
    if(this.mode==='seed'){
      this.seedWind=wind;this.seedLayout=layout;
    }else{
      this.state={...this.state,wind,layout};
      this.hooks.save(this.state);
    }
    this.clearFlight();this.render();
  }
  private clearFlight():void {
    this.arrived=undefined;this.seedResult=undefined;this.seedNote='';
    this.stage.dataset.seedOutcome='';
    this.q('[data-nest-delivery-label]').textContent='';
    this.tale.hidden=true;this.chapter=undefined;
    this.position(ORIGIN.x,ORIGIN.y,1);
  }
  private position(x:number,y:number,pose:0|1|2|3):void {
    this.squirrel.setAttribute('x',String(x-28));
    this.squirrel.setAttribute('y',String(y-33));
    this.squirrel.setAttribute('viewBox',SPRITE[pose]);
    const delivered=this.seedResult?.delivered;
    this.q('[data-nest-seed]').setAttribute('transform',delivered?'translate(298 217)':`translate(${x+10} ${y-12})`);
  }

  private render():void {
    const wind=this.wind,layout=this.arrangement,{seen}=this.state;
    const delivery=this.mode==='seed';
    this.d.dataset.nestMode=this.mode;
    for(const b of this.d.querySelectorAll<HTMLButtonElement>('[data-nest-mode]')){
      b.setAttribute('aria-pressed',String(b.dataset.nestMode===this.mode));
      b.disabled=this.phase!=='idle';
    }
    this.q('[data-nest-intro]').textContent=delivery?'把種子送到對岸暖燈旁。試飛看看，再挪動擺設改路。':'布置風路，看燈帽小飛鼠今天選哪裡歇腳。';
    this.q<HTMLElement>('[data-nest-journal]').hidden=delivery;
    this.watch.hidden=delivery;
    this.q<HTMLElement>('.bg-nest-presets').hidden=delivery;
    this.q('[data-nest-foot]').textContent=delivery?'試飛不扣 BE，也不會改動「飛鼠日常」的布置。':'布置和看過的日常會留存，不扣 BE，也不改其他瓶景。靜候日常只在瓶內運作。';
    const planned=planCloudNest(wind,layout);
    this.stage.dataset.nestWind=wind;
    this.stage.dataset.leafSocket=layout.leaf;
    this.stage.dataset.arrived=this.arrived??'';
    for(const slot of ['leaf','bell','pad'] as const) {
      const [x,y]=POS[layout[slot]];
      this.q(`[data-nest-${slot}]`).setAttribute('transform',`translate(${x} ${y})`);
    }
    if(!delivery)this.path.setAttribute('d',NEST_PATHS[planned.landing]);
    else if(this.phase==='idle')this.path.setAttribute('d',this.seedResult?.legs.map(k=>SEED_PATHS[k]).join(' ')??'');
    this.path.classList.toggle('bg-nest-route-active',this.phase!=='idle');
    for(const b of this.setup) {
      const slot=(['wind','leaf','bell','pad'] as const).find(key=>b.dataset[key]);
      if(slot)b.setAttribute('aria-pressed',String(b.dataset[slot]===(slot==='wind'?wind:layout[slot])));
      b.disabled=this.phase!=='idle';
    }
    for(const k of NEST_LANDINGS) {
      this.q(`[data-site="${k}"]`).classList.toggle('arrived',k===this.arrived);
      const badge=this.q<HTMLElement>(`[data-nest-seen="${k}"]`);
      badge.textContent=(seen.includes(k)?'✓ ':'○ ')+TITLES[k];
      badge.classList.toggle('seen',seen.includes(k));
    }
    for(const id of TALE_IDS) {
      const b=this.q<HTMLButtonElement>(`[data-nest-story="${id}"]`);
      b.hidden=!canReadNestTale(seen,id);
      b.disabled=this.phase!=='idle';
    }
    this.status.textContent=delivery?(this.seedNote||this.seedResult?.note||
      (wind==='returning'?'回風頂著雲縫，試試先找地方落腳。':wind==='rising'?'氣流往高枝爬，看看風鈴放在哪裡比較能借到風。':'順風往暖燈吹。看看雲縫是否暢通。')):this.phase==='return'?'飛鼠沿原路回到老枝上。':this.phase==='out'?'飛鼠出發了…':
      this.arrived?`看見了：${SITES[this.arrived]}・${TITLES[this.arrived]}。`:planned.note;
    this.status.dataset.nestLanding=this.arrived??'';
    this.fly.disabled=this.phase!=='idle'||this.observing;
    this.fly.textContent=this.phase==='out'?'滑翔中…':delivery?
      (this.seedResult?'再試飛一次':'帶種子試飛'):this.arrived?'再飛一次':'讓飛鼠出發';
    this.watch.setAttribute('aria-pressed',String(this.observing));
    this.watch.textContent=this.observing?'停止靜候':'靜候日常';
    this.watch.disabled=this.phase!=='idle'&&!this.observing;
  }

  private stopWatch():void {
    if(this.timer!==undefined)clearTimeout(this.timer);
    this.timer=undefined;
    if(this.observing){this.observing=false;this.render();}
  }
  private resetMotion():void {
    this.stopWatch();
    if(this.raf!==undefined)cancelAnimationFrame(this.raf);
    this.raf=undefined;this.phase='idle';
    this.q('[data-seed-motion-paths]').replaceChildren();
    if(this.priorFocus?.isConnected)this.priorFocus.focus();
  }

  private animate(duration:number,draw:(t:number)=>void,done:()=>void):void {
    if(this.reduce.matches){draw(1);done();return;}
    let elapsed=0,last:number|undefined;
    const step=(ms:number)=>{
      if(!this.d.open)return;
      if(!document.hidden&&last!==undefined)elapsed+=Math.min(84,ms-last);
      last=ms;
      if(elapsed>=duration){draw(1);this.raf=undefined;done();}
      else{draw(elapsed/duration);this.raf=requestAnimationFrame(step);}
    };
    this.raf=requestAnimationFrame(step);
  }
  private later(ms:number,action:()=>void):void {
    this.timer=setTimeout(()=>{
      this.timer=undefined;
      if(this.observing&&this.d.open&&!document.hidden)action();
    },ms);
  }
  private beginSeedDelivery():void {
    if(!this.d.open||this.phase!=='idle')return;
    const route=planSeedDelivery(this.seedWind,this.seedLayout);
    this.clearFlight();this.phase='out';this.seedNote='飛鼠帶著種子出發了。';
    this.stage.dataset.seedOutcome='flying';
    this.path.setAttribute('d',route.legs.map(k=>SEED_PATHS[k]).join(' '));
    this.render();
    if(this.stage.getBoundingClientRect().top<this.q('.bg-nest-top').getBoundingClientRect().bottom)
      this.d.scrollTop=0;
    // Separate SVG paths allow visible landing pauses before taking off on the next leg.
    const group=this.q('[data-seed-motion-paths]');
    group.replaceChildren();
    const pieces=route.legs.map(key=>{
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d',SEED_PATHS[key]);
      group.append(path);
      const distance=path.getTotalLength();
      return {path,distance,flight:Math.max(860,Math.round(distance*11))};
    });
    const dwell=620;
    const duration=pieces.reduce((total,p)=>total+p.flight,0)+dwell*(pieces.length-1);
    this.animate(duration,t=>{
      let ms=t*duration;
      for(const [i,{path,distance,flight}] of pieces.entries()){
        const last=i===pieces.length-1;
        if(ms<=flight+(last?0:dwell)||last){
          const p=path.getPointAtLength(distance*Math.min(1,ms/flight));
          const landing=ms>=flight;
          if(landing&&!last&&this.seedNote==='飛鼠帶著種子出發了。'){
            this.seedNote=route.legs[0]==='cloudApproach'?'飛鼠落在棉雲墊，準備飛第二段。':'飛鼠抵達高枝，準備從高處滑向暖燈。';
            this.status.textContent=this.seedNote;
          }
          this.position(p.x,p.y,landing?1:0);break;
        }
        ms-=flight+dwell;
      }
    },()=>{
      this.phase='idle';this.arrived=route.end;this.seedNote='';this.seedResult=route;
      this.stage.dataset.seedOutcome=route.delivered?'delivered':'stopped';
      this.q('[data-nest-delivery-label]').textContent=route.delivered?'種子送到了':`停在${SITES[route.end]}`;
      const {path,distance}=pieces[pieces.length-1];
      const p=path.getPointAtLength(distance);
      this.position(p.x,p.y,1);
      group.replaceChildren();
      this.render();
    });
  }
  private beginFlight():void {
    if(!this.d.open||this.phase!=='idle')return;
    this.tale.hidden=true;this.chapter=undefined;
    this.arrived=undefined;this.phase='out';this.render();
    const {landing}=planCloudNest(this.state.wind,this.state.layout);
    const distance=this.path.getTotalLength(),end=this.path.getPointAtLength(distance);
    const pose=landing==='eave'||landing==='crown'?3:2;
    const air=AIR_TIME[landing],settle=SETTLE_TIME[landing];
    this.animate(air+settle,t=>{
      const ms=t*(air+settle);
      if(ms>=air)this.position(end.x,end.y,ms<air+160?1:pose);
      else{
        const point=this.path.getPointAtLength(distance*ms/air);
        this.position(point.x,point.y,0);
      }
    },()=>{
      this.phase='idle';this.arrived=landing;
      const seen=rememberCloudLanding(this.state.seen,landing);
      if(seen!==this.state.seen){this.state={...this.state,seen};this.hooks.save(this.state);}
      this.render();
      if(this.observing)this.later(5400,()=>this.returnFlight());
    });
  }
  private returnFlight(replay=false):void {
    this.phase='return';this.arrived=undefined;this.render();
    const distance=this.path.getTotalLength();
    this.animate(1500,t=>{
      const point=this.path.getPointAtLength(distance*(1-t));
      this.position(point.x,point.y,t===1?1:0);
    },()=>{
      this.phase='idle';
      if(this.observing)this.state={...this.state,wind:nextNestWind(this.state.wind)};
      this.render();
      if(this.observing)this.later(1250,()=>this.beginFlight());
      else if(replay)this.beginFlight();
    });
  }

  private showTale(choice?:NestChoice):void {
    if(!this.chapter)return;
    const content=NEST_TALES[this.chapter],tale=this.tale;
    tale.hidden=false;tale.replaceChildren();
    const heading=document.createElement('h3');
    heading.textContent=`《${content.title}》`;heading.tabIndex=-1;tale.append(heading);
    const write=(text:string)=>{const p=document.createElement('p');p.textContent=text;tale.append(p);};
    const button=(label:string,action:()=>void)=>{
      const b=document.createElement('button');b.type='button';b.textContent=label;
      b.addEventListener('click',action);tale.append(b);
    };
    if(choice){
      content.ending[choice].forEach(write);
      button('重讀短篇',()=>{this.step=0;this.showTale();});
    }else{
      write(content.opening[this.step]);
      if(this.step<content.opening.length-1)button('繼續',()=>{this.step++;this.showTale();});
      else{
        button(content.choices[0],()=>this.showTale('invite'));
        button(content.choices[1],()=>this.showTale('wait'));
      }
    }
    heading.focus({preventScroll:true});heading.scrollIntoView({block:'center'});
  }
}
