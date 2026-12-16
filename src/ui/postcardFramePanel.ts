import { POSTCARD_CATALOG, type SaveWithPostcards } from '@/engine/postcardSystem';
import { getPostcardDuplicates, POSTCARD_FRAME_COST, suggestPostcardMaterials, type PostcardDisplayAction } from '@/engine/postcardDisplay';
import { activeBottleId } from '@/engine/bottleSystem';
import { postcardIllustration } from './postcardArt';
import './postcardFramePanel.css';

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, label?: string) => {
  const el = document.createElement(tag);
  if (label) el.textContent = label;
  return el;
};
const button = (label: string, action: () => void, primary = false) => {
  const el = make('button', label);
  el.type = 'button';
  el.className = primary ? 'bg-btn-primary' : 'bg-album-tab';
  el.onclick = action;
  return el;
};

export function postcardIllustrationUrl(id: string): string | undefined {
  const art = postcardIllustration(id);
  return art && import.meta.env.BASE_URL + 'art/postcards/' + art.slug + '.webp';
}

export class PostcardFramePanel {
  private readonly dialog = make('dialog');
  private readonly body = make('div');
  private readonly close = button('返回', () => this.dialog.close());
  private readonly heading = make('h2','瓶邊相框');
  private save?: SaveWithPostcards;
  private mode: 'frame' | 'exhibit' | 'read' = 'frame';
  private exhibitTitle = '';
  private cards: string[] = [];
  private page = 0;
  private selected?: string;
  private materials = new Map<string,number>();
  private signature = '';
  private busy = false;

  constructor(root: HTMLElement, private readonly apply: (action: PostcardDisplayAction) => Promise<boolean | undefined>,
              private readonly tap: () => void) {
    this.dialog.className = 'bg-observation-reader bg-postcard-frame-reader';
    this.dialog.dataset.postcardFramePanel = '';
    this.dialog.setAttribute('aria-labelledby','bg-postcard-frame-title');
    this.close.classList.add('bg-observation-reader-close');
    const header = make('header');
    header.className = 'bg-observation-reader-header';
    this.heading.id = 'bg-postcard-frame-title';
    header.append(this.heading, this.close);
    this.body.className = 'bg-postcard-frame-content';
    this.dialog.append(header,this.body);
    this.dialog.addEventListener('cancel', ev => {if (this.busy) ev.preventDefault();});
    root.append(this.dialog);
  }

  get openNow(): boolean { return this.dialog.open; }

  update(save: SaveWithPostcards): void {
    this.save = save;
    if (!this.dialog.open || this.busy) return;
    const signature = this.viewSignature(save);
    if (signature !== this.signature) this.render();
  }

  private viewSignature(save: SaveWithPostcards): string {
    const bottle = activeBottleId(save);
    return JSON.stringify([bottle, save.postcardDisplay?.frames[bottle], save.postcardDisplay?.exhibits?.[bottle], save.unlockedPostcardIds, getPostcardDuplicates(save)]);
  }

  open(save: SaveWithPostcards, id?: string, mode: PostcardFramePanel['mode'] = 'frame'): void {
    if (this.busy) return;
    this.tap();
    this.save = save;
    this.mode = mode;
    this.page = 0;
    const frame = save.postcardDisplay?.frames[activeBottleId(save)];
    const exhibit = save.postcardDisplay?.exhibits?.[activeBottleId(save)];
    this.exhibitTitle = exhibit?.title ?? '';
    this.cards = exhibit ? [...exhibit.cards] : ['', '', ''];
    this.selected = id ?? frame?.displayed ?? POSTCARD_CATALOG.find(x=>save.unlockedPostcardIds?.includes(x.id))?.id;
    this.materials = new Map(suggestPostcardMaterials(save).map(({id,count}) => [id,count]));
    this.render();
    if (!this.dialog.open) this.dialog.showModal();
    this.dialog.scrollTop = 0;
    this.close.focus({preventScroll:true});
  }

  private async commit(action: PostcardDisplayAction): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.tap();
    this.close.disabled = true;
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    this.body.querySelectorAll('button,select,input').forEach(el=>(el as HTMLButtonElement | HTMLSelectElement | HTMLInputElement).disabled = true);
    let ok = false;
    try { ok = Boolean(await this.apply(action)); } catch { /* Shown below without discarding preview. */ }
    finally {
      this.busy = false;
      this.close.disabled = false;
    }
    this.render(ok ? '已存好。' : '未能存好，沒有扣除副本。請檢查後再試一次。');
    if (ok) this.close.focus({preventScroll:true});
    else if (active) this.body.querySelector<HTMLButtonElement>('[data-apply-postcard-frame]')?.focus({preventScroll:true});
  }

  private render(message?: string, focusKey?: string): void {
    const save = this.save;
    if (!save) return;
    this.signature = this.viewSignature(save);
    const bottle = activeBottleId(save);
    const frame = save.postcardDisplay?.frames[bottle];
    const exhibit = save.postcardDisplay?.exhibits?.[bottle];
    const owned = POSTCARD_CATALOG.filter(entry => save.unlockedPostcardIds?.includes(entry.id));
    this.heading.textContent = this.mode === 'frame' ? '瓶邊相框' : '瓶邊明信片展';
    if (this.mode === 'read') {
      if (exhibit) this.showPage(exhibit.title,exhibit.cards);
      return;
    }
    const isExhibit = this.mode === 'exhibit';
    const ownedDisplay = isExhibit ? exhibit : frame;
    const title = make('p', (bottle === 'second' ? '第二瓶' : '原始瓶') + ' · ' +
      (ownedDisplay ? (isExhibit ? '展架已製作' : '已有木框') : '尚未製作'));
    title.className = 'bg-postcard-frame-kicker';
    const intro = make('p', '木框掛在瓶身邊緣，不占格子。已收藏的明信片都可展示，換圖免費。');
    const picker = make('label','先挑一張要展示的明信片');
    const select = make('select');
    select.dataset.postcardFramePicker = '';
    const blank = make('option','先留空');
    blank.value = '';
    select.append(blank);
    for (const card of owned) {
      const opt = make('option',card.code+' '+card.title);
      opt.value = card.id;
      select.append(opt);
    }
    select.value = this.selected ?? '';
    select.onchange = () => {this.selected = select.value || undefined; this.render(undefined,'picker');};
    picker.append(select);
    const preview = make('figure');
    preview.className = 'bg-postcard-frame-preview';
    const url = this.selected && owned.some(card=>card.id===this.selected) && postcardIllustrationUrl(this.selected);
    if (url && this.selected) {
      const img = make('img');
      img.alt = postcardIllustration(this.selected)?.alt ?? '明信片插畫';
      img.src = url;
      preview.append(img);
    } else preview.append(make('p','相框預覽'));
    const content: HTMLElement[] = [title];
    if (isExhibit) {
      content.push(...this.exhibitEditor(owned));
      if (exhibit?.active) content.push(button('觀看目前展覽', () => {
        this.mode = 'read';
        this.page = 0;
        this.render();
        this.dialog.scrollTop = 0;
        this.close.focus({preventScroll:true});
      }));
    } else content.push(intro,picker,preview);
    const validCards = this.cards.every(id => owned.some(card=>card.id===id)) && new Set(this.cards).size===3;

    if (!ownedDisplay) {
      const duplicates = getPostcardDuplicates(save);
      const available = duplicates.reduce((total,row)=>total+row.count,0);
      const chosen = duplicates.flatMap(({id,count})=>{
        const take = Math.min(count,this.materials.get(id) ?? 0);
        return take > 0 ? [{id,count:take}] : [];
      });
      const total = chosen.reduce((n,x)=>n+x.count,0);
      const h3 = make('h3','製作材料：'+total+'／'+POSTCARD_FRAME_COST+' 張');
      content.push(h3,make('p','只扣 PC-01～09 的重複張，每款第一張保留。PC-10～24 不會消耗。'));
      if (available < POSTCARD_FRAME_COST) content.push(make('p','目前有 '+available+' 張可用副本，還差 '+(POSTCARD_FRAME_COST-available)+' 張。'));
      for (const {id,count} of duplicates) {
        const selected = Math.min(count,this.materials.get(id) ?? 0);
        const line = make('div');
        line.className = 'bg-postcard-frame-material';
        const card = POSTCARD_CATALOG.find(pc=>pc.id===id)!;
        line.append(make('span',card.code+' '+card.title+'（可用 '+count+'）'));
        const controls = make('span');
        const minus = button('−',()=>{this.materials.set(id,selected-1);this.render(undefined,'minus:'+id);});
        const plus = button('+',()=>{this.materials.set(id,selected+1);this.render(undefined,'plus:'+id);});
        minus.disabled = !selected;
        plus.disabled = total>=POSTCARD_FRAME_COST || selected>=count;
        minus.dataset.material = 'minus:'+id;
        plus.dataset.material = 'plus:'+id;
        minus.setAttribute('aria-label','少用一張'+card.title);
        plus.setAttribute('aria-label','多用一張'+card.title);
        controls.append(minus,make('strong',String(selected)),plus);
        line.append(controls); content.push(line);
      }
      const apply = button(isExhibit ? '扣除 3 張副本並開展' : '扣除所選 3 張並製作',()=>{
        void this.commit(isExhibit
          ? {type:'craft-exhibit',bottle,materials:chosen,title:this.exhibitTitle,cards:[...this.cards]}
          : {type:'craft',bottle,materials:chosen,displayed:this.selected});
      },true);
      apply.disabled = total !== POSTCARD_FRAME_COST || (isExhibit && !validCards);
      apply.dataset.applyPostcardFrame = isExhibit ? 'craft-exhibit' : 'craft';
      content.push(apply);
    } else if (isExhibit && exhibit) {
      const apply = button(exhibit.active ? '儲存本次布展（免費）' : '開展（免費）',()=>{
        void this.commit({type:'edit-exhibit',bottle,title:this.exhibitTitle,cards:[...this.cards]});
      },true);
      apply.disabled = !validCards;
      apply.dataset.applyPostcardFrame = 'edit-exhibit';
      content.push(apply);
      if (exhibit.active) content.push(button('收起展覽，保留布展',()=>{void this.commit({type:'hide-exhibit',bottle});}));
    } else if (frame) {
      const apply = button(exhibit?.active ? '切回木框（免費）' : this.selected ? '確認掛到瓶邊' : '收起明信片',()=>{void this.commit({type:'display',bottle,id:this.selected});},true);
      apply.disabled = frame.displayed === this.selected && !exhibit?.active;
      apply.dataset.applyPostcardFrame = 'display';
      const current = POSTCARD_CATALOG.find(card=>card.id===frame.displayed);
      content.push(make('p',current ? '目前展示：'+current.title : '空框已從瓶景收起，選一張明信片就能免費重新掛上。'),apply);
    }
    const status = make('p',message ?? '');
    status.setAttribute('role','status');
    content.push(status);
    this.body.replaceChildren(...content);
    if (focusKey === 'picker') select.focus({preventScroll:true});
    else if (focusKey?.startsWith('exhibit-')) this.body.querySelector<HTMLSelectElement>(`[data-exhibit-slot="${focusKey.slice(8)}"]`)?.focus({preventScroll:true});
    else if (focusKey) {
      const next = Array.from(this.body.querySelectorAll<HTMLButtonElement>('[data-material]')).find(btn=>btn.dataset.material===focusKey);
      if (next?.disabled) {
        const other = next.parentElement?.querySelector<HTMLButtonElement>('button:not(:disabled)');
        (other ?? this.body.querySelector<HTMLButtonElement>('[data-apply-postcard-frame]') ?? this.close).focus({preventScroll:true});
      } else next?.focus({preventScroll:true});
    }
  }
  private image(id: string): HTMLImageElement | undefined {
    const url = postcardIllustrationUrl(id);
    if (!url) return;
    const img = make('img');
    img.src = url;
    img.alt = postcardIllustration(id)?.alt ?? '明信片插畫';
    return img;
  }

  private exhibitEditor(owned: typeof POSTCARD_CATALOG): HTMLElement[] {
    const intro = make('p','選三張不同的已收藏明信片，第一張是瓶邊封面。同一瓶一次展示展覽或木框；換展免費。');
    const titleLabel = make('label','展覽名稱（可留空）');
    const input = make('input');
    input.type = 'text';
    input.maxLength = 36;
    input.placeholder = '例如：雨前、雨中、雨停';
    input.value = this.exhibitTitle;
    input.dataset.exhibitTitle = '';
    input.oninput = () => {this.exhibitTitle = input.value;};
    titleLabel.append(input);
    const gallery = make('div');
    gallery.className = 'bg-postcard-exhibit-preview';
    const labels = ['第 1 張・封面','第 2 張','第 3 張'];
    const pickers = labels.map((label,index)=>{
      const picker = make('label',label);
      const select = make('select');
      select.dataset.exhibitSlot = String(index);
      const empty = make('option','選一張明信片');
      empty.value = '';
      select.append(empty);
      for (const card of owned) {
        const opt = make('option',card.code+' '+card.title);
        opt.value = card.id;
        opt.disabled = this.cards.some((id,pos)=>id === card.id && pos !== index);
        select.append(opt);
      }
      select.value = this.cards[index] ?? '';
      select.onchange = () => {
        this.cards[index] = select.value;
        this.render(undefined,'exhibit-'+index);
      };
      picker.append(select);
      const frame = make('figure');
      const img = this.image(this.cards[index]);
      frame.append(img ?? make('p',String(index+1)));
      gallery.append(frame);
      return picker;
    });
    return [intro,titleLabel,...pickers,gallery,...(owned.length < 3 ? [make('p','先收藏至少三張不同的明信片，才能布展。')] : [])];
  }

  private showPage(title: string, cards: readonly string[]): void {
    const entry = POSTCARD_CATALOG.find(pc=>pc.id === cards[this.page]);
    if (!entry) return;
    const count = make('p',`第 ${this.page+1}／${cards.length} 張`);
    count.className = 'bg-postcard-frame-kicker';
    count.setAttribute('aria-live','polite');
    const art = make('figure');
    art.className = 'bg-postcard-exhibit-page';
    const image = this.image(entry.id);
    if (image) art.append(image);
    const controls = make('div');
    controls.className = 'bg-postcard-exhibit-nav';
    const turn = (offset: number) => {
      this.tap();
      this.page += offset;
      this.showPage(title,cards);
      this.dialog.scrollTop = 0;
      (this.body.querySelector<HTMLButtonElement>('[data-exhibit-step="'+offset+'"]:not(:disabled)') ??
        this.body.querySelector<HTMLButtonElement>('[data-exhibit-step]:not(:disabled)'))?.focus({preventScroll:true});
    };
    const prev = button('上一張',()=>turn(-1));
    const next = button('下一張',()=>turn(1));
    prev.dataset.exhibitStep = '-1';
    next.dataset.exhibitStep = '1';
    prev.disabled = this.page === 0;
    next.disabled = this.page === cards.length-1;
    controls.append(prev,next);
    this.heading.textContent = title;
    this.body.replaceChildren(count,make('h3',entry.code+' '+entry.title),art,make('p',entry.caption),controls);
  }

}
