import { brushCloudPainting,CLOUD_CANVAS_WIDTH as W,CLOUD_CANVAS_HEIGHT as H,CLOUD_SHAPES,
  cloudCatRoutine,cloudClamp,cloudHit,cloudShower,cloudRainSurface,editCloudPosition,moonLifeAt,newCloudPainting,NEST_DEFAULT,
  type CloudNestSave,type CloudPainting,type CloudPoint,type CloudShower,type MoonLife } from '@/engine/cloudNest';
import { NEST_SCENE } from './cloudNestScene';
import { CloudDrizzle,CloudRainSound } from './cloudRain';
import { CloudMoonLifeArt } from './cloudMoonLife';
import { CloudCatArt } from './cloudCat';
import { CloudPuddleArt } from './cloudPuddle';
import { CloudCourierArt } from './cloudCourier';
import { CloudQingluanArt } from './cloudQingluan';
import {puddleShade} from '@/engine/cloudCourier';
import { CloudPainter } from './cloudCanvas';
import './cloudNest.css';

type Mode='drag'|'brush';
type Hooks={read:()=>CloudNestSave|undefined; save:(state:CloudNestSave)=>void; mythicalStage?:()=>number; onMythicalWitness?:(stage:1|3)=>void};
type Stroke={id:number;before:CloudPainting;first:CloudPoint;last:CloudPoint;changed:boolean;hit?:NonNullable<ReturnType<typeof cloudHit>>};
const clone=(p:CloudPainting):CloudPainting=>p.map(c=>({...c,cuts:c.cuts.map(cut=>({...cut}))}));

export class CloudNestPanel {
  private readonly d=document.createElement('dialog');
  private readonly canvas:HTMLCanvasElement;
  private readonly painter:CloudPainter;
  private readonly scene:SVGSVGElement;
  private readonly paintedScene:HTMLImageElement;
  private painting=newCloudPainting();
  private history:CloudPainting[]=[];
  private stroke?:Stroke;
  private mode:Mode='drag';
  private beforePhoto=false;
  private frame?:number;
  private rainFrame?:number;
  private moonFrame?:number;
  private moonLast?:number;
  private moonClock=600;
  private moonLife:MoonLife={flowers:false,fireflies:false};
  private flowerOpen=0;
  private fireflyGlow=0;
  private readonly moonCanvas:HTMLCanvasElement;
  private readonly moonArt:CloudMoonLifeArt;
  private readonly catCanvas:HTMLCanvasElement;
  private readonly cat:CloudCatArt;
  private readonly puddleCanvas:HTMLCanvasElement;
  private readonly puddle:CloudPuddleArt;
  private readonly courier:CloudCourierArt;
  private readonly courierCanvas:HTMLCanvasElement;
  private readonly qingluan:CloudQingluanArt;
  private readonly qingluanCanvas:HTMLCanvasElement;
  private corridorClear=false;
  private puddleShaded=true;
  private groundTap?:{id:number;point:CloudPoint};
  private shower?:CloudShower;
  private readonly rainCanvas:HTMLCanvasElement;
  private readonly rain:CloudDrizzle;
  private readonly audio=new CloudRainSound();
  private rainSound=false;
  private readonly reduced=matchMedia('(prefers-reduced-motion: reduce)');
  private priorFocus?:HTMLElement;
  private guide?:CloudPoint;
  private focusCloud=0;
  private readonly q=<T extends Element>(s:string)=>this.d.querySelector<T>(s)!;
  constructor(root:HTMLElement,private readonly hooks:Hooks){
    const d=this.d;
    d.className='bg-cloud-nest cloud-paint';
    d.setAttribute('aria-labelledby','cloud-nest-title');
    d.innerHTML=`
      <header class="bg-nest-top"><div><span class="bg-nest-kicker">瓶景造景</span><h2 id="cloud-nest-title">雲巢瓶</h2></div>
        <button type="button" data-nest-close aria-label="關閉雲巢瓶">關閉</button></header>
      <div class="bg-nest-inner">
        <p class="cloud-paint-intro">把雲移開，看看月光和星星會從哪裡露出來。</p>
        <div class="cloud-paint-tools" role="group" aria-label="造景工具">
          <button type="button" data-paint-mode="drag">拖雲</button>
          <button type="button" data-paint-mode="brush">撥霧</button>
        </div>
        <div class="cloud-paint-stage">${NEST_SCENE}
          <img class="cloud-paint-backdrop" src="/art/cloud-nest/watercolor-night.webp" alt="" decoding="async">
          <canvas data-cloud-drizzle aria-hidden="true"></canvas>
          <canvas data-cloud-moon-life aria-hidden="true"></canvas>
          <canvas data-cloud-puddle aria-hidden="true"></canvas>
          <canvas data-cloud-cat aria-hidden="true"></canvas>
          <canvas data-cloud-courier aria-hidden="true"></canvas>
          <canvas tabindex="0" aria-label="雲巢瓶畫布" aria-describedby="cloud-paint-help cloud-paint-keyboard"></canvas>
          <canvas data-cloud-qingluan aria-hidden="true"></canvas>
        </div>
        <p id="cloud-paint-help" data-paint-help></p>
        <p id="cloud-paint-keyboard" class="cloud-paint-sr">鍵盤：方向鍵移動，Enter 換一片雲；撥霧模式用方向鍵移動筆刷，空白鍵落筆。看見雨後水窪時，可以按 R 輕點水面。</p>
        <div class="cloud-paint-weather">
          <span data-cloud-weather aria-live="polite"></span>
          <button type="button" data-rain-sound aria-pressed="false">雨聲：關</button>
        </div>
        <p class="cloud-paint-moon-note" data-cloud-moon-note aria-live="polite"></p>
        <p class="cloud-paint-moon-note cloud-puddle-note" data-cloud-puddle-note aria-live="polite"></p>
        <p class="cloud-paint-moon-note" data-cloud-courier-note aria-live="polite"></p>
        <p class="cloud-paint-moon-note" data-cloud-qingluan-note aria-live="polite"></p>
        <div class="cloud-paint-actions">
          <button type="button" data-paint-undo>復原</button>
          <button type="button" data-paint-reset>重置</button>
          <button type="button" data-paint-photo>存成照片</button>
        </div>
        <p class="cloud-paint-note" data-paint-note role="status" aria-live="polite">你捏過的雲會留在這個存檔，不扣 BE。</p>
      </div>`;
    this.scene=this.q('.bg-nest-scene');
    this.paintedScene=this.q('.cloud-paint-backdrop');
    this.paintedScene.addEventListener('error',()=>{this.paintedScene.hidden=true;});
    this.scene.querySelectorAll('.bg-nest-cloud,.bg-nest-legacy-stars,.bg-nest-windlines,.bg-nest-updraft,.bg-nest-island,.bg-nest-sockets,.bg-nest-site,.bg-nest-softcloud,[data-nest-pad],[data-nest-bell],[data-nest-leaf],[data-nest-route],[data-nest-squirrel],[data-nest-seed],[data-seed-motion-paths]').forEach(el=>el.remove());
    this.canvas=this.q('canvas[tabindex]');
    this.rainCanvas=this.q('[data-cloud-drizzle]');this.rain=new CloudDrizzle(this.rainCanvas);
    this.moonCanvas=this.q('[data-cloud-moon-life]');this.moonArt=new CloudMoonLifeArt(this.moonCanvas);
    this.catCanvas=this.q('[data-cloud-cat]');this.cat=new CloudCatArt(this.catCanvas);
    this.puddleCanvas=this.q('[data-cloud-puddle]');
    this.puddle=new CloudPuddleArt(this.puddleCanvas,this.q('[data-cloud-puddle-note]'));
    this.courierCanvas=this.q('[data-cloud-courier]');
    this.courier=new CloudCourierArt(this.courierCanvas,this.q('[data-cloud-courier-note]'));
    this.painter=new CloudPainter(this.canvas);
    this.qingluanCanvas=this.q('[data-cloud-qingluan]');
    this.qingluan=new CloudQingluanArt(this.qingluanCanvas,this.q('[data-cloud-qingluan-note]'),{
      stage:()=>this.hooks.mythicalStage?.()??0,witness:stage=>this.hooks.onMythicalWitness?.(stage),
    });
    this.canvas.addEventListener('pointerdown',e=>this.start(e));
    this.canvas.addEventListener('pointermove',e=>this.move(e));
    this.canvas.addEventListener('pointerup',e=>{
      if(this.groundTap?.id===e.pointerId){
        const {point}=this.groundTap;this.groundTap=undefined;
        const end=this.point(e);
        if(Math.hypot(end.x-point.x,end.y-point.y)<9)this.puddle.tap(end);
      }else if(this.stroke?.id===e.pointerId){this.move(e);this.finish();}
    });
    const cancelPointer=(e:PointerEvent)=>{
      if(this.groundTap?.id===e.pointerId)this.groundTap=undefined;
      if(this.stroke?.id===e.pointerId)this.cancel();
    };
    this.canvas.addEventListener('pointercancel',cancelPointer);
    this.canvas.addEventListener('lostpointercapture',cancelPointer);
    this.canvas.addEventListener('keydown',e=>this.keyboard(e));
    this.canvas.addEventListener('blur',()=>{if(!this.stroke){this.guide=undefined;this.draw();}});
    d.querySelectorAll<HTMLButtonElement>('[data-paint-mode]').forEach(b=>b.addEventListener('click',()=>{
      this.cancel();this.mode=b.dataset.paintMode as Mode;this.guide=undefined;this.refresh();this.draw();
    }));
    this.q('[data-paint-undo]').addEventListener('click',()=>{
      this.cancel();const prior=this.history.pop();if(!prior)return;
      this.painting=prior;this.guide=undefined;this.save('已復原上一步。');
    });
    this.q('[data-paint-reset]').addEventListener('click',()=>{
      this.cancel();const initial=newCloudPainting();
      if(JSON.stringify(this.painting)===JSON.stringify(initial))return;
      this.remember(clone(this.painting));this.painting=initial;this.guide=undefined;this.save('已回到最初的月夜，可以復原。');
    });
    this.q('[data-rain-sound]').addEventListener('click',()=>void this.toggleRainSound());
    this.reduced.addEventListener('change',()=>{if(d.open){this.syncRain();this.syncMoon();this.syncCat();this.syncPuddle();this.syncCourier();this.syncQingluan();}});
    document.addEventListener('visibilitychange',()=>{if(d.open){this.syncRain();this.syncMoon();this.syncCat();this.syncPuddle();this.syncCourier();this.syncQingluan();}});
    this.q('[data-paint-photo]').addEventListener('click',()=>void this.photo());
    this.q('[data-nest-close]').addEventListener('click',()=>d.close());
    d.addEventListener('close',()=>{
      if(d.open)return;
      this.cancel();
      if(this.frame!==undefined)cancelAnimationFrame(this.frame);
      this.frame=undefined;
      this.stopRainFrame();this.stopMoonFrame();this.cat.stop();this.puddle.stop();this.courier.stop();this.qingluan.stop();this.groundTap=undefined;this.audio.stop();this.rainSound=false;this.soundLabel();
      if(this.priorFocus?.isConnected)this.priorFocus.focus();
    });
    root.append(d);
  }
  isOpen():boolean{return this.d.open;}
  open():void{
    if(this.d.open)return;
    this.painting=clone(this.hooks.read()?.painting??newCloudPainting());
    this.history=[];this.mode='drag';this.guide=undefined;
    this.moonLife={flowers:false,fireflies:false};this.flowerOpen=0;this.fireflyGlow=0;this.moonClock=600;
    this.moonArt.draw(0,0,this.moonClock);this.cat.reset();this.puddle.reset();this.courier.reset();this.qingluan.reset();this.corridorClear=false;this.puddleShaded=true;
    this.note('你捏過的雲會留在這個存檔，不扣 BE。');
    this.priorFocus=document.activeElement instanceof HTMLElement?document.activeElement:undefined;
    this.refresh();this.d.showModal();this.d.scrollTop=0;this.draw();
  }
  private point(e:PointerEvent):CloudPoint{
    const r=this.canvas.getBoundingClientRect();
    return {x:cloudClamp((e.clientX-r.left)/r.width*W,0,W),y:cloudClamp((e.clientY-r.top)/r.height*H,0,H)};
  }
  private start(e:PointerEvent):void{
    if(this.stroke||this.groundTap||e.button!==0||this.beforePhoto)return;
    const first=this.point(e),onCloud=cloudHit(this.painting,first);
    const hit=this.mode==='drag'?onCloud:undefined;
    this.guide=undefined;
    if(!onCloud&&this.puddle.canTap(first)){
      this.groundTap={id:e.pointerId,point:first};
      this.canvas.setPointerCapture(e.pointerId);
      return;
    }
    if(this.mode==='drag'&&!hit){
      this.note('從雲中央拖動，或抓住雲邊拉長。');this.draw();return;
    }
    this.stroke={id:e.pointerId,first,last:first,before:clone(this.painting),changed:false,hit};
    this.canvas.setPointerCapture(e.pointerId);this.canvas.dataset.painting='true';
    if(!hit){this.stroke.changed=brushCloudPainting(this.painting,first,first);this.guide=first;}
    this.queue();
  }
  private move(e:PointerEvent):void{
    if(this.groundTap?.id===e.pointerId){
      const p=this.point(e),origin=this.groundTap.point;
      if(Math.hypot(p.x-origin.x,p.y-origin.y)>=9)this.groundTap=undefined;
      return;
    }
    const s=this.stroke;if(!s||s.id!==e.pointerId)return;
    const p=this.point(e);
    if(s.hit){
      const {index,edge}=s.hit;
      const delta={x:p.x-s.first.x,y:p.y-s.first.y};
      if(s.changed||Math.hypot(delta.x,delta.y)>1){
        editCloudPosition(this.painting[index],s.before[index],delta,edge,CLOUD_SHAPES[index].rx);
        s.changed=true;
      }
    }else{
      s.changed=brushCloudPainting(this.painting,s.last,p)||s.changed;
      this.guide=p;
    }
    s.last=p;this.queue();
  }
  private finish():void{
    const s=this.stroke;if(!s)return;
    this.stroke=undefined;this.guide=undefined;delete this.canvas.dataset.painting;
    if(s.changed){this.remember(s.before);this.save('瓶景已儲存。可以接著捏，或復原上一步。');}
    else this.draw();
  }
  private cancel():void{
    const s=this.stroke;if(!s)return;
    this.stroke=undefined;this.painting=s.before;this.guide=undefined;delete this.canvas.dataset.painting;
    if(this.canvas.hasPointerCapture(s.id))this.canvas.releasePointerCapture(s.id);
    this.draw();
  }
  private keyboard(e:KeyboardEvent):void{
    if(this.stroke||this.groundTap||this.beforePhoto)return;
    if(e.key.toLowerCase()==='r'&&this.puddle.tap()){e.preventDefault();return;}
    const moves:Record<string,CloudPoint>={ArrowLeft:{x:-7,y:0},ArrowRight:{x:7,y:0},ArrowUp:{x:0,y:-7},ArrowDown:{x:0,y:7}};
    const delta=moves[e.key];
    if(this.mode==='drag'&&e.key==='Enter'){
      e.preventDefault();this.focusCloud=(this.focusCloud+1)%this.painting.length;
      this.note(`已選第 ${this.focusCloud+1} 片雲，用方向鍵移動。`);return;
    }
    if(this.mode==='brush'&&(delta||e.code==='Space')){
      e.preventDefault();this.guide??={x:228,y:104};
      if(delta){this.guide={x:cloudClamp(this.guide.x+delta.x,0,W),y:cloudClamp(this.guide.y+delta.y,0,H)};this.draw();return;}
      const before=clone(this.painting);
      if(brushCloudPainting(this.painting,this.guide,this.guide)){this.remember(before);this.save('已撥霧，瓶景已儲存。');}
    }else if(delta){
      e.preventDefault();const before=clone(this.painting);
      editCloudPosition(this.painting[this.focusCloud],before[this.focusCloud],delta,0,CLOUD_SHAPES[this.focusCloud].rx);
      this.remember(before);this.save('瓶景已儲存。');
    }
  }
  private remember(before:CloudPainting):void{
    this.history.push(before);if(this.history.length>24)this.history.shift();
  }
  private save(message:string):void{
    const previous=this.hooks.read()??{wind:NEST_DEFAULT.wind,layout:NEST_DEFAULT.layout,seen:[]};
    this.hooks.save({...previous,painting:clone(this.painting)});
    this.note(message);this.refresh();this.draw();
  }
  private note(text:string):void{this.q('[data-paint-note]').textContent=text;}
  private refresh():void{
    this.d.dataset.paintMode=this.mode;
    this.d.querySelectorAll<HTMLButtonElement>('[data-paint-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.paintMode===this.mode)));
    this.q('[data-paint-help]').textContent=this.mode==='drag'?'拖中央搬動雲，拖邊緣拉長雲。':'撥一小塊露出星群，沿著雲掃出長縫，就能看到星帶。';
    this.q<HTMLButtonElement>('[data-paint-undo]').disabled=!this.history.length;
  }
  private draw():void{
    this.shower=cloudShower(this.painting);
    const view=this.painter.draw(this.painting,this.guide,this.shower,this.corridorClear);
    this.corridorClear=view.clear;this.puddleShaded=puddleShade(view.puddleLight,this.puddleShaded);
    this.moonLife=moonLifeAt(view.light,this.moonLife);
    this.syncRain();this.syncMoon();this.syncCat();this.syncPuddle();this.syncCourier();this.syncQingluan();
  }
  private syncPuddle():void{
    this.puddle.update(this.shower,this.d.open&&!document.hidden,this.reduced.matches,this.puddleShaded);
  }
  private syncCourier():void{
    this.courier.update(this.corridorClear,this.d.open&&!document.hidden,this.reduced.matches);
  }
  private syncQingluan():void{
    this.qingluan.update(!!this.shower,this.d.open&&!document.hidden,this.reduced.matches);
  }
  private syncCat():void{
    const routine=cloudCatRoutine(this.shower,this.moonLife.flowers);
    this.catCanvas.dataset.catRoutine=routine;
    this.cat.update(routine,this.d.open&&!document.hidden,this.reduced.matches);
  }
  private syncMoon():void{
    const {flowers,fireflies}=this.moonLife;
    const stage=this.q<HTMLElement>('.cloud-paint-stage');
    stage.dataset.moonFlowers=flowers?'open':'closed';
    stage.dataset.moonFireflies=fireflies?'glowing':'hidden';
    const n=this.q('[data-cloud-moon-note]');
    const line=flowers&&fireflies?'屋旁的夜花開了，右岸也亮起螢火蟲。':flowers?'月光照到屋旁，夜花打開了。':
      fireflies?'月光照到右岸，樹下亮起螢火蟲。':'試試讓月光照向左岸屋旁，或右岸樹下。';
    const cat=cloudCatRoutine(this.shower,flowers);
    const detail=cat==='sheltering'?' 月影貓靈在屋簷下躲雨。':cat==='moonlit'?' 月影貓靈走向有月光的石階。':'';
    if(n.textContent!==line+detail)n.textContent=line+detail;
    if(this.reduced.matches||!this.d.open||document.hidden){
      this.stopMoonFrame();
      this.flowerOpen=Number(flowers);this.fireflyGlow=Number(fireflies);
      this.moonArt.draw(this.flowerOpen,this.fireflyGlow,600);return;
    }
    if(this.moonFrame===undefined&&(this.flowerOpen!==Number(flowers)||this.fireflyGlow!==Number(fireflies)||fireflies)){
      this.moonLast=undefined;
      this.moonFrame=requestAnimationFrame(this.tickMoon);
    }
  }
  private readonly tickMoon=(at:number):void=>{
    this.moonFrame=undefined;
    if(!this.d.open||document.hidden||this.reduced.matches)return;
    const dt=this.moonLast===undefined?16:Math.min(50,at-this.moonLast);
    this.moonLast=at;this.moonClock+=dt;
    const step=(value:number,active:boolean,length:number)=>cloudClamp(value+(active?1:-1)*dt/length,0,1);
    const {flowers,fireflies}=this.moonLife;
    this.flowerOpen=step(this.flowerOpen,flowers,flowers?1050:610);
    this.fireflyGlow=step(this.fireflyGlow,fireflies,fireflies?820:640);
    this.moonArt.draw(this.flowerOpen,this.fireflyGlow,this.moonClock);
    if(this.flowerOpen!==Number(flowers)||this.fireflyGlow!==Number(fireflies)||fireflies)
      this.moonFrame=requestAnimationFrame(this.tickMoon);
  };
  private stopMoonFrame():void{
    if(this.moonFrame!==undefined)cancelAnimationFrame(this.moonFrame);
    this.moonFrame=undefined;this.moonLast=undefined;
  }
  private syncRain():void{
    const active=this.d.open&&!document.hidden?this.shower:undefined;
    let roof=0,leaves=0;
    if(active)for(let i=0;i<13;i++){
      const impact=cloudRainSurface(active.x+(i/12-.5)*active.width,active.y);
      if(impact.type==='roof')roof++;
      if(impact.type==='leaves')leaves++;
    }
    const scene=this.q<HTMLElement>('.cloud-paint-stage');
    scene.dataset.cloudRain=active?(roof>=3?'roof':leaves>=3?'leaves':'falling'):'dry';
    const status=this.q('[data-cloud-weather]');
    const message=active?(roof>=3?'雨滴打在屋簷上。':leaves>=3?'樹葉尖掛著水珠。':'重疊的雲正下著小雨。'):'把兩片雲拖到一起，就會下一陣小雨。';
    if(status.textContent!==message)status.textContent=message;
    this.audio.update(active,roof/13);
    if(!active||this.reduced.matches){
      this.stopRainFrame();this.rain.draw(active,370);return;
    }
    if(this.rainFrame===undefined){
      this.rain.draw(active,performance.now());
      this.rainFrame=requestAnimationFrame(this.tickRain);
    }
  }
  private readonly tickRain=(ms:number):void=>{
    this.rainFrame=undefined;
    if(!this.d.open||document.hidden||!this.shower||this.reduced.matches)return;
    this.rain.draw(this.shower,ms);
    this.rainFrame=requestAnimationFrame(this.tickRain);
  };
  private stopRainFrame():void{
    if(this.rainFrame!==undefined)cancelAnimationFrame(this.rainFrame);
    this.rainFrame=undefined;
  }
  private soundLabel():void{
    const b=this.q<HTMLButtonElement>('[data-rain-sound]');
    b.textContent=this.rainSound?'雨聲：開':'雨聲：關';
    b.setAttribute('aria-pressed',String(this.rainSound));
  }
  private async toggleRainSound():Promise<void>{
    const b=this.q<HTMLButtonElement>('[data-rain-sound]');
    b.disabled=true;
    if(this.rainSound){
      this.rainSound=false;this.audio.stop();
    }else{
      const ok=await this.audio.enable();
      this.rainSound=this.d.open&&ok;
      if(!this.rainSound){this.audio.stop();if(this.d.open)this.note('這個瀏覽器目前無法播放雨聲。');}
    }
    this.soundLabel();b.disabled=false;this.syncRain();
  }
  private queue():void{
    if(this.frame!==undefined)return;
    this.frame=requestAnimationFrame(()=>{this.frame=undefined;this.draw();});
  }
  private async photo():Promise<void>{
    if(this.beforePhoto||this.stroke)return;
    this.beforePhoto=true;
    const button=this.q<HTMLButtonElement>('[data-paint-photo]');button.disabled=true;
    const copy=this.scene.cloneNode(true) as SVGSVGElement;
    copy.setAttribute('xmlns','http://www.w3.org/2000/svg');
    copy.setAttribute('width',String(W*2));copy.setAttribute('height',String(H*2));
    const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'}));
    try{
      let img:HTMLImageElement=this.paintedScene;
      try{await img.decode();}catch{
        img=new Image();img.src=url;await img.decode();
      }
      const shot=document.createElement('canvas');shot.width=W*2;shot.height=H*2;
      const ctx=shot.getContext('2d')!;
      this.guide=undefined;this.draw();
      ctx.drawImage(img,0,0,shot.width,shot.height);
      if(this.shower)ctx.drawImage(this.rainCanvas,0,0);
      ctx.drawImage(this.moonCanvas,0,0);
      ctx.drawImage(this.puddleCanvas,0,0);
      ctx.drawImage(this.catCanvas,0,0);
      ctx.drawImage(this.courierCanvas,0,0);
      ctx.drawImage(this.canvas,0,0);
      ctx.drawImage(this.qingluanCanvas,0,0);
      const blob=await new Promise<Blob|null>(resolve=>shot.toBlob(resolve,'image/png'));
      if(!blob)throw Error('Cloud photo failed');
      const photoUrl=URL.createObjectURL(blob);
      try{
        const a=document.createElement('a');a.href=photoUrl;a.download='雲巢瓶-我的月夜.png';this.d.append(a);a.click();a.remove();
        this.note('已產生雲巢瓶照片。');
      }finally{setTimeout(()=>URL.revokeObjectURL(photoUrl),10000);}
    }catch{
      this.note('這次無法存成照片，瓶景仍保留。');
    }finally{
      URL.revokeObjectURL(url);this.beforePhoto=false;button.disabled=false;
    }
  }
}
