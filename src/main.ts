import { chooseTreeGrowth, GROWTH_NAMES } from '@/engine/treeGrowth';
import { recallView, rememberView, type ViewBookmark } from '@/engine/viewBookmark';
import { SILVER_INVITE_NAME,purchaseSilverInvitation,quoteSilverInvitation,type SilverPlace,type SilverQuote } from '@/engine/silverInvitation';
import { planFenrirPatrol } from '@/engine/fenrirPatrol';
import { FROST_INVITE_NAME,purchaseFrostInvitation,quoteFrostInvitation,type FrostInviteChoice,type FrostInviteQuote } from '@/engine/frostInvitation';
import { planFrostFairyVisit } from '@/engine/frostFairyVisit';
import { FOX_INVITE_NAME, purchaseFoxInvitation, quoteFoxInvitation, type FoxInvitationQuote, type FoxInvitePlace } from '@/engine/foxInvitation';
import { planWhiteFoxWalk } from '@/engine/whiteFoxWalk';
import { MYTHICAL_VISITORS, mythicalCardStage, witnessMythicalVisitor, type MythicalId, type MythicalStage } from '@/engine/mythicalVisitors';
import { isBottleChapter, availableBottleChapterRoutes } from '@/engine/bottleStoryRoutes';
import { isStoryEnding, rememberCardStory } from '@/engine/cardStory';
import { canPlayChapter, completeChapter, isChapterRoute, type CardStoryId } from '@/engine/cardStoryBook';
import { planMoonshadowRoutine } from '@/engine/moonshadowRoutine';
import { suspendBubbleExpiry, resumeBubbleExpiry } from '@/engine/quietView';
import { applyPostcardDisplayAction } from '@/engine/postcardDisplay';
import { PostcardFramePanel, postcardIllustrationUrl } from '@/ui/postcardFramePanel';
import type { PostcardDisplayAction } from '@/engine/postcardDisplay';
import { prepareDraftApply, type BottleDraft } from '@/engine/bottleDraft';
import './ui/bottleDraft.css';
import { buyTidalBottle, collectTidalDiscovery, editTidalBottle, type TidalDiscoveryId, type TidalEdit } from '@/engine/tidalBottle';
import { TidalBottlePanel } from '@/ui/tidalBottle';
import { CloudNestPanel } from '@/ui/cloudNest';
import type { CloudNestSave } from '@/engine/cloudNest';
import { applySeasonalPurchase, type SeasonalAction } from '@/engine/seasonalCollection';
import { extraMemoryProgress, recordExtraPhoto, setDeerMemoryInBottle } from '@/engine/extraMemories';
import { extraMemoryCount } from '@/engine/extraMemoryCollection';
import { makeWaterDesign, planWaterDesign, storeWaterDesign, WATER_STYLES,
  type WaterDesign, type WaterDraft, type WaterStyle } from '@/engine/waterDesign';
import { birdPhotoTitles, planResidentBird, type BirdPhotoActivity, type BirdRoutine, type DuskBirdResident } from '@/engine/duskBirdResident';
import { BIRD_INVITATIONS, buyBirdInvitation, type BirdInviteChoice } from '@/engine/birdInvitations';
import type { FestivalAction, FestivalPoint } from '@/engine/mistFestival';
import { activeCommissionForWeather, applyCommissionAction, planCommission,
  type CommissionId, type CommissionPlan } from '@/engine/gardenCommission';
import { planBorrowedGlow } from '@/engine/borrowedGlow';
import { sameMoonshadowKeepsake, visibleMoonshadowKeepsake, type MoonshadowKeepsake } from '@/engine/moonshadowKeepsake';
import { planFullGardenLight } from '@/engine/fullGardenLight';
import { detectPairScene, toggleResonanceCard } from '@/engine/cardResonance';
import { planJournalStudies } from '@/engine/journalStudies';
import { recordObservations, type ObservationKind, type ObservationRecord } from '@/engine/observationJournal';
import './ui/gameHud.css';
import { Application } from 'pixi.js';
import { TerrariumSoundEngine } from '@/audio/soundEngine';
import { TERRARIUM_CONFIG } from '@/config/terrariumConfig';
import { recordCardInteraction, upgradeCardStar } from '@/engine/cardSystem';
import { activeBottleId, buySecondBottle, switchBottle, type BottleId } from '@/engine/bottleSystem';
import { detectHabitats } from '@/engine/habitatSystem';
import { homecomingStage } from '@/engine/bottleJourney';
import { planAfterRain } from '@/engine/afterRain';
import { applyDailyLoginBonus } from '@/engine/dailyBonus';
import {
  buildFacilityOnTile,
  FacilityId,
  isFullFacilityLayout,
  moveFacilityOnTile,
  removeFacilityOnTile,
  upgradeFacilityOnTile
} from '@/engine/facilityActions';
import {
  claimFieldPostcard,
  getPostcardBonusBePerMin,
  rollBubblePostcard,
  rollOfflinePostcard,
  SaveWithPostcards
} from '@/engine/postcardSystem';
import {
  aggregateCardAndAlbumModifiers,
  calculateBePerMinute,
  calculateEnvironmentStats,
  PlacedTile,
  type OfflineRewardResult
} from '@/engine/terrariumCalculator';
import {
  popUndoSnapshot,
  pushUndoSnapshot,
  UndoSnapshot
} from '@/engine/undoManager';
import { ActiveBubble, trySpawnBubble } from '@/engine/visitorSystem';
import { IsoTerrariumGrid } from '@/render/isoGrid';
import {
  claimOfflineReward,
  restoreVerifiedSave,
  loadGameFromIndexedDB,
  previewOfflineReward,
  saveGameToIndexedDB,
  withVisibleObservations
} from '@/storage/saveStorage';
import { BottleGroveHud } from '@/ui/gameHud';
import { ANIMATED_STYLES, applyDecorAction, layoutHitsLargeOrnament, ornamentCells, ornamentPlacementIssue, ornamentSpan, type AnimatedStyle, type DecorAction, type GardenOrnament } from '@/engine/bottleDecor';
import { BottleWorkshop, bottleNames, type DecorTool } from '@/ui/bottleWorkshop';

async function bootstrap() {
  const container = document.getElementById('app');
  if (!container) return;

  const app = new Application();
  await app.init({
    resizeTo: container,
    backgroundColor: 0x16261e,
    antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true
  });

  container.appendChild(app.canvas);

  const sound = new TerrariumSoundEngine();
  const unlockAudioOnce = () => {
    sound.unlock();
  };
  window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
  window.addEventListener('keydown', unlockAudioOnce, { passive: true });

  let save: SaveWithPostcards = await loadGameFromIndexedDB();
  // An existing rain-night layout can be observed right as the game opens.
  const startingObservation = withVisibleObservations(save);
  if (startingObservation !== save) {
    save = await saveGameToIndexedDB(startingObservation);
  }
  let selectedBuildFacility: FacilityId = 'spring';
  let pendingMoveSource: PlacedTile | null = null;
  let activeBubbles: ActiveBubble[] = [];
  let quietSince: number | undefined;
  let undoStack: UndoSnapshot[] = [];
  let passiveBeAccumulator = 0;
  let saveBusy = false;
  let pendingOffline: OfflineRewardResult | undefined;

  let grid!: IsoTerrariumGrid;
  let hud!: BottleGroveHud;
  let workshop!: BottleWorkshop;
  let postcardFrame!: PostcardFramePanel;
  let decorTool: DecorTool = null;
  let pendingLargeOrnament: GardenOrnament | undefined;
  let pendingCloudNest: CloudNestSave | undefined;
  let pendingMoonlitSpring = false;
  let pendingBird: DuskBirdResident | undefined;
  let birdInvitation: BirdRoutine | undefined;
  let birdPhotoRequest: { activity: BirdPhotoActivity; routineKey: string } | undefined;
  let homecomingArmed = false;
  let layoutMode: 'inspect' | 'build' | null = null;
  let festivalPreview: CommissionPlan | undefined;
  let waterDesignExhibit: WaterDesign | undefined;
  let rainLanternExhibit = false;
  let liveRainLanternKey: string | undefined;
  let preFestivalCamera: { x: number; y: number } | undefined;
  let visitorView: ViewBookmark | undefined;
  const pendingExtraPhotos = new Set<BirdPhotoActivity>();
  const pendingObservations = new Map<ObservationKind, ObservationRecord>();
  const pendingKeepsakes = new Map<BottleId, MoonshadowKeepsake>();
  const pendingMythical = new Map<MythicalId, { stage: MythicalStage; seenAt: number }>();
  const mythicalStage = (id: MythicalId) =>
    Math.max(mythicalCardStage(save.cards,id),pendingMythical.get(id)?.stage ?? 0);
  async function witnessMythical(id: MythicalId, stage: MythicalStage): Promise<boolean> {
    if (document.hidden || pendingOffline) return false;
    const cards = backupSnapshot().cards;
    const seenAt = Date.now();
    if (witnessMythicalVisitor(cards,id,stage,seenAt) === cards) return false;
    pendingMythical.set(id,{stage,seenAt:pendingMythical.get(id)?.seenAt ?? seenAt});
    await flushMythical();
    return true;
  }

  // Keep bottle swaps, wallet changes and IndexedDB writes from interleaving.
  const exclusive = <Args extends unknown[], Result>(
    action: (...args: Args) => Promise<Result>, allowWhileClaimPending = false
  ) =>
    async (...args: Args): Promise<Result | undefined> => {
      if (saveBusy || (pendingOffline && !allowWhileClaimPending)) return undefined;
      saveBusy = true;
      try {
        return await action(...args);
      } finally {
        saveBusy = false;
      }
    };

  const flushMythical = exclusive(async () => { await savePendingObservations(); });

  const setHomecomingArmed = (armed: boolean) => {
    homecomingArmed = armed;
    hud.setHomecomingArmed(armed);
  };

  const backupSnapshot = () => {
    let observations = save.observations;
    for (const [kind, sighting] of pendingObservations) {
      observations = recordObservations(observations, [{ kind }], sighting.bottle, sighting.firstSeenAt);
    }
    const cardResonance = pendingMoonlitSpring
      ? { ...save.cardResonance, bottles: save.cardResonance?.bottles ?? {}, sawMoonlitSpring: true as const }
      : save.cardResonance;
    const moonshadowKeepsakes = pendingKeepsakes.size > 0
      ? { ...save.moonshadowKeepsakes, ...Object.fromEntries(pendingKeepsakes) }
      : save.moonshadowKeepsakes;
    let extraMemories = save.extraMemories;
    for (const moment of pendingExtraPhotos) extraMemories = recordExtraPhoto(extraMemories, moment);
    let cards = save.cards;
    for (const [id, {stage,seenAt}] of pendingMythical) {
      // Coalesce quick changes during a concurrent save without dropping earlier witnessed stages.
      for (const step of MYTHICAL_VISITORS[id].stages) {
        if (step <= stage) cards = witnessMythicalVisitor(cards,id,step,seenAt);
      }
    }
    return { ...save, cards, observations, extraMemories, cardResonance, moonshadowKeepsakes, duskBirdResident: pendingBird ?? save.duskBirdResident, cloudNest: pendingCloudNest ?? save.cloudNest };
  };

  const savePendingObservations = async (lastActiveAt?: number) => {
    const pending = [...pendingObservations];
    const extraPhotos = [...pendingExtraPhotos];
    const beforeExtra = extraMemoryProgress(save.extraMemories, save.observations);
    const beforeExtraCount = extraMemoryCount(save);
    const keepsakes = [...pendingKeepsakes];
    const heardMoonlitSpring = pendingMoonlitSpring;
    const newBird = pendingBird;
    const cloudNestToSave = pendingCloudNest;
    const mythical = [...pendingMythical];
    if (!mythical.length && !pending.length && !extraPhotos.length && !keepsakes.length && !heardMoonlitSpring && !newBird && !cloudNestToSave && lastActiveAt === undefined) return;
    try {
      save = await saveGameToIndexedDB({ ...backupSnapshot(), lastActiveAt: lastActiveAt ?? save.lastActiveAt });
      for (const [id,record] of mythical) {
        if (pendingMythical.get(id) === record) pendingMythical.delete(id);
        if (record.stage === 3) hud.showToast(`三星立繪解鎖：${MYTHICAL_VISITORS[id].finalTitle}`);
        else if (record.stage === 2) hud.showToast('螺姬把殼搬上高處了。再回低潮看看淺灘。');
        else hud.showToast(`番外卡解鎖：${MYTHICAL_VISITORS[id].name}，到記憶卡冊的「番外卡」看看。`);
      }
      if (pendingCloudNest === cloudNestToSave) pendingCloudNest = undefined;
      if (heardMoonlitSpring) {
        pendingMoonlitSpring = false;
        hud.showToast('🌙 月影貓靈留下了一段新心聲');
      }
      if (newBird && pendingBird === newBird) {
        pendingBird = undefined;
        hud.showToast('🐦 拾光雀住下來了。到觀察手札就能找到牠。');
      }
      for (const [kind] of pending) pendingObservations.delete(kind);
      for (const photo of extraPhotos) pendingExtraPhotos.delete(photo);
      const afterExtra = extraMemoryProgress(save.extraMemories, save.observations);
      if (!beforeExtra.bird && afterExtra.bird) hud.showToast('番外卡解鎖：黃昏的兩封信');
      else if (!beforeExtra.deer && afterExtra.deer) hud.showToast('番外卡解鎖：雨停以後');
      else if (extraMemoryCount(save) > beforeExtraCount) hud.showToast('番外記憶有新篇章，打開記憶卡冊看看。');
      for (const [bottle, gift] of keepsakes) {
        if (pendingKeepsakes.get(bottle) === gift) pendingKeepsakes.delete(bottle);
      }
    } catch (err) {
      // Keep first sightings queued if IndexedDB is temporarily unavailable.
      console.warn('觀察手札未儲存，稍後重試', err);
    }
  };

  const stopFestival = () => {
    const restoreRainView = rainLanternExhibit;
    festivalPreview = undefined;
    waterDesignExhibit = undefined;
    rainLanternExhibit = false;
    grid.exhibitCommission();
    grid.clearMistFestival();
    if (restoreRainView) grid.setAmbience(save.ambience);
    if (preFestivalCamera) grid.setBoardCamera(preFestivalCamera);
    preFestivalCamera = undefined;
    workshop.setFestivalPreview();
  };

  const commissionSave = (id: CommissionId) => id === 'mist' ? save.mistFestival : save.gardenCommissions?.[id];
  const installedRainLantern = () => {
    const setting = commissionSave('rain_lantern')?.bottles[activeBottleId(save)];
    if (!setting?.enabled || save.ambience !== 'rain_night') return;
    const plan = planCommission('rain_lantern',save.tiles,TERRARIUM_CONFIG.gridSize,setting.anchor);
    return plan.rainLantern ? plan : undefined;
  };
  const syncRainLantern = () => {
    if (festivalPreview || waterDesignExhibit || rainLanternExhibit) return;
    const plan = installedRainLantern();
    const key = plan && activeBottleId(save)+':'+plan.key;
    if (key === liveRainLanternKey) return;
    if (liveRainLanternKey) grid.clearMistFestival();
    liveRainLanternKey = key;
    if (plan) grid.playMistFestival(plan);
  };

  const playInstalledFestival = () => {
    const selected = activeCommissionForWeather(save.ambience,id => id === 'rain_lantern'
      ? Boolean(installedRainLantern()) : Boolean(commissionSave(id)?.bottles[activeBottleId(save)]?.enabled));
    if (!selected) return;
    if (selected === 'rain_lantern') { syncRainLantern(); return; }
    const setting = commissionSave(selected)?.bottles[activeBottleId(save)];
    if (setting?.enabled) grid.playMistFestival(planCommission(selected, save.tiles, TERRARIUM_CONFIG.gridSize, setting.anchor));
  };

  const setLayoutMode = (mode: typeof layoutMode) => {
    if (mode) {
      birdPhotoRequest = undefined;
      if (waterDesignExhibit || rainLanternExhibit) stopFestival();
    }
    layoutMode = mode;
    grid.setLayoutEditing(mode !== null);
    hud.setLayoutEditing(mode !== null);
  };

  const resetBottleView = (restoring = false) => {
    visitorView = undefined;
    hud.showGardenViewReturn(false);
    birdPhotoRequest = undefined;
    birdInvitation = undefined;
    setLayoutMode(null);
    stopFestival();
    liveRainLanternKey = undefined;
    setHomecomingArmed(false);
    pendingMoveSource = null;
    undoStack = [];
    activeBubbles = [];
    grid.setSelectedCoord(null);
    grid.setPreviewPlacement(null);
    grid.clearAfterRain();
    grid.clearBottleSecrets();
    grid.clearResidentBird();
    grid.clearHabitats();
    grid.setPairResonance();
    hud.setInspectedTile(null);
    previewBottleTrim();
    workshop.resetBottle(restoring);
  };

  const readPostcardExhibit = () => {
    if (quietSince !== undefined || pendingOffline || pendingMoveSource || decorTool || workshop.isOpen() || postcardFrame.openNow) return;
    if (!save.postcardDisplay?.exhibits?.[activeBottleId(save)]?.active) return;
    hud.closeDrawerForScene();
    postcardFrame.open(save,undefined,'read');
  };

  let foxQuoteCache: { tiles: typeof save.tiles; ambience: typeof save.ambience; hasStars:boolean; quote:FoxInvitationQuote } | undefined;
  const foxWorkshopQuote = () => {
    const card=save.cards.nine_tailed_fox;
    const hasStars=Boolean(card?.unlocked&&card.stars===3);
    if(!foxQuoteCache || foxQuoteCache.tiles!==save.tiles || foxQuoteCache.ambience!==save.ambience || foxQuoteCache.hasStars!==hasStars) {
      foxQuoteCache={tiles:save.tiles,ambience:save.ambience,hasStars,
        quote:quoteFoxInvitation(save.tiles,save.ambience,card,TERRARIUM_CONFIG.gridSize)};
    }
    return foxQuoteCache.quote;
  };
  let frostQuoteCache:{tiles:typeof save.tiles;ambience:typeof save.ambience;quote:FrostInviteQuote}|undefined;
  const frostWorkshopQuote=()=>{
    if(!frostQuoteCache||frostQuoteCache.tiles!==save.tiles||frostQuoteCache.ambience!==save.ambience)
      frostQuoteCache={tiles:save.tiles,ambience:save.ambience,quote:quoteFrostInvitation(save.tiles,save.ambience)};
    return frostQuoteCache.quote;
  };
  let silverQuoteCache:{tiles:typeof save.tiles;ambience:typeof save.ambience;hasStars:boolean;quote:SilverQuote}|undefined;
  const silverWorkshopQuote=()=>{
    const card=save.cards.fenrir;
    const hasStars=Boolean(card?.unlocked&&card.stars===3);
    if(!silverQuoteCache||silverQuoteCache.tiles!==save.tiles||silverQuoteCache.ambience!==save.ambience||silverQuoteCache.hasStars!==hasStars)
      silverQuoteCache={tiles:save.tiles,ambience:save.ambience,hasStars,quote:quoteSilverInvitation(save.tiles,save.ambience,card,TERRARIUM_CONFIG.gridSize)};
    return silverQuoteCache.quote;
  };
  const refreshWorkshop = (render: boolean) => workshop.update({
    bottle: activeBottleId(save), balance: save.resources.bioEssence, decor: save.decor,
    festival: save.mistFestival, commissions: save.gardenCommissions, ambience: save.ambience, waterDesignbook: save.waterDesignbook,
    tiles: save.tiles, hasSecond: Boolean(save.bottlePair),
    foxInvitation: foxWorkshopQuote(),
    frostInvitation: frostWorkshopQuote(),
    silverInvitation: silverWorkshopQuote(),
    hasPostcardExhibit: Boolean(save.postcardDisplay?.exhibits?.[activeBottleId(save)]?.active), resident: pendingBird ?? save.duskBirdResident
  }, render);

  const updateResidentBird = () => {
    const resident = pendingBird ?? save.duskBirdResident;
    const routine = planResidentBird(resident, activeBottleId(save), save.tiles, save.ambience, TERRARIUM_CONFIG.gridSize);
    if (birdPhotoRequest && birdPhotoRequest.routineKey !== routine?.key) birdPhotoRequest = undefined;
    grid.setResidentBird(Boolean(resident), birdInvitation ?? routine);
  };

  let trimDemo: AnimatedStyle | undefined;
  let trimTimer: ReturnType<typeof setTimeout> | undefined;
  const renderBottleTrim = () => {
    const saved = save.decor?.bottles[activeBottleId(save)];
    const preview = trimDemo ? ANIMATED_STYLES[trimDemo] : undefined;
    const style = preview ? { ornaments: [], ...saved, base: preview.base, frame: preview.frame } : saved;
    grid.setBottleDecor(style);
    const christmas = ANIMATED_STYLES.christmas;
    sound.setAmbience(save.ambience, style?.base === christmas.base || style?.frame === christmas.frame);
  };

  const previewBottleTrim = (theme?: AnimatedStyle) => {
    if (!theme && !trimDemo) return;
    clearTimeout(trimTimer);
    trimDemo = theme;
    if (theme) {
      stopFestival();
      hud.closeDrawerForScene();
    }
    renderBottleTrim();
    workshop.setTrimDemo(theme);
    if (theme) {
      grid.replayBottleTrim();
      trimTimer = setTimeout(() => previewBottleTrim(), 16000);
    }
  };

  const refreshAll = () => {
    if (festivalPreview && !waterDesignExhibit && !rainLanternExhibit && planCommission(festivalPreview.commission, save.tiles, TERRARIUM_CONFIG.gridSize, festivalPreview.anchor).key !== festivalPreview.key) stopFestival();
    if (homecomingArmed && homecomingStage(save, TERRARIUM_CONFIG.gridSize) !== 'ready') {
      setHomecomingArmed(false);
    }
    const modifiers = aggregateCardAndAlbumModifiers(save.cards);
    const envStats = calculateEnvironmentStats(save.tiles, modifiers);
    const postcardBonus = getPostcardBonusBePerMin(save);
    const bePerMinute = save.tiles.length ? calculateBePerMinute(save.tiles, envStats, modifiers, postcardBonus) : 0;

    grid.setAmbience(rainLanternExhibit ? 'rain_night' : save.ambience);
    grid.setStarlightFrame(save.unlockedSkinIds.includes('skin_starlight_frame'));
    grid.setTiles(save.tiles);
    updateResidentBird();
    grid.setBorrowedGlow(planBorrowedGlow(save, TERRARIUM_CONFIG.gridSize));
    const bottle = activeBottleId(save);
    grid.setMoonshadowKeepsake(visibleMoonshadowKeepsake(
      pendingKeepsakes.get(bottle) ?? save.moonshadowKeepsakes?.[bottle], save.tiles, save.ambience
    ));
    renderBottleTrim();
    const frame = save.postcardDisplay?.frames[activeBottleId(save)];
    const exhibit = save.postcardDisplay?.exhibits?.[bottle];
    const artId = exhibit?.active ? exhibit.cards[0] : frame?.displayed;
    grid.setPostcardFrame(artId ? postcardIllustrationUrl(artId) : undefined,
      exhibit?.active ? readPostcardExhibit : undefined);
    postcardFrame?.update(save);
    const slots = save.cardResonance?.bottles[activeBottleId(save)] ?? [];
    grid.setHabitats(detectHabitats(save.tiles, save.ambience, TERRARIUM_CONFIG.gridSize, slots));
    const catKnown = Boolean(save.observations?.moonshadow_cat || save.observations?.moonshadow_walk ||
      save.cards.moonshadow_cat_spirit?.unlocked);
    grid.setMoonshadowRoutine(catKnown ? planMoonshadowRoutine(save.tiles,save.ambience,TERRARIUM_CONFIG.gridSize) : null);
    grid.setPairResonance(detectPairScene(save.tiles, save.ambience, slots));
    grid.setJournalStudies(planJournalStudies(save.tiles, save.ambience, TERRARIUM_CONFIG.gridSize, save.observations));
    grid.setBubbles(activeBubbles);
    syncRainLantern();
    refreshWorkshop(true);

    hud.render({
      save,
      envStats,
      bePerMinute,
      selectedBuildFacility,
      visitorCount: activeBubbles.length,
      canUndo: undoStack.length > 0
    });
  };

  const visitorInvitationBusy=() => Boolean(birdInvitation || grid.isWhiteFoxInvitationActive() ||
    grid.isFrostInvitationActive() || grid.isSilverInvitationActive() || document.hidden || pendingOffline);

  const playBirdInvitation = exclusive(async (choice: BirdInviteChoice) => {
    if (visitorInvitationBusy()) return false;
    const snapshot = backupSnapshot();
    const result = buyBirdInvitation(snapshot.duskBirdResident, activeBottleId(snapshot), snapshot.tiles, snapshot.resources.bioEssence, choice);
    if (!result) return false;
    try {
      save = await saveGameToIndexedDB({ ...snapshot, lastActiveAt: Date.now(), resources: { ...snapshot.resources, bioEssence: result.balance } });
    } catch {
      return false;
    }
    birdPhotoRequest = undefined;
    stopFestival();
    workshop.cancelTool();
    setHomecomingArmed(false);
    setLayoutMode(null);
    pendingMoveSource = null;
    grid.setPreviewPlacement(null);
    hud.setInspectedTile(null);
    hud.closeDrawerForScene();
    birdInvitation = result.routine;
    refreshAll();
    grid.focusBirdInvitation(choice.destination);
    hud.showToast('🐦 ' + BIRD_INVITATIONS[choice.activity].name + '，拾光雀出發了。');
    return true;
  });

  const playFoxInvitation = exclusive(async (place:FoxInvitePlace) => {
    if (visitorInvitationBusy()) return false;
    const snapshot=backupSnapshot();
    const quote=quoteFoxInvitation(snapshot.tiles,snapshot.ambience,snapshot.cards.nine_tailed_fox,TERRARIUM_CONFIG.gridSize);
    const payment=purchaseFoxInvitation(quote,place,snapshot.resources.bioEssence);
    // Load the art before charging, and don't start an unseen visit.
    if(!payment || !await grid.prepareWhiteFoxInvitation() || document.hidden)return false;
    try {
      save=await saveGameToIndexedDB({...snapshot,resources:{...snapshot.resources,bioEssence:payment.balance}},Date.now(),false);
    } catch {
      return false;
    }
    birdPhotoRequest=undefined;
    stopFestival();
    workshop.cancelTool();
    setHomecomingArmed(false);
    setLayoutMode(null);
    pendingMoveSource=null;
    grid.setPreviewPlacement(null);
    grid.setSelectedCoord(null);
    hud.setInspectedTile(null);
    hud.closeDrawerForScene();
    refreshAll();
    const top=container.querySelector('.bg-workshop-toolbar')?.getBoundingClientRect().bottom??0;
    const bottom=container.querySelector('[data-ref="drawerToggle"]')?.getBoundingClientRect().top??innerHeight;
    grid.startWhiteFoxInvitation(payment.performance,{top,bottom});
    hud.showToast('🦊 '+FOX_INVITE_NAME+'，她正走來。');
    return true;
  });

  const playFrostInvitation=exclusive(async (choice:FrostInviteChoice)=>{
    if(visitorInvitationBusy())return false;
    const snapshot=backupSnapshot();
    const payment=purchaseFrostInvitation(quoteFrostInvitation(snapshot.tiles,snapshot.ambience),choice,snapshot.resources.bioEssence);
    if(!payment||!await grid.prepareFrostInvitation()||document.hidden)return false;
    try {
      save=await saveGameToIndexedDB({...snapshot,resources:{...snapshot.resources,bioEssence:payment.balance}},Date.now(),false);
    } catch {
      return false;
    }
    birdPhotoRequest=undefined;
    stopFestival();
    workshop.cancelTool();
    setHomecomingArmed(false);
    setLayoutMode(null);
    pendingMoveSource=null;
    grid.setPreviewPlacement(null);
    grid.setSelectedCoord(null);
    hud.setInspectedTile(null);
    hud.closeDrawerForScene();
    refreshAll();
    const top=container.querySelector('.bg-workshop-toolbar')?.getBoundingClientRect().bottom??0;
    const bottom=container.querySelector('[data-ref="drawerToggle"]')?.getBoundingClientRect().top??innerHeight;
    grid.startFrostInvitation(payment.visit,{top,bottom});
    hud.showToast('❄️ '+FROST_INVITE_NAME+'，她飛來了。');
    return true;
  });

  const playSilverInvitation=exclusive(async (place:SilverPlace)=>{
    if(visitorInvitationBusy())return false;
    const snapshot=backupSnapshot();
    const payment=purchaseSilverInvitation(quoteSilverInvitation(snapshot.tiles,snapshot.ambience,snapshot.cards.fenrir,TERRARIUM_CONFIG.gridSize),place,snapshot.resources.bioEssence);
    if(!payment||!await grid.prepareSilverInvitation()||document.hidden)return false;
    try {
      save=await saveGameToIndexedDB({...snapshot,resources:{...snapshot.resources,bioEssence:payment.balance}},Date.now(),false);
    } catch {
      return false;
    }
    birdPhotoRequest=undefined;
    stopFestival();
    workshop.cancelTool();
    setHomecomingArmed(false);
    setLayoutMode(null);
    pendingMoveSource=null;
    grid.setPreviewPlacement(null);
    grid.setSelectedCoord(null);
    hud.setInspectedTile(null);
    hud.closeDrawerForScene();
    refreshAll();
    const top=container.querySelector('.bg-workshop-toolbar')?.getBoundingClientRect().bottom??0;
    const bottom=container.querySelector('[data-ref="drawerToggle"]')?.getBoundingClientRect().top??innerHeight;
    grid.startSilverInvitation(payment.performance,{top,bottom});
    hud.showToast('🐺 '+SILVER_INVITE_NAME+'，雪狼走來了。');
    return true;
  });

  const switchActiveBottle = exclusive(async (target: BottleId) => {
    const next = switchBottle(save, target);
    if (!next) return false;
    try {
      save = await saveGameToIndexedDB({ ...next, lastActiveAt: Date.now() });
    } catch {
      hud.showToast('切換未完成，請再試一次');
      return false;
    }
    resetBottleView();
    refreshAll();
    playInstalledFestival();
    sound.playSoftClick();
    return true;
  });

  const editFestival = exclusive(async (id: CommissionId, action: FestivalAction) => {
    const result = applyCommissionAction(id, commissionSave(id), save.resources.bioEssence, activeBottleId(save), save.tiles, action);
    if (!result) return false;
    save = await saveGameToIndexedDB({
      ...backupSnapshot(),
      ...(id === 'mist' ? { mistFestival: result.festival } :
        { gardenCommissions: { ...save.gardenCommissions, [id]: result.festival } }),
      resources: { ...save.resources, bioEssence: result.balance }
    });
    stopFestival();
    if (id === 'rain_lantern') liveRainLanternKey = undefined;
    refreshAll();
    if (id === 'rain_lantern' && action.type === 'disable' && save.ambience === 'rain_night') playInstalledFestival();
    if (action.type === 'buy') sound.playUnlockFanfare();
    return true;
  });

  const previewRainLantern = (tiles: readonly PlacedTile[], anchor?: FestivalPoint, draft?: BottleDraft) => {
    const plan = planCommission('rain_lantern',tiles,TERRARIUM_CONFIG.gridSize,anchor);
    if (!plan.rainLantern) {
      hud.showToast('把暖燈放在泉眼或生態小屋的上下左右，再試一次。');
      return;
    }
    stopFestival();
    workshop.cancelTool();
    setLayoutMode(null);
    pendingMoveSource = null;
    birdPhotoRequest = undefined;
    grid.setPreviewPlacement(null);
    hud.setInspectedTile(null);
    hud.closeDrawerForScene();
    preFestivalCamera = grid.getBoardCamera();
    rainLanternExhibit = true;
    festivalPreview = plan;
    // Present a detached copy of the board and weather. Never run live visitor discoveries on it.
    grid.exhibitCommission(tiles);
    grid.setAmbience('rain_night');
    grid.playMistFestival(plan,true);
    const caption = (draft ? '草稿・' : '') + '雨夜留燈・' + (plan.rainLantern.kind === 'spring' ? '泉邊照水' : '屋簷避雨');
    workshop.setFestivalPreview(plan,caption,() => {
      if (draft && plan.anchor) previewRainLanternDraft(draft,plan.anchor);
      else previewRainLantern(save.tiles,anchor);
    });
  };
  const previewRainLanternDraft = (draft:BottleDraft, anchor:FestivalPoint) => {
    if (pendingOffline) return;
    const tiles = prepareDraftApply(draft,activeBottleId(save),save.tiles,TERRARIUM_CONFIG.gridSize);
    if (!tiles || blocksLargeOrnament(tiles)) {
      hud.showToast('這個草稿已過期，或會碰到大型擺設；請換一格再試。');
      return;
    }
    previewRainLantern(tiles,anchor,draft);
  };

  const previewFestival = (id: CommissionId, anchor?: FestivalPoint) => {
    if (id === 'rain_lantern') { if (!pendingOffline) previewRainLantern(save.tiles,anchor); return; }
    if (waterDesignExhibit || rainLanternExhibit) stopFestival();
    birdPhotoRequest = undefined;
    hud.closeDrawerForScene();
    const plan = planCommission(id, save.tiles, TERRARIUM_CONFIG.gridSize, anchor);
    preFestivalCamera ??= grid.getBoardCamera();
    festivalPreview = plan;
    grid.playMistFestival(plan, true);
    workshop.setFestivalPreview(plan);
  };

  const previewSavedWaterDesign = (design: WaterDesign) => {
    if (rainLanternExhibit) stopFestival();
    if (layoutMode) {
      setLayoutMode(null);
      pendingMoveSource = null;
      grid.setPreviewPlacement(null);
      hud.setInspectedTile(null);
    }
    hud.closeDrawerForScene();
    birdPhotoRequest = undefined;
    preFestivalCamera ??= grid.getBoardCamera();
    const plan = planWaterDesign(design, TERRARIUM_CONFIG.gridSize);
    waterDesignExhibit = design;
    festivalPreview = plan;
    grid.exhibitCommission(design.tiles);
    grid.playMistFestival(plan, true);
    workshop.setFestivalPreview(plan, WATER_STYLES[design.style], () => previewSavedWaterDesign(design));
  };

  const previewWaterDraft = (draft: WaterDraft) => {
    const design = makeWaterDesign(save.tiles, draft, TERRARIUM_CONFIG.gridSize);
    if (design) previewSavedWaterDesign(design);
  };

  const saveWaterDraft = exclusive(async (draft: WaterDraft) => {
    const design = makeWaterDesign(save.tiles, draft, TERRARIUM_CONFIG.gridSize);
    if (!design) return false;
    const result = storeWaterDesign(save.waterDesignbook, save.resources.bioEssence,
      activeBottleId(save), Boolean(save.gardenCommissions?.rain), design);
    if (!result) return false;
    save = await saveGameToIndexedDB({
      ...backupSnapshot(), waterDesignbook: result.book, resources: { ...save.resources, bioEssence: result.balance }
    });
    refreshAll();
    return true;
  });

  const activeOrnaments = () => save.decor?.bottles[activeBottleId(save)]?.ornaments ?? [];
  const blocksLargeOrnament = (cells: readonly {x:number;y:number}[]) => {
    if (!layoutHitsLargeOrnament(activeOrnaments(),cells)) return false;
    hud.showToast('這裡是大聖誕樹的範圍，請先收起大聖誕樹。');
    return true;
  };
  const changeDecor = async (action: DecorAction) => {
    const before = save.resources.bioEssence;
    const result = applyDecorAction(save.decor, activeBottleId(save), before, action, save.tiles);
    if (!result.ok) {
      hud.showToast(result.reason);
      return false;
    }
    try {
      save = await saveGameToIndexedDB({
        ...save, decor: result.decor, resources: { ...save.resources, bioEssence: result.balance }
      });
    } catch {
      hud.showToast('存檔未完成，沒有扣 BE。');
      return false;
    }
    if (result.balance < before) sound.playBuildChime();
    refreshAll();
    return true;
  };

  const collectBubble = exclusive(async (bubble: ActiveBubble) => {
    if (quietSince !== undefined || bubble.expiresAt <= Date.now() || !activeBubbles.some((active) => active.id === bubble.id)) return;
    activeBubbles = activeBubbles.filter((b) => b.id !== bubble.id);
    sound.playBubblePop();
    grid.spawnFloatingText(bubble.gridX, bubble.gridY, `+${bubble.beReward} BE`);

    let nextSave: SaveWithPostcards = {
      ...save,
      resources: {
        ...save.resources,
        bioEssence: save.resources.bioEssence + bubble.beReward
      }
    };

    const prevCardState = save.cards[bubble.cardId];
    const outcome = recordCardInteraction(nextSave, bubble.cardId, 1);
    nextSave = outcome.updatedSave;
    const afterCardState = nextSave.cards[bubble.cardId];

    const cardProgressed =
      (!prevCardState?.unlocked && Boolean(afterCardState?.unlocked)) ||
      (afterCardState?.shards ?? 0) > (prevCardState?.shards ?? 0) ||
      (afterCardState?.clicksOrEvents ?? 0) !== (prevCardState?.clicksOrEvents ?? 0);

    const pcRoll = rollBubblePostcard(nextSave, bubble.cardId);
    if (pcRoll.dropped && pcRoll.postcard) {
      nextSave = pcRoll.updatedSave;
    }

    save = await saveGameToIndexedDB(nextSave);

    if (pcRoll.dropped && pcRoll.postcard && pcRoll.isFirstTime) {
      sound.playUnlockFanfare();
      hud.showUnlockModal({
        title: `✉️ 新奇遇明信片：${pcRoll.postcard.title}`,
        badge: pcRoll.postcard.code,
        description: pcRoll.postcard.caption,
        rewardText: `+${pcRoll.postcard.bonusBePerMin.toFixed(2)} BE/分`
      });
    } else if (outcome.newlyCompletedAlbums.length > 0) {
      const completed = outcome.newlyCompletedAlbums[0];
      sound.playUnlockFanfare();
      hud.showUnlockModal({
        title: `🎊 集滿卡冊《${completed.album.title}》`,
        badge: '套組完成獎勵',
        description: completed.album.completionReward.description,
        rewardText: completed.album.completionReward.name
      });
    } else if (outcome.newlyUnlockedCards.length > 0) {
      const card = outcome.newlyUnlockedCards[0];
      const storyText = card.flavor
        ? `${card.flavor.portraitTag} ${card.flavor.speaker}：「${card.flavor.quote.replace(/^「|」$/g, '')}」`
        : card.trigger.description;
      sound.playUnlockFanfare();
      hud.showUnlockModal({
        title: `🎉 解鎖記憶卡：${card.name}`,
        badge: `${card.code} · ${card.rarity}`,
        description: storyText,
        rewardText: card.starBonuses[1].summary,
        imageUrl: card.flavor?.imageUrl
      });
    } else if (pcRoll.dropped && pcRoll.postcard) {
      sound.playUnlockFanfare();
      hud.showToast(`✉️ 獲得明信片「${pcRoll.postcard.title}」（+${bubble.beReward} BE）`);
    } else if (outcome.convertedShardsCards.length > 0) {
      const item = outcome.convertedShardsCards[0];
      hud.showToast(`✨ ${item.card.name} 碎片 +${item.shardsGained}（+${bubble.beReward} BE）`);
    } else if (!cardProgressed) {
      hud.showToast(`+${bubble.beReward} BE（${bubble.cardName} 條件尚未齊全，可至卡冊查看）`);
    } else {
      hud.showToast(`✨ 收集 +${bubble.beReward} BE（${bubble.cardName} 進度 +1）`);
    }

    refreshAll();
  });

  const flushCloudNest = exclusive(async () => { await savePendingObservations(); });
  const cloudNest = new CloudNestPanel(container,{
    read: () => pendingCloudNest ?? save.cloudNest,
    save: state => { pendingCloudNest = state; void flushCloudNest(); },
    mythicalStage: () => mythicalStage('qingluan'),
    onMythicalWitness: stage => witnessMythical('qingluan',stage),
  });
  const tidalPanel = new TidalBottlePanel({
    mythicalStage: () => mythicalStage('luoji'),
    onMythicalWitness: stage => witnessMythical('luoji',stage),
    read: () => ({ bottle: save.tidalBottle, balance: save.resources.bioEssence, canPurchase: Boolean(save.bottlePair) }),
    buy: exclusive(async () => {
      if (!save.bottlePair) return false;
      const result = buyTidalBottle(save.tidalBottle, save.resources.bioEssence);
      if (!result) return false;
      save = await saveGameToIndexedDB({
        ...save, resources: { ...save.resources, bioEssence: result.balance }, tidalBottle: result.bottle,
      }, Date.now(), false);
      refreshAll();
      sound.playUnlockFanfare();
      return true;
    }),
    collect: exclusive(async (id: TidalDiscoveryId) => {
      const tidalBottle = collectTidalDiscovery(save.tidalBottle, id);
      if (!tidalBottle) return false;
      const beforeExtraCount = extraMemoryCount(save);
      save = await saveGameToIndexedDB({ ...save, tidalBottle }, Date.now(), false);
      refreshAll();
      if (extraMemoryCount(save) > beforeExtraCount) hud.showToast('番外記憶有新的潮岸篇章。');
      return true;
    }),
    edit: exclusive(async (action: TidalEdit) => {
      if (!save.tidalBottle) return false;
      const tidalBottle = editTidalBottle(save.tidalBottle, action);
      if (tidalBottle === save.tidalBottle) return true;
      save = await saveGameToIndexedDB({ ...save, tidalBottle }, Date.now(), false);
      return true;
    }),
  });

  const applyBottleDraft = exclusive(async (draft: BottleDraft) => {
    const tiles = prepareDraftApply(draft, activeBottleId(save), save.tiles, TERRARIUM_CONFIG.gridSize);
    if (!tiles || blocksLargeOrnament(tiles)) return false;
    const previous = save;
    save = await saveGameToIndexedDB({ ...backupSnapshot(), tiles });
    undoStack = pushUndoSnapshot(undoStack, previous, save.resources.bioEssence, 'move', '套用瓶景草稿');
    pendingMoveSource = null;
    hud.setInspectedTile(null);
    grid.setSelectedCoord(null);
    stopFestival();
    hud.closeDrawerForScene();
    refreshAll();
    hud.showToast('草稿已套用。這次遊玩可按「撤回」找回原擺法。');
    return true;
  });

  hud = new BottleGroveHud(
    container,
    {
      onRememberCardStory: exclusive(async (chapter: CardStoryId, ending: string) => {
        const snapshot = backupSnapshot();
        if (!canPlayChapter(chapter,snapshot.cards)||!isChapterRoute(chapter,ending)) return undefined;
        if(chapter==='moon'){
          if(!isStoryEnding(ending))return undefined;
          const cardStory=rememberCardStory(snapshot.cardStory,ending);
          if(cardStory!==snapshot.cardStory){
            save=await saveGameToIndexedDB({...snapshot,cardStory},Date.now(),false);
            refreshAll();
          }
          return cardStory;
        }
        const prior=snapshot.cardStoryShelf?.[chapter];
        if(isBottleChapter(chapter) && !availableBottleChapterRoutes(chapter,snapshot.tiles,snapshot.ambience,TERRARIUM_CONFIG.gridSize,prior)
          .some(route=>route===ending))return undefined;
        const record=completeChapter(prior,ending);
        if(record!==prior){
          save=await saveGameToIndexedDB({...snapshot,cardStoryShelf:{...snapshot.cardStoryShelf,[chapter]:record}},Date.now(),false);
          refreshAll();
        }
        return record;
      }),
      onChangeAmbience: exclusive(async (ambience) => {
        const previous = save.ambience;
        save = await saveGameToIndexedDB({ ...save, ambience });
        if (previous !== ambience) stopFestival();
        refreshAll();
        if (previous !== ambience) playInstalledFestival();
        if (previous === 'rain_night' && ambience === 'day') {
          const wantsDeer = extraMemoryProgress(save.extraMemories, save.observations).deer &&
            Boolean(save.extraMemories?.deerBottles?.[activeBottleId(save)]);
          grid.showAfterRain(planAfterRain(previous, ambience, save.tiles, TERRARIUM_CONFIG.gridSize, wantsDeer));
        }
        if (previous === 'misty_dawn' && ambience === 'day') {
          grid.showFullGardenLight(planFullGardenLight(previous, ambience, save.tiles, TERRARIUM_CONFIG.gridSize));
        }
      }),
      onApplyBottleDraft: applyBottleDraft,
      onToggleSound: () => sound.toggleEnabled(),
      onQuietView: (entering) => {
        const now = Date.now();
        if (entering) {
          if (pendingOffline || saveBusy) return false;
          quietSince = now;
          activeBubbles = suspendBubbleExpiry(activeBubbles,now);
          workshop.cancelTool();
          setLayoutMode(null);
          pendingMoveSource = null;
          grid.setPreviewPlacement(null);
          grid.setSelectedCoord(null);
          hud.setInspectedTile(null);
          hud.closeDrawerForScene();
        } else if (quietSince !== undefined) {
          activeBubbles = resumeBubbleExpiry(activeBubbles,quietSince,now);
          quietSince = undefined;
        }
        grid.setQuietView(entering);
        grid.setBubbles(activeBubbles);
        refreshAll();
        return true;
      },
      onFindBird: () => grid.findResidentBird(),
      onWatchWhiteFox: band => {
        if (pendingOffline) return;
        if (!planWhiteFoxWalk(save.tiles,save.ambience,TERRARIUM_CONFIG.gridSize)) {
          hud.showToast('暮色黃昏時，在有古木和泉眼的瓶裡找九尾狐。');
          return;
        }
        workshop.cancelTool();
        setLayoutMode(null);
        stopFestival();
        pendingMoveSource=null;
        grid.setSelectedCoord(null);
        grid.setPreviewPlacement(null);
        hud.setInspectedTile(null);
        grid.focusWhiteFox(band);
      },
      onWatchFrostFairy: band => {
        if (pendingOffline) return;
        if (!planFrostFairyVisit(save.tiles,save.ambience,TERRARIUM_CONFIG.gridSize)) {
          hud.showToast('霧靄晨曦或雨夜微光，在有泉眼的瓶裡找冰晶小仙子。');
          return;
        }
        workshop.cancelTool();
        setLayoutMode(null);
        stopFestival();
        pendingMoveSource=null;
        grid.setSelectedCoord(null);
        grid.setPreviewPlacement(null);
        hud.setInspectedTile(null);
        grid.focusFrostFairy(band);
      },
      onWatchFenrir: band => {
        if (pendingOffline) return;
        if (!planFenrirPatrol(save.tiles,save.ambience,TERRARIUM_CONFIG.gridSize)) {
          hud.showToast('星夜靜謐或極光夜空，讓古木與泉眼相鄰就能看見芬里爾。');
          return;
        }
        workshop.cancelTool();
        setLayoutMode(null);
        stopFestival();
        pendingMoveSource=null;
        grid.setSelectedCoord(null);
        grid.setPreviewPlacement(null);
        hud.setInspectedTile(null);
        grid.focusFenrir(band);
      },
      onFindGardenVisitor: (kind) => {
        const before = rememberView(visitorView, activeBottleId(save), grid.getBoardCamera(), grid.getBoardCenter());
        setLayoutMode(null);
        workshop.cancelTool();
        stopFestival();
        pendingMoveSource = null;
        grid.setPreviewPlacement(null);
        grid.setSelectedCoord(null);
        hud.setInspectedTile(null);
        hud.showGardenViewReturn(true);
        if (grid.focusGardenVisitor(kind, hud.gardenViewingBand())) {
          visitorView = before;
        } else {
          hud.showGardenViewReturn(Boolean(visitorView));
          hud.showToast('這瓶的出沒條件變了，回手札查看提示。');
        }
      },
      onRestoreGardenView: () => {
        const camera = recallView(visitorView, activeBottleId(save), grid.getBoardCenter());
        if (camera) grid.setBoardCamera(camera);
        visitorView = undefined;
        hud.showGardenViewReturn(false);
      },
      onSeasonalAction: exclusive(async (action: SeasonalAction) => {
        const snapshot = backupSnapshot();
        const result = applySeasonalPurchase(snapshot.seasonalCollection, snapshot.resources.bioEssence, action);
        if (!result) return null;
        save = await saveGameToIndexedDB({
          ...snapshot,
          seasonalCollection: result.seasonalCollection,
          resources: { ...snapshot.resources, bioEssence: result.balance }
        });
        refreshAll();
        return result;
      }),
      onToggleDeerMemory: exclusive(async () => {
        const bottle = activeBottleId(save);
        const snapshot = backupSnapshot();
        const equipped = !snapshot.extraMemories?.deerBottles?.[bottle];
        const next = setDeerMemoryInBottle(snapshot.extraMemories, snapshot.observations,
          bottle, Boolean(snapshot.bottlePair), equipped);
        if (!next) return;
        save = await saveGameToIndexedDB({ ...snapshot, extraMemories: next });
        refreshAll();
        hud.showToast(equipped ? '露珠鹿已入瓶，不占原本卡位。' : '已收回露珠鹿番外卡。');
      }),
      onArmBirdPhoto: (activity) => {
        if (birdInvitation) {
          hud.showToast('等這次邀請結束，再拍拾光雀的自然活動。');
          return;
        }
        const routine = planResidentBird(save.duskBirdResident, activeBottleId(save), save.tiles, save.ambience, TERRARIUM_CONFIG.gridSize);
        if (!routine?.stops.some(stop => stop.activity === activity)) {
          hud.showToast('這瓶目前沒有這個活動，可先調整氛圍或設施。');
          return;
        }
        stopFestival();
        setLayoutMode(null);
        pendingMoveSource = null;
        grid.setPreviewPlacement(null);
        hud.setInspectedTile(null);
        hud.closeDrawerForScene();
        birdPhotoRequest = { activity, routineKey: routine.key };
        hud.showToast('等拾光雀' + birdPhotoTitles[activity] + '，到位就會拍下來。');
      },
      onPlayUiTap: () => sound.playSoftClick(),
      onCollectNextVisitor: () => {
        const next = activeBubbles.find((bubble) => bubble.expiresAt > Date.now());
        if (next) void collectBubble(next);
      },
      onBuyBottle: exclusive(async () => {
        const next = buySecondBottle(save);
        if (!next) return;
        try {
          save = await saveGameToIndexedDB({ ...next, lastActiveAt: Date.now() });
        } catch {
          hud.showToast('購買未完成，請再試一次');
          return;
        }
        resetBottleView();
        refreshAll();
        hud.showToast('第二瓶已開啟，原始瓶已保留');
        sound.playUnlockFanfare();
      }),
      onSwitchBottle: async (target) => { await switchActiveBottle(target); },
      onOpenTidalBottle: () => { if (!pendingOffline) tidalPanel.open(); },
      onOpenCloudNest: () => { if (!pendingOffline) cloudNest.open(); },
      onUpgradeCard: exclusive(async (cardId) => {
        const result = upgradeCardStar(save, cardId);
        if (!result.ok) return;
        save = await saveGameToIndexedDB(result.updatedSave);
        refreshAll();
        sound.playUnlockFanfare();
        hud.showToast(`⭐ 記憶卡已升至 ${result.newStars} 星！`);
      }),
      onToggleResonanceCard: exclusive(async (id) => {
        const cardResonance = toggleResonanceCard(save.cardResonance, save.cards, activeBottleId(save), id);
        if (!cardResonance) return;
        try {
          save = await saveGameToIndexedDB({ ...save, cardResonance });
          refreshAll();
        } catch {
          hud.showToast('卡片配置未儲存，請再試一次。');
        }
      }),
      onBackupSnapshot: backupSnapshot,
      onDismissFirstDiscovery: exclusive(async () => {
        try {
          save = await saveGameToIndexedDB({ ...backupSnapshot(), firstDiscoveryDismissed: true });
          refreshAll();
        } catch {
          hud.showToast('未能儲存引導狀態，可稍後再試。');
        }
      }),
      onWatchHomecoming: exclusive(async () => {
        const stage = homecomingStage(save, TERRARIUM_CONFIG.gridSize);
        if (stage !== 'rain' && stage !== 'ready') return;
        if (stage === 'rain') {
          try {
            save = await saveGameToIndexedDB({ ...save, ambience: 'rain_night' });
            refreshAll();
          } catch {
            hud.showToast('切換天氣未完成，請再試一次。');
            return;
          }
        }
        workshop.cancelTool();
        pendingMoveSource = null;
        hud.setInspectedTile(null);
        grid.setPreviewPlacement(null);
        if (!homecomingArmed) {
          // Start the outing from the tree, even when the bottle was already in rain.
          grid.clearHabitats();
          refreshAll();
        }
        grid.frameMoonshadowHome();
        setHomecomingArmed(true);
        hud.showToast('🌙 等月影貓回家，窗亮時會替你拍照。');
      }),
      onRestoreSave: exclusive(async (verified) => {
        save = await restoreVerifiedSave(verified);
        pendingObservations.clear();
        pendingMythical.clear();
        pendingCloudNest = undefined;
        pendingExtraPhotos.clear();
        pendingBird = undefined;
        pendingKeepsakes.clear();
        pendingMoonlitSpring = false;
        resetBottleView(true);
        passiveBeAccumulator = 0;
        refreshAll();
        sound.playUnlockFanfare();
        hud.showToast('存檔已還原');
        return true;
      }),
      onOpenPostcardFrame: (id) => postcardFrame.open(save,id),
      onTogglePostcardFavorite: exclusive(async (id) => {
        const changed = applyPostcardDisplayAction(save,{type:'favorite',id});
        if (!changed) return;
        try {
          save = await saveGameToIndexedDB(changed);
          refreshAll();
        } catch { hud.showToast('沒能儲存最愛，請再試一次。'); }
      }),
      onClaimFieldPostcard: exclusive(async (id) => {
        const result = claimFieldPostcard(save, id);
        if (!result?.postcard) return;
        try {
          save = await saveGameToIndexedDB(result.updatedSave);
        } catch {
          hud.showToast('明信片還沒收存成功，請再試一次。');
          return;
        }
        refreshAll();
        sound.playUnlockFanfare();
        hud.showToast(`✉️ 收下「${result.postcard.title}」，可以翻看插畫了。`);
      }),
      onClaimOfflineReward: exclusive(async () => {
        // Claim the amount the modal showed, without reading a newer activity clock.
        if (!pendingOffline) return;
        const reward = pendingOffline;
        save = await claimOfflineReward(save, reward);
        pendingOffline = undefined;
        hud.hideOfflineModal();
        refreshAll();
        hud.showToast(`已領取 +${reward.rewardBe.toLocaleString()} BE`);

        // A failed bonus postcard write must not invalidate an already committed BE claim.
        try {
          const pcRoll = rollOfflinePostcard(save, reward);
          if (pcRoll.dropped && pcRoll.postcard) {
            save = await saveGameToIndexedDB(pcRoll.updatedSave);
            sound.playUnlockFanfare();
            if (pcRoll.isFirstTime) {
              hud.showUnlockModal({
                title: `✉️ 新奇遇明信片：${pcRoll.postcard.title}`,
                badge: pcRoll.postcard.code,
                description: pcRoll.postcard.caption,
                rewardText: `+${pcRoll.postcard.bonusBePerMin.toFixed(2)} BE/分`
              });
            } else {
              hud.showToast(`已領取 +${reward.rewardBe.toLocaleString()} BE · ✉️ 奇遇明信片「${pcRoll.postcard.title}」！`);
            }
            refreshAll();
          }
        } catch (err) {
          console.warn('離線明信片儲存失敗:', err);
        }
      }, true),
      onToggleLayoutEditing: () => {
        if (layoutMode) {
          workshop.cancelTool();
          pendingMoveSource = null;
          hud.setInspectedTile(null);
          grid.setSelectedCoord(null);
          grid.setPreviewPlacement(null);
          setLayoutMode(null);
        } else {
          setLayoutMode('inspect');
          hud.showToast('整理中：點地格選設施，或從下方選擇要建造的設施。');
        }
      },
      onSelectBuildFacility: (facilityId) => {
        workshop.cancelTool();
        pendingMoveSource = null;
        selectedBuildFacility = facilityId;
        setLayoutMode('build');
        refreshAll();
      },
      onTreeGrowth: exclusive(async (tile, kind) => {
        const now = Date.now();
        const tiles = kind ? chooseTreeGrowth(save.tiles, tile, kind, now)
          : save.tiles.some(t => t.treeGrowth && t.x === tile.x && t.y === tile.y)
            ? save.tiles.map(t => {
                if (t.x !== tile.x || t.y !== tile.y) return t;
                const { treeGrowth: _old, ...plain } = t;
                return plain;
              })
            : undefined;
        if (!tiles) return;
        const prev = save;
        save = await saveGameToIndexedDB({ ...backupSnapshot(), tiles }, now, false);
        undoStack = pushUndoSnapshot(undoStack, prev, prev.resources.bioEssence, 'move', '古木養成');
        hud.showToast(kind ? `古木開始長成「${GROWTH_NAMES[kind]}」` : '古木回到原樣，可以改養另一棵。');
        refreshAll();
      }),
      onUpgradeTile: exclusive(async (tile: PlacedTile) => {
        const prev = save;
        const res = upgradeFacilityOnTile(save, { x: tile.x, y: tile.y });
        if (!res.ok) {
          hud.showToast(res.reason ?? '無法升級');
          return;
        }
        undoStack = pushUndoSnapshot(undoStack, prev, res.updatedSave.resources.bioEssence, 'upgrade', '升級設施');
        save = await saveGameToIndexedDB(res.updatedSave);
        sound.playBuildChime();
        hud.showToast(`升級成功（-${res.costBe} BE）`);
        refreshAll();
      }),
      onStartMoveTile: (tile: PlacedTile) => {
        workshop.cancelTool();
        pendingMoveSource = tile;
        setLayoutMode('inspect');
        hud.setInspectedTile(null);
        const name = TERRARIUM_CONFIG.facilities[tile.facilityId].levels[tile.level].name;
        hud.showToast(isFullFacilityLayout(save.tiles, TERRARIUM_CONFIG.gridSize)
          ? `請點一座設施，與「${name}」交換位置（不扣 BE）`
          : `請點選空白格將「${name}」移過去`);
      },
      onRemoveTile: exclusive(async (tile: PlacedTile) => {
        const prev = save;
        const res = removeFacilityOnTile(save, { x: tile.x, y: tile.y });
        if (!res.ok) {
          hud.showToast(res.reason ?? '無法拆除');
          return;
        }
        undoStack = pushUndoSnapshot(undoStack, prev, res.updatedSave.resources.bioEssence, 'remove', '拆除設施');
        save = await saveGameToIndexedDB(res.updatedSave);
        sound.playUndoReverse();
        hud.setInspectedTile(null);
        hud.showToast(`已拆除並回收 +${res.refundBe} BE`);
        refreshAll();
      }),
      onUndo: exclusive(async () => {
        const popped = popUndoSnapshot(undoStack, save);
        if (!popped.undone) {
          hud.showToast(popped.reason ?? '目前沒有可撤回的設施操作');
          return;
        }
        if (blocksLargeOrnament(popped.restoredSave.tiles)) return;
        undoStack = popped.nextStack;
        save = await saveGameToIndexedDB(popped.restoredSave);
        pendingMoveSource = null;
        sound.playUndoReverse();
        hud.setInspectedTile(null);
        hud.showToast(`↩️ 已撤回：${popped.label}`);
        refreshAll();
      }),
    },
    sound.isEnabled()
  );

  grid = new IsoTerrariumGrid(app, {
    tileWidth: 64,
    tileHeight: 32,
    onTileTap: exclusive(async (coord, existingTile) => {
      if (waterDesignExhibit || rainLanternExhibit) {
        stopFestival();
        return;
      }
      if (decorTool) {
        if (decorTool.type === 'place' && ornamentSpan(decorTool.id) > 1) {
          const piece = { id:decorTool.id,...coord };
          const issue = ornamentPlacementIssue(piece,activeOrnaments(),save.tiles);
          pendingLargeOrnament = issue ? undefined : piece;
          grid.setOrnamentFootprint(ornamentCells(piece), !issue);
          workshop.showLargeOrnamentHint(issue ?? '四格可放 · 確認扣 48,000 BE', !issue);
          return;
        }
        const action: DecorAction = decorTool.type === 'place'
          ? { type: 'place', id: decorTool.id, ...coord }
          : { type: 'remove', ...coord };
        if (await changeDecor(action)) hud.showToast(action.type === 'place' ? '庭園小物已放置。' : '庭園小物已收起。');
        return;
      }
      const swapping = Boolean(pendingMoveSource && existingTile &&
        isFullFacilityLayout(save.tiles, TERRARIUM_CONFIG.gridSize));
      if (existingTile && !swapping) {
        pendingMoveSource = null;
        grid.setPreviewPlacement(null);
        sound.playSoftClick();
        hud.setInspectedTile(existingTile);
        return;
      }

      hud.setInspectedTile(null);

      if (pendingMoveSource) {
        if (blocksLargeOrnament([coord])) return;
        const prev = save;
        const moveRes = moveFacilityOnTile(
          save,
          { x: pendingMoveSource.x, y: pendingMoveSource.y },
          coord
        );
        pendingMoveSource = null;
        grid.setPreviewPlacement(null);

        if (!moveRes.ok) {
          hud.showToast(moveRes.reason ?? '無法移動');
          return;
        }

        save = await saveGameToIndexedDB(moveRes.updatedSave);
        undoStack = pushUndoSnapshot(undoStack, prev, save.resources.bioEssence, 'move', swapping ? '交換設施' : '移動設施');
        sound.playBuildChime();
        hud.showToast(swapping ? '設施已交換，可撤回' : '設施移動完成');
        refreshAll();
        return;
      }

      if (layoutMode === 'inspect' || blocksLargeOrnament([coord])) return;
      setLayoutMode('build');
      grid.setPreviewPlacement(coord, selectedBuildFacility);

      const prev = save;
      const res = buildFacilityOnTile(save, coord, selectedBuildFacility);
      if (!res.ok) {
        hud.showToast(res.reason ?? '無法建造');
        return;
      }
      undoStack = pushUndoSnapshot(undoStack, prev, res.updatedSave.resources.bioEssence, 'build', '建造設施');
      save = await saveGameToIndexedDB(res.updatedSave);
      sound.playBuildChime();
      hud.showToast(`建造完成（-${res.costBe} BE）`);
      refreshAll();
    }),
    onBubbleTap: collectBubble,
    onMoonlitSpring: () => {
      if (save.cardResonance?.sawMoonlitSpring || pendingMoonlitSpring) return true;
      if (!hud.isWatchingBottle()) return false;
      pendingMoonlitSpring = true;
      return true;
    },
    hasDreamTapirCard: () => mythicalStage('dream_tapir') >= 1,
    onDreamTapirWitness: stage => { void witnessMythical('dream_tapir',stage === 'first' ? 1 : 3); },
    isWatchingSecrets: () => hud.isWatchingBottle() && !workshop.isOpen() && !postcardFrame?.openNow &&
      !cloudNest.isOpen() && !tidalPanel.isOpen() && !pendingOffline && !rainLanternExhibit,
    onFrogCall: () => sound.playFrogCall(),
    onBirdPhotoFrame: () => {
      const request = birdPhotoRequest;
      if (!request || !workshop || document.hidden || workshop.isOpen() || postcardFrame?.openNow || !hud.isWatchingBottle() ||
          !grid.isBirdPhotoReady(request.activity)) return;
      birdPhotoRequest = undefined;
      try {
        const bottle = activeBottleId(save);
        workshop.setBirdPhoto(request.activity, {
          id: crypto.randomUUID(), bottle, bottleName: bottleNames[bottle], takenAt: Date.now(), image: grid.captureBirdPhoto()
        });
        if (!save.extraMemories?.bird?.[request.activity]) pendingExtraPhotos.add(request.activity);
        hud.showToast('拍到了！到瓶架點「查看拾光雀生活照」。');
      } catch {
        hud.showToast('這次沒拍到，回手札再試一次。');
      }
    },
    onDuskBirdSettles: (home) => {
      if (save.ambience !== 'dusk' || save.duskBirdResident || pendingBird) return;
      pendingBird = { bottle: activeBottleId(save), home };
      updateResidentBird();
    },
    onMoonshadowArrival: (gift) => {
      if (save.ambience !== 'rain_night') return false;
      const bottle = activeBottleId(save);
      const prior = pendingKeepsakes.get(bottle) ?? save.moonshadowKeepsakes?.[bottle];
      if (!sameMoonshadowKeepsake(prior, gift)) pendingKeepsakes.set(bottle, gift);
      return true;
    },
    onObservation: (kind) => {
      if (!save.observations?.[kind] && !pendingObservations.has(kind)) {
        pendingObservations.set(kind, { bottle: activeBottleId(save), firstSeenAt: Date.now() });
      }
    }
  });

  void grid.loadPaintedFacilities();

  postcardFrame = new PostcardFramePanel(container, exclusive(async (action: PostcardDisplayAction) => {
    if (action.type === 'favorite' || action.bottle !== activeBottleId(save)) return false;
    const changed = applyPostcardDisplayAction(save,action);
    if (!changed) return false;
    try { save = await saveGameToIndexedDB(changed); }
    catch { return false; }
    refreshAll();
    return true;
  }), () => sound.playSoftClick());

  workshop = new BottleWorkshop(container, {
    openPostcardFrame: () => postcardFrame.open(save),
    editPostcardExhibit: () => postcardFrame.open(save,undefined,'exhibit'),
    readPostcardExhibit,
    edit: exclusive(changeDecor),
    previewTrim: previewBottleTrim,
    switchBottle: switchActiveBottle,
    festivalEdit: editFestival,
    previewFestival,
    previewRainLanternDraft,
    applyRainLanternDraft: applyBottleDraft,
    previewWaterDesign: previewWaterDraft,
    replayWaterDesign: (style: WaterStyle) => {
      const design = save.waterDesignbook?.[activeBottleId(save)]?.[style];
      if (design) previewSavedWaterDesign(design);
    },
    saveWaterDesign: saveWaterDraft,
    playBirdInvitation,
    playFoxInvitation,
    playFrostInvitation,
    playSilverInvitation,
    stopFestivalPreview: stopFestival,
    replayFestival: (id) => {
      const setting = commissionSave(id)?.bottles[activeBottleId(save)];
      if (setting?.enabled) previewFestival(id, setting.anchor);
    },
    confirmLargeOrnament: exclusive(async () => {
      const piece = pendingLargeOrnament;
      if (!piece || decorTool?.type !== 'place' || decorTool.id !== piece.id) return;
      if (await changeDecor({type:'place',...piece})) {
        workshop.cancelTool();
        hud.showToast('大聖誕樹已放好。');
      }
    }),
    setTool: tool => {
      pendingLargeOrnament = undefined;
      grid.setOrnamentFootprint();
      decorTool = tool;
      grid.setDecorating(Boolean(tool));
      if (tool) {
        setLayoutMode('inspect');
        pendingMoveSource = null;
        grid.setPreviewPlacement(null);
        hud.setInspectedTile(null);
      }
    },
    capture: (homecoming) => {
      const bottle = activeBottleId(save);
      return { id: crypto.randomUUID(), bottle, bottleName: bottleNames[bottle], takenAt: Date.now(), image: grid.capturePhoto(homecoming) };
    },
    toast: message => hud.showToast(message)
  });

  const daily = applyDailyLoginBonus(save);
  if (daily.grantedBe > 0) {
    save = await saveGameToIndexedDB(daily.updatedSave);
    hud.showToast(`🌅 每日首登獎勵 +${daily.grantedBe} BE`);
  }

  for (let i = 0; save.tiles.length > 0 && i < 2; i += 1) {
    const b = trySpawnBubble(save, activeBubbles, Date.now(), getPostcardBonusBePerMin(save));
    if (b) activeBubbles.push(b);
  }

  refreshAll();

  const offlinePreview = previewOfflineReward(save, Date.now(), getPostcardBonusBePerMin(save));
  if (offlinePreview.rewardBe > 0) {
    pendingOffline = offlinePreview;
    hud.showOfflineModal(pendingOffline);
  }

  let tickCounter = 0;
  window.setInterval(exclusive(async () => {
    const now = Date.now();
    if (birdInvitation && grid.isResidentBirdInvitationDone()) {
      birdInvitation = undefined;
      updateResidentBird();
    }
    const modifiers = aggregateCardAndAlbumModifiers(save.cards);
    const envStats = calculateEnvironmentStats(save.tiles, modifiers);
    const postcardBonus = getPostcardBonusBePerMin(save);
    const bePerMinute = save.tiles.length ? calculateBePerMinute(save.tiles, envStats, modifiers, postcardBonus) : 0;

    passiveBeAccumulator += bePerMinute / 60;
    if (passiveBeAccumulator >= 1) {
      const wholeBe = Math.floor(passiveBeAccumulator);
      passiveBeAccumulator -= wholeBe;
      save = {
        ...save,
        lastActiveAt: now,
        resources: {
          ...save.resources,
          bioEssence: save.resources.bioEssence + wholeBe
        }
      };
    }

    tickCounter += 1;
    if (tickCounter % 15 === 0 && save.tiles.some(tile => tile.treeGrowth)) {
      grid.refreshTreeGrowth();
      updateResidentBird();
    }
    if (quietSince === undefined) {
      const beforeLen = activeBubbles.length;
      activeBubbles = activeBubbles.filter((b) => b.expiresAt > now);
      if (tickCounter % 10 === 0 && save.tiles.length > 0) {
        const spawned = trySpawnBubble(save, activeBubbles, now, postcardBonus);
        if (spawned) activeBubbles.push(spawned);
      }
      if (activeBubbles.length !== beforeLen || tickCounter % 10 === 0) {
        grid.setBubbles(activeBubbles);
      }
    }

    if (homecomingArmed && !document.hidden && hud.isWatchingBottle() && !workshop.isOpen() && !postcardFrame?.openNow && !cloudNest.isOpen() &&
        grid.isMoonshadowHomeLit()) {
      setHomecomingArmed(false);
      try {
        workshop.captureHomecoming();
        hud.showToast('🌙 窗亮了！在瓶架點「查看歸家留影」。');
      } catch {
        hud.showToast('這次沒拍到。回手札可再試一次。');
      }
    }

    await savePendingObservations(tickCounter % 30 === 0 ? now : undefined);
    refreshWorkshop(false);
    hud.render({
      save,
      envStats,
      bePerMinute,
      selectedBuildFacility,
      visitorCount: activeBubbles.length,
      canUndo: undoStack.length > 0
    });

  }), 1000);

  window.addEventListener('resize', () => {
    grid.centerBoard();
  });

  const persistOnHide = exclusive(async () => {
    await savePendingObservations(Date.now());
  });
  document.addEventListener('visibilitychange', () => {
    const hidden = document.visibilityState === 'hidden';
    if (!hidden && save.tiles.some(tile => tile.treeGrowth)) { grid.refreshTreeGrowth(); updateResidentBird(); }
    sound.setPageHidden(hidden);
    if (hidden) void persistOnHide();
  });

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    const registerWorker = () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Service Worker 註冊失敗:', err);
      });
    };
    // Pixi and save initialization can finish after the page's load event.
    if (document.readyState === 'complete') registerWorker();
    else window.addEventListener('load', registerWorker, { once: true });
  }
}

bootstrap();
