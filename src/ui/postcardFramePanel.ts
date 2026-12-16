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
  private save?: SaveWithPostcards;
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
    const title = make('h2','瓶邊相框');
    title.id = 'bg-postcard-frame-title';
    header.append(title, this.close);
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
    return JSON.stringify([bottle, save.postcardDisplay?.frames[bottle], save.unlockedPostcardIds, getPostcardDuplicates(save)]);
  }

  open(save: SaveWithPostcards, id?: string): void {
    if (this.busy) return;
    this.tap();
    this.save = save;
    const frame = save.postcardDisplay?.frames[activeBottleId(save)];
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
    this.body.querySelectorAll('button,select').forEach(el=>(el as HTMLButtonElement | HTMLSelectElement).disabled = true);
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
    const owned = POSTCARD_CATALOG.filter(entry => save.unlockedPostcardIds?.includes(entry.id));
    const title = make('p', (bottle === 'second' ? '第二瓶' : '原始瓶') + ' · ' + (frame ? '已有木框' : '尚未製作'));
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
    const content: HTMLElement[] = [title,intro,picker,preview];

    if (!frame) {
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
      const apply = button('扣除所選 3 張並製作',()=>{void this.commit({type:'craft',bottle,materials:chosen,displayed:this.selected});},true);
      apply.disabled = total !== POSTCARD_FRAME_COST;
      apply.dataset.applyPostcardFrame = 'craft';
      content.push(apply);
    } else {
      const apply = button(this.selected ? '確認掛到瓶邊' : '收起明信片',()=>{void this.commit({type:'display',bottle,id:this.selected});},true);
      apply.disabled = frame.displayed === this.selected;
      apply.dataset.applyPostcardFrame = 'display';
      const current = POSTCARD_CATALOG.find(card=>card.id===frame.displayed);
      content.push(make('p',current ? '目前展示：'+current.title : '目前沒有展示明信片'),apply);
    }
    const status = make('p',message ?? '');
    status.setAttribute('role','status');
    content.push(status);
    this.body.replaceChildren(...content);
    if (focusKey === 'picker') select.focus({preventScroll:true});
    else if (focusKey) {
      const next = Array.from(this.body.querySelectorAll<HTMLButtonElement>('[data-material]')).find(btn=>btn.dataset.material===focusKey);
      if (next?.disabled) {
        const other = next.parentElement?.querySelector<HTMLButtonElement>('button:not(:disabled)');
        (other ?? this.body.querySelector<HTMLButtonElement>('[data-apply-postcard-frame]') ?? this.close).focus({preventScroll:true});
      } else next?.focus({preventScroll:true});
    }
  }
}
