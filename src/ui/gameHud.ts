import {
  AmbienceMode,
  CardAlbumDefinition,
  EnvironmentStats,
  TERRARIUM_CONFIG
} from '@/config/terrariumConfig';
import { OfflineRewardResult } from '@/engine/terrariumCalculator';
import { getCardProgressReport, upgradeCardStar } from '@/engine/cardSystem';
import { GameSaveData } from '@/storage/saveStorage';

export interface GameHudCallbacks {
  onChangeAmbience: (ambience: AmbienceMode) => Promise<void> | void;
  onClaimOfflineReward: () => Promise<void> | void;
  onSaveChanged: (updatedSave: GameSaveData) => Promise<void> | void;
}

const AMBIENCE_LABELS: Record<AmbienceMode, string> = {
  day: '☀️ 晨光日間',
  dusk: '🌅 暮色黃昏',
  night: '🌙 星夜靜謐',
  rain_night: '🌧️ 雨夜微光'
};

export class BottleGroveHud {
  private readonly rootEl: HTMLElement;
  private readonly callbacks: GameHudCallbacks;

  private activeAlbumId: CardAlbumDefinition['id'] = TERRARIUM_CONFIG.albums[0].id;
  private isDrawerCollapsed = true;

  private beValueEl!: HTMLElement;
  private beRateEl!: HTMLElement;
  private ambienceSelectEl!: HTMLSelectElement;
  private statVerdureEl!: HTMLElement;
  private statMoistureEl!: HTMLElement;
  private statAetherEl!: HTMLElement;
  private statHarmonyEl!: HTMLElement;

  private drawerEl!: HTMLElement;
  private drawerCountEl!: HTMLElement;
  private albumTabsEl!: HTMLElement;
  private albumRewardEl!: HTMLElement;
  private cardListEl!: HTMLElement;

  private modalBackdropEl!: HTMLElement;
  private modalDetailEl!: HTMLElement;
  private modalRewardEl!: HTMLElement;
  private claimBtnEl!: HTMLButtonElement;

  private latestSave: GameSaveData | null = null;

  constructor(container: HTMLElement, callbacks: GameHudCallbacks) {
    this.callbacks = callbacks;
    this.rootEl = document.createElement('div');
    this.rootEl.className = 'bg-hud-layer';
    this.rootEl.innerHTML = this.buildTemplate();
    container.appendChild(this.rootEl);

    this.bindElements();
    this.bindEvents();
  }

  private buildTemplate(): string {
    const albumOptions = TERRARIUM_CONFIG.albums
      .map(
        (album) =>
          `<button type="button" class="bg-album-tab" data-album-id="${album.id}">${album.title}</button>`
      )
      .join('');

    const ambienceOptions = (Object.keys(AMBIENCE_LABELS) as AmbienceMode[])
      .map((mode) => `<option value="${mode}">${AMBIENCE_LABELS[mode]}</option>`)
      .join('');

    return `
      <header class="bg-top-bar">
        <div class="bg-resource-row">
          <div class="bg-be-pill">
            <span class="bg-be-value" data-ref="beValue">0</span>
            <span class="bg-be-rate" data-ref="beRate">+0.00 / 分</span>
          </div>
          <select class="bg-ambience-select" data-ref="ambienceSelect" aria-label="氛圍模式">
            ${ambienceOptions}
          </select>
        </div>
        <div class="bg-stats-grid">
          <div class="bg-stat-chip">
            <span class="bg-stat-label">綠意</span>
            <span class="bg-stat-num" data-ref="statVerdure">0</span>
          </div>
          <div class="bg-stat-chip">
            <span class="bg-stat-label">水氣</span>
            <span class="bg-stat-num" data-ref="statMoisture">0</span>
          </div>
          <div class="bg-stat-chip">
            <span class="bg-stat-label">靈氣</span>
            <span class="bg-stat-num" data-ref="statAether">0</span>
          </div>
          <div class="bg-stat-chip">
            <span class="bg-stat-label">和諧度</span>
            <span class="bg-stat-num" data-ref="statHarmony">0</span>
          </div>
        </div>
      </header>

      <section class="bg-drawer is-collapsed" data-ref="drawer">
        <button type="button" class="bg-drawer-handle" data-ref="drawerToggle">
          <span>📖 生態記憶卡冊</span>
          <span data-ref="drawerCount">0 / ${TERRARIUM_CONFIG.cards.length}</span>
        </button>
        <div class="bg-drawer-body">
          <div class="bg-album-tabs" data-ref="albumTabs">${albumOptions}</div>
          <div class="bg-album-reward-banner" data-ref="albumReward"></div>
          <div class="bg-card-list" data-ref="cardList"></div>
        </div>
      </section>

      <div class="bg-modal-backdrop is-hidden" data-ref="offlineModal">
        <div class="bg-modal-card">
          <h2 class="bg-modal-title">🌿 微森離線結算</h2>
          <p class="bg-modal-summary" data-ref="modalDetail"></p>
          <div class="bg-modal-reward-box">
            <div class="bg-stat-label">獲得生態精華（BE）</div>
            <div class="bg-modal-reward-num" data-ref="modalReward">+0 BE</div>
          </div>
          <button type="button" class="bg-btn-primary" style="width:100%" data-ref="claimOfflineBtn">
            收下精華
          </button>
        </div>
      </div>
    `;
  }

  private bindElements(): void {
    const q = <T extends HTMLElement>(ref: string): T => {
      const el = this.rootEl.querySelector(`[data-ref="${ref}"]`);
      if (!el) throw new Error(`找不到 HUD 元素: ${ref}`);
      return el as T;
    };

    this.beValueEl = q('beValue');
    this.beRateEl = q('beRate');
    this.ambienceSelectEl = q<HTMLSelectElement>('ambienceSelect');
    this.statVerdureEl = q('statVerdure');
    this.statMoistureEl = q('statMoisture');
    this.statAetherEl = q('statAether');
    this.statHarmonyEl = q('statHarmony');

    this.drawerEl = q('drawer');
    this.drawerCountEl = q('drawerCount');
    this.albumTabsEl = q('albumTabs');
    this.albumRewardEl = q('albumReward');
    this.cardListEl = q('cardList');

    this.modalBackdropEl = q('offlineModal');
    this.modalDetailEl = q('modalDetail');
    this.modalRewardEl = q('modalReward');
    this.claimBtnEl = q<HTMLButtonElement>('claimOfflineBtn');
  }

  private bindEvents(): void {
    this.ambienceSelectEl.addEventListener('change', async () => {
      const nextMode = this.ambienceSelectEl.value as AmbienceMode;
      await this.callbacks.onChangeAmbience(nextMode);
    });

    const toggleBtn = this.rootEl.querySelector('[data-ref="drawerToggle"]') as HTMLButtonElement;
    toggleBtn.addEventListener('click', () => {
      this.isDrawerCollapsed = !this.isDrawerCollapsed;
      this.drawerEl.classList.toggle('is-collapsed', this.isDrawerCollapsed);
      if (!this.isDrawerCollapsed && this.latestSave) {
        this.renderAlbumDrawer(this.latestSave);
      }
    });

    this.albumTabsEl.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-album-id]');
      if (!target?.dataset.albumId) return;
      this.activeAlbumId = target.dataset.albumId as CardAlbumDefinition['id'];
      if (this.latestSave) {
        this.renderAlbumDrawer(this.latestSave);
      }
    });

    this.cardListEl.addEventListener('click', async (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-upgrade-card]');
      if (!btn?.dataset.upgradeCard || !this.latestSave) return;

      const result = upgradeCardStar(this.latestSave, btn.dataset.upgradeCard);
      if (result.ok) {
        await this.callbacks.onSaveChanged(result.updatedSave);
      }
    });

    this.claimBtnEl.addEventListener('click', async () => {
      this.hideOfflineModal();
      await this.callbacks.onClaimOfflineReward();
    });
  }

  public render(params: {
    save: GameSaveData;
    envStats: EnvironmentStats;
    bePerMinute: number;
  }): void {
    this.latestSave = params.save;

    this.beValueEl.textContent = params.save.resources.bioEssence.toLocaleString();
    this.beRateEl.textContent = `+${params.bePerMinute.toFixed(2)} / 分`;
    this.ambienceSelectEl.value = params.save.ambience;

    this.statVerdureEl.textContent = String(params.envStats.verdure);
    this.statMoistureEl.textContent = String(params.envStats.moisture);
    this.statAetherEl.textContent = String(params.envStats.aether);
    this.statHarmonyEl.textContent = String(params.envStats.harmony);

    const unlockedCount = TERRARIUM_CONFIG.cards.filter(
      (c) => params.save.cards[c.id]?.unlocked
    ).length;
    this.drawerCountEl.textContent = `${unlockedCount} / ${TERRARIUM_CONFIG.cards.length}`;

    if (!this.isDrawerCollapsed) {
      this.renderAlbumDrawer(params.save);
    }
  }

  private renderAlbumDrawer(save: GameSaveData): void {
    const album =
      TERRARIUM_CONFIG.albums.find((a) => a.id === this.activeAlbumId) ??
      TERRARIUM_CONFIG.albums[0];

    this.albumTabsEl.querySelectorAll<HTMLButtonElement>('[data-album-id]').forEach((tab) => {
      tab.classList.toggle('is-active', tab.dataset.albumId === album.id);
    });

    const isAlbumDone = album.cardIds.every((id) => save.cards[id]?.unlocked);
    this.albumRewardEl.textContent = `${isAlbumDone ? '✅ 已集滿' : '🎁 套組獎勵'}：${album.completionReward.name} — ${album.completionReward.description}`;

    const cardsHtml = album.cardIds
      .map((cardId) => {
        const report = getCardProgressReport(cardId, save);
        if (!report) return '';

        const { card, state, canUpgradeStarNow, nextStarRequiredShards } = report;
        const starsText = state.unlocked ? '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars) : '未解鎖';
        const bonusSummary =
          state.stars > 0
            ? card.starBonuses[state.stars as 1 | 2 | 3].summary
            : card.starBonuses[1].summary;

        const actionHtml = !state.unlocked
          ? `<span>進度 ${state.clicksOrEvents}/${card.trigger.requiredClicksOrEvents}</span>`
          : state.stars < 3
            ? `<button type="button" class="bg-btn-primary" data-upgrade-card="${card.id}" ${
                canUpgradeStarNow ? '' : 'disabled'
              }>升星（碎片 ${state.shards}/${nextStarRequiredShards}）</button>`
            : `<span>已滿星（碎片 ${state.shards}）</span>`;

        return `
          <article class="bg-card-item ${state.unlocked ? 'is-unlocked' : ''}">
            <div class="bg-card-header">
              <span class="bg-card-title">${card.code} ${card.name} · ${starsText}</span>
              <span class="bg-rarity-badge">${card.rarity}</span>
            </div>
            <div class="bg-card-desc">${card.trigger.description}</div>
            <div class="bg-card-footer">
              <span>加成：${bonusSummary}</span>
              ${actionHtml}
            </div>
          </article>
        `;
      })
      .join('');

    this.cardListEl.innerHTML = cardsHtml;
  }

  public showOfflineModal(result: OfflineRewardResult): void {
    this.modalDetailEl.textContent =
      `離開 ${result.elapsedMinutes} 分鐘（有效結算 ${result.effectiveMinutes} 分鐘，上限 ${result.maxOfflineHours} 小時），` +
      `平均產出 ${result.bePerMinute.toFixed(2)} BE/分，離線效率 ${Math.round(result.offlineEfficiency * 100)}%。`;
    this.modalRewardEl.textContent = `+${result.rewardBe.toLocaleString()} BE`;
    this.modalBackdropEl.classList.remove('is-hidden');
  }

  public hideOfflineModal(): void {
    this.modalBackdropEl.classList.add('is-hidden');
  }
}
