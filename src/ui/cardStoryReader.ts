import { cardChapter, isChapterRoute, type CardStoryId, type StoryRecord } from '@/engine/cardStoryBook';
import './cardStoryReader.css';

export class CardStoryReader {
  private readonly dialog = document.createElement('dialog');
  private position=0;
  private branch?:string;
  private story:CardStoryId='moon';
  private done=false;
  private keptFirst=false;
  private busy=false;
  private demo=false;
  private restoreFocus?: () => void;
  private availableRoutes?: readonly string[];

  constructor(parent:HTMLElement, private readonly record:(id:CardStoryId,ending:string)=>Promise<StoryRecord|undefined>) {
    this.dialog.className='bg-story';
    this.dialog.setAttribute('aria-labelledby','bg-story-title');
    this.dialog.innerHTML=`
      <header class="bg-story-header">
        <div><span data-story-tag>卡片短篇 · 01</span><h2 id="bg-story-title"></h2></div>
        <button type="button" data-story-close aria-label="回到卡冊">返回</button>
      </header>
      <div class="bg-story-layout">
        <div class="bg-story-stage" data-story-stage>
          <img data-story-scene alt="">
          <span class="bg-story-location" data-story-location></span>
        </div>
        <section class="bg-story-copy" aria-label="故事對話">
          <div class="bg-story-line" aria-live="polite">
            <div class="bg-story-speaker" data-story-speaker></div>
            <p data-story-line></p>
          </div>
          <p class="bg-story-status" data-story-status role="status"></p>
          <div class="bg-story-actions" data-story-actions></div>
        </section>
      </div>`;
    parent.append(this.dialog);
    this.dialog.querySelector<HTMLButtonElement>('[data-story-close]')!.onclick=()=>{if(!this.busy)this.dialog.close();};
    this.dialog.addEventListener('cancel',e=>{if(this.busy)e.preventDefault();});
    this.dialog.addEventListener('close',()=>this.restoreFocus?.());
    this.dialog.addEventListener('click',e=>{
      const button=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-story-action]');
      if(button&&!this.busy)void this.act(button.dataset.storyAction!);
    });
  }

  open(story:CardStoryId,demo:boolean,restoreFocus:()=>void,availableRoutes?:readonly string[]):void {
    if(this.dialog.open)return;
    this.restoreFocus=restoreFocus;
    this.story=story;
    this.availableRoutes=availableRoutes;
    this.demo=demo;
    this.reset();
    this.dialog.showModal();
    this.focusAction();
  }
  private reset():void {
    this.position=0; this.branch=undefined; this.done=false;this.keptFirst=false; this.render();
  }
  private focusAction():void {
    this.dialog.querySelector<HTMLButtonElement>('[data-story-action]')?.focus({preventScroll:true});
  }
  private async act(action:string):Promise<void>{
    if(action==='close'){this.dialog.close(); return;}
    if(action==='replay'){this.reset();this.focusAction();return;}
    if(isChapterRoute(this.story,action)){
      if(this.availableRoutes && !this.availableRoutes.includes(action))return;
      this.branch=action;this.position=0;
    }
    else if(action==='next')this.position++;
    else if(action==='finish'&&this.branch){
      const saveButton=this.dialog.querySelector<HTMLButtonElement>('[data-story-action="finish"]')!;
      saveButton.disabled=true;this.busy=true;
      try {
        if(!this.demo){
          const recorded=await this.record(this.story,this.branch);
          if(!recorded)throw new Error('not saved');
          this.keptFirst=recorded.first!==this.branch;
        }
        this.done=true;
      } catch {
        this.dialog.querySelector<HTMLElement>('[data-story-status]')!.textContent='這次沒有寫入卡背，可以再試一次。';
        saveButton.disabled=false;saveButton.focus();return;
      } finally {this.busy=false;}
    }
    this.render();this.focusAction();
  }
  private render():void {
    const chapter=cardChapter(this.story);
    const ending=this.branch?chapter.routes[this.branch]:undefined;
    const lines=ending?.lines??chapter.opening;
    const line=lines[Math.min(this.position,lines.length-1)];
    const choosing=!this.branch&&this.position===lines.length;
    const stage=this.dialog.querySelector<HTMLElement>('[data-story-stage]')!;
    const scene=this.dialog.querySelector<HTMLImageElement>('[data-story-scene]')!;
    const view=this.done&&ending?ending.scene:line[2];
    const depiction=chapter.scenes[view];
    const applyScene=(key:string)=>{
      const entry=chapter.scenes[key];
      stage.dataset.scene=key;
      stage.dataset.endingArt=String(Boolean(entry.fallback));
      scene.alt=entry.alt??entry.label;
      if(scene.getAttribute('src')!==entry.art)scene.src=entry.art;
      this.dialog.querySelector<HTMLElement>('[data-story-location]')!.textContent=entry.label;
    };
    scene.onerror=depiction.fallback?()=>{
      scene.onerror=null;
      applyScene(depiction.fallback!);
    }:null;
    applyScene(view);
    this.dialog.querySelector<HTMLElement>('#bg-story-title')!.textContent=chapter.title;
    this.dialog.querySelector<HTMLElement>('[data-story-tag]')!.textContent=this.demo?'卡片短篇 · 不寫入卡背':'卡片短篇 · '+chapter.name+' × '+chapter.guest;
    this.dialog.querySelector<HTMLElement>('[data-story-speaker]')!.textContent=this.done?'尾聲 · '+ending?.label:line[0];
    this.dialog.querySelector<HTMLElement>('[data-story-line]')!.textContent=this.done?'「'+ending?.keepsake+'」':line[1];
    this.dialog.querySelector<HTMLElement>('[data-story-status]')!.textContent=this.done?(this.demo?'試讀不會改動卡冊或存檔。':this.keptFirst?'已讀到另一個結局；兩張卡背都保留這篇初次的留話。':'這段回憶已留在兩張卡背。'):'';
    const actions=this.dialog.querySelector<HTMLElement>('[data-story-actions]')!;
    actions.dataset.choices=String(choosing);
    actions.replaceChildren();
    const button=(id:string,label:string)=>{const el=document.createElement('button');el.type='button';el.dataset.storyAction=id;el.textContent=label;actions.append(el);};
    if(this.done){button('close','回到卡冊');button('replay','重讀這一篇');}
    else if(choosing)for(const [key,item] of Object.entries(chapter.routes)){
      if(!this.availableRoutes || this.availableRoutes.includes(key))button(key,item.choice);
    }
    else if(this.branch&&this.position===lines.length-1)button('finish',this.demo?'讀完這一篇':'把這段回憶留在卡背');
    else button('next','繼續');
    this.dialog.scrollTop=0;
  }
}

export function isCardStoryPreview():boolean {
  return ['localhost','127.0.0.1','moonshadow-card-story-bottle-grove.holin-kewei.workers.dev','more-card-stories-bottle-grove.holin-kewei.workers.dev','card-encounters-bottle-grove.holin-kewei.workers.dev','bottle-layout-stories-bottle-grove.holin-kewei.workers.dev'].includes(location.hostname)
    && new URLSearchParams(location.search).get('story-preview')==='1';
}
