import { GROWTH_KEYS, GROWTH_NAMES, SIDE_NAMES, growthNeighbours, treeGrowthStage, type GrowthKind } from '@/engine/treeGrowth';
import { isMythicalVisitor } from '@/engine/mythicalVisitors';
import { BONUS_ALBUM_ID, BONUS_CARD_HABITATS, cardAlbumTab, isCardAlbumTabId, type CardAlbumTabId } from '@/ui/cardAlbumTabs';
import { isBottleChapter, bottleChapterHints, bottleChapterSignature, availableBottleChapterRoutes, planBottleChapter } from '@/engine/bottleStoryRoutes';
import { GARDEN_VISITOR_NOTES, planGardenVisitor, type GardenVisitorKind } from '@/engine/gardenVisitors';
import { STORY_IDS, cardChapter, canPlayChapter, chaptersForCard, isCardStoryId, type StoryRecord, type CardStoryId } from '@/engine/cardStoryBook';
import { CardStoryReader,isCardStoryPreview } from '@/ui/cardStoryReader';
import { bindTutorial, TUTORIAL_BUTTON_MARKUP, TUTORIAL_MARKUP } from '@/ui/tutorialPanel';
import { BottleDraftPanel } from '@/ui/bottleDraftPanel';
import { DiscoveryTracker, TRACKER_MARKUP, FROG_GOAL_MARKUP } from '@/ui/discoveryTracker';
import type { BottleDraft } from '@/engine/bottleDraft';
import { CollectionFilter, COLLECTION_FILTER_MARKUP } from '@/ui/collectionFilter';
import type { SeasonalAction, SolarTermFrameId } from '@/engine/seasonalCollection';
import { SeasonalCollectionPanel, SEASONAL_COLLECTION_MARKUP } from '@/ui/seasonalCollectionPanel';
import { extraMemoryProgress } from '@/engine/extraMemories';
import { EXTRA_MEMORY_TOTAL } from '@/engine/extraMemoryCollection';
import { EXTRA_MEMORY_CHAPTERS_MARKUP, renderExtraMemoryChapters } from '@/ui/extraMemoryCards';
import { birdPhotoTitles, birdRoutineText, planResidentBird, type BirdPhotoActivity } from '@/engine/duskBirdResident';
import {
  CAT_CARD, isResonanceCard, MOONLIT_SPRING_VOICE, readyResonanceRecipe, RESONANCE_RECIPES,
  RESONANCE_SLOT_LIMIT, type ResonanceCard
} from '@/engine/cardResonance';
import { PostcardAlbum } from '@/ui/postcardAlbum';
import {
  AmbienceMode,
  EnvironmentStats,
  TERRARIUM_CONFIG
} from '@/config/terrariumConfig';
import {
  ALL_AMBIENCE_MODES,
  getUnlockedAmbiences
} from '@/engine/ambienceUnlock';
import { getCardProgressReport } from '@/engine/cardSystem';
import { readyObservationHints } from '@/engine/observationHints';
import { OBSERVATION_NOTES } from '@/engine/observationJournal';
import { plateClue, plateMarkup, plateTitle, renderPlate } from '@/ui/observationArt';
import { activeBottleId, BottleId, SECOND_BOTTLE_PRICE } from '@/engine/bottleSystem';
import {
  FacilityId,
  getAvailableBuildFacilities,
  getDiscountedCost,
  getFacilityCategoryLabel,
  getFacilitySpec,
  isFullFacilityLayout,
  isBlueprintFacility
} from '@/engine/facilityActions';
import {
  POSTCARD_CATALOG,
  SaveWithPostcards
} from '@/engine/postcardSystem';
import {
  aggregateCardAndAlbumModifiers,
  OfflineRewardResult,
  PlacedTile
} from '@/engine/terrariumCalculator';
import type { GameSaveData } from '@/storage/saveStorage';
import { bindSaveBackup, SAVE_BACKUP_MARKUP } from '@/ui/saveBackupPanel';
import { BottleJourneyPanel, FIRST_DISCOVERY_MARKUP, HOMECOMING_MARKUP } from '@/ui/bottleJourneyPanel';
import { getMaxStarArt, type MaxStarArtState } from '@/ui/maxStarArt';

const MAIN_CARD_IDS = TERRARIUM_CONFIG.albums.flatMap(album => album.cardIds);

export interface GameHudCallbacks {
  onRememberCardStory: (chapter:CardStoryId,ending:string)=>Promise<StoryRecord|undefined>;
  onApplyBottleDraft: (draft: BottleDraft) => Promise<boolean | undefined>;
  onChangeAmbience: (ambience: AmbienceMode) => Promise<void> | void;
  onToggleSound: () => boolean;
  onQuietView: (entering: boolean) => boolean;
  onFindBird: () => void;
  onWatchWhiteFox: (band: {top:number;bottom:number}) => void;
  onWatchFenrir: (band: {top:number;bottom:number}) => void;
  onWatchFrostFairy: (band: {top:number;bottom:number}) => void;
  onFindGardenVisitor: (kind: GardenVisitorKind) => void;
  onRestoreGardenView: () => void;
  onSeasonalAction: (action: SeasonalAction) => Promise<{ frame?: SolarTermFrameId } | null | undefined>;
  onToggleDeerMemory: () => Promise<void> | void;
  onArmBirdPhoto: (activity: BirdPhotoActivity) => void;
  onPlayUiTap?: () => void;
  onCollectNextVisitor: () => void;
  onBuyBottle: () => Promise<void>;
  onSwitchBottle: (target: BottleId) => Promise<void>;
  onOpenTidalBottle?: () => void;
  onOpenCloudNest?: () => void;
  onToggleResonanceCard: (id: ResonanceCard) => Promise<void>;
  onUpgradeCard: (id: string) => Promise<void>;
  onBackupSnapshot: () => GameSaveData;
  onRestoreSave: (verified: GameSaveData) => Promise<boolean | undefined>;
  onDismissFirstDiscovery: () => Promise<void | undefined>;
  onWatchHomecoming: () => Promise<void | undefined>;
  onClaimFieldPostcard: (id: string) => Promise<void>;
  onTogglePostcardFavorite: (id: string) => Promise<void>;
  onOpenPostcardFrame: (id: string) => void;
  onClaimOfflineReward: () => Promise<void> | void;
  onToggleLayoutEditing: () => void;
  onSelectBuildFacility: (facilityId: FacilityId) => void;
  onTreeGrowth: (tile: PlacedTile, kind: GrowthKind | null) => Promise<void> | void;
  onUpgradeTile: (tile: PlacedTile) => Promise<void> | void;
  onStartMoveTile: (tile: PlacedTile) => void;
  onRemoveTile: (tile: PlacedTile) => Promise<void> | void;
  onUndo: () => Promise<void> | void;
}

type CollectionView = 'cards' | 'postcards' | 'resonance';

const AMBIENCE_LABELS: Record<AmbienceMode, string> = {
  day: '☀️ 晨光日間',
  dusk: '🌅 暮色黃昏',
  misty_dawn: '🌫️ 霧靄晨曦',
  night: '🌙 星夜靜謐',
  rain_night: '🌧️ 雨夜微光',
  aurora_night: '🌌 極光夜空'
};

export class BottleGroveHud {
  private quietView = false;
  private readonly rootEl: HTMLElement;
  private readonly callbacks: GameHudCallbacks;

  private activeAlbumId: CardAlbumTabId = TERRARIUM_CONFIG.albums[0].id;
  private collectionView: CollectionView = 'cards';
  private collectionOpener?: HTMLElement;
  private isDrawerCollapsed = true;
  private inspectedTile: PlacedTile | null = null;
  private toastTimer: number | null = null;
  private lastRenderedCollectionSignature = '';

  private beValueEl!: HTMLElement;
  private beRateEl!: HTMLElement;
  private soundBtnEl!: HTMLButtonElement;
  private ambienceSelectEl!: HTMLSelectElement;
  private statVerdureEl!: HTMLElement;
  private statMoistureEl!: HTMLElement;
  private statAetherEl!: HTMLElement;
  private statHarmonyEl!: HTMLElement;

  private toastEl!: HTMLElement;
  private inspectorEl!: HTMLElement;
  private inspectorTitleEl!: HTMLElement;
  private inspectorSubEl!: HTMLElement;
  private upgradeTileBtnEl!: HTMLButtonElement;
  private moveTileBtnEl!: HTMLButtonElement;
  private removeTileBtnEl!: HTMLButtonElement;
  private cancelInspectBtnEl!: HTMLButtonElement;
  private buildBarEl!: HTMLElement;
  private layoutModeBtnEl!: HTMLButtonElement;
  private undoBtnEl!: HTMLButtonElement;

  private drawerEl!: HTMLElement;
  private drawerBodyEl!: HTMLElement;
  private drawerCountEl!: HTMLElement;
  private collectionReaderEl!: HTMLDialogElement;
  private collectionToastEl!: HTMLElement;
  private portraitReaderEl!: HTMLDialogElement;
  private backupOpen = false;
  private cardsSectionEl!: HTMLElement;
  private postcardsSectionEl!: HTMLElement;
  private observationSectionEl!: HTMLElement;
  private observationReaderEl!: HTMLDialogElement;
  private observationReaderCountEl!: HTMLElement;
  private observationOpener?: HTMLElement;
  private observationCountEl!: HTMLElement;
  private albumTabsEl!: HTMLElement;
  private albumRewardEl!: HTMLElement;
  private cardListEl!: HTMLElement;
  private resonanceSectionEl!: HTMLElement;
  private readonly observationFilter: CollectionFilter;
  private readonly postcardAlbum: PostcardAlbum;
  private readonly memoryFilter: CollectionFilter;
  private readonly journey: BottleJourneyPanel;
  private readonly tutorial: HTMLDialogElement;
  private readonly storyReader: CardStoryReader;
  private readonly draftPanel: BottleDraftPanel;
  private readonly tracker: DiscoveryTracker;
  private readonly seasonalCollection: SeasonalCollectionPanel;
  private homecomingArmed = false;

  private modalBackdropEl!: HTMLElement;
  private modalArtEl!: HTMLImageElement;
  private starArtToggleEl!: HTMLButtonElement;
  private starArtCaptionEl!: HTMLElement;
  private starArtHintEl!: HTMLElement;
  private modalStarArt?: {
    art: Extract<MaxStarArtState, { status: 'ready' }>;
    original: string;
    showingAlternate: boolean;
  };
  private modalTitleEl!: HTMLElement;
  private modalDetailEl!: HTMLElement;
  private modalRewardLabelEl!: HTMLElement;
  private modalRewardEl!: HTMLElement;
  private claimBtnEl!: HTMLButtonElement;

  private originalBottleBtn!: HTMLButtonElement;
  private secondBottleBtn!: HTMLButtonElement;
  private buyBottleBtn!: HTMLButtonElement;
  private emptyBottleHint!: HTMLElement;
  private collectVisitorBtn!: HTMLButtonElement;
  private latestSave: GameSaveData | null = null;
  private latestEnvStats: EnvironmentStats = { verdure: 0, moisture: 0, aether: 0, harmony: 0 };

  constructor(container: HTMLElement, callbacks: GameHudCallbacks, initialSoundEnabled = true) {
    this.callbacks = callbacks;
    this.rootEl = document.createElement('div');
    this.rootEl.className = 'bg-hud-layer';
    this.rootEl.innerHTML = this.buildTemplate();
    container.appendChild(this.rootEl);

    this.storyReader = new CardStoryReader(this.rootEl, callbacks.onRememberCardStory);
    this.bindElements();
    const preview = this.rootEl.querySelector<HTMLElement>('[data-story-demo-shelf]')!;
    preview.hidden = !isCardStoryPreview();
    if(!preview.hidden)for(const btn of preview.querySelectorAll<HTMLButtonElement>('[data-story-demo]')){
      const id=btn.dataset.storyDemo;
      if(isCardStoryId(id))btn.onclick=()=>this.storyReader.open(id,true,()=>btn.focus({preventScroll:true}));
    }
    const foxPreview = this.rootEl.querySelector<HTMLButtonElement>('[data-fox-preview]')!;
    foxPreview.hidden = !['localhost', '127.0.0.1', 'nine-tailed-fox-bottle-grove.holin-kewei.workers.dev'].includes(location.hostname)
      || new URLSearchParams(location.search).get('fox-preview') !== '1';
    foxPreview.onclick = () => {
      if (foxPreview.hidden) return;
      const fox = TERRARIUM_CONFIG.cards.find(card => card.id === 'nine_tailed_fox');
      if (!fox?.flavor) return;
      this.showUnlockModal({
        title: '🦊 九尾狐（#25）',
        badge: '試看 · ★★★',
        description: fox.flavor.quote,
        rewardText: '原卡《秋溪逐光》 · 試看不增加收藏',
        imageUrl: fox.flavor.imageUrl,
        maxStarArt: getMaxStarArt(fox.id, { unlocked: true, stars: 3 })
      });
    };
    const fenrirPreview = this.rootEl.querySelector<HTMLButtonElement>('[data-fenrir-preview]')!;
    fenrirPreview.hidden = !['localhost', '127.0.0.1', 'fenrir-memory-card-bottle-grove.holin-kewei.workers.dev'].includes(location.hostname)
      || new URLSearchParams(location.search).get('fenrir-preview') !== '1';
    fenrirPreview.onclick = () => {
      if (fenrirPreview.hidden) return;
      const card = TERRARIUM_CONFIG.cards.find(card => card.id === 'fenrir');
      if (!card?.flavor) return;
      this.showUnlockModal({
        title: '🐺 芬里爾（#26）',
        badge: '試看 · ★★★',
        description: card.flavor.quote,
        rewardText: '原卡《月下初見》 · 試看不增加收藏',
        imageUrl: card.flavor.imageUrl,
        maxStarArt: getMaxStarArt(card.id, { unlocked: true, stars: 3 })
      });
    };
    this.draftPanel = new BottleDraftPanel(this.rootEl, async draft => Boolean(await callbacks.onApplyBottleDraft(draft)));
    this.tracker = new DiscoveryTracker(this.rootEl, {
      draft: (from, goal) => { if (this.latestSave) this.draftPanel.open(this.latestSave, from, goal); },
      rain: () => void callbacks.onChangeAmbience('rain_night'),
      collapse: () => this.closeDrawerForScene()
    });
    this.observationFilter = new CollectionFilter(this.observationSectionEl, '[data-observation-kind]',
      entry => entry.classList.contains('is-observed'));
    this.postcardAlbum = new PostcardAlbum(
      this.postcardsSectionEl, this.collectionReaderEl,
      this.collectionReaderEl.querySelector<HTMLButtonElement>('[data-ref="closeCollection"]')!, {
        claim: callbacks.onClaimFieldPostcard,
        favorite: callbacks.onTogglePostcardFavorite,
        frame: id => {
          this.closeDrawerForScene();
          callbacks.onOpenPostcardFrame(id);
        },
        tap: callbacks.onPlayUiTap,
        reportError: () => this.showToast('沒有儲存成功，請再試一次。'),
        ambienceName: mode => mode === 'any' ? '任意氛圍' : AMBIENCE_LABELS[mode]
      }
    );
    this.memoryFilter = new CollectionFilter(this.rootEl.querySelector<HTMLElement>('[data-ref="extraMemories"]')!,
      '[data-extra-memory-card]', entry => entry.dataset.collected === 'true');
    this.seasonalCollection = new SeasonalCollectionPanel(this.rootEl, callbacks.onSeasonalAction);
    this.tutorial = bindTutorial(this.rootEl);
    this.journey = new BottleJourneyPanel(this.rootEl, TERRARIUM_CONFIG.gridSize, {
      dismiss: () => void this.callbacks.onDismissFirstDiscovery(),
      spring: () => this.callbacks.onSelectBuildFacility('spring'),
      rain: () => void this.callbacks.onChangeAmbience('rain_night'),
      journal: () => {
        this.setDrawerCollapsed(true);
        if (this.openObservationReader(true)) void this.callbacks.onDismissFirstDiscovery();
      },
      second: () => {
        this.closeDrawerForScene();
        void this.callbacks.onSwitchBottle('second');
      },
      watch: () => {
        this.closeDrawerForScene();
        void this.callbacks.onWatchHomecoming();
      }
    });
    bindSaveBackup(this.rootEl.querySelector<HTMLElement>('[data-ref="backupSection"]')!, callbacks.onBackupSnapshot, callbacks.onRestoreSave);
    this.updateSoundButtonState(initialSoundEnabled);
    this.bindEvents();
  }

  public setLayoutEditing(active: boolean): void {
    this.layoutModeBtnEl.textContent = active ? '完成' : '整理';
    this.layoutModeBtnEl.setAttribute('aria-label', active ? '完成整理' : '整理瓶景');
    this.layoutModeBtnEl.setAttribute('aria-pressed', String(active));
  }

  public closeDrawerForScene(): void {
    if (this.portraitReaderEl.open) this.hideOfflineModal();
    this.collectionReaderEl.close();
    this.observationReaderEl.close();
    this.setDrawerCollapsed(true);
  }

  public showGardenViewReturn(show: boolean): void {
    for (const button of this.rootEl.querySelectorAll<HTMLButtonElement>('[data-restore-garden-view]')) {
      button.hidden = !show;
    }
  }

  public gardenViewingBand(): { top: number; bottom: number } {
    return {
      top: this.rootEl.querySelector('.bg-top-bar')!.getBoundingClientRect().bottom,
      bottom: this.rootEl.querySelector('.bg-bottom-dock')!.getBoundingClientRect().top
    };
  }

  public isWatchingBottle(): boolean {
    return !this.tutorial.open && !this.observationReaderEl.open && !this.collectionReaderEl.open && this.isDrawerCollapsed && this.modalBackdropEl.classList.contains('is-hidden') &&
      document.querySelector('.bg-tidal-panel[open], .bg-draft[open]') === null;
  }

  private buildTemplate(): string {
    const albumOptions = TERRARIUM_CONFIG.albums
      .map(
        (album) =>
          `<button type="button" class="bg-album-tab" data-album-id="${album.id}" aria-pressed="false">${album.title}</button>`
      )
      .join('') + `<button type="button" class="bg-album-tab" data-album-id="${BONUS_ALBUM_ID}" aria-pressed="false">番外卡</button>`;

    const ambienceOptions = ALL_AMBIENCE_MODES.map(
      (mode) => `<option value="${mode}">${AMBIENCE_LABELS[mode]}</option>`
    ).join('');

    const visitorKinds = new Set<string>(GARDEN_VISITOR_NOTES.map(note => note.kind));
    const observationEntries = OBSERVATION_NOTES.map((note) => `
      <article class="bg-observation-card" data-observation-kind="${note.kind}">
        <div class="bg-observation-heading">
          <h3>${plateClue(note.kind)}<span class="bg-observation-title" data-ref="observationTitle">${plateTitle(note.kind, note.icon + ' ' + note.title)}</span></h3>
          <span data-ref="observationStatus">尚未觀察</span>
        </div>
        <p>${note.clue}</p>
        <details data-ref="observationHint">
          <summary>看提示</summary>
          <p data-ref="observationHintText">${note.hint}</p>
        </details>
        <p data-ref="observationSighting" hidden>${note.sighting}</p>
        <p class="bg-observation-meta" data-ref="observationMeta" hidden></p>
        <button type="button" class="bg-album-tab bg-track-entry" data-track-kind="note" data-track-id="${note.kind}">追蹤這則觀察</button>
        ${visitorKinds.has(note.kind) ? `<button type="button" class="bg-album-tab bg-visitor-focus" data-find-garden="${note.kind}" hidden>回瓶景看出沒處</button>` : ''}
        ${plateMarkup(note.kind)}
      </article>
    `).join('');

    return `
      <header class="bg-top-bar">
        <div class="bg-resource-row">
          <div class="bg-be-pill">
            <span class="bg-be-value" data-ref="beValue">0</span>
            <button type="button" class="bg-be-rate bg-be-rate-help" data-ref="beRate" aria-label="查看 BE 每分鐘產量說明">+0.00 / 分</button>
          </div>
          <div class="bg-top-controls">
            <button type="button" class="bg-sound-btn" data-ref="soundBtn" aria-label="切換音樂音效">🔊</button>
            <select class="bg-ambience-select" data-ref="ambienceSelect" aria-label="氛圍模式">
              ${ambienceOptions}
            </select>
          </div>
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
        <div class="bg-bottle-row" role="group" aria-label="玻璃瓶">
          <button type="button" class="bg-bottle-btn" data-ref="originalBottle" aria-pressed="true">原始瓶</button>
          <button type="button" class="bg-bottle-btn" data-ref="secondBottle" aria-pressed="false" hidden>第二瓶</button>
          <button type="button" class="bg-bottle-btn bg-bottle-buy" data-ref="buyBottle">＋ 買空瓶 · ${SECOND_BOTTLE_PRICE.toLocaleString()} BE</button>
          <button type="button" class="bg-bottle-btn" data-ref="tidalBottle" aria-haspopup="dialog">潮汐瓶</button>
          <button type="button" class="bg-bottle-btn" data-ref="cloudNest" aria-haspopup="dialog">雲巢瓶</button>
          <span class="bg-empty-bottle-hint" data-ref="emptyBottleHint" hidden>選設施，點空格開始</span>
          <button type="button" class="bg-bottle-btn bg-visitor-collect" data-ref="collectVisitor" hidden></button>
        </div>
        <div class="bg-workshop-toolbar" role="group" aria-label="瓶景工具">
          ${TUTORIAL_BUTTON_MARKUP}
          <button type="button" class="bg-tutorial-open" data-ref="enterQuiet">靜觀</button>
        </div>
        ${FIRST_DISCOVERY_MARKUP}
        ${TRACKER_MARKUP}
      </header>
      ${TUTORIAL_MARKUP}
      <div class="bg-quiet-controls" data-ref="quietControls" role="group" aria-label="靜觀模式" hidden>
        <button type="button" class="bg-album-tab bg-quiet-button bg-quiet-sound" data-ref="quietSound" aria-label="切換音樂音效" aria-pressed="true"><span aria-hidden="true">🔊</span></button>
        <button type="button" class="bg-album-tab bg-quiet-button bg-return-view" data-restore-garden-view hidden><span>回原視角</span></button>
        <button type="button" class="bg-album-tab bg-quiet-button" data-ref="exitQuiet"><span>退出靜觀</span></button>
      </div>

      <div class="bg-bottom-dock">
        <div class="bg-toast is-hidden" data-ref="toast"></div>
        <button type="button" class="bg-album-tab bg-return-view" data-restore-garden-view hidden>回原視角</button>

        <div class="bg-inspector-card is-hidden" data-ref="inspector">
          <div>
            <div style="font-size:13px;font-weight:700" data-ref="inspectorTitle"></div>
            <div style="font-size:11px;opacity:0.85" data-ref="inspectorSub"></div>
          </div>
          <div class="bg-tree-growth" data-tree-growth hidden>
            <div data-tree-growth-note></div>
            <div class="bg-tree-growth-choices">
              <button type="button" class="bg-album-tab" data-tree-choice="moss">朝泉眼長</button>
              <button type="button" class="bg-album-tab" data-tree-choice="amber">朝暖燈長</button>
              <button type="button" class="bg-album-tab" data-tree-stop hidden>結束養成</button>
            </div>
          </div>
          <div class="bg-inspector-actions">
            <button type="button" class="bg-btn-primary" data-ref="upgradeTileBtn">升級</button>
            <button type="button" class="bg-album-tab" data-ref="moveTileBtn">移動</button>
            <button type="button" class="bg-btn-danger" data-ref="removeTileBtn">拆除</button>
            <button type="button" class="bg-album-tab" data-ref="cancelInspectBtn">取消</button>
          </div>
        </div>

        <div class="bg-build-row">
          <div class="bg-build-bar" data-ref="buildBar"></div>
          <button type="button" class="bg-undo-btn" data-open-draft aria-haspopup="dialog">草稿</button>
          <button type="button" class="bg-undo-btn bg-layout-mode" data-ref="layoutMode" aria-label="整理瓶景" aria-pressed="false">整理</button>
          <button type="button" class="bg-undo-btn" data-ref="undoBtn" disabled>↩️ 撤回</button>
        </div>

        <section class="bg-drawer is-collapsed" data-ref="drawer">
          <button type="button" class="bg-drawer-handle" data-ref="drawerToggle" aria-expanded="false">
            <span>📖 生態記憶卡冊與存檔</span>
            <span data-ref="drawerCount">0 / ${MAIN_CARD_IDS.length}</span>
          </button>
          <div class="bg-drawer-tabs" role="group" aria-label="收藏與存檔">
            <button type="button" class="bg-album-tab" data-open-collection="cards" aria-haspopup="dialog">記憶卡冊</button>
            <button type="button" class="bg-album-tab" data-open-collection="postcards" aria-haspopup="dialog">奇遇明信片</button>
            <button type="button" class="bg-album-tab" data-open-observations aria-haspopup="dialog">
              觀察手札 <span data-ref="observationCount">0/${OBSERVATION_NOTES.length}</span>
            </button>
            <button type="button" class="bg-album-tab" data-open-collection="resonance" aria-haspopup="dialog">卡片入瓶</button>
            <button type="button" class="bg-album-tab" data-ref="openBackup" aria-expanded="false" aria-controls="bg-backup-drawer">存檔備份</button>
          </div>
          <div class="bg-drawer-body" data-ref="drawerBody" id="bg-backup-drawer" hidden>
            <section class="bg-backup-panel" data-ref="backupSection" aria-label="存檔備份">
              ${SAVE_BACKUP_MARKUP}
            </section>
          </div>
        </section>
      </div>

      <dialog class="bg-observation-reader bg-collection-reader" data-ref="collectionReader" aria-labelledby="bg-collection-reader-title">
        <header class="bg-observation-reader-header">
          <div class="bg-collection-heading">
            <div class="bg-collection-title-row">
              <h2 id="bg-collection-reader-title" data-ref="collectionTitle">收藏</h2>
              <button type="button" class="bg-album-tab bg-observation-reader-close" data-ref="closeCollection">返回</button>
            </div>
            <nav class="bg-collection-nav" data-ref="collectionNav" aria-label="收藏分類">
              <button type="button" class="bg-album-tab" data-collection-view="cards" aria-pressed="true">記憶卡冊</button>
              <button type="button" class="bg-album-tab" data-collection-view="postcards" aria-pressed="false">奇遇明信片</button>
            </nav>
            <div class="bg-resonance-dock" data-ref="resonanceDock" hidden>
              <div class="bg-resonance-heading">
                <strong data-ref="resonanceBottle">原始瓶</strong>
                <span data-ref="resonanceCount">0 / ${RESONANCE_SLOT_LIMIT}</span>
              </div>
              <ol class="bg-resonance-slots" aria-label="卡槽" aria-live="polite">
                ${Array.from({ length: RESONANCE_SLOT_LIMIT }, (_, index) =>
                  `<li><span>卡槽 ${index + 1}</span><strong data-resonance-slot="${index}">空槽</strong></li>`
                ).join('')}
              </ol>
              <button type="button" class="bg-btn-primary" data-ref="watchResonance">回瓶中觀察</button>
            </div>
            <div class="bg-toast bg-collection-toast is-hidden" data-ref="collectionToast" role="status"></div>
          </div>
        </header>
        <div class="bg-collection-content">
          <div data-ref="cardsSection">
            <div class="bg-album-tabs" data-ref="albumTabs">${albumOptions}</div>
            <div class="bg-album-reward-banner" data-ref="albumReward"></div>
            <details class="bg-extra-memories" data-ref="extraMemories">
              <summary>番外記憶 <span data-ref="extraCount">0/${EXTRA_MEMORY_TOTAL}</span></summary>
              <p>把手札、生活照與潮汐圖鑑裡的發現串成小故事。已記錄的片段會自動計入，不另外收費，不影響 BE。</p>
              ${COLLECTION_FILTER_MARKUP}
              <article data-extra-memory-card="two-dusk-letters" data-collected="false">
                <h3>拾光雀《黃昏的兩封信》</h3>
                <p data-ref="extraBirdStatus"></p>
                <img hidden loading="lazy" width="480" height="640" alt="拾光雀含著金葉，暮色照在泉水和暖燈上。" data-extra-art="two-dusk-letters">
              </article>
              <article data-extra-memory-card="after-the-rain" data-collected="false">
                <h3>露珠鹿《雨停以後》</h3>
                <p data-ref="extraDeerStatus"></p>
                <img hidden loading="lazy" width="480" height="640" alt="金色露珠鹿只映在雨後的水窪裡。" data-extra-art="after-the-rain">
                <p hidden data-ref="extraDeerHint">番外入瓶不占卡位。讓一格空地的四周各有古樹、暖燈與兩座泉眼，從雨夜切到日間，再看一次露珠鹿的雙泉倒影。</p>
                <button type="button" class="bg-album-tab" hidden data-ref="extraEquipDeer">露珠鹿入瓶</button>
              </article>
              ${EXTRA_MEMORY_CHAPTERS_MARKUP}
            </details>
            ${SEASONAL_COLLECTION_MARKUP}
            <section class="bg-story-demo-shelf" aria-label="免解鎖試讀" data-story-demo-shelf hidden>
              ${STORY_IDS.map(id=>'<button class="bg-card-story-action" type="button" data-story-demo="'+id+'">試讀｜'+cardChapter(id).title+'</button>').join('')}
            </section>
            <button type="button" class="bg-album-tab" data-fox-preview hidden>試看九尾狐（不改收藏）</button>
            <button type="button" class="bg-album-tab" data-fenrir-preview hidden>試看芬里爾（不改收藏）</button>
            <div class="bg-card-list" data-ref="cardList"></div>
          </div>
          <section class="bg-postcard-album" data-ref="postcardsSection" aria-label="奇遇明信片" hidden></section>
          <section class="bg-resonance-panel" data-ref="resonanceSection" aria-label="卡片入瓶" hidden>
            <p>每瓶最多放兩張已解鎖的卡，可免費放入或收回，不影響星等、加成或收益。</p>
            ${RESONANCE_RECIPES.map(recipe => `
              <div class="bg-resonance-recipe" data-resonance-recipe="${recipe.id}" data-ready="false">
                <div class="bg-resonance-heading">
                  <strong>${recipe.title}</strong>
                  <span data-resonance-status aria-live="polite">尚未配對</span>
                </div>
                <p class="bg-resonance-clue">${recipe.hint}</p>
                ${recipe.cards.map(id => {
                  const card = TERRARIUM_CONFIG.cards.find(entry => entry.id === id)!;
                  return `
                    <div class="bg-resonance-row">
                      <strong>${card.name}</strong>
                      <button type="button" class="bg-album-tab" data-resonance-id="${id}" aria-pressed="false"
                        aria-label="${card.name}入瓶">放入</button>
                    </div>
                  `;
                }).join('')}
              </div>
            `).join('')}
            <p class="bg-resonance-voice" data-ref="resonanceVoice" hidden><strong>月影貓靈・泉邊心聲</strong><br>${MOONLIT_SPRING_VOICE}</p>
          </section>
        </div>
      </dialog>

      <dialog class="bg-observation-reader" data-ref="observationReader" aria-labelledby="bg-observation-reader-title">
        <header class="bg-observation-reader-header" data-ref="observationReaderHeader">
          <div>
            <h2 id="bg-observation-reader-title">觀察手札</h2>
            <span data-ref="observationReaderCount"></span>
          </div>
          <button type="button" class="bg-album-tab bg-observation-reader-close" data-ref="closeObservationReader">返回</button>
        </header>
        <section class="bg-observations" data-ref="observationSection" aria-label="手札內容">
              <p class="bg-observation-intro">小景在瓶裡出現時，手札會自動記下。這不會改變記憶卡的收集進度。</p>
              <aside class="bg-visitor-ready" data-ref="gardenVisitReady" hidden>
                <p><strong>這瓶有訪客可觀察</strong><br><span data-ref="gardenVisitClue"></span></p>
                <button type="button" class="bg-album-tab bg-visitor-focus" data-find-garden="">回瓶景看出沒處</button>
              </aside>
              <article class="bg-homecoming bg-resident-note" data-ref="residentBirdNote" hidden>
                <div class="bg-homecoming-kicker">瓶中住戶</div>
                <h3>🐦 拾光雀的小日子</h3>
                <p data-ref="residentBirdText"></p>
                <button type="button" class="bg-album-tab" data-ref="findResidentBird">回瓶景找牠</button>
                <p data-ref="extraBirdJournal"></p>
                <p data-ref="birdPhotoHint" hidden>選一個當前可見的活動，牠到位時就會免費拍下生活照。</p>
                <div data-ref="birdPhotoChoices" hidden>
                  <button type="button" class="bg-album-tab" data-bird-photo="deliver">拍暖燈送葉</button>
                  <button type="button" class="bg-album-tab" data-bird-photo="bathe">拍泉邊洗羽</button>
                </div>
              </article>
              ${FROG_GOAL_MARKUP}
              ${HOMECOMING_MARKUP}
              ${COLLECTION_FILTER_MARKUP}
              ${observationEntries}
            </section>
      </dialog>

      <dialog class="bg-collection-portrait" data-ref="portraitReader" aria-labelledby="bg-hud-modal-title"></dialog>
      <div class="bg-modal-backdrop is-hidden" data-ref="offlineModal">
        <div class="bg-modal-card">
          <button type="button" class="bg-album-tab bg-star-art-toggle" data-ref="starArtToggle"
            aria-controls="bg-modal-card-art" hidden>翻看隱藏立繪</button>
          <img id="bg-modal-card-art" class="bg-modal-art is-hidden" data-ref="modalArt" alt="記憶卡插畫" />
          <p class="bg-star-art-caption" data-ref="starArtCaption" hidden></p>
          <p class="bg-star-art-hint" data-ref="starArtHint" hidden>升到 3 星後可翻看隱藏立繪</p>
          <h2 id="bg-hud-modal-title" class="bg-modal-title" data-ref="modalTitle">🌿 微森離線結算</h2>
          <p class="bg-modal-summary" data-ref="modalDetail"></p>
          <div class="bg-modal-reward-box">
            <div class="bg-stat-label" data-ref="modalRewardLabel">獲得生態精華（BE）</div>
            <div class="bg-modal-reward-num" data-ref="modalReward">+0 BE</div>
          </div>
          <button type="button" class="bg-btn-primary" style="width:100%" data-ref="claimOfflineBtn" data-mode="offline">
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

    this.originalBottleBtn = q<HTMLButtonElement>('originalBottle');
    this.secondBottleBtn = q<HTMLButtonElement>('secondBottle');
    this.buyBottleBtn = q<HTMLButtonElement>('buyBottle');
    this.emptyBottleHint = q('emptyBottleHint');
    this.collectVisitorBtn = q<HTMLButtonElement>('collectVisitor');
    this.beValueEl = q('beValue');
    this.beRateEl = q('beRate');
    this.beRateEl.addEventListener('click', () => this.showToast('前 150 BE／分全額，超過後分段遞減。線上、離線共用，已存 BE 不變。'));
    this.soundBtnEl = q<HTMLButtonElement>('soundBtn');
    this.ambienceSelectEl = q<HTMLSelectElement>('ambienceSelect');
    this.statVerdureEl = q('statVerdure');
    this.statMoistureEl = q('statMoisture');
    this.statAetherEl = q('statAether');
    this.statHarmonyEl = q('statHarmony');

    this.toastEl = q('toast');
    this.inspectorEl = q('inspector');
    for (const kind of GROWTH_KEYS) {
      this.inspectorEl.querySelector<HTMLButtonElement>(`[data-tree-choice="${kind}"]`)!.onclick = async () => {
        if (this.inspectedTile) await this.callbacks.onTreeGrowth(this.inspectedTile, kind);
      };
    }
    this.inspectorEl.querySelector<HTMLButtonElement>('[data-tree-stop]')!.onclick = async () => {
      if (this.inspectedTile) await this.callbacks.onTreeGrowth(this.inspectedTile, null);
    };
    this.inspectorTitleEl = q('inspectorTitle');
    this.inspectorSubEl = q('inspectorSub');
    this.upgradeTileBtnEl = q<HTMLButtonElement>('upgradeTileBtn');
    this.moveTileBtnEl = q<HTMLButtonElement>('moveTileBtn');
    this.removeTileBtnEl = q<HTMLButtonElement>('removeTileBtn');
    this.cancelInspectBtnEl = q<HTMLButtonElement>('cancelInspectBtn');
    this.buildBarEl = q('buildBar');
    this.layoutModeBtnEl = q<HTMLButtonElement>('layoutMode');
    this.undoBtnEl = q<HTMLButtonElement>('undoBtn');

    this.drawerEl = q('drawer');
    this.drawerBodyEl = q('drawerBody');
    this.drawerCountEl = q('drawerCount');
    this.collectionReaderEl = q<HTMLDialogElement>('collectionReader');
    this.collectionToastEl = q('collectionToast');
    this.portraitReaderEl = q<HTMLDialogElement>('portraitReader');
    this.cardsSectionEl = q('cardsSection');
    this.postcardsSectionEl = q('postcardsSection');
    this.observationSectionEl = q('observationSection');
    this.observationReaderEl = q<HTMLDialogElement>('observationReader');
    this.observationReaderCountEl = q('observationReaderCount');
    this.observationCountEl = q('observationCount');
    this.albumTabsEl = q('albumTabs');
    this.albumRewardEl = q('albumReward');
    this.cardListEl = q('cardList');
    this.resonanceSectionEl = q('resonanceSection');

    this.modalBackdropEl = q('offlineModal');
    this.modalArtEl = q<HTMLImageElement>('modalArt');
    this.starArtToggleEl = q<HTMLButtonElement>('starArtToggle');
    this.starArtCaptionEl = q('starArtCaption');
    this.starArtHintEl = q('starArtHint');
    this.modalTitleEl = q('modalTitle');
    this.modalDetailEl = q('modalDetail');
    this.modalRewardLabelEl = q('modalRewardLabel');
    this.modalRewardEl = q('modalReward');
    this.claimBtnEl = q<HTMLButtonElement>('claimOfflineBtn');
  }

  public updateSoundButtonState(enabled: boolean): void {
    this.soundBtnEl.textContent = enabled ? '🔊' : '🔇';
    this.soundBtnEl.classList.toggle('is-muted', !enabled);
    const also = this.rootEl.querySelector<HTMLButtonElement>('[data-ref="quietSound"]')!;
    also.querySelector('span')!.textContent = enabled ? '🔊' : '🔇';
    also.setAttribute('aria-pressed',String(enabled));
  }

  private setQuietView(entering: boolean): void {
    if (entering === this.quietView) return;
    if (!this.callbacks.onQuietView(entering)) {
      if (entering) this.showToast('請稍候再開啟靜觀。');
      return;
    }
    this.quietView = entering;
    this.rootEl.classList.toggle('is-quiet-view',entering);
    this.rootEl.querySelector<HTMLElement>('[data-ref="quietControls"]')!.hidden = !entering;
    this.rootEl.querySelector<HTMLButtonElement>(entering
      ? '[data-ref="exitQuiet"]' : '[data-ref="enterQuiet"]')?.focus({preventScroll:true});
  }

  private bindEvents(): void {
    this.rootEl.querySelector('[data-ref="enterQuiet"]')?.addEventListener('click',()=>this.setQuietView(true));
    this.rootEl.querySelector('[data-ref="exitQuiet"]')?.addEventListener('click',()=>this.setQuietView(false));
    this.rootEl.querySelector('[data-ref="quietSound"]')?.addEventListener('click',()=>{
      this.updateSoundButtonState(this.callbacks.onToggleSound());
    });
    document.addEventListener('keydown',event=>{
      if (event.key === 'Escape' && this.quietView && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        this.setQuietView(false);
      }
    });
    for (const btn of this.drawerEl.querySelectorAll<HTMLButtonElement>('[data-open-collection]')) {
      btn.addEventListener('click', () => this.openCollection(btn.dataset.openCollection as CollectionView, btn));
    }
    this.rootEl.querySelector('[data-ref="openBackup"]')?.addEventListener('click', () => {
      this.callbacks.onPlayUiTap?.();
      this.setBackupOpen(!this.backupOpen);
    });
    this.collectionReaderEl.querySelector('[data-ref="closeCollection"]')?.addEventListener('click', () => {
      this.callbacks.onPlayUiTap?.();
      if (this.collectionView !== 'postcards' || !this.postcardAlbum.closeDetail()) this.collectionReaderEl.close();
    });
    this.collectionReaderEl.addEventListener('cancel', e => {
      if (this.collectionView === 'postcards' && this.postcardAlbum.closeDetail()) e.preventDefault();
    });
    this.collectionReaderEl.addEventListener('close', () => {
      if (this.collectionReaderEl.open) return;
      this.postcardAlbum.leave();
      const opener = this.collectionOpener;
      this.collectionOpener = undefined;
      const target = opener?.getClientRects().length ? opener : this.rootEl.querySelector<HTMLElement>('[data-ref="drawerToggle"]');
      target?.focus({ preventScroll: true });
    });
    this.collectionReaderEl.querySelector('[data-ref="collectionNav"]')?.addEventListener('click', e => {
      const view = (e.target as Element).closest<HTMLButtonElement>('[data-collection-view]')?.dataset.collectionView;
      if ((view !== 'cards' && view !== 'postcards') || view === this.collectionView) return;
      this.callbacks.onPlayUiTap?.();
      this.setCollectionView(view);
    });
    this.portraitReaderEl.addEventListener('cancel', e => {
      e.preventDefault();
      this.hideOfflineModal();
    });
    this.collectionReaderEl.querySelector('[data-ref="watchResonance"]')?.addEventListener('click', () => {
      this.callbacks.onPlayUiTap?.();
      this.closeDrawerForScene();
    });
    this.rootEl.querySelector('[data-open-observations]')?.addEventListener('click', () => {
      this.callbacks.onPlayUiTap?.();
      this.openObservationReader();
    });
    this.observationReaderEl.addEventListener('click', event => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-find-garden]');
      if (!button || button.hidden || button.disabled || !this.latestSave) return;
      const planned = planGardenVisitor(this.latestSave.tiles, this.latestSave.ambience, TERRARIUM_CONFIG.gridSize);
      if (!planned || planned.kind !== button.dataset.findGarden) return;
      this.callbacks.onPlayUiTap?.();
      this.closeDrawerForScene();
      this.callbacks.onFindGardenVisitor(planned.kind);
    });
    this.observationReaderEl.querySelector('[data-ref="closeObservationReader"]')?.addEventListener('click', () => {
      this.observationReaderEl.close();
    });
    this.observationReaderEl.addEventListener('close', () => {
      if (this.observationReaderEl.open) return;
      const opener = this.observationOpener;
      this.observationOpener = undefined;
      if (opener?.isConnected && opener.getClientRects().length) opener.focus({ preventScroll: true });
      else this.rootEl.querySelector<HTMLElement>('[data-ref="drawerToggle"]')?.focus({ preventScroll: true });
    });
    const extras = this.rootEl.querySelector<HTMLDetailsElement>('[data-ref="extraMemories"]')!;
    extras.addEventListener('toggle', () => { if (this.latestSave) this.renderExtraMemories(this.latestSave); }, true);
    const deer = extras.querySelector<HTMLButtonElement>('[data-ref="extraEquipDeer"]')!;
    deer.addEventListener('click', async () => {
      deer.disabled = true;
      try { await this.callbacks.onToggleDeerMemory(); }
      catch { this.showToast('未能更新番外入瓶，請重試。'); }
      finally { deer.disabled = false; }
    });
    for (const activity of Object.keys(birdPhotoTitles) as BirdPhotoActivity[]) {
      this.rootEl.querySelector('[data-bird-photo="' + activity + '"]')?.addEventListener('click', () => {
        this.callbacks.onArmBirdPhoto(activity);
      });
    }
    this.rootEl.querySelector('[data-ref="findResidentBird"]')?.addEventListener('click', () => {
      const save = this.latestSave;
      if (!save?.duskBirdResident) return;
      const target = save.duskBirdResident.bottle;
      this.closeDrawerForScene();
      if (activeBottleId(save) !== target) {
        void this.callbacks.onSwitchBottle(target);
      } else {
        this.callbacks.onFindBird();
      }
    });
    for (const button of this.rootEl.querySelectorAll('[data-restore-garden-view]')) {
      button.addEventListener('click', () => {
        this.callbacks.onPlayUiTap?.();
        this.callbacks.onRestoreGardenView();
      });
    }
    this.collectVisitorBtn.addEventListener('click', () => this.callbacks.onCollectNextVisitor());
    this.rootEl.querySelector('[data-ref="tidalBottle"]')?.addEventListener('click', () => this.callbacks.onOpenTidalBottle?.());
    this.rootEl.querySelector('[data-ref="cloudNest"]')?.addEventListener('click', () => this.callbacks.onOpenCloudNest?.());
    this.originalBottleBtn.addEventListener('click', () => void this.callbacks.onSwitchBottle('original'));
    this.secondBottleBtn.addEventListener('click', () => void this.callbacks.onSwitchBottle('second'));
    this.buyBottleBtn.addEventListener('click', () => {
      if (!this.latestSave || this.latestSave.bottlePair) return;
      if (this.latestSave.resources.bioEssence < SECOND_BOTTLE_PRICE) {
        this.showToast(`需要 ${SECOND_BOTTLE_PRICE.toLocaleString()} BE 購買空瓶`);
        return;
      }
      if (window.confirm(`花費 ${SECOND_BOTTLE_PRICE.toLocaleString()} BE 購買第二瓶？原始瓶會完整保留。`)) {
        void this.callbacks.onBuyBottle();
      }
    });
    this.soundBtnEl.addEventListener('click', () => {
      const enabled = this.callbacks.onToggleSound();
      this.updateSoundButtonState(enabled);
      this.showToast(enabled ? '🎵 療癒音效與環境音已開啟' : '🔇 已切換為靜音模式');
    });

    this.ambienceSelectEl.addEventListener('change', async () => {
      const nextMode = this.ambienceSelectEl.value as AmbienceMode;
      if (this.latestSave) {
        const { unlocked, lockedHints } = getUnlockedAmbiences(
          this.latestSave.cards,
          this.latestEnvStats
        );
        if (!unlocked.includes(nextMode)) {
          this.ambienceSelectEl.value = this.latestSave.ambience;
          this.showToast(`🔒 尚未解鎖：${lockedHints[nextMode] ?? '達成更多生態條件後開放'}`);
          return;
        }
      }
      this.callbacks.onPlayUiTap?.();
      await this.callbacks.onChangeAmbience(nextMode);
    });

    this.buildBarEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-build-id]');
      if (!btn?.dataset.buildId) return;
      this.callbacks.onPlayUiTap?.();
      this.callbacks.onSelectBuildFacility(btn.dataset.buildId as FacilityId);
    });

    this.upgradeTileBtnEl.addEventListener('click', async () => {
      if (!this.inspectedTile) return;
      await this.callbacks.onUpgradeTile(this.inspectedTile);
    });

    this.moveTileBtnEl.addEventListener('click', () => {
      if (!this.inspectedTile) return;
      this.callbacks.onPlayUiTap?.();
      this.callbacks.onStartMoveTile(this.inspectedTile);
    });

    this.removeTileBtnEl.addEventListener('click', async () => {
      if (!this.inspectedTile) return;
      await this.callbacks.onRemoveTile(this.inspectedTile);
    });

    this.cancelInspectBtnEl.addEventListener('click', () => {
      this.callbacks.onPlayUiTap?.();
      this.setInspectedTile(null);
    });

    this.layoutModeBtnEl.addEventListener('click', () => this.callbacks.onToggleLayoutEditing());

    this.undoBtnEl.addEventListener('click', async () => {
      await this.callbacks.onUndo();
    });

    const toggleBtn = this.rootEl.querySelector('[data-ref="drawerToggle"]') as HTMLButtonElement;
    // 展開抽屜時捲動歸零
    toggleBtn.addEventListener('click', () => {
      this.callbacks.onPlayUiTap?.();
      this.setDrawerCollapsed(!this.isDrawerCollapsed);
    });

    this.resonanceSectionEl.addEventListener('click', async (e) => {
      const target = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
      const id = target?.dataset.resonanceId;
      if (!isResonanceCard(id) || target?.disabled) return;
      this.callbacks.onPlayUiTap?.();
      await this.callbacks.onToggleResonanceCard(id);
    });

    this.albumTabsEl.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-album-id]');
      const albumId = target?.dataset.albumId;
      if (!albumId || !isCardAlbumTabId(albumId)) return;
      this.callbacks.onPlayUiTap?.();
      this.activeAlbumId = albumId;
      if (this.latestSave) {
        this.renderCollectionContent(this.latestSave);
      }
    });

    this.cardListEl.addEventListener('click', async (e) => {
      const watch=(e.target as HTMLElement).closest<HTMLElement>('[data-watch-white-fox], [data-watch-frost-fairy], [data-watch-fenrir]');
      if (watch) {
        this.callbacks.onPlayUiTap?.();
        this.closeDrawerForScene();
        const toolbar=this.rootEl.querySelector('.bg-workshop-toolbar')?.getBoundingClientRect();
        const drawer=this.rootEl.querySelector('[data-ref="drawerToggle"]')?.getBoundingClientRect();
        const show=watch.hasAttribute('data-watch-fenrir')?this.callbacks.onWatchFenrir:
          watch.hasAttribute('data-watch-frost-fairy')?this.callbacks.onWatchFrostFairy:this.callbacks.onWatchWhiteFox;
        show({
          top:toolbar?.bottom??0,bottom:drawer?.top??innerHeight
        });
        return;
      }
      const storyBtn=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-card-story]');
      const chapter=storyBtn?.dataset.cardStory;
      if(storyBtn&&isCardStoryId(chapter)&&this.latestSave&&canPlayChapter(chapter,this.latestSave.cards)){
        const allowed = isBottleChapter(chapter) ? availableBottleChapterRoutes(chapter,this.latestSave.tiles,this.latestSave.ambience,
          TERRARIUM_CONFIG.gridSize,this.latestSave.cardStoryShelf?.[chapter]) : undefined;
        if (allowed?.length===0) return;
        this.callbacks.onPlayUiTap?.();
        const origin=storyBtn.dataset.storyCard;
        this.storyReader.open(chapter,false,()=>this.cardListEl.querySelector<HTMLElement>(`[data-card-story="${chapter}"][data-story-card="${origin}"]`)?.focus({preventScroll:true}),allowed);
        return;
      }
      const flavorBtn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-view-flavor]');
      if (flavorBtn?.dataset.viewFlavor && this.latestSave) {
        const card = TERRARIUM_CONFIG.cards.find((c) => c.id === flavorBtn.dataset.viewFlavor);
        if (card?.flavor) {
          this.callbacks.onPlayUiTap?.();
          const currentStars = (this.latestSave.cards[card.id]?.stars || 1) as 1 | 2 | 3;
          this.showUnlockModal({
            title: `${card.flavor.portraitTag} ${card.flavor.speaker}（${card.code}）`,
            badge: `${card.rarity} · ${'★'.repeat(currentStars)}${'☆'.repeat(3 - currentStars)}`,
            description: card.id === CAT_CARD && this.latestSave.cardResonance?.sawMoonlitSpring
              ? card.flavor.quote + '\n\n泉邊心聲：' + MOONLIT_SPRING_VOICE : card.flavor.quote,
            rewardText: card.starBonuses[currentStars].summary,
            imageUrl: card.flavor.imageUrl,
            maxStarArt: getMaxStarArt(card.id, this.latestSave.cards[card.id])
          });
        }
        return;
      }

      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-upgrade-card]');
      if (btn?.dataset.upgradeCard) await this.callbacks.onUpgradeCard(btn.dataset.upgradeCard);
    });

    this.starArtToggleEl.addEventListener('click', () => {
      const view = this.modalStarArt;
      if (!view) return;
      this.callbacks.onPlayUiTap?.();
      view.showingAlternate = !view.showingAlternate;
      this.modalArtEl.src = view.showingAlternate ? view.art.imageUrl : view.original;
      this.modalArtEl.classList.toggle('is-max-star-art', view.showingAlternate);
      this.modalArtEl.alt = view.showingAlternate ? view.art.alt : '記憶卡原立繪';
      this.starArtCaptionEl.hidden = !view.showingAlternate;
      this.starArtToggleEl.textContent = view.showingAlternate ? '翻回原立繪' : '翻看隱藏立繪';
    });

    this.claimBtnEl.addEventListener('click', async () => {
      if (this.claimBtnEl.disabled) return;
      this.callbacks.onPlayUiTap?.();
      if (this.claimBtnEl.dataset.mode === 'unlock') {
        this.claimBtnEl.dataset.mode = 'offline';
        this.claimBtnEl.textContent = '收下精華';
        this.modalTitleEl.textContent = '🌿 微森離線結算';
        this.modalRewardLabelEl.textContent = '獲得生態精華（BE）';
        this.modalArtEl.classList.add('is-hidden');
        this.hideOfflineModal();
        return;
      }
      this.claimBtnEl.disabled = true;
      this.claimBtnEl.textContent = '儲存中…';
      try {
        await this.callbacks.onClaimOfflineReward();
      } catch (err) {
        console.warn('離線精華領取失敗:', err);
        this.claimBtnEl.textContent = '未入帳，點此重試';
      } finally {
        this.claimBtnEl.disabled = false;
        if (this.claimBtnEl.textContent === '儲存中…') this.claimBtnEl.textContent = '收下精華';
      }
    });
  }

  public showToast(message: string): void {
    const toast = this.collectionReaderEl.open ? this.collectionToastEl : this.toastEl;
    const other = toast === this.toastEl ? this.collectionToastEl : this.toastEl;
    other.classList.add('is-hidden');
    toast.textContent = message;
    toast.classList.remove('is-hidden');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      toast.classList.add('is-hidden');
      toast.textContent = '';
    }, 2600);
  }

  public setInspectedTile(tile: PlacedTile | null): void {
    this.inspectedTile = tile;
    if (this.latestSave) {
      this.renderInspector(this.latestSave);
    }
  }

  public render(params: {
    save: GameSaveData;
    envStats: EnvironmentStats;
    bePerMinute: number;
    selectedBuildFacility?: FacilityId;
    canUndo?: boolean;
    visitorCount: number;
  }): void {
    this.latestSave = params.save;
    this.latestEnvStats = params.envStats;

    const modifiers = aggregateCardAndAlbumModifiers(params.save.cards);
    const { unlocked } = getUnlockedAmbiences(params.save.cards, params.envStats);

    this.journey.updateGuide(params.save);
    const bottle = activeBottleId(params.save);
    this.originalBottleBtn.setAttribute('aria-pressed', String(bottle === 'original'));
    this.secondBottleBtn.setAttribute('aria-pressed', String(bottle === 'second'));
    this.secondBottleBtn.hidden = !params.save.bottlePair;
    this.buyBottleBtn.hidden = Boolean(params.save.bottlePair);
    this.buyBottleBtn.classList.toggle('is-unaffordable', params.save.resources.bioEssence < SECOND_BOTTLE_PRICE);
    this.emptyBottleHint.hidden = bottle !== 'second' || params.save.tiles.length !== 0;

    this.beValueEl.textContent = params.save.resources.bioEssence.toLocaleString();
    this.beRateEl.textContent = `+${params.bePerMinute.toFixed(2)} / 分`;

    for (const opt of Array.from(this.ambienceSelectEl.options)) {
      const mode = opt.value as AmbienceMode;
      const isOpen = unlocked.includes(mode);
      opt.textContent = isOpen ? AMBIENCE_LABELS[mode] : `🔒 ${AMBIENCE_LABELS[mode]}`;
    }
    this.ambienceSelectEl.value = params.save.ambience;

    this.statVerdureEl.textContent = String(params.envStats.verdure);
    this.statMoistureEl.textContent = String(params.envStats.moisture);
    this.statAetherEl.textContent = String(params.envStats.aether);

    const harmonyBonusPct = Math.round(
      Math.min(modifiers.harmonyBonusCap, params.envStats.harmony / TERRARIUM_CONFIG.harmonyDivisor) * 100
    );
    this.statHarmonyEl.textContent = `${params.envStats.harmony} (+${harmonyBonusPct}%)`;

    this.tracker.render(params.save);
    this.undoBtnEl.disabled = !params.canUndo;
    this.collectVisitorBtn.hidden = params.visitorCount === 0;
    this.collectVisitorBtn.textContent = `✨ 收氣泡 ${params.visitorCount}`;
    this.collectVisitorBtn.setAttribute('aria-label', `收集下一個訪客氣泡，還有 ${params.visitorCount} 個`);

    const availableFacilities = getAvailableBuildFacilities(params.save);
    this.buildBarEl.innerHTML = availableFacilities
      .map((def) => {
        const lv1 = def.levels[1];
        const cat = getFacilityCategoryLabel(def.category);
        const cost = getDiscountedCost(lv1.upgradeCostBe, modifiers.upgradeCostDiscount);
        const affordable = params.save.resources.bioEssence >= cost;
        const isSelected = def.id === params.selectedBuildFacility;
        const prefix = def.unlockRequiredBlueprintId ? '✨' : '';
        return `<button type="button" class="bg-build-btn ${isSelected ? 'is-selected' : ''} ${
          affordable ? '' : 'is-unaffordable'
        }" data-build-id="${def.id}">
          <div>${prefix}${lv1.name}</div>
          <div style="opacity:0.85">${cat} · ${cost} BE</div>
        </button>`;
      })
      .join('');

    if (this.inspectedTile) {
      const latestTile =
        params.save.tiles.find(
          (t) => t.x === this.inspectedTile?.x && t.y === this.inspectedTile?.y
        ) ?? null;
      this.inspectedTile = latestTile;
    }
    this.renderInspector(params.save);

    const unlockedCards = MAIN_CARD_IDS.filter(id => params.save.cards[id]?.unlocked).length;
    const postcardIds = new Set((params.save as SaveWithPostcards).unlockedPostcardIds);
    const unlockedPostcards = POSTCARD_CATALOG.filter(card => postcardIds.has(card.id)).length;

    this.drawerCountEl.textContent =
      `卡 ${unlockedCards}/${MAIN_CARD_IDS.length} · ✉️ ${unlockedPostcards}/${POSTCARD_CATALOG.length}`;

    const observed = OBSERVATION_NOTES.filter(({kind}) => Boolean(params.save.observations?.[kind])).length;
    const count = observed + '/' + OBSERVATION_NOTES.length;
    if (this.observationCountEl.textContent !== count) this.observationCountEl.textContent = count;
    const progress = '已觀察 ' + count;
    if (this.observationReaderCountEl.textContent !== progress) this.observationReaderCountEl.textContent = progress;
    if (this.observationReaderEl.open) this.refreshObservationReader(params.save);
    if (this.collectionReaderEl.open) this.renderCollectionContent(params.save);
  }

  public setHomecomingArmed(armed: boolean): void {
    this.homecomingArmed = armed;
    if (this.observationReaderEl.open && this.latestSave) {
      this.journey.updateTheme(this.latestSave, armed);
    }
  }

  private setDrawerCollapsed(collapsed: boolean): void {
    this.isDrawerCollapsed = collapsed;
    this.drawerEl.classList.toggle('is-collapsed', collapsed);
    this.rootEl.querySelector('[data-ref="drawerToggle"]')?.setAttribute('aria-expanded', String(!collapsed));
    if (collapsed) this.setBackupOpen(false);
  }

  private setBackupOpen(open: boolean): void {
    this.backupOpen = open;
    this.drawerBodyEl.hidden = !open;
    const button = this.drawerEl.querySelector('[data-ref="openBackup"]')!;
    button.setAttribute('aria-expanded', String(open));
    button.classList.toggle('is-active', open);
    this.drawerBodyEl.scrollTop = 0;
  }

  private openCollection(view: CollectionView, opener: HTMLElement): void {
    if (!this.latestSave || this.collectionReaderEl.open) return;
    this.callbacks.onPlayUiTap?.();
    this.collectionOpener = opener;
    this.setCollectionView(view);
    this.collectionReaderEl.showModal();
    this.collectionReaderEl.scrollTop = 0;
    this.collectionReaderEl.querySelector<HTMLElement>('[data-ref="closeCollection"]')?.focus({ preventScroll: true });
  }

  private setCollectionView(view: CollectionView): void {
    if (view !== 'postcards') this.postcardAlbum.leave();
    this.collectionView = view;
    this.collectionToastEl.classList.add('is-hidden');
    this.collectionToastEl.textContent = '';
    const isResonance = view === 'resonance';
    const reader = this.collectionReaderEl;
    reader.querySelector('[data-ref="collectionTitle"]')!.textContent = isResonance ? '卡片入瓶' : '收藏';
    reader.querySelector<HTMLElement>('[data-ref="resonanceDock"]')!.hidden = !isResonance;
    reader.querySelector<HTMLElement>('[data-ref="collectionNav"]')!.hidden = isResonance;
    for (const btn of reader.querySelectorAll<HTMLButtonElement>('[data-collection-view]')) {
      const active = btn.dataset.collectionView === view;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    this.cardsSectionEl.hidden = view !== 'cards';
    this.postcardsSectionEl.hidden = view !== 'postcards';
    this.resonanceSectionEl.hidden = !isResonance;
    if (this.latestSave) this.renderCollectionContent(this.latestSave);
    reader.scrollTop = 0;
  }

  private renderInspector(save: GameSaveData): void {
    if (!this.inspectedTile) {
      this.inspectorEl.classList.add('is-hidden');
      return;
    }

    const spec = getFacilitySpec(this.inspectedTile.facilityId, this.inspectedTile.level);
    this.inspectorTitleEl.textContent = `${spec.name}（Lv.${this.inspectedTile.level}）`;

    const statsEntries = Object.entries(spec.stats)
      .filter(([, val]) => typeof val === 'number' && val > 0)
      .map(
        ([key, val]) =>
          `${key === 'verdure' ? '綠意' : key === 'moisture' ? '水氣' : key === 'aether' ? '靈氣' : '和諧'}+${val}`
      );
    const statsText = statsEntries.length > 0 ? ` · ${statsEntries.join(' ')}` : '';
    this.inspectorSubEl.textContent = `(${this.inspectedTile.x},${this.inspectedTile.y}) · ${spec.baseBePerMin} BE/分${statsText}`;

    const tree = this.inspectedTile;
    const panel = this.inspectorEl.querySelector<HTMLElement>('[data-tree-growth]')!;
    panel.hidden = tree.facilityId !== 'ancient_tree';
    if (!panel.hidden) {
      panel.querySelector<HTMLButtonElement>('[data-tree-stop]')!.hidden = !tree.treeGrowth;
      const neighbours = growthNeighbours(save.tiles, tree);
      const otherTree = save.tiles.some(t => t !== tree && t.treeGrowth && (t.x !== tree.x || t.y !== tree.y));
      const note = panel.querySelector<HTMLElement>('[data-tree-growth-note]')!;
      const caption = tree.treeGrowth ? treeGrowthStage(tree.treeGrowth, Date.now())
        : otherTree ? '這瓶已有一棵正在養成的古木。'
        : neighbours.moss || neighbours.amber ? '選一側開始養成，約 20 分鐘成形。不扣 BE。'
        : '讓泉眼或暖燈和古木上下、左右相鄰，就能開始養成。';
      if (note.textContent !== caption) note.textContent = caption;
      for (const kind of GROWTH_KEYS) {
        const button = panel.querySelector<HTMLButtonElement>(`[data-tree-choice="${kind}"]`)!;
        const side = neighbours[kind];
        const current = tree.treeGrowth?.preferred === kind && tree.treeGrowth?.target === kind;
        button.hidden = !side || otherTree;
        button.disabled = current;
        const label = side ? `${GROWTH_NAMES[kind]}（${SIDE_NAMES[side]}）${current ? ' ✓' : ''}` : GROWTH_NAMES[kind];
        if (button.textContent !== label) button.textContent = label;
      }
    }

    this.moveTileBtnEl.textContent = isFullFacilityLayout(save.tiles, TERRARIUM_CONFIG.gridSize) ? '交換' : '移動';
    if (isBlueprintFacility(this.inspectedTile.facilityId)) {
      this.upgradeTileBtnEl.textContent = '特殊藍圖';
      this.upgradeTileBtnEl.disabled = true;
    } else if (this.inspectedTile.level >= 3) {
      this.upgradeTileBtnEl.textContent = '已滿級';
      this.upgradeTileBtnEl.disabled = true;
    } else {
      const nextLv = (this.inspectedTile.level + 1) as 2 | 3;
      const nextSpec = getFacilitySpec(this.inspectedTile.facilityId, nextLv);
      const modifiers = aggregateCardAndAlbumModifiers(save.cards);
      const cost = getDiscountedCost(nextSpec.upgradeCostBe, modifiers.upgradeCostDiscount);
      this.upgradeTileBtnEl.textContent = `升 Lv.${nextLv} (${cost})`;
      this.upgradeTileBtnEl.disabled = save.resources.bioEssence < cost;
    }

    this.inspectorEl.classList.remove('is-hidden');
  }

  private buildAlbumSignature(save: GameSaveData, albumId: CardAlbumTabId): string {
    const { cardIds } = cardAlbumTab(albumId);
    const cardPart = cardIds
      .map((id) => {
        const report = getCardProgressReport(id, save);
        const st = save.cards[id];
        return `${id}:${st?.unlocked ? 1 : 0}:${st?.stars ?? 0}:${st?.shards ?? 0}:${st?.clicksOrEvents ?? 0}:${report?.conditionsMet ? 1 : 0}`;
      })
      .join('|');
    return `cards:${albumId}:${cardPart}`;
  }

  private renderCollectionContent(save: GameSaveData): void {
    const isPostcards = this.collectionView === 'postcards';
    if (this.collectionView === 'resonance') {
      this.renderResonance(save);
      return;
    }
    if (isPostcards) {
      this.postcardAlbum.update(save);
      return;
    }

    this.renderExtraMemories(save);
    this.memoryFilter.update();
    this.seasonalCollection.update(save.seasonalCollection, save.resources.bioEssence);

    const nextSignature = this.buildAlbumSignature(save, this.activeAlbumId) + '|' +
      STORY_IDS.map(id=>canPlayChapter(id,save.cards)+':'+((id==='moon'?save.cardStory:save.cardStoryShelf?.[id])?.seen.join(',')??'')).join('|') + '|' +
      bottleChapterSignature(save.tiles,save.ambience,TERRARIUM_CONFIG.gridSize);
    if (nextSignature === this.lastRenderedCollectionSignature) return;
    this.lastRenderedCollectionSignature = nextSignature;
    this.renderAlbumDrawer(save);
  }

  private renderResonance(save: GameSaveData): void {
    const bottle = activeBottleId(save);
    const slots = save.cardResonance?.bottles[bottle] ?? [];
    const setText = (el: Element, text: string) => { if (el.textContent !== text) el.textContent = text; };
    setText(this.collectionReaderEl.querySelector('[data-ref="resonanceBottle"]')!, bottle === 'original' ? '原始瓶' : '第二瓶');
    setText(this.collectionReaderEl.querySelector('[data-ref="resonanceCount"]')!, slots.length + ' / ' + RESONANCE_SLOT_LIMIT);
    for (const slot of this.collectionReaderEl.querySelectorAll<HTMLElement>('[data-resonance-slot]')) {
      const id = slots[Number(slot.dataset.resonanceSlot)];
      setText(slot, TERRARIUM_CONFIG.cards.find(card => card.id === id)?.name ?? '空槽');
    }
    const ready = readyResonanceRecipe(save.tiles, save.ambience, slots, TERRARIUM_CONFIG.gridSize);
    for (const recipe of RESONANCE_RECIPES) {
      const el = this.resonanceSectionEl.querySelector<HTMLElement>(`[data-resonance-recipe="${recipe.id}"]`)!;
      const paired = recipe.cards.every(id => slots.includes(id));
      const active = ready === recipe.id;
      el.dataset.ready = String(active);
      setText(el.querySelector('[data-resonance-status]')!, active ? '準備就緒' : paired ? '等天候或地形' : '尚未配對');
    }
    for (const btn of this.resonanceSectionEl.querySelectorAll<HTMLButtonElement>('[data-resonance-id]')) {
      const id = btn.dataset.resonanceId;
      if (!isResonanceCard(id)) continue;
      const unlocked = Boolean(save.cards[id]?.unlocked);
      const selected = slots.includes(id);
      const full = slots.length >= RESONANCE_SLOT_LIMIT && !selected;
      const name = TERRARIUM_CONFIG.cards.find(card => card.id === id)!.name;
      btn.disabled = !unlocked || full;
      btn.setAttribute('aria-pressed', String(selected));
      btn.setAttribute('aria-label', !unlocked ? name + '尚未解鎖' : selected ? '收回' + name : full ? name + '：瓶內已滿' : name + '入瓶');
      btn.classList.toggle('is-active', selected);
      setText(btn, !unlocked ? '尚未解鎖' : selected ? '收回' : full ? '瓶內已滿' : '放入');
    }
    this.resonanceSectionEl.querySelector<HTMLElement>('[data-ref="resonanceVoice"]')!.hidden =
      !save.cardResonance?.sawMoonlitSpring;
  }

  private openObservationReader(fromGuide = false): boolean {
    if (!this.latestSave) return false;
    if (this.observationReaderEl.open) return true;
    this.observationOpener = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    if (fromGuide) this.observationFilter.showAll();
    this.refreshObservationReader(this.latestSave);
    this.observationReaderEl.showModal();
    this.observationReaderEl.querySelector<HTMLElement>('[data-ref="closeObservationReader"]')?.focus({ preventScroll: true });
    this.observationReaderEl.scrollTop = 0;
    if (fromGuide) {
      const frog = this.observationSectionEl.querySelector<HTMLElement>('[data-observation-kind="frog"]');
      const header = this.observationReaderEl.querySelector<HTMLElement>('[data-ref="observationReaderHeader"]');
      if (frog && header) {
        this.observationReaderEl.scrollTop = frog.getBoundingClientRect().top -
          this.observationReaderEl.getBoundingClientRect().top - header.offsetHeight - 12;
      }
    }
    return true;
  }

  private refreshObservationReader(save: GameSaveData): void {
    this.journey.updateTheme(save, this.homecomingArmed);
    this.renderObservations(save);
    this.observationFilter.update();
  }

  private renderObservations(save: GameSaveData): void {
    const readyHints = readyObservationHints(save.tiles, save.ambience, TERRARIUM_CONFIG.gridSize);
    const setText = (el: Element, value: string) => {
      if (el.textContent !== value) el.textContent = value;
    };

    const visit = planGardenVisitor(save.tiles, save.ambience, TERRARIUM_CONFIG.gridSize);
    const ready = this.observationSectionEl.querySelector<HTMLElement>('[data-ref="gardenVisitReady"]')!;
    ready.hidden = !visit;
    const bannerButton = ready.querySelector<HTMLButtonElement>('[data-find-garden]')!;
    bannerButton.dataset.findGarden = visit?.kind ?? '';
    setText(ready.querySelector('[data-ref="gardenVisitClue"]')!,
      GARDEN_VISITOR_NOTES.find(note => note.kind === visit?.kind)?.clue ?? '');

    const residence = save.duskBirdResident;
    const residentNote = this.observationSectionEl.querySelector<HTMLElement>('[data-ref="residentBirdNote"]')!;
    residentNote.hidden = !residence;
    if (residence) {
      const progress = extraMemoryProgress(save.extraMemories, save.observations);
      setText(residentNote.querySelector('[data-ref="extraBirdJournal"]')!, progress.bird
        ? '番外卡《黃昏的兩封信》已解鎖。'
        : `番外記憶：送葉 ${progress.deliver ? '已記錄' : '待拍攝'}，洗羽 ${progress.bathe ? '已記錄' : '待拍攝'}。`);
      const routine = planResidentBird(residence, activeBottleId(save), save.tiles, save.ambience, TERRARIUM_CONFIG.gridSize);
      const home = residence.bottle === 'original' ? '原始瓶' : '第二瓶';
      setText(residentNote.querySelector('[data-ref="residentBirdText"]')!,
        `住在${home}。` + (routine ? birdRoutineText(routine) : '牠沒有跟過來，回原本那瓶就能看牠。'));
      setText(residentNote.querySelector('[data-ref="findResidentBird"]')!, routine ? '回瓶景找牠' : '切到' + home);
      residentNote.querySelector<HTMLElement>('[data-ref="birdPhotoHint"]')!.hidden = !routine;
      residentNote.querySelector<HTMLElement>('[data-ref="birdPhotoChoices"]')!.hidden = !routine;
      for (const activity of Object.keys(birdPhotoTitles) as BirdPhotoActivity[]) {
        const button = residentNote.querySelector<HTMLButtonElement>('[data-bird-photo="' + activity + '"]')!;
        button.disabled = !routine?.stops.some(stop => stop.activity === activity);
      }
    }

    for (const note of OBSERVATION_NOTES) {
      const card = this.observationSectionEl.querySelector<HTMLElement>(`[data-observation-kind="${note.kind}"]`)!;
      const focus = card.querySelector<HTMLButtonElement>('[data-find-garden]');
      if (focus) focus.hidden = visit?.kind !== note.kind;
      const entry = save.observations?.[note.kind];
      renderPlate(card, note, Boolean(entry));
      setText(card.querySelector('[data-ref="observationStatus"]')!, entry ? '已觀察' : '尚未觀察');
      card.classList.toggle('is-observed', Boolean(entry));
      card.querySelector<HTMLElement>('[data-ref="observationHint"]')!.hidden = Boolean(entry);
      card.querySelector<HTMLElement>('[data-ref="observationSighting"]')!.hidden = !entry;
      const meta = card.querySelector<HTMLElement>('[data-ref="observationMeta"]')!;
      meta.hidden = !entry;
      if (entry) {
        const date = new Date(entry.firstSeenAt).toLocaleDateString('zh-TW');
        setText(meta, `${entry.bottle === 'original' ? '原始瓶' : '第二瓶'} · ${note.weather} · ${date}`);
      } else {
        setText(card.querySelector('[data-ref="observationHintText"]')!,
          readyHints[note.kind] ?? note.hint);
      }
    }
  }

  private renderExtraMemories(save: GameSaveData): void {
    const box = this.rootEl.querySelector<HTMLDetailsElement>('[data-ref="extraMemories"]')!;
    const detail = extraMemoryProgress(save.extraMemories, save.observations);
    const set = (ref: string, text: string) => {
      const node = box.querySelector<HTMLElement>(`[data-ref="${ref}"]`)!;
      if (node.textContent !== text) node.textContent = text;
    };
    const chapters = renderExtraMemoryChapters(box, save, box.open);
    set('extraCount', `${Number(detail.bird) + Number(detail.deer) + chapters}/${EXTRA_MEMORY_TOTAL}`);
    set('extraBirdStatus', detail.bird ? '已解鎖，兩封信都收到了。'
      : `暖燈送葉：${detail.deliver ? '已記錄' : '待拍攝'} · 泉邊洗羽：${detail.bathe ? '已記錄' : '待拍攝'}`);
    set('extraDeerStatus', detail.deer ? '已解鎖，手札的露珠鹿觀察已計入。' : '尚未解鎖。讓雨後水窪同時鄰接泉眼、古樹與暖燈，看看倒影。');
    for (const [slug, open] of [['two-dusk-letters', detail.bird], ['after-the-rain', detail.deer]] as const) {
      const img = box.querySelector<HTMLImageElement>(`[data-extra-art="${slug}"]`)!;
      const card = img.closest<HTMLElement>('[data-extra-memory-card]')!;
      if (card.dataset.collected !== String(open)) card.dataset.collected = String(open);
      img.hidden = !open;
      if (!open) img.removeAttribute('src');
      else if (box.open && !img.hasAttribute('src')) img.src = (import.meta.env.BASE_URL ?? '/') + 'art/extra-memories/' + slug + '.webp';
    }
    const button = box.querySelector<HTMLButtonElement>('[data-ref="extraEquipDeer"]')!;
    button.hidden = !detail.deer;
    box.querySelector<HTMLElement>('[data-ref="extraDeerHint"]')!.hidden = !detail.deer;
    const equipped = Boolean(save.extraMemories?.deerBottles?.[activeBottleId(save)]);
    button.setAttribute('aria-pressed', String(equipped));
    set('extraEquipDeer', equipped ? '收回露珠鹿番外卡' : '露珠鹿入瓶');
  }

  private renderAlbumDrawer(save: GameSaveData): void {
    const isBonus = this.activeAlbumId === BONUS_ALBUM_ID;
    const { cardIds, reward } = cardAlbumTab(this.activeAlbumId);
    this.albumTabsEl.querySelectorAll<HTMLButtonElement>('[data-album-id]').forEach((tab) => {
      const active = tab.dataset.albumId === this.activeAlbumId;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', String(active));
    });

    const unlocked = cardIds.filter(id => save.cards[id]?.unlocked).length;
    this.albumRewardEl.textContent = reward
      ? `${unlocked === cardIds.length ? '✅ 已集滿' : `🎁 套組進度 (${unlocked}/${cardIds.length})`}：${reward.name} — ${reward.description}`
      : `番外卡 ${unlocked}/${cardIds.length} · 不計入主卡套組`;

    const cardsHtml = cardIds
      .map((cardId) => {
        const report = getCardProgressReport(cardId, save);
        if (!report) return '';

        const {
          card,
          state,
          conditionsMet,
          unmetReasons,
          canUpgradeStarNow,
          nextStarRequiredShards
        } = report;

        const portraitBadge = state.unlocked && card.flavor ? card.flavor.portraitTag : '🫧';
        const starsText = state.unlocked
          ? '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars)
          : '未解鎖';
        const bonusSummary =
          state.stars > 0
            ? card.starBonuses[state.stars as 1 | 2 | 3].summary
            : card.starBonuses[1].summary;

        const thumbHtml =
          state.unlocked && card.flavor?.imageUrl
            ? `<img class="bg-card-thumb" src="${card.flavor.imageUrl}" alt="${card.name}" />`
            : `<div class="bg-card-thumb-locked">${portraitBadge}</div>`;

        const mythical = isMythicalVisitor(card.id);
        const habitat = isBonus ? BONUS_CARD_HABITATS[card.id] : undefined;
        const conditionLine = state.unlocked || mythical
          ? ''
          : `<div class="bg-card-desc" style="color:${conditionsMet ? '#6ee7b7' : '#fcd34d'}">${
              conditionsMet
                ? `✨ 條件已達標 · 進度 ${state.clicksOrEvents}/${card.trigger.requiredClicksOrEvents}`
                : `🔒 ${unmetReasons[0] ?? '條件尚未齊全'}`
            }</div>`;

        const flavorQuoteHtml =
          state.unlocked && card.flavor
            ? `<div class="bg-card-quote" style="border-left: 3px solid ${card.flavor.accentColor};">
                <strong>${card.flavor.speaker}</strong>：${card.flavor.quote}
              </div>`
            : '';

        const maxStarArt = getMaxStarArt(card.id, state);
        const viewFlavorBtnHtml =
          state.unlocked && card.flavor
            ? `<button type="button" class="bg-album-tab" style="flex:0;padding:4px 8px;font-size:11px" data-view-flavor="${card.id}">心聲卡</button>`
            : '';

        const starArtHint = maxStarArt
          ? '<div class="bg-card-desc bg-star-art-card-note">' +
            (maxStarArt.status === 'ready' ? '✦ 心聲卡可翻看隱藏立繪' : '◇ 3 星解鎖隱藏立繪') + '</div>'
          : '';

        const actionHtml = mythical
          ? `<span>${!state.unlocked ? '等待初見' : state.stars < 3 ? '觀察升星 · 不需碎片' : '已滿星'}</span>`
          : !state.unlocked
          ? `<span>進度 ${state.clicksOrEvents}/${card.trigger.requiredClicksOrEvents}</span>`
          : state.stars < 3
            ? `<button type="button" class="bg-btn-primary" data-upgrade-card="${card.id}" ${
                canUpgradeStarNow ? '' : 'disabled'
              }>升星（碎片 ${state.shards}/${nextStarRequiredShards}）</button>`
            : `<span>已滿星（碎片 ${state.shards}）</span>`;

        const story=!state.unlocked?'':chaptersForCard(card.id).map(storyId=>{
          const chapter=cardChapter(storyId);
          const record=storyId==='moon'?save.cardStory:save.cardStoryShelf?.[storyId];
          const line=record?chapter.routes[record.first]?.keepsake:undefined;
          const companion=chapter.card===card.id?chapter.guest:chapter.name;
          if(isBottleChapter(storyId)){
            const hints=bottleChapterHints(storyId);
            const routes=Object.keys(hints);
            const eligible=canPlayChapter(storyId,save.cards);
            const current=eligible ? planBottleChapter(storyId,save.tiles,save.ambience,TERRARIUM_CONFIG.gridSize) : undefined;
            const allowed=eligible ? availableBottleChapterRoutes(storyId,save.tiles,save.ambience,TERRARIUM_CONFIG.gridSize,record) : [];
            const count=record?.seen.length??0;
            return `<section class="bg-card-story-entry bg-bottle-story-entry">
              <strong>${chapter.title}</strong>
              <span class="bg-bottle-story-tag">瓶景短篇 · ${count}/${routes.length} 段</span>
              ${line?'<p class="bg-card-story-keepsake">卡背留話：「'+line+'」</p>':''}
              ${eligible?'<ul>'+routes.map(route=>{
                const read=record?.seen.includes(route);
                const tag=read?'已讀，可重讀':current===route?'這瓶現在可讀':'待發現';
                return '<li><span>'+chapter.routes[route].label+'</span><small>'+tag+'</small></li>';
              }).join('')+'</ul>':'<p>再收集'+companion+'，就能遇到這篇故事。</p>'}
              ${eligible && count<routes.length?'<details><summary>看瓶景條件</summary>'+routes.filter(route=>!record?.seen.includes(route)).map(route=>'<p><strong>'+chapter.routes[route].label+'：</strong>'+hints[route]+'</p>').join('')+'</details>':''}
              ${allowed.length?'<button type="button" class="bg-card-story-action" data-card-story="'+storyId+'" data-story-card="'+card.id+'">'+
                (current&&!record?.seen.includes(current)?'走進這一瓶的故事':'重讀瓶景短篇')+'</button>':''}
            </section>`;
          }
          return `
            <section class="bg-card-story-entry">
              <strong>${chapter.title}</strong>
              ${line?'<p class="bg-card-story-keepsake">卡背留話：「'+line+'」</p>':''}
              ${canPlayChapter(storyId,save.cards)?'<button type="button" class="bg-card-story-action" data-card-story="'+storyId+'" data-story-card="'+card.id+'">'+
                (record?'重讀這一篇':'今晚邀請')+'</button>':'<p>再收集'+companion+'，就能讀這篇故事。</p>'}
            </section>`;
        }).join('');
        return `
          <article class="bg-card-item ${state.unlocked ? 'is-unlocked' : ''}">
            <div class="bg-card-main-row">
              ${thumbHtml}
              <div class="bg-card-content">
                <div class="bg-card-header">
                  <span class="bg-card-title">${card.code} ${card.name} · ${starsText}</span>
                  <span class="bg-rarity-badge">${card.rarity}</span>
                </div>
                ${habitat ? `<div class="bg-card-habitat">出沒地：${habitat}</div>` : ''}
                <div class="bg-card-desc">${card.trigger.description}</div>
                ${conditionLine}
                ${card.id==='nine_tailed_fox' ? '<button type="button" class="bg-album-tab bg-track-entry" data-watch-white-fox>回瓶景看九尾狐</button>' : ''}
                ${card.id==='moonshadow_cat_spirit' ? '<div class="bg-card-habitat">雨夜裡在古樹和暖燈旁出沒的月影貓，就是牠。瓶景訪客和卡片分開解鎖。</div>' : ''}
                ${card.id==='fenrir' ? '<div class="bg-card-habitat">雪夜巡行：靠泉眼看倒影；兩格內有暖燈，就去燈下甩霜。</div><button type="button" class="bg-album-tab bg-track-entry" data-watch-fenrir>回瓶景看芬里爾</button>' : ''}
                ${card.id==='frost_crystal_fairy' ? '<div class="bg-card-habitat">訪客：霧靄晨曦或雨夜微光，有泉眼即可看見。</div><button type="button" class="bg-album-tab bg-track-entry" data-watch-frost-fairy>回瓶景看冰晶小仙子</button>' : ''}
                ${!state.unlocked && !mythical ? `<button type="button" class="bg-album-tab bg-track-entry" data-track-kind="card" data-track-id="${card.id}">追蹤此卡</button>` : ''}
                ${flavorQuoteHtml}
                ${starArtHint}
                <div class="bg-card-footer">
                  <span>${isBonus ? '' : '加成：'}${mythical && !state.unlocked ? '初見開卡，觀察行為解鎖隱藏立繪。' : bonusSummary}</span>
                  <div style="display:flex;gap:6px;align-items:center">
                    ${viewFlavorBtnHtml}
                    ${actionHtml}
                  </div>
                </div>
              </div>
            </div>
            ${story}
          </article>
        `;
      })
      .join('');

    this.cardListEl.innerHTML = cardsHtml;
  }

  private resetMaxStarArt(): void {
    this.modalStarArt = undefined;
    this.starArtToggleEl.hidden = true;
    this.starArtCaptionEl.hidden = true;
    this.starArtHintEl.hidden = true;
    this.modalArtEl.classList.remove('is-max-star-art');
    this.modalArtEl.alt = '記憶卡插畫';
  }

  public showOfflineModal(result: OfflineRewardResult): void {
    this.resetMaxStarArt();
    this.claimBtnEl.dataset.mode = 'offline';
    this.claimBtnEl.textContent = '收下精華';
    this.modalArtEl.classList.add('is-hidden');
    this.modalTitleEl.textContent = '🌿 微森離線結算';
    this.modalRewardLabelEl.textContent = '獲得生態精華（BE）';
    this.modalDetailEl.textContent =
      `離開 ${result.elapsedMinutes} 分鐘（有效結算 ${result.effectiveMinutes} 分鐘，上限 ${result.maxOfflineHours} 小時），` +
      `有效產出 ${result.bePerMinute.toFixed(2)} BE/分，離線效率 ${Math.round(result.offlineEfficiency * 100)}%。`;
    this.modalRewardEl.textContent = `+${result.rewardBe.toLocaleString()} BE`;
    this.modalBackdropEl.classList.remove('is-hidden');
  }

  // showUnlockModal 支援 focusX / focusY
  public showUnlockModal(params: {
    title: string;
    badge: string;
    description: string;
    rewardText: string;
    imageUrl?: string;
    focusX?: number;
    focusY?: number;
    maxStarArt?: MaxStarArtState;
  }): void {
    this.resetMaxStarArt();
    this.claimBtnEl.dataset.mode = 'unlock';
    this.claimBtnEl.textContent = '太棒了，繼續';
    if (params.imageUrl) {
      this.modalArtEl.src = params.imageUrl;
      this.modalArtEl.style.objectPosition = `${params.focusX ?? 50}% ${params.focusY ?? 25}%`;
      this.modalArtEl.classList.remove('is-hidden');
    } else {
      this.modalArtEl.classList.add('is-hidden');
    }
    if (params.maxStarArt?.status === 'locked') {
      this.starArtHintEl.hidden = false;
    } else if (params.maxStarArt?.status === 'ready' && params.imageUrl) {
      this.modalStarArt = { art: params.maxStarArt, original: params.imageUrl, showingAlternate: false };
      this.starArtToggleEl.textContent = '翻看隱藏立繪';
      this.starArtToggleEl.hidden = false;
      this.starArtCaptionEl.textContent = params.maxStarArt.title;
    }
    this.modalTitleEl.textContent = params.title;
    this.modalRewardLabelEl.textContent = '獲得生態加成';
    this.modalDetailEl.textContent = `${params.badge} · ${params.description}`;
    this.modalRewardEl.textContent = params.rewardText;
    this.modalBackdropEl.classList.remove('is-hidden');
    if (this.collectionReaderEl.open && !this.portraitReaderEl.open) {
      this.portraitReaderEl.append(this.modalBackdropEl);
      this.portraitReaderEl.showModal();
    }
  }

  public hideOfflineModal(): void {
    if (this.portraitReaderEl.open) {
      this.portraitReaderEl.close();
      this.rootEl.append(this.modalBackdropEl);
    }
    this.modalBackdropEl.classList.add('is-hidden');
    this.resetMaxStarArt();
  }
}
