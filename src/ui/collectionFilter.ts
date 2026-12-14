type FilterValue = 'all' | 'missing' | 'owned';

export const COLLECTION_FILTER_MARKUP = `
  <div class="bg-collection-filter">
    <div role="group" aria-label="篩選收藏">
      <button type="button" data-filter="all" aria-pressed="true">全部</button>
      <button type="button" data-filter="missing" aria-pressed="false">待探索</button>
      <button type="button" data-filter="owned" aria-pressed="false">已收藏</button>
    </div>
    <p data-filter-empty hidden>這一類目前沒有項目。</p>
  </div>
`;

export class CollectionFilter {
  private value: FilterValue = 'all';

  constructor(
    private readonly container: HTMLElement,
    private readonly selector: string,
    private readonly isOwned: (entry: HTMLElement) => boolean,
  ) {
    container.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const option = event.target.closest<HTMLButtonElement>('.bg-collection-filter button[data-filter]');
      const value = option?.dataset.filter;
      if (value !== 'all' && value !== 'missing' && value !== 'owned') return;
      this.value = value;
      this.update();
    });
  }

  public showAll(): void {
    this.value = 'all';
    this.update();
  }

  public update(): void {
    const filter = this.container.querySelector('.bg-collection-filter');
    if (!filter) return;
    let visible = 0;
    for (const entry of this.container.querySelectorAll<HTMLElement>(this.selector)) {
      const show = this.value === 'all' || (this.value === 'owned') === this.isOwned(entry);
      entry.toggleAttribute('data-filtered-out', !show);
      if (show) visible++;
    }
    for (const option of filter.querySelectorAll<HTMLButtonElement>('button[data-filter]')) {
      const pressed = String(option.dataset.filter === this.value);
      if (option.getAttribute('aria-pressed') !== pressed) option.setAttribute('aria-pressed', pressed);
    }
    const message = filter.querySelector<HTMLElement>('[data-filter-empty]');
    if (message) message.hidden = visible > 0;
  }
}
