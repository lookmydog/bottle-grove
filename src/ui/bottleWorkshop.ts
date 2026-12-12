import { BASES, FRAMES, ORNAMENTS, POSTCARD_COST, MAX_SCENE_CARDS, type BottleDecor, type DecorAction, type SceneCard } from '@/engine/bottleDecor';
import type { BottleId } from '@/engine/bottleSystem';
import { saveScenePhoto } from '@/render/sceneCamera';
import './bottleWorkshop.css';

type Tab = 'looks' | 'ornaments' | 'photos';
export type DecorTool = { type: 'place'; id: string } | { type: 'remove' } | null;
type Snapshot = { bottle: BottleId; balance: number; decor?: BottleDecor };
interface Options {
  edit: (action: DecorAction) => Promise<boolean | undefined>;
  setTool: (tool: DecorTool) => void;
  capture: (homecoming?: boolean) => SceneCard;
  toast: (message: string) => void;
}

export const bottleNames: Record<BottleId, string> = { original: '原始瓶', second: '第二瓶' };
const money = (n: number) => n.toLocaleString('zh-TW') + ' BE';
const date = (n: number) => new Date(n).toLocaleDateString('zh-TW');

function el<K extends keyof HTMLElementTagNameMap>(tag: K, label?: string, className?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (label) n.textContent = label;
  if (className) n.className = className;
  return n;
}

function button(label: string, run: () => void, disabled = false): HTMLButtonElement {
  const b = el('button', label);
  b.type = 'button';
  b.disabled = disabled;
  b.onclick = run;
  return b;
}

export class BottleWorkshop {
  private readonly dialog = el('dialog', undefined, 'bg-workshop');
  private readonly content = el('div');
  private readonly balance = el('span');
  private readonly message = el('p', undefined, 'bg-workshop-notice');
  private readonly toolRow = el('div', undefined, 'bg-workshop-tool');
  private readonly toolLabel = el('span');
  private readonly featured = el('button', undefined, 'bg-workshop-feature');
  private readonly featureImage = el('img');
  private readonly featureLabel = el('span');
  private readonly homecomingButton: HTMLButtonElement;
  private snap!: Snapshot;
  private tab: Tab = 'looks';
  private draft: SceneCard | null = null;
  private homecomingDraft: SceneCard | null = null;
  private busy = false;
  private notice = '';

  constructor(root: HTMLElement, private readonly options: Options) {
    const toolbar = el('div', undefined, 'bg-workshop-toolbar');
    toolbar.append(button('🪴 工坊', () => this.open('looks')), button('📷 拍照', () => this.capture()));
    this.featured.type = 'button';
    this.featureImage.alt = '';
    this.featured.append(this.featureImage, this.featureLabel);
    this.featured.onclick = () => this.open('photos');
    this.featured.hidden = true;
    this.toolRow.hidden = true;
    this.toolRow.append(this.toolLabel, button('完成', () => this.cancelTool()));
    this.homecomingButton = button('🌙 查看歸家留影', () => this.open('photos'));
    this.homecomingButton.hidden = true;
    this.homecomingButton.dataset.ref = 'homecomingPhoto';
    toolbar.append(this.featured, this.homecomingButton);
    root.querySelector('.bg-bottle-row')?.after(toolbar, this.toolRow);

    const header = el('header');
    const heading = el('div');
    const title = el('h2', '瓶架工坊');
    title.id = 'bg-workshop-title';
    this.dialog.setAttribute('aria-labelledby', title.id);
    this.message.setAttribute('role', 'status');
    heading.append(title, this.balance);
    header.append(heading, button('關閉', () => this.dialog.close()));
    this.dialog.append(header, this.message, this.content);
    root.append(this.dialog);
  }

  update(snap: Snapshot, render = true): void {
    this.snap = snap;
    this.homecomingButton.hidden = this.homecomingDraft?.bottle !== snap.bottle;
    this.balance.textContent = bottleNames[snap.bottle] + ' · ' + money(snap.balance);
    const id = snap.decor?.bottles[snap.bottle]?.featuredCardId;
    const featured = id ? snap.decor?.cards.find(card => card.id === id && card.bottle === snap.bottle) : undefined;
    this.featured.hidden = !featured;
    if (featured) {
      if (this.featureImage.getAttribute('src') !== featured.image) this.featureImage.src = featured.image;
      this.featureLabel.textContent = featured.bottleName + ' · ' + date(featured.takenAt);
    } else this.featureImage.removeAttribute('src');
    if (render && this.dialog.open && !this.busy) this.render();
  }

  resetBottle(clearHomecoming = false): void {
    if (clearHomecoming) this.homecomingDraft = null;
    this.draft = null;
    this.notice = '';
    this.cancelTool();
    if (this.dialog.open) this.dialog.close();
  }

  isOpen(): boolean { return this.dialog.open; }

  captureHomecoming(): void {
    this.homecomingDraft = this.options.capture(true);
    this.homecomingButton.hidden = false;
  }

  cancelTool(): void { this.setTool(null); }

  private setTool(tool: DecorTool): void {
    this.toolRow.hidden = !tool;
    if (tool?.type === 'place') {
      const item = ORNAMENTS.find(x => x.id === tool.id);
      if (item) this.toolLabel.textContent = '點空格放置' + item.label + ' · 每件 ' + money(item.cost);
    } else if (tool?.type === 'remove') this.toolLabel.textContent = '點選要收起的小物（不退 BE）';
    this.options.setTool(tool);
  }

  private open(tab: Tab): void {
    if (!this.snap) return;
    this.cancelTool();
    if (!this.dialog.open) this.dialog.showModal();
    this.tab = tab;
    this.notice = '';
    this.render();
  }

  private capture(): void {
    try {
      this.draft = this.options.capture();
      this.open('photos');
      this.notice = '拍照和下載免費，也能印成一張瓶景明信片。';
      this.render();
    } catch {
      this.options.toast('這次沒拍到畫面，請再試一次。');
    }
  }

  private async edit(action: DecorAction, message: string): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.notice = '';
    try {
      if (await this.options.edit(action)) {
        if (action.type === 'print') {
          if (this.draft?.id === action.card.id) this.draft = null;
          if (this.homecomingDraft?.id === action.card.id) {
            this.homecomingDraft = null;
            this.homecomingButton.hidden = true;
          }
        }
        this.notice = message;
      } else this.notice = '未完成，請確認 BE 或收藏空間後再試。';
    } catch {
      this.notice = '存檔沒有完成，未扣 BE，請再試一次。';
    } finally {
      this.busy = false;
      if (this.dialog.open) this.render();
    }
  }

  private render(): void {
    const { bottle, decor } = this.snap;
    const style = decor?.bottles[bottle];
    this.message.textContent = this.notice;
    this.message.hidden = !this.notice;
    const nav = el('nav', undefined, 'bg-workshop-tabs');
    const tabs: [Tab, string][] = [['looks', '底座與瓶框'], ['ornaments', '庭園小物'], ['photos', '瓶景留影']];
    for (const [key, label] of tabs) {
      const b = button(label, () => { this.tab = key; this.notice = ''; this.render(); });
      b.setAttribute('aria-pressed', String(this.tab === key));
      nav.append(b);
    }
    this.content.replaceChildren(nav);

    if (this.tab === 'looks') {
      this.content.append(el('p', '底座和瓶框不占格。買過後兩瓶都能使用，也能免費換回。'));
      for (const [slot, title, choices] of [['base', '底座', BASES], ['frame', '瓶框', FRAMES]] as const) {
        this.content.append(el('h3', title));
        const list = el('div', undefined, 'bg-workshop-items');
        for (const item of choices) {
          const selected = (style?.[slot] ?? 'none') === item.id;
          const owned = item.cost === 0 || Boolean(decor?.owned[slot].includes(item.id));
          const chip = el('div', undefined, 'bg-workshop-item');
          const swatch = el('span', undefined, 'bg-workshop-swatch');
          swatch.dataset.style = item.id;
          const b = button(selected ? '使用中' : owned ? '套用 · 免費' : '購買 · ' + money(item.cost),
            () => void this.edit({ type: 'style', slot, id: item.id }, '已換上' + item.label + '。'), selected);
          b.dataset.styleAction = slot + ':' + item.id;
          chip.append(swatch, el('strong', item.label), b);
          list.append(chip);
        }
        this.content.append(list);
      }
    } else if (this.tab === 'ornaments') {
      this.content.append(el('p', '每放一件才扣 BE。小物不擋散步、倒影或建造；上面有設施時會暫時被蓋住。'));
      const groups = [
        ['日常小物', ORNAMENTS.filter(item => !item.seasonal && !item.crafted)],
        ['季節造景（不限天氣）', ORNAMENTS.filter(item => item.seasonal)],
        ['工坊手作', ORNAMENTS.filter(item => item.crafted)]
      ] as const;
      for (const [title, pieces] of groups) {
        this.content.append(el('h3', title));
        const list = el('div', undefined, 'bg-workshop-items');
        for (const item of pieces) {
          const chip = el('div', undefined, 'bg-workshop-item');
          const b = button('放置 · ' + money(item.cost), () => {
            this.dialog.close();
            this.setTool({ type: 'place', id: item.id });
          });
          b.dataset.ornament = item.id;
          b.setAttribute('aria-label', '放置' + item.label + '，' + money(item.cost));
          chip.append(el('span', item.icon, 'bg-workshop-swatch'), el('strong', item.label), b);
          list.append(chip);
        }
        this.content.append(list);
      }
      this.content.append(button('收起小物（不退 BE）', () => {
        this.dialog.close();
        this.setTool({ type: 'remove' });
      }, !style?.ornaments.length));
    } else {
      this.content.append(el('p', '照片免費下載；印成明信片才扣 BE。兩瓶共用 ' +
        (decor?.cards.length ?? 0) + '/' + MAX_SCENE_CARDS + ' 張收藏空間。'));
      const homecoming = this.homecomingDraft?.bottle === bottle ? this.homecomingDraft : null;
      const drafts = [homecoming, this.draft].filter((card): card is SceneCard => Boolean(card));
      for (const card of drafts) {
        const preview = this.card(card, card === homecoming ? '月影貓的歸家路 · 樹洞亮了' : '這次拍的照片');
        preview.append(button('免費下載照片', () => saveScenePhoto(card.image, 'bottle-grove-' + card.takenAt + '.jpg')),
          button('印成明信片 · ' + money(POSTCARD_COST),
            () => void this.edit({ type: 'print', card }, '明信片已收藏，可以把它掛到瓶架。'),
            (decor?.cards.length ?? 0) >= MAX_SCENE_CARDS));
        this.content.append(preview);
      }
      if (!drafts.length) this.content.append(el('p', '關閉工坊，看到喜歡的畫面時點「拍照」。'));
      this.content.append(el('h3', bottleNames[bottle] + '的明信片'));
      const mine = decor?.cards.filter(card => card.bottle === bottle) ?? [];
      if (!mine.length) this.content.append(el('p', '這瓶還沒有收藏。'));
      for (const card of [...mine].reverse()) {
        const featured = style?.featuredCardId === card.id;
        const preview = this.card(card, featured ? '正在瓶架展示' : '收藏明信片');
        preview.append(button(featured ? '從瓶架取下' : '掛到瓶架', () =>
          void this.edit({ type: 'feature', id: featured ? null : card.id }, featured ? '已取下。' : '已掛到瓶架。')),
        button('刪除', () => {
          if (window.confirm('刪除這張明信片？不退回 BE。')) void this.edit({ type: 'discard', id: card.id }, '已刪除明信片。');
        }));
        this.content.append(preview);
      }
    }
  }

  private card(card: SceneCard, label: string): HTMLElement {
    const figure = el('figure', undefined, 'bg-workshop-card');
    const image = el('img');
    image.src = card.image;
    image.alt = card.bottleName + '的瓶景';
    figure.append(image, el('figcaption', [label, card.bottleName, date(card.takenAt)].join(' · ')));
    return figure;
  }
}
