import {
  SOLAR_TERM_FRAMES, SEASONAL_FRAME_PRICE, SEASONAL_PACKET_PRICE, isSolarTermFrameId, getOwnedSolarTermPortrait,
  type SolarSeason, type SolarTermFrameId, type SeasonalAction, type SeasonalCollection
} from '@/engine/seasonalCollection';
import './seasonalCollectionPanel.css';

const seasons: Record<SolarSeason, { label: string; line: string }> = {
  spring: { label: '春', line: '#b6e2bc' },
  summer: { label: '夏', line: '#ffe1a2' },
  autumn: { label: '秋', line: '#f8ba90' },
  winter: { label: '冬', line: '#c7def9' }
};

// Draw simple naturalist emblems, unique to each solar term, instead of re-tinting one stamp.
const motifs: Record<SolarTermFrameId, string> = {
  lichun: 'M24 37Q25 27 24 21M24 29Q12 31 11 19Q21 17 24 29Q26 16 37 15Q37 27 24 29',
  yushui: 'M11 24H35Q41 24 39 18Q38 15 34 15Q32 9 26 10Q20 9 17 16Q9 15 8 21Q8 24 11 24M15 29l-4 7m13-7l-4 7m13-7l-4 7',
  jingzhe: 'M25 9l-11 16h10l-2 14 13-19H24l1-11M10 13L7 10m30 27l4 3',
  chunfen: 'M8 26h32M16 26a8 8 0 0 1 16 0m-8-17v5m-12 3l4 4m16 0l4-4M13 33h22m-17 5h12',
  qingming: 'M13 10Q25 15 38 34M19 15Q10 13 9 21Q16 22 19 15M24 20Q32 17 35 22Q31 26 24 20M28 25Q19 23 17 30Q24 33 28 25M34 31Q40 27 43 33Q40 37 34 31',
  guyu: 'M24 38V18m0 11q-11 0-13-12Q20 17 24 29q10 0 13-12Q28 17 24 29M13 9l-3 4m14-6l-2 5m15-3l-3 4',
  lixia: 'M8 17h21q6-1 4-6q-2-3-6-1M8 24h31q6 1 3 6M8 31h15q6 0 4 5q-2 3-6 1',
  xiaoman: 'M24 38V9Q17 12 22 17Q13 16 17 23L24 27Q31 25 32 21Q31 18 25 22Q31 14 24 9m0 22l-7-4m7 8l7-4',
  mangzhong: 'M16 38L31 13m-7 13q-9 0-8-9q7 0 8 9m0 0q5-8 12-4q-5 6-12 4m4-7l-3-12m7 12l10-9m-8 5l2-9',
  xiazhi: 'M25 14a10 10 0 1 1-1 0m0-8v5m0 26v5M6 24h5m26 0h5M11 11l4 4m18 18l4 4m0-26l-4 4M11 37l4-4',
  xiaoshu: 'M24 17q-4-9-7-2l2 6q-12 2-11 13q8 0 13-8m3-9q4-9 7-2l-2 6q12 2 11 13q-8 0-13-8m-3-9q8 10 0 18q-8-8 0-18',
  dashu: 'M24 30Q8 26 10 17q11 1 14 13Q18 17 24 10q6 7 0 20q3-12 14-13q2 9-14 13m-14 5q7-4 14 0q7 4 14 0',
  liqiu: 'M24 38V27M24 28Q10 26 9 15l9 4L24 9l6 10 9-4q-1 11-15 13m0-2l-7-5m7 5l7-5',
  chushu: 'M12 28h25q6-2 3-8q-1-3-7-3q-2-8-10-8q-7 1-8 7q-8-1-8 6q0 4 5 6m1 5h23m-18 5h13',
  bailu: 'M24 10Q14 21 14 27a10 10 0 0 0 20 0Q34 21 24 10m-5 18q1 4 5 4M8 36l5-2m27 2l-5-2',
  qiufen: 'M13 36Q25 25 35 12M19 30Q11 33 8 23Q16 21 19 30m9-9Q33 12 40 19q-3 8-12 2m-5 4q-8 1-9-7q7-2 9 7m4 0q10 0 10 5q-8 5-10-5',
  hanlu: 'M8 28q8-10 16-2q8-8 16 2M17 19q4-6 7-2q4-4 7 2m-8 16q2-4 5-1q2-3 5 1',
  shuangjiang: 'M24 9v30M11 16l26 16m0-16L11 32m9-21l4 5 4-5m-8 26l4-5 4 5m-15-20l1 6-6 1m25 8l-1-6 6-1m-25 8l1-6-6-1m25-8l-1 6 6 1',
  lidong: 'M24 38V10m0 4l-8 9h16l-8-9m-4 10l-8 8h24l-8-8m-9 7l-10 5h30l-10-5',
  xiaoxue: 'M11 10v11m-5-8l10 6m0-6L6 19m19 0v12m-6-9l12 6m0-6l-12 6m17 4v8m-4-6l8 4m0-4l-8 4',
  daxue: 'M24 8v32M9 16l30 16m0-16L9 32m10-22l5 6 5-6m-10 28l5-6 5 6M9 23l7-3-1-7m24 12l-7 3 1 7M9 25l7 3-1 7m24-12l-7-3 1-7',
  dongzhi: 'M24 8v5m-6 1h12m-12 21h12m-12-1Q8 26 15 18q2-4 9-4t9 4q7 8-3 16m-6 1v6m-4-7q-3-9 4-16q7 7 4 16',
  xiaohan: 'M12 38l20-19m-9 8l-7-6m13 2l7 4m-5-12q-7-3-3-7q4-4 7 2q5-4 7 1q1 4-5 5q0 6-5 5q-5-1-1-6',
  dahan: 'M14 13l10-4 10 4 5 11-5 11-10 4-10-4-5-11zM24 9l-2 10 5 6-3 14m-2-20l-8-6m13 12l12-1m-13 6l-12 5'
};
type Frame = (typeof SOLAR_TERM_FRAMES)[number];
const icon = (frame: Frame): string =>
  '<svg aria-hidden="true" viewBox="0 0 48 48"><path d="' + motifs[frame.id] + '"/></svg>';
const label = (price: number): string => price.toLocaleString('zh-TW') + ' BE';

export const SEASONAL_COLLECTION_MARKUP = [
  '<details class="bg-seasonal-panel" data-seasonal-panel>',
  '<summary>二十四節氣收藏 <span data-seasonal-count>0/24</span></summary>',
  '<p>開封套只會得到尚未持有的節氣卡冊框，每款機會相同。也能選定款式購買；收藏後即可欣賞完整立繪，外框可免費切換，不影響原卡冊與 BE 產量。</p>',
  '<p class="bg-seasonal-status" role="status" aria-live="polite"></p>',
  '<div data-seasonal-content></div>',
  '</details>',
  '<div class="bg-seasonal-album-frame" data-seasonal-frame hidden></div>'
].join('');

export class SeasonalCollectionPanel {
  private readonly panel: HTMLDetailsElement;
  private readonly count: HTMLElement;
  private readonly content: HTMLElement;
  private readonly galleryFrame: HTMLElement;
  private readonly status: HTMLElement;
  private selected: SolarTermFrameId = 'lichun';
  private signature = '';
  private initialized = false;
  private state?: SeasonalCollection;
  private balance = 0;
  private busy = false;

  constructor(
    root: HTMLElement,
    private readonly commit: (action: SeasonalAction) => Promise<{ frame?: SolarTermFrameId } | null | undefined>
  ) {
    this.panel = root.querySelector<HTMLDetailsElement>('[data-seasonal-panel]')!;
    this.count = this.panel.querySelector('[data-seasonal-count]')!;
    this.content = this.panel.querySelector('[data-seasonal-content]')!;
    this.galleryFrame = root.querySelector('[data-seasonal-frame]')!;
    this.status = this.panel.querySelector('[role="status"]')!;
    this.panel.addEventListener('toggle', () => this.render());
    this.content.addEventListener('error', (event) => {
      if (event.target instanceof HTMLImageElement && event.target.hasAttribute('data-seasonal-portrait')) {
        event.target.closest<HTMLElement>('.bg-seasonal-portrait')?.setAttribute('hidden', '');
      }
    }, true);
    this.content.addEventListener('click', (event) => {
      const btn = (event.target as Element).closest<HTMLButtonElement>('button[data-seasonal-action]');
      if (!btn || btn.disabled || this.busy) return;
      const verb = btn.dataset.seasonalAction;
      const id = btn.dataset.frameId;
      if (verb === 'preview' && isSolarTermFrameId(id)) {
        this.selected = id;
        this.render();
        this.content.querySelector<HTMLButtonElement>('button[data-frame-id="' + id + '"]')?.focus({ preventScroll: true });
      } else if (verb === 'open') {
        void this.perform({ type: 'open' });
      } else if (verb === 'clear') {
        void this.perform({ type: 'equip', id: null });
      } else if (isSolarTermFrameId(id)) {
        if (verb === 'buy') void this.perform({ type: 'buy', id });
        if (verb === 'equip') void this.perform({ type: 'equip', id });
      }
    });
  }

  update(state: SeasonalCollection | undefined, balance: number): void {
    if (!this.initialized) {
      this.selected = state?.equipped ?? state?.owned[0] ?? this.selected;
      this.initialized = true;
    }
    this.state = state;
    this.balance = balance;
    const count = (state?.owned.length ?? 0) + '/' + SOLAR_TERM_FRAMES.length;
    if (this.count.textContent !== count) this.count.textContent = count;
    const frame = SOLAR_TERM_FRAMES.find(({ id }) => id === state?.equipped);
    if (this.galleryFrame.dataset.frameId !== (frame?.id ?? '')) {
      this.galleryFrame.hidden = !frame;
      this.galleryFrame.dataset.frameId = frame?.id ?? '';
      this.galleryFrame.dataset.season = frame?.season ?? '';
      this.galleryFrame.innerHTML = frame
        ? icon(frame) + '<span>節氣卡冊框 · <strong>' + frame.name + '</strong></span>' : '';
      const section = this.galleryFrame.closest<HTMLElement>('[data-ref="cardsSection"]');
      if (section) {
        if (frame) section.style.setProperty('--seasonal-card-line', seasons[frame.season].line);
        else section.style.removeProperty('--seasonal-card-line');
      }
    }
    this.render();
  }

  private async perform(action: SeasonalAction): Promise<void> {
    const selected = SOLAR_TERM_FRAMES.find(({ id }) => action.type === 'buy' && id === action.id);
    if (action.type === 'open' && !window.confirm('花費 ' + label(SEASONAL_PACKET_PRICE) + ' 開啟封套？只會得到尚未持有的外框。')) return;
    if (action.type === 'buy' && !window.confirm('花費 ' + label(SEASONAL_FRAME_PRICE) + ' 選購「' + selected?.name + '」卡冊框？')) return;
    this.busy = true;
    this.render();
    try {
      const result = await this.commit(action);
      if (!result) {
        this.status.textContent = '這次沒有更新，也沒有扣除 BE。請確認狀態後再試。';
      } else if (result.frame) {
        this.selected = result.frame;
        const frame = SOLAR_TERM_FRAMES.find(({ id }) => id === this.selected)!;
        this.status.textContent = '已收錄「' + frame.name + '」。可立即套用到卡冊。';
      } else {
        this.status.textContent = action.type === 'equip' && action.id === null ? '已恢復原本卡冊框。' : '已換上新的節氣卡冊框。';
      }
    } catch {
      this.status.textContent = '保存失敗，請重試。';
    } finally {
      this.busy = false;
      this.render();
      this.content.querySelector<HTMLElement>('[data-seasonal-art]')?.focus({ preventScroll: true });
    }
  }

  private render(): void {
    if (!this.panel.open) return;
    const owned = new Set(this.state?.owned ?? []);
    const complete = owned.size === SOLAR_TERM_FRAMES.length;
    const canOpen = !this.busy && !complete && this.balance >= SEASONAL_PACKET_PRICE;
    const canBuy = !this.busy && this.balance >= SEASONAL_FRAME_PRICE;
    const key = [this.selected, this.state?.equipped, [...owned], this.busy, canOpen, canBuy].join(':');
    if (key === this.signature) return;
    this.signature = key;
    const frame = SOLAR_TERM_FRAMES.find(({ id }) => id === this.selected)!;
    const equipped = this.state?.equipped === frame.id;
    const hasFrame = owned.has(frame.id);
    const portrait = getOwnedSolarTermPortrait(frame.id, owned);
    const action = hasFrame
      ? '<button type="button" class="bg-album-tab" data-seasonal-action="equip" data-frame-id="' + frame.id + '"' + (this.busy || equipped ? ' disabled' : '') + '>' + (equipped ? '使用中' : '免費套用') + '</button>'
      : '<button type="button" class="bg-album-tab" data-seasonal-action="buy" data-frame-id="' + frame.id + '"' + (canBuy ? '' : ' disabled') + '>指定購買 · ' + label(SEASONAL_FRAME_PRICE) + '</button>';
    const grid = SOLAR_TERM_FRAMES.map((entry) => {
      const has = owned.has(entry.id);
      return '<button type="button" data-seasonal-action="preview" data-frame-id="' + entry.id + '" data-season="' + entry.season + '" aria-pressed="' + (this.selected === entry.id) + '" aria-label="' + entry.name + '，' + (has ? '已收藏' : '未收藏') + '">' +
        '<span aria-hidden="true">' + entry.sign + '</span><span>' + entry.name + (has ? ' ✓' : '') + '</span></button>';
    }).join('');
    this.content.innerHTML = '<div class="bg-seasonal-buttons">' +
      '<button type="button" class="bg-album-tab" data-seasonal-action="open"' + (canOpen ? '' : ' disabled') + '>' + (complete ? '已集齊 24 款，無法再開封套' : '開啟一封 · ' + label(SEASONAL_PACKET_PRICE)) + '</button>' +
      (this.state?.equipped ? '<button type="button" class="bg-album-tab" data-seasonal-action="clear"' + (this.busy ? ' disabled' : '') + '>恢復原框</button>' : '') + '</div>' +
      '<div class="bg-seasonal-art" data-seasonal-art data-season="' + frame.season + '" tabindex="-1"' +
      (portrait ? ' data-has-portrait' : '') + '>' +
      (portrait ? '<div class="bg-seasonal-portrait"><img data-seasonal-portrait src="' + portrait + '" alt="' + frame.name +
        '節氣立繪" width="600" height="840" decoding="async"></div>' : '') +
      '<div class="bg-seasonal-art-caption">' + icon(frame) +
      '<div><strong>' + frame.name + ' <small>· ' + seasons[frame.season].label + '</small></strong><p>' + frame.caption + '</p>' +
      (!hasFrame ? '<p class="bg-seasonal-locked-note">收藏此款後可欣賞完整立繪。</p>' : '') + '</div></div></div>' +
      '<div class="bg-seasonal-buttons">' + action + '</div>' +
      '<div class="bg-seasonal-grid" role="group" aria-label="預覽二十四節氣卡冊框">' + grid + '</div>';
  }
}
