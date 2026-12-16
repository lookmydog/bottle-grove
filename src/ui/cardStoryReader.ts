import { STORY_ENDINGS, STORY_OPENING, STORY_ROUTES, STORY_TITLE, isStoryEnding,
  type CardStoryRecord, type StoryEnding, type StoryLine } from '@/engine/cardStory';
import './cardStoryReader.css';

type ReaderScene = StoryLine[2] | 'eave-ending';
const sceneArt: Record<ReaderScene, string> = {
  'eave-ending':'/art/card-stories/eave-dawn.webp',
  garden:'/art/postcards/moonshadow-pawprint.webp',
  cat:'/cards/moonshadow_cat_spirit.jpg',
  pool:'/art/observations/rain-frog.webp',
  window:'/art/postcards/hollow-window-letter.webp',
};
const lineScene: Record<ReaderScene,string> = {
  'eave-ending':'天亮後的屋簷',
  garden:'雨後的瓶景',cat:'月影貓靈',pool:'泉眼旁的雨蛙',window:'亮起暖燈的屋簷',
};

export class CardStoryReader {
  private readonly dialog = document.createElement('dialog');
  private position=0;
  private branch?:StoryEnding;
  private done=false;
  private busy=false;
  private demo=false;
  private restoreFocus?: () => void;

  constructor(parent:HTMLElement, private readonly record:(ending:StoryEnding)=>Promise<CardStoryRecord|undefined>) {
    this.dialog.className='bg-story';
    this.dialog.setAttribute('aria-labelledby','bg-story-title');
    this.dialog.innerHTML=`
      <header class="bg-story-header">
        <div><span data-story-tag>卡片短篇 · 01</span><h2 id="bg-story-title">${STORY_TITLE}</h2></div>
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

  open(demo:boolean,restoreFocus:()=>void):void {
    if(this.dialog.open)return;
    this.restoreFocus=restoreFocus;
    this.demo=demo;
    this.reset();
    this.dialog.showModal();
    this.focusAction();
  }
  private reset():void {
    this.position=0; this.branch=undefined; this.done=false; this.render();
  }
  private focusAction():void {
    this.dialog.querySelector<HTMLButtonElement>('[data-story-action]')?.focus({preventScroll:true});
  }
  private async act(action:string):Promise<void>{
    if(action==='close'){this.dialog.close(); return;}
    if(action==='replay'){this.reset();this.focusAction();return;}
    if(isStoryEnding(action)){this.branch=action;this.position=0;}
    else if(action==='next')this.position++;
    else if(action==='finish'&&this.branch){
      const saveButton=this.dialog.querySelector<HTMLButtonElement>('[data-story-action="finish"]')!;
      saveButton.disabled=true;this.busy=true;
      try {
        if(!this.demo && !await this.record(this.branch))throw new Error('not saved');
        this.done=true;
      } catch {
        this.dialog.querySelector<HTMLElement>('[data-story-status]')!.textContent='這次沒有寫入卡背，可以再試一次。';
        saveButton.disabled=false;saveButton.focus();return;
      } finally {this.busy=false;}
    }
    this.render();this.focusAction();
  }
  private render():void {
    const lines=this.branch?STORY_ROUTES[this.branch]:STORY_OPENING;
    const line=lines[Math.min(this.position,lines.length-1)];
    const choosing=!this.branch&&this.position===lines.length;
    const ending=this.branch?STORY_ENDINGS[this.branch]:null;
    const stage=this.dialog.querySelector<HTMLElement>('[data-story-stage]')!;
    const scene=this.dialog.querySelector<HTMLImageElement>('[data-story-scene]')!;
    const view: ReaderScene = this.done ? (this.branch==='eave' ? 'eave-ending' : 'pool') : line[2];
    stage.dataset.scene=view;
    scene.onerror = view==='eave-ending' ? () => {
      scene.onerror=null;
      stage.dataset.scene='window';
      scene.alt=lineScene.window;
      scene.src=sceneArt.window;
    } : null;
    if(scene.getAttribute('src')!==sceneArt[view])scene.src=sceneArt[view];
    scene.alt=view==='eave-ending'?'月影貓靈和雨蛙在屋簷下一起等到天亮，窗邊仍留著一盞暖燈。':lineScene[view];
    this.dialog.querySelector<HTMLElement>('[data-story-location]')!.textContent=lineScene[view];
    this.dialog.querySelector<HTMLElement>('[data-story-tag]')!.textContent=this.demo?'卡片短篇 · 不寫入卡背':'卡片短篇 · 月影貓靈 × 雨蛙';
    this.dialog.querySelector<HTMLElement>('[data-story-speaker]')!.textContent=this.done?'尾聲 · '+ending?.label:choosing?'月影貓靈':line[0];
    this.dialog.querySelector<HTMLElement>('[data-story-line]')!.textContent=this.done?'「'+ending?.keepsake+'」':line[1];
    this.dialog.querySelector<HTMLElement>('[data-story-status]')!.textContent=this.done?(this.demo?'試讀不會改動卡冊或存檔。':'這段回憶已留在月影貓靈卡背。'):'';
    const actions=this.dialog.querySelector<HTMLElement>('[data-story-actions]')!;
    actions.replaceChildren();
    const button=(id:string,label:string)=>{const el=document.createElement('button');el.type='button';el.dataset.storyAction=id;el.textContent=label;actions.append(el);};
    if(this.done){button('close','回到卡冊');button('replay','重讀這一晚');}
    else if(choosing)for(const [key,item] of Object.entries(STORY_ENDINGS))button(key,item.choice);
    else if(this.branch&&this.position===lines.length-1)button('finish',this.demo?'讀完這一晚':'把這一晚留在卡背');
    else button('next','繼續');
    this.dialog.scrollTop=0;
  }
}

export function isCardStoryPreview():boolean {
  return ['localhost','127.0.0.1','moonshadow-card-story-bottle-grove.holin-kewei.workers.dev'].includes(location.hostname)
    && new URLSearchParams(location.search).get('story-preview')==='1';
}
