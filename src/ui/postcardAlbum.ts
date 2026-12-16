import { POSTCARD_CATALOG, claimableFieldPostcardIds, type PostcardDefinition, type SaveWithPostcards } from '@/engine/postcardSystem';
import { postcardIllustration } from '@/ui/postcardArt';

type Filter = 'all' | 'collected' | 'pending' | 'unseen' | 'favorites';
const FILTERS: Record<Filter, string> = {
  all: '全部', collected: '已收藏', pending: '待領取', unseen: '未發現', favorites: '最愛'
};
const EMPTY: Record<Filter, string> = {
  all: '還沒有明信片。', collected: '還沒有已收藏的明信片。', pending: '目前沒有可領取的明信片。',
  unseen: '沒有未發現的明信片了。', favorites: '還沒有最愛。翻開收藏的明信片，就能加到最愛。'
};

interface AlbumActions {
  claim: (id: string) => Promise<void>;
  favorite: (id: string) => Promise<void>;
  frame: (id: string) => void;
  tap?: () => void;
  reportError: () => void;
  ambienceName: (mode: PostcardDefinition['ambienceHint']) => string;
}

export class PostcardAlbum {
  private filter: Filter = 'all';
  private detail?: PostcardDefinition;
  private detailScroll = 0;
  private save?: SaveWithPostcards;
  private owned = new Set<string>();
  private ready = new Set<string>();
  private favorites = new Set<string>();
  private busy = false;
  private signature = '';

  constructor(
    private readonly root: HTMLElement, private readonly reader: HTMLDialogElement,
    private readonly back: HTMLButtonElement, private readonly actions: AlbumActions
  ) {
    root.addEventListener('click', e => this.onClick(e));
    root.addEventListener('error', e => {
      if (e.target instanceof HTMLImageElement && e.target.dataset.fallback) {
        const fallback = e.target.dataset.fallback;
        delete e.target.dataset.fallback;
        e.target.src = fallback;
      }
    }, true);
  }

  update(save: SaveWithPostcards): void {
    this.save = save;
    this.owned = new Set(save.unlockedPostcardIds ?? []);
    this.ready = new Set(claimableFieldPostcardIds(save));
    this.favorites = new Set(save.postcardDisplay?.favorites ?? []);
    this.render();
  }

  leave(): void {
    if (!this.detail) return;
    this.detail = undefined;
    this.detailScroll = 0;
    this.back.textContent = '返回';
  }

  closeDetail(): boolean {
    if (!this.detail) return false;
    const { id } = this.detail;
    const oldScroll = this.detailScroll;
    this.leave();
    this.render();
    this.reader.scrollTop = oldScroll;
    (this.root.querySelector<HTMLElement>(`[data-open-postcard="${id}"]`) ??
      this.root.querySelector<HTMLElement>('[data-postcard-filter][aria-pressed="true"]'))?.focus({ preventScroll: true });
    return true;
  }

  private matches(pc: PostcardDefinition, filter: Filter): boolean {
    switch (filter) {
      case 'collected': return this.owned.has(pc.id);
      case 'pending': return this.ready.has(pc.id);
      case 'unseen': return !this.owned.has(pc.id) && !this.ready.has(pc.id);
      case 'favorites': return this.owned.has(pc.id) && this.favorites.has(pc.id);
      default: return true;
    }
  }

  private quantity(pc: PostcardDefinition): string {
    const quantity = this.save?.postcardCounts?.[pc.id] ?? 1;
    return !pc.field && this.owned.has(pc.id) && quantity > 1
      ? `<span class="bg-postcard-count">×${quantity}</span>` : '';
  }

  private hint(pc: PostcardDefinition): string {
    return pc.field?.hint ?? `於「${this.actions.ambienceName(pc.ambienceHint)}」或訪客奇遇中尋獲。`;
  }

  private image(pc: PostcardDefinition, detail: boolean): string {
    const art = postcardIllustration(pc.id);
    if (!art || !this.owned.has(pc.id)) return '';
    const stem = import.meta.env.BASE_URL + 'art/postcards/' + art.slug;
    return `<img src="${stem}.webp" data-fallback="${stem}.svg" width="720" height="${art.height ?? 420}" loading="${detail ? 'eager' : 'lazy'}" decoding="async" alt="${detail ? art.alt : ''}">`;
  }

  private render(): void {
    if (!this.save) return;
    const key = JSON.stringify([this.filter, this.detail?.id, this.busy, [...this.owned],
      [...this.ready], [...this.favorites], this.save.postcardCounts]);
    if (key === this.signature) return;
    this.signature = key;
    this.back.textContent = this.detail ? '回相簿' : '返回';
    if (this.detail) {
      const pc = this.detail;
      const owned = this.owned.has(pc.id);
      const available = this.ready.has(pc.id);
      const favorite = this.favorites.has(pc.id);
      const active = document.activeElement as HTMLElement | null;
      const action = this.root.contains(active) ? active?.dataset.postcardAction : undefined;
      const img = this.image(pc, true);
      this.root.innerHTML = `
        <article class="bg-postcard-detail">
          <p class="bg-postcard-detail-code">${pc.code} · ${owned ? '已收藏' : available ? '待領取' : '未發現'}</p>
          <h3 tabindex="-1" data-postcard-title>${owned ? pc.title : '尚未拆開的明信片'}</h3>
          ${img ? `<figure>${img}</figure>` : '<div class="bg-postcard-detail-seal" aria-hidden="true">✉</div>'}
          <p>${owned ? pc.caption : available ? '已有觀察紀錄，可以收下這張明信片。' : `線索：${this.hint(pc)}`}</p>
          <p class="bg-postcard-benefit">${pc.field ? '觀察紀念 · 不影響產量' : `永久加成：+${pc.bonusBePerMin.toFixed(2)} BE／分`} ${this.quantity(pc)}</p>
          <div class="bg-postcard-detail-actions">
            ${available ? `<button type="button" class="bg-btn-primary" data-claim-field-postcard="${pc.id}" data-postcard-action="claim" ${this.busy ? 'disabled' : ''}>收下明信片</button>` : ''}
            ${owned ? `<button type="button" class="bg-album-tab" aria-pressed="${favorite}" data-postcard-action="favorite" ${this.busy ? 'disabled' : ''}>${favorite ? '★ 已加到最愛' : '☆ 加到最愛'}</button>
              <button type="button" class="bg-btn-primary" data-postcard-action="frame" ${this.busy ? 'disabled' : ''}>掛到瓶邊</button>` : ''}
          </div>
        </article>`;
      if (action) (this.root.querySelector<HTMLElement>(`[data-postcard-action="${action}"]:not(:disabled)`) ??
        this.root.querySelector<HTMLElement>('[data-postcard-title]'))?.focus({ preventScroll: true });
      return;
    }

    const ownedCount = POSTCARD_CATALOG.filter(pc => this.owned.has(pc.id)).length;
    const filtered = POSTCARD_CATALOG.filter(pc => this.matches(pc, this.filter));
    const list = filtered.map(pc => {
      const owned = this.owned.has(pc.id);
      const ready = this.ready.has(pc.id);
      const image = this.image(pc, false);
      const stamp = postcardIllustration(pc.id)?.stamp ?? '✉';
      const favorite = owned && this.favorites.has(pc.id);
      const shortHint = pc.field ? pc.field.hint.split('｜').at(-1)?.split(/[，。]/)[0] ?? '觀察線索' : this.actions.ambienceName(pc.ambienceHint);
      return `<button type="button" class="bg-postcard-tile" data-postcard-id="${pc.id}" data-open-postcard="${pc.id}" data-postcard-state="${owned ? 'owned' : ready ? 'pending' : 'unseen'}">
        <span class="bg-postcard-thumb">${image || `<span class="bg-postcard-stamp" aria-hidden="true">${stamp}</span>`}</span>
        <span class="bg-postcard-tile-copy">
          <span class="bg-postcard-tile-code">${pc.code}${favorite ? '<span aria-label="最愛" class="bg-postcard-favorite">★</span>' : ''}</span>
          <strong>${owned ? pc.title : ready ? '待領取' : '未發現'}</strong>
          <span class="bg-postcard-tile-note">${owned ? '已收藏' : ready ? '已有觀察紀錄' : shortHint}</span>
          ${this.quantity(pc)}
        </span>
      </button>`;
    }).join('');
    const activeFilter = this.root.contains(document.activeElement)
      ? (document.activeElement as HTMLElement | null)?.dataset.postcardFilter : undefined;
    this.root.innerHTML = `
      <div class="bg-postcard-album-intro">
        <h3>奇遇明信片</h3>
        <p>已收藏 <strong>${ownedCount} / ${POSTCARD_CATALOG.length}</strong>
          ${this.ready.size ? `<span> · ${this.ready.size} 張待領取</span>` : ''}</p>
        <p>PC-01～09 可從氣泡與離線結算重複獲得；PC-10 起是一次性的觀察紀念。</p>
      </div>
      <div class="bg-postcard-filters" role="group" aria-label="篩選明信片">
        ${(Object.keys(FILTERS) as Filter[]).map(f => `<button type="button" class="bg-album-tab" data-postcard-filter="${f}" aria-pressed="${this.filter === f}">${FILTERS[f]}</button>`).join('')}
      </div>
      ${list ? `<div class="bg-postcard-grid">${list}</div>` : `<p class="bg-postcard-empty">${EMPTY[this.filter]}</p>`}`;
    if (activeFilter) this.root.querySelector<HTMLElement>(`[data-postcard-filter="${activeFilter}"]`)?.focus({ preventScroll: true });
  }

  private onClick(e: MouseEvent): void {
    if (!(e.target instanceof Element)) return;
    const button = e.target.closest<HTMLButtonElement>('button');
    if (!button || button.disabled || !this.root.contains(button)) return;
    const { postcardFilter, openPostcard, postcardAction } = button.dataset;
    if (postcardFilter && Object.hasOwn(FILTERS, postcardFilter)) {
      this.actions.tap?.();
      this.filter = postcardFilter as Filter;
      this.render();
      return;
    }
    if (openPostcard) {
      const pc = POSTCARD_CATALOG.find(entry => entry.id === openPostcard);
      if (!pc) return;
      this.actions.tap?.();
      this.detail = pc;
      this.detailScroll = this.reader.scrollTop;
      this.render();
      this.reader.scrollTop = 0;
      this.root.querySelector<HTMLElement>('[data-postcard-title]')?.focus({ preventScroll: true });
      return;
    }
    const pc = this.detail;
    if (!pc || this.busy || !postcardAction) return;
    if (postcardAction === 'frame' && this.owned.has(pc.id)) {
      this.actions.tap?.();
      this.actions.frame(pc.id);
    } else if (postcardAction === 'claim' && this.ready.has(pc.id)) {
      void this.run(button, () => this.actions.claim(pc.id));
    } else if (postcardAction === 'favorite' && this.owned.has(pc.id)) {
      void this.run(button, () => this.actions.favorite(pc.id));
    }
  }

  private async run(button: HTMLButtonElement, action: () => Promise<void>): Promise<void> {
    this.actions.tap?.();
    this.busy = true;
    button.disabled = true;
    const targetAction = button.dataset.postcardAction;
    const detail = this.detail;
    try {
      await action();
    } catch {
      this.actions.reportError();
    } finally {
      this.busy = false;
      if (this.root.hidden || !this.reader.open || detail !== this.detail) {
        this.signature = '';
      } else {
        this.render();
        (this.root.querySelector<HTMLElement>(`[data-postcard-action="${targetAction}"]`) ??
          this.root.querySelector<HTMLElement>('[data-postcard-title]'))?.focus({ preventScroll: true });
      }
      if (button.isConnected) button.disabled = false;
    }
  }
}
