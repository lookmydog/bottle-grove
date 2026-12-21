import { drawTreeGrowth } from '@/render/treeGrowthArt';
import type { SilverPerformance } from '@/engine/silverInvitation';
import { planFenrirPatrol } from '@/engine/fenrirPatrol';
import { FenrirPatrolLayer } from '@/render/fenrirPatrolLayer';
import { quoteFrostInvitation, type FrostPaidVisit } from '@/engine/frostInvitation';
import { planFrostFairyVisit } from '@/engine/frostFairyVisit';
import { FrostFairyLayer } from '@/render/frostFairyLayer';
import type { FoxInvitation } from '@/engine/foxInvitation';
import { planWhiteFoxWalk } from '@/engine/whiteFoxWalk';
import { WhiteFoxLayer } from '@/render/whiteFoxLayer';
import { planDreamTapir, type DreamTapirStage } from '@/engine/dreamTapir';
import { DreamTapirLayer } from '@/render/dreamTapirLayer';
import { SquirrelGlideLayer } from '@/render/squirrelGlideLayer';
import { planSquirrelGlide } from '@/engine/lanternSquirrel';
import { MoonshadowRoutineLayer } from '@/render/moonshadowRoutineLayer';
import type { MoonshadowRoutine } from '@/engine/moonshadowRoutine';
import { PostcardFrameLayer } from '@/render/postcardFrameLayer';
import { VisitorSprite } from './visitorSprite';
import { frogShelterPose, FROG_SHELTER_ARRIVAL_MS } from '@/render/frogShelterMotion';
import { createFacilitySkinArt, loadFacilitySkins } from '@/render/facilitySkinArt';
import { createFacilitySprite, loadFacilityArt } from '@/render/facilityArt';
import { boardPointToCell, layoutArtOpacity } from '@/render/isoGround';
import { duskBirdBranch, type BirdPhotoActivity, type BirdPoint, type BirdRoutine } from '@/engine/duskBirdResident';
import { ResidentBirdLayer } from '@/render/residentBirdLayer';
import type { CommissionPlan } from '@/engine/gardenCommission';
import { MistFestivalLayer } from '@/render/mistFestivalLayer';
import { RainLanternLayer } from '@/render/rainLanternLayer';
import type { BorrowedGlowPlan } from '@/engine/borrowedGlow';
import { planFullGardenLight, type FullGardenLightPlan } from '@/engine/fullGardenLight';
import { planMoonshadowKeepsake, type MoonshadowKeepsake } from '@/engine/moonshadowKeepsake';
import { BorrowedGlowLayer } from '@/render/borrowedGlowLayer';
import { FullGardenLightLayer } from '@/render/fullGardenLightLayer';
import { MoonshadowKeepsakeLayer } from '@/render/moonshadowKeepsakeLayer';
import type { MoonshadowResonance, PairScene } from '@/engine/cardResonance';
import { JournalStudyLayer } from '@/render/journalStudyLayer';
import type { JournalStudyScene } from '@/engine/journalStudies';
import { PairResonanceLayer } from '@/render/pairResonanceLayer';
import type { ObservationKind } from '@/engine/observationJournal';
import { BottleDecorLayer } from '@/render/bottleDecorLayer';
import { captureSceneJpeg } from '@/render/sceneCamera';
import { ornamentCovers, type OrnamentCell, type BottleStyling, type FacilitySkinStyle, type FacilitySkinSlot } from '@/engine/bottleDecor';
import { eligiblePuddles, type ReflectionPuddle } from '@/engine/afterRain';
import { AfterRainLayer } from '@/render/afterRainLayer';
import { planMossSnail } from '@/engine/mossSnail';
import { MossSnailLayer } from '@/render/mossSnailLayer';
import { planSkyVisitor } from '@/engine/skyVisitors';
import { planGardenVisitor, type GardenVisitorKind } from '@/engine/gardenVisitors';
import { GardenVisitorLayer } from '@/render/gardenVisitorLayer';
import { gardenFocusScreenY } from '@/render/visitorWitness';
import { SkyVisitorLayer } from '@/render/skyVisitorLayer';
import type { MoonshadowWalk } from '@/engine/moonshadowWalk';
import type { HabitatScene } from '@/engine/habitatSystem';
import { Application, Container, FederatedPointerEvent, Graphics, Rectangle, Text, type Texture } from 'pixi.js';
import { AmbienceMode, TERRARIUM_CONFIG } from '@/config/terrariumConfig';
import { PlacedTile } from '@/engine/terrariumCalculator';
import { ActiveBubble } from '@/engine/visitorSystem';

export interface GridCoord {
  x: number;
  y: number;
}

export interface IsoGridOptions {
  tileWidth?: number;
  tileHeight?: number;
  dragThresholdPx?: number;
  onTileTap?: (coord: GridCoord, existingTile?: PlacedTile) => void;
  onBubbleTap?: (bubble: ActiveBubble) => void;
  onObservation?: (kind: ObservationKind) => void;
  onMoonlitSpring?: () => boolean;
  onMoonshadowArrival?: (gift: MoonshadowKeepsake) => boolean;
  isWatchingSecrets?: () => boolean;
  onDuskBirdSettles?: (tree: BirdPoint) => void;
  onBirdPhotoFrame?: () => void;
  onFrogCall?: () => void;
  onDreamTapirWitness?: (stage: DreamTapirStage) => void;
  hasDreamTapirCard?: () => boolean;
}

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  hue?: 'emerald' | 'violet';
}

const CATEGORY_COLORS: Record<string, number> = {
  water: 0x3b82f6,
  flora: 0x22c55e,
  light: 0xf59e0b,
  sanctuary: 0xa855f7
};

const AMBIENCE_PALETTE: Record<
  AmbienceMode,
  { bg: number; tileA: number; tileB: number; stroke: number }
> = {
  day: { bg: 0x16261e, tileA: 0x264133, tileB: 0x1f362a, stroke: 0x527d65 },
  dusk: { bg: 0x241c24, tileA: 0x3b2c35, tileB: 0x31242c, stroke: 0x8b5e66 },
  misty_dawn: { bg: 0x173132, tileA: 0x254b4d, tileB: 0x1e3f41, stroke: 0x67b3b0 },
  night: { bg: 0x0d1522, tileA: 0x18263b, tileB: 0x131f30, stroke: 0x3b587a },
  rain_night: { bg: 0x0b161b, tileA: 0x152730, tileB: 0x112028, stroke: 0x366273 },
  aurora_night: { bg: 0x0a1326, tileA: 0x152a45, tileB: 0x112138, stroke: 0x4fd1c5 }
};

interface WalkingCat {
  stops: GridCoord[];
  springStop: number;
  waterSide: number;
  head: Graphics;
  paw: Graphics;
  ripple: Graphics;
  warmth?: Graphics;
  moon?: Graphics;
  home?: { stops: GridCoord[]; glow: Graphics; keepsake?: MoonshadowKeepsake; giftReported: boolean };
}

interface HabitatSprite {
  root: Container;
  critter: Container;
  classic: Graphics;
  art: VisitorSprite;
  accent: Graphics;
  active: boolean;
  age: number;
  critterY: number;
  kind: HabitatScene['kind'];
  frog?: HabitatScene['frog'];
  walk?: WalkingCat;
  shelterHop?: { from: GridCoord; to: GridCoord; elapsed: number };
}

export class IsoTerrariumGrid {
  private readonly app: Application;
  private readonly stageContainer = new Container();
  private readonly boardContainer = new Container();
  private readonly onMoonlitSpring?: () => boolean;
  private readonly onMoonshadowArrival?: (gift: MoonshadowKeepsake) => boolean;
  private readonly isWatchingSecrets?: () => boolean;
  private readonly onFrogCall?: () => void;
  private lastFrogCall = -Infinity;
  private readonly reduceFrogMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly mistFestival = new MistFestivalLayer();
  private readonly rainLantern = new RainLanternLayer();
  private readonly borrowedGlow = new BorrowedGlowLayer();
  private readonly fullGardenLight = new FullGardenLightLayer();
  private readonly moonshadowKeepsake = new MoonshadowKeepsakeLayer();
  private readonly moonshadowRoutine = new MoonshadowRoutineLayer();
  private readonly placeScene = (x: number, y: number) => this.gridToBoardLocal(x, y);
  private reportedMoonlitSpring = false;
  private readonly postcardFrame = new PostcardFrameLayer();
  private readonly bottleDecor = new BottleDecorLayer();
  private facilitySkins?: FacilitySkinStyle;
  private decorating = false;
  private quietView = false;
  private readonly baseGridGraphics = new Graphics();
  private readonly browsingGrid = new Graphics();
  private readonly frameGraphics = new Graphics();
  private readonly tilesContainer = new Container();
  private readonly editingGrid = new Graphics();
  private readonly ornamentFootprint = new Graphics();
  private readonly tileArtNodes = new Map<Container, PlacedTile>();
  private facilityTextures?: Texture[];
  private layoutEditing = false;
  private readonly afterRain = new AfterRainLayer();
  private readonly mossSnail = new MossSnailLayer();
  private readonly skyVisitor = new SkyVisitorLayer();
  private readonly squirrel = new SquirrelGlideLayer();
  private readonly gardenVisitor = new GardenVisitorLayer();
  private readonly dreamTapir = new DreamTapirLayer();
  private readonly whiteFox: WhiteFoxLayer;
  private readonly fenrir: FenrirPatrolLayer;
  private readonly frostFairy: FrostFairyLayer;
  private readonly residentBird = new ResidentBirdLayer();
  private readonly branchBird = new ResidentBirdLayer();
  private readonly onDuskBirdSettles?: (tree: BirdPoint) => void;
  private hasResidentBird = false;
  private birdIntro?: { tree: BirdPoint; branch: boolean; ms: number };
  private readonly pairResonance = new PairResonanceLayer();
  private readonly journalStudies = new JournalStudyLayer();
  private readonly habitatContainer = new Container();
  private readonly habitatSprites = new Map<string, HabitatSprite>();
  private readonly synergyGraphic = new Graphics();
  private readonly highlightGraphic = new Graphics();
  private readonly bubblesContainer = new Container();
  private readonly weatherGraphics = new Graphics();

  private readonly gridSize: number;
  private readonly tileWidth: number;
  private readonly tileHeight: number;
  private readonly dragThresholdPx: number;
  private readonly onTileTap?: (coord: GridCoord, existingTile?: PlacedTile) => void;
  private readonly onBubbleTap?: (bubble: ActiveBubble) => void;
  private readonly onObservation?: (kind: ObservationKind) => void;
  private readonly sceneReports = new Set<ObservationKind>();

  private tiles: PlacedTile[] = [];
  private exhibitionTiles?: readonly PlacedTile[];
  private bubbles: ActiveBubble[] = [];
  private selectedCoord: GridCoord | null = null;
  private previewPlacement: {
    coord: GridCoord;
    facilityId: keyof typeof TERRARIUM_CONFIG.facilities;
  } | null = null;
  private ambience: AmbienceMode = 'day';
  private hasStarlightFrame = false;
  private particles: WeatherParticle[] = [];
  private auroraTime = 0;

  private activePointerId: number | null = null;
  private pressedBubbleId: string | null = null;
  private readonly bubbleTargets: { bubble: ActiveBubble; pill: Container }[] = [];
  private pointerDownScreen = { x: 0, y: 0 };
  private boardStartScreen = { x: 0, y: 0 };
  private isDraggingBoard = false;

  constructor(app: Application, options: IsoGridOptions = {}) {
    this.app = app;
    this.whiteFox = new WhiteFoxLayer(app.canvas);
    this.fenrir = new FenrirPatrolLayer(app.canvas);
    this.frostFairy = new FrostFairyLayer(app.canvas);
    this.gridSize = TERRARIUM_CONFIG.gridSize;
    this.tileWidth = options.tileWidth ?? 64;
    this.tileHeight = options.tileHeight ?? 32;
    this.dragThresholdPx = options.dragThresholdPx ?? 10;
    this.onTileTap = options.onTileTap;
    this.onBubbleTap = options.onBubbleTap;
    this.onObservation = options.onObservation;
    this.onMoonlitSpring = options.onMoonlitSpring;
    this.onMoonshadowArrival = options.onMoonshadowArrival;
    this.isWatchingSecrets = options.isWatchingSecrets;
    this.onFrogCall = options.onFrogCall;
    this.onDuskBirdSettles = options.onDuskBirdSettles;

    this.stageContainer.addChild(this.boardContainer);
    this.stageContainer.addChild(this.weatherGraphics);
    this.boardContainer.addChild(this.bottleDecor.base);
    this.browsingGrid.eventMode = 'none';
    this.boardContainer.addChild(this.baseGridGraphics, this.browsingGrid);
    this.boardContainer.addChild(this.frameGraphics);
    this.boardContainer.addChild(this.bottleDecor.frame, this.bottleDecor.ornaments, this.postcardFrame);
    this.boardContainer.addChild(this.afterRain);
    this.boardContainer.addChild(this.tilesContainer);
    this.boardContainer.addChild(this.mossSnail);
    this.boardContainer.addChild(this.skyVisitor);
    this.habitatContainer.eventMode = 'none';
    this.boardContainer.addChild(this.habitatContainer);
    this.boardContainer.addChild(this.mistFestival, this.rainLantern);
    this.boardContainer.addChild(this.pairResonance, this.journalStudies);
    this.boardContainer.addChild(this.borrowedGlow, this.fullGardenLight, this.moonshadowKeepsake);
    this.editingGrid.eventMode = 'none';
    this.editingGrid.visible = false;
    this.boardContainer.addChild(this.editingGrid, this.synergyGraphic);
    this.ornamentFootprint.eventMode = 'none';
    this.boardContainer.addChild(this.highlightGraphic,this.ornamentFootprint);
    this.boardContainer.addChild(this.bubblesContainer, this.residentBird, this.branchBird, this.gardenVisitor, this.dreamTapir, this.moonshadowRoutine, this.squirrel, this.whiteFox,this.frostFairy,this.fenrir);
    this.boardContainer.addChild(this.bottleDecor.flyover);
    this.app.stage.addChild(this.stageContainer);

    this.drawBaseGrid();
    this.drawEditingGrid();
    this.drawBoardFrame();
    this.centerBoard();
    this.initParticles();
    this.bindTouchEvents();

    this.app.ticker.add((ticker) => {
      this.bottleDecor.advance(ticker.deltaMS, !document.hidden && !this.exhibitionTiles &&
        !this.layoutEditing && !this.decorating && (this.isWatchingSecrets?.() ?? true));
      this.updateWeather(ticker.deltaMS);
      this.afterRain.advance(ticker.deltaMS);
      this.mossSnail.advance(ticker.deltaMS);
      this.skyVisitor.advance(ticker.deltaMS);
      const gardenSighting = this.gardenVisitor.advance(ticker.deltaMS,
        !document.hidden && !this.exhibitionTiles && !this.layoutEditing && !this.decorating &&
        (this.isWatchingSecrets?.() ?? true), point => this.canSeeGardenVisitor(point));
      if (gardenSighting) this.reportObservation(gardenSighting);
      const tapirWatching = !document.hidden && !this.exhibitionTiles && !this.layoutEditing &&
        !this.decorating && !this.mistFestival.visible && !this.rainLantern.visible && (this.isWatchingSecrets?.() ?? true);
      this.whiteFox.advance(ticker.deltaMS,tapirWatching);
      this.fenrir.advance(ticker.deltaMS,tapirWatching);
      this.frostFairy.advance(ticker.deltaMS,tapirWatching);
      const tapirStage = this.dreamTapir.advance(ticker.deltaMS,tapirWatching,
        tapirWatching && this.dreamTapir.visible && this.canSeeBoardPoints(this.dreamTapir, {x:0,y:-11}, 37, 15),
        this.quietView, options.hasDreamTapirCard?.() ?? false);
      if (tapirStage) options.onDreamTapirWitness?.(tapirStage);
      if (this.squirrel.advance(ticker.deltaMS, !document.hidden && !this.exhibitionTiles && !this.layoutEditing &&
        !this.decorating && (this.isWatchingSecrets?.() ?? true), point => {
        const { x,y } = this.boardContainer.toGlobal(point);
        const {width,height} = this.app.screen;
        return x>=26 && y>=42 && x<=width-26 && y<=height-58;
      })) this.reportObservation('lantern_squirrel');
      if (!this.residentBird.isInvited || (!document.hidden && this.isWatchingSecrets?.())) {
        this.residentBird.advance(ticker.deltaMS);
      }
      this.branchBird.advance(ticker.deltaMS);
      this.moonshadowRoutine.advance(ticker.deltaMS, !document.hidden &&
        !this.layoutEditing && !this.decorating && !this.exhibitionTiles && this.rainLantern.kind !== 'spring' && Boolean(this.isWatchingSecrets?.()));
      options.onBirdPhotoFrame?.();
      this.advanceBirdArrival(ticker.deltaMS);
      this.pairResonance.advance(ticker.deltaMS);
      this.journalStudies.advance(ticker.deltaMS,
        !document.hidden && !this.exhibitionTiles && Boolean(this.isWatchingSecrets?.()),
        this.placeScene, kind => this.reportObservation(kind));
      this.updateHabitats(ticker.deltaMS);
      this.mistFestival.update(ticker.deltaMS);
      this.rainLantern.advance(ticker.deltaMS);
      this.syncBubbleVisibility();
      this.borrowedGlow.update(ticker.deltaMS);
      this.fullGardenLight.update(ticker.deltaMS);
      this.moonshadowKeepsake.update(ticker.deltaMS);
      if (this.isWatchingSecrets?.()) {
        if (this.borrowedGlow.revealed) this.reportObservation('borrowed_glow');
        if (this.fullGardenLight.waveVisible) this.reportObservation('full_garden_light');
        if (this.fullGardenLight.fairyVisible) this.reportObservation('lantern_fairy');
        if (this.moonshadowKeepsake.revealed) this.reportObservation('moonshadow_keepsake');
      }
      if (this.afterRain.reflectionVisible) this.reportObservation('after_rain_reflection');
      if (!document.hidden && !this.exhibitionTiles && this.isWatchingSecrets?.() && this.afterRain.deerVisible) {
        this.reportObservation('dewdrop_deer');
      }
      if (this.mossSnail.snailVisible) this.reportObservation('moss_snail');
      const sky = this.skyVisitor.visibleKind;
      if (sky) this.reportObservation(sky);
    });
  }

  public gridToBoardLocal(gx: number, gy: number): { x: number; y: number } {
    const x = (gx - gy) * (this.tileWidth / 2);
    const y = (gx + gy) * (this.tileHeight / 2);
    return { x, y };
  }

  public screenToGrid(sx: number, sy: number): GridCoord | null {
    const localPoint = this.boardContainer.toLocal({ x: sx, y: sy });
    return boardPointToCell(localPoint.x, localPoint.y, this.tileWidth, this.tileHeight, this.gridSize);
  }

  public setAmbience(ambience: AmbienceMode): void {
    if (this.ambience === ambience) return;
    this.fullGardenLight.clear();
    this.ambience = ambience;
    this.clearAfterRain();
    this.updateWeatherVisitors();
    this.app.renderer.background.color = AMBIENCE_PALETTE[ambience].bg;
    this.drawBaseGrid();
    this.drawBoardFrame();
    this.renderTiles();
    this.initParticles();
  }

  public setPostcardFrame(url?: string, readExhibit?: () => void): void {
    const front = this.gridToBoardLocal(this.gridSize - .5, this.gridSize - .5);
    this.postcardFrame.position.set(front.x + 45, front.y + 14);
    this.postcardFrame.setPicture(url, readExhibit);
  }

  public replayBottleTrim(): void { this.bottleDecor.replay(); }

  public setBottleDecor(style: BottleStyling | undefined): void {
    const next = style?.facilitySkins;
    const prev = this.facilitySkins;
    this.facilitySkins = next;
    if (prev?.spring !== next?.spring || prev?.ancient_tree !== next?.ancient_tree || prev?.lantern !== next?.lantern) {
      this.renderTiles();
      if (next) void loadFacilitySkins(Object.values(next)).then(() => {
        if (!this.tilesContainer.destroyed && this.facilitySkins) this.renderTiles();
      });
    }
    const visible = style && {
      ...style,
      ornaments: style.ornaments.filter(piece => !this.tiles.some(tile => ornamentCovers(piece,tile)))
    };
    this.bottleDecor.set(visible, this.gridSize, (x, y) => this.gridToBoardLocal(x, y));
  }

  public setQuietView(active: boolean): void {
    this.quietView = active;
    this.syncGridVisibility();
    this.syncBubbleVisibility();
  }

  public setOrnamentFootprint(cells: readonly OrnamentCell[] = [], allowed = true): void {
    const g = this.ornamentFootprint.clear();
    for (const {x,y} of cells) {
      if (x < 0 || y < 0 || x >= this.gridSize || y >= this.gridSize) continue;
      const points = [[x-.48,y-.48],[x+.48,y-.48],[x+.48,y+.48],[x-.48,y+.48]]
        .flatMap(([u,v]) => { const p = this.gridToBoardLocal(u,v); return [p.x,p.y]; });
      const color = allowed ? 0x9ce6ae : 0xf59b82;
      g.poly(points).fill({color,alpha:.22}).stroke({color,width:2,alpha:.96});
    }
  }

  public setDecorating(enabled: boolean): void {
    this.decorating = enabled;
    this.syncGridVisibility();
    this.syncBubbleVisibility();
  }

  public isMoonshadowHomeLit(): boolean {
    const glow = this.moonshadowWindow();
    if (!glow || glow.alpha <= 0.8) return false;
    const { x, y } = glow.getGlobalPosition();
    return x >= 12 && y >= 12 && x <= this.app.screen.width - 12 && y <= this.app.screen.height - 12;
  }

  private moonshadowWindow(): Graphics | undefined {
    for (const sprite of this.habitatSprites.values()) {
      if (sprite.active && sprite.walk?.home) return sprite.walk.home.glow;
    }
  }

  public frameMoonshadowHome(): void {
    this.centerBoard();
    const glow = this.moonshadowWindow();
    if (!glow) return;
    const { x, y } = glow.getGlobalPosition();
    const width = this.app.screen.width;
    const height = this.app.screen.height;
    this.boardContainer.x += Math.max(32, Math.min(width - 32, x)) - x;
    this.boardContainer.y += Math.max(height * 0.36, Math.min(height * 0.72, y)) - y;
  }

  public isBirdPhotoReady(activity: BirdPhotoActivity): boolean {
    return this.residentBird.isPhotoReady(activity);
  }

  public captureBirdPhoto(): string {
    const point = this.residentBird.globalBirdPoint;
    if (!point) throw new Error('拾光雀不在這瓶');
    // Crop around the actual pose. This can extract outside the live viewport without moving the camera.
    const frame = new Rectangle(Math.floor(point.x - 98), Math.floor(point.y - 82), 196, 130);
    return captureSceneJpeg(this.app, this.app.stage, { frame, hide: [
      this.bubblesContainer, this.synergyGraphic, this.highlightGraphic, this.editingGrid, this.ornamentFootprint,
      this.residentBird.photoMarker
    ] });
  }

  public capturePhoto(homecoming = false): string {
    const { width, height } = this.app.screen;
    // Use a postcard crop around the bottle, rather than a tall screenshot of empty sky.
    const y = Math.max(0, Math.floor(this.boardContainer.y - 34));
    const frame = homecoming
      ? new Rectangle(0, y, width, Math.min(height - y, this.gridSize * this.tileHeight + 52))
      : undefined;
    if (this.layoutEditing) for (const node of this.tileArtNodes.keys()) node.alpha = 1;
    try {
      return captureSceneJpeg(this.app, this.app.stage, { frame, hide: [
        this.bubblesContainer, this.synergyGraphic, this.highlightGraphic, this.editingGrid, this.ornamentFootprint
      ] });
    } finally {
      this.syncTileOpacity();
    }
  }

  public async loadPaintedFacilities(): Promise<void> {
    try {
      this.facilityTextures = await loadFacilityArt();
      this.renderTiles();
    } catch {
      // Preserve the existing vector facilities when an asset cannot be loaded.
    }
  }

  public setLayoutEditing(active: boolean): void {
    if (active === this.layoutEditing) return;
    this.layoutEditing = active;
    this.syncGridVisibility();
    this.syncBubbleVisibility();
    this.syncTileOpacity();
    this.renderHighlight();
  }

  private syncTileOpacity(): void {
    for (const [node, tile] of this.tileArtNodes) {
      const selected = this.selectedCoord?.x === tile.x && this.selectedCoord?.y === tile.y;
      node.alpha = layoutArtOpacity(tile.facilityId, tile.level, this.layoutEditing, selected);
    }
  }

  private syncGridVisibility(): void {
    const editing = this.layoutEditing || this.decorating;
    this.editingGrid.visible = editing && !this.quietView;
    this.browsingGrid.visible = !editing && !this.quietView;
  }

  private traceGrid(g: Graphics): void {
    const end = this.gridSize - 0.5;
    for (let line = -0.5; line <= end; line += 1) {
      const fromA = this.gridToBoardLocal(line, -0.5), toA = this.gridToBoardLocal(line, end);
      const fromB = this.gridToBoardLocal(-0.5, line), toB = this.gridToBoardLocal(end, line);
      g.moveTo(fromA.x, fromA.y).lineTo(toA.x, toA.y)
        .moveTo(fromB.x, fromB.y).lineTo(toB.x, toB.y);
    }
  }

  private drawEditingGrid(): void {
    this.editingGrid.clear();
    this.traceGrid(this.editingGrid);
    this.editingGrid.stroke({ color: 0xc1f2d3, width: 1.3, alpha: 0.82 });
  }

  public setStarlightFrame(enabled: boolean): void {
    if (this.hasStarlightFrame === enabled) return;
    this.hasStarlightFrame = enabled;
    this.drawBoardFrame();
  }

  public setTiles(tiles: PlacedTile[]): void {
    this.tiles = tiles;
    this.updateWeatherVisitors();
    if (this.fullGardenLight.hasScene) {
      this.fullGardenLight.revalidate(planFullGardenLight('misty_dawn', 'day', tiles, this.gridSize));
    }
    if (this.afterRain.hasPuddles) this.afterRain.revalidate(eligiblePuddles(tiles, this.gridSize));
    this.renderTiles();
    this.renderSynergyHints();
  }

  public setResidentBird(hasResident: boolean, routine?: BirdRoutine): void {
    this.residentBird.setScene(routine, this.placeScene);
    if (this.hasResidentBird !== hasResident) {
      this.hasResidentBird = hasResident;
      this.updateWeatherVisitors();
    }
  }

  public clearResidentBird(): void {
    this.residentBird.clear();
    this.branchBird.clear();
    this.birdIntro = undefined;
  }

  public isResidentBirdInvitationDone(): boolean { return this.residentBird.completedInvitation; }

  public focusBirdInvitation(destination: { x: number; y: number }): void {
    this.residentBird.mark();
    const local = this.placeScene(destination.x, destination.y);
    this.keepBirdPointOnScreen(local);
  }

  public findResidentBird(): void {
    const mark = this.residentBird.mark();
    if (!mark) return;
    this.keepBirdPointOnScreen(mark);
  }

  public focusGardenVisitor(kind: GardenVisitorKind, band: { top: number; bottom: number }): boolean {
    const visit = planGardenVisitor(this.tiles, this.ambience, this.gridSize);
    if (!visit || visit.kind !== kind || this.layoutEditing || this.decorating || this.exhibitionTiles) return false;
    const from = this.gridToBoardLocal(visit.from.x, visit.from.y);
    const to = this.gridToBoardLocal(visit.to.x, visit.to.y);
    const { x, y } = this.boardContainer.toGlobal({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - 12 });
    const {width, height} = this.app.screen;
    const canvas = this.app.canvas.getBoundingClientRect();
    const targetY = gardenFocusScreenY(canvas, band, height);
    this.boardContainer.x += width / 2 - x;
    this.boardContainer.y += targetY - y;
    this.gardenVisitor.replay();
    return true;
  }

  private keepBirdPointOnScreen(point: { x: number; y: number }): void {
    const { x, y } = this.boardContainer.toGlobal(point);
    const { width, height } = this.app.screen;
    this.boardContainer.x += Math.max(35, Math.min(width - 35, x)) - x;
    this.boardContainer.y += Math.max(height * 0.39, Math.min(height * 0.73, y)) - y;
  }

  private advanceBirdArrival(delta: number): void {
    const intro = this.birdIntro;
    if (!intro || document.hidden) return;
    if (intro.branch) intro.ms += Math.max(0, Math.min(delta, 50));
    if (!this.isWatchingSecrets?.()) return;
    if (intro.branch ? intro.ms > 950 : this.skyVisitor.birdHasLanded) {
      const p = intro.branch ? this.branchBird.globalBirdPoint : this.skyVisitor.globalBirdPoint;
      const { width, height } = this.app.screen;
      if (!p || p.x < 8 || p.x > width - 8 || p.y < 8 || p.y > height - 8) return;
      this.reportObservation('dusk_bird');
      this.onDuskBirdSettles?.(intro.tree);
    }
  }

  public isWhiteFoxInvitationActive(): boolean { return Boolean(this.whiteFox.invitation); }
  public prepareWhiteFoxInvitation(): Promise<boolean> { return this.whiteFox.preloadHuman(); }
  public startWhiteFoxInvitation(show:FoxInvitation,band:{top:number;bottom:number}): void {
    this.whiteFox.startInvitation(show);
    this.focusWhiteFox(band);
  }

  public focusWhiteFox(band: {top:number;bottom:number}):boolean {
    const route=this.whiteFox.invitation??planWhiteFoxWalk(this.tiles,this.ambience,this.gridSize);
    if(!route||this.exhibitionTiles)return false;
    const from=this.placeScene(route.trail[0].x+.30,route.trail[0].y+.63);
    const to=this.placeScene(route.destination.x+.30,route.destination.y+.63);
    const at=this.boardContainer.toGlobal(this.whiteFox.invitation
      ? {x:to.x-8,y:to.y-22}
      : {x:from.x*.27+to.x*.73,y:from.y*.27+to.y*.73-13});
    const {width,height}=this.app.screen;
    const canvas=this.app.canvas.getBoundingClientRect();
    this.boardContainer.x+=width/2-at.x;
    this.boardContainer.y+=gardenFocusScreenY(canvas,band,height)-at.y;
    this.whiteFox.replay();
    return true;
  }

  public isFrostInvitationActive(): boolean { return Boolean(this.frostFairy.invitation); }
  public prepareFrostInvitation(): Promise<boolean> { return this.frostFairy.preload(); }
  public startFrostInvitation(visit:FrostPaidVisit,band:{top:number;bottom:number}):void {
    this.frostFairy.start(visit);
    this.focusFrostFairy(band);
  }

  public focusFrostFairy(band:{top:number;bottom:number}):boolean {
    const visit=this.frostFairy.invitation??planFrostFairyVisit(this.tiles,this.ambience,this.gridSize);
    if(!visit||this.exhibitionTiles)return false;
    const anchor=visit.cottage??visit.spring;
    const at=this.boardContainer.toGlobal(this.placeScene((anchor.x+visit.spring.x)/2,(anchor.y+visit.spring.y)/2));
    const {width,height}=this.app.screen;
    this.boardContainer.x+=width/2-at.x;
    this.boardContainer.y+=gardenFocusScreenY(this.app.canvas.getBoundingClientRect(),band,height)-at.y;
    this.frostFairy.replay();
    return true;
  }

  public isSilverInvitationActive():boolean { return Boolean(this.fenrir.invitation); }
  public prepareSilverInvitation():Promise<boolean> { return this.fenrir.preloadHuman(); }
  public startSilverInvitation(show:SilverPerformance,band:{top:number;bottom:number}):void {
    this.fenrir.startInvitation(show);
    this.focusFenrir(band);
  }

  public focusFenrir(band:{top:number;bottom:number}):boolean {
    const scene=this.fenrir.invitation?.patrol??planFenrirPatrol(this.tiles,this.ambience,this.gridSize);
    if(!scene||this.exhibitionTiles)return false;
    const {destination: stop}=scene;
    const at=this.boardContainer.toGlobal(this.placeScene(stop.x+.20,stop.y+.60));
    const {width,height}=this.app.screen;
    this.boardContainer.x+=width/2-at.x;
    this.boardContainer.y+=gardenFocusScreenY(this.app.canvas.getBoundingClientRect(),band,height)-at.y;
    this.fenrir.replay();
    return true;
  }

  private updateWeatherVisitors(): void {
    const position = (x: number, y: number) => this.gridToBoardLocal(x, y);
    this.mossSnail.setScene(planMossSnail(this.tiles, this.ambience, this.gridSize), position);
    this.gardenVisitor.setScene(planGardenVisitor(this.tiles, this.ambience, this.gridSize), position);
    const cottage = planDreamTapir(this.tiles, this.ambience, this.gridSize);
    const porch = cottage && position(cottage.x + .43, cottage.y + .72);
    this.dreamTapir.setScene(cottage ? `${cottage.x},${cottage.y}` : '', porch);
    this.fenrir.setScene(planFenrirPatrol(this.tiles,this.ambience,this.gridSize),position);
    this.whiteFox.setScene(planWhiteFoxWalk(this.tiles,this.ambience,this.gridSize),position);
    const invitedFrost=this.frostFairy.invitation;
    if(invitedFrost){
      const quote=quoteFrostInvitation(this.tiles,this.ambience);
      if(!quote.ready||!quote.windows.some(w=>w.visit.key===invitedFrost.key))this.frostFairy.end();
    }
    this.frostFairy.setScene(planFrostFairyVisit(this.tiles,this.ambience,this.gridSize),position);
    this.squirrel.setScene(planSquirrelGlide(this.tiles, this.ambience, this.gridSize), position);
    const scene = planSkyVisitor(this.tiles, this.ambience, this.gridSize);
    const sky = this.hasResidentBird && scene?.kind === 'dusk_bird' ? null : scene;
    this.skyVisitor.setScene(sky, position);
    const classic = sky?.kind === 'dusk_bird' ? sky.tree : undefined;
    const branch = !this.hasResidentBird && !classic && this.ambience === 'dusk'
      ? duskBirdBranch(this.tiles, this.gridSize) : undefined;
    const tree = classic ?? branch;
    const previous = this.birdIntro;
    this.birdIntro = tree ? {
      tree, branch: Boolean(branch), ms: previous && previous.tree.x === tree.x && previous.tree.y === tree.y
        && previous.branch === Boolean(branch) ? previous.ms : 0
    } : undefined;
    this.branchBird.setScene(branch ? {
      key: `arrival:${branch.x},${branch.y}`, home: branch, rim: false,
      stops: [{ activity: 'preen', at: branch, ms: 3100 }]
    } : undefined, position);
  }

  private syncBubbleVisibility(): void {
    const shouldShow = !this.quietView && !this.decorating && !this.layoutEditing && !this.exhibitionTiles && !this.mistFestival.visible && !this.rainLantern.visible && !this.gardenVisitor.isIntroducing;
    if (this.bubblesContainer.visible !== shouldShow) this.bubblesContainer.visible = shouldShow;
  }

  public getBoardCamera(): GridCoord {
    return { x: this.boardContainer.x, y: this.boardContainer.y };
  }

  public setBoardCamera(camera: GridCoord): void {
    this.boardContainer.position.set(camera.x, camera.y);
  }

  public playMistFestival(plan: CommissionPlan, frame = false): void {
    if (frame) {
      this.centerBoard();
      const p = this.boardContainer.toGlobal(this.placeScene(plan.focus.x, plan.focus.y));
      const { width, height } = this.app.screen;
      this.boardContainer.x += Math.max(45, Math.min(width - 45, p.x)) - p.x;
      this.boardContainer.y += Math.max(height * 0.36, Math.min(height * 0.73, p.y)) - p.y;
    }
    this.rainLantern.clear();
    if (plan.commission === 'rain_lantern') {
      this.mistFestival.clear();
      const scene = plan.rainLantern;
      if (scene) {
        const tiles = this.exhibitionTiles ?? this.tiles;
        const lamp = tiles.find(t => t.x === scene.lantern.x && t.y === scene.lantern.y);
        const target = tiles.find(t => t.x === scene.target.x && t.y === scene.target.y);
        this.rainLantern.play(scene, this.placeScene, {lanternLevel:lamp?.level ?? 1,targetLevel:target?.level ?? 1,
          lodge:target?.facilityId === 'bp_hollow_oak_lodge'});
      }
    } else {
      this.mistFestival.play(plan, this.placeScene, this.gridSize);
    }
    this.syncBubbleVisibility();
  }

  /** A commissioned study is a visual overlay. It never replaces the live layout or its state. */
  public exhibitCommission(tiles?: readonly PlacedTile[]): void {
    if (this.exhibitionTiles === tiles) return;
    this.exhibitionTiles = tiles;
    for (const layer of [this.residentBird, this.branchBird, this.skyVisitor, this.gardenVisitor, this.dreamTapir, this.whiteFox, this.frostFairy, this.fenrir, this.squirrel, this.habitatContainer,
      this.afterRain, this.mossSnail, this.pairResonance, this.fullGardenLight, this.borrowedGlow,
      this.moonshadowKeepsake, this.highlightGraphic, this.synergyGraphic]) layer.renderable = !tiles;
    this.renderTiles();
    this.syncBubbleVisibility();
  }

  public clearMistFestival(): void {
    this.mistFestival.clear();
    this.rainLantern.clear();
    this.syncBubbleVisibility();
  }

  public setBorrowedGlow(plan?: BorrowedGlowPlan): void {
    this.borrowedGlow.setScene(plan, this.placeScene);
  }

  public setMoonshadowRoutine(plan: MoonshadowRoutine | null): void {
    this.moonshadowRoutine.setScene(plan,this.placeScene);
  }

  public setMoonshadowKeepsake(gift?: MoonshadowKeepsake): void {
    this.moonshadowKeepsake.setScene(gift, this.placeScene);
  }

  public showFullGardenLight(plan?: FullGardenLightPlan): void {
    this.fullGardenLight.show(plan, this.placeScene);
  }

  public clearBottleSecrets(): void {
    this.fenrir.setScene();
    this.whiteFox.setScene();
    this.frostFairy.end();
    this.frostFairy.setScene();
    this.journalStudies.reset();
    this.setBorrowedGlow();
    this.setMoonshadowKeepsake();
    this.setMoonshadowRoutine(null);
    this.fullGardenLight.clear();
  }

  public showAfterRain(puddles: readonly ReflectionPuddle[]): void {
    this.afterRain.show(puddles, (x, y) => this.gridToBoardLocal(x, y));
  }

  public clearAfterRain(): void {
    this.afterRain.clearReflections();
  }

  public setJournalStudies(scenes: JournalStudyScene[]): void {
    this.journalStudies.setScenes(scenes);
  }

  public setPairResonance(plan?: PairScene): void {
    this.pairResonance.setScene(plan, (x, y) => this.gridToBoardLocal(x, y));
  }

  public setHabitats(habitats: readonly HabitatScene[]): void {
    const activeIds = new Set(habitats.map(({ id }) => id));
    for (const [id, sprite] of this.habitatSprites) {
      sprite.active = activeIds.has(id);
      if (!sprite.active && sprite.kind === 'moonshadow_cat') {
        sprite.root.destroy({ children: true });
        this.habitatSprites.delete(id);
      }
    }
    for (const habitat of habitats) {
      if (!this.habitatSprites.has(habitat.id)) {
        this.habitatSprites.set(habitat.id, this.createHabitatSprite(habitat));
      }
    }
  }

  private reportObservation(kind: ObservationKind): void {
    if (!this.onObservation || document.hidden || this.exhibitionTiles || this.sceneReports.has(kind)) return;
    this.sceneReports.add(kind);
    this.onObservation(kind);
  }

  public clearHabitats(): void {
    this.sceneReports.clear();
    this.reportedMoonlitSpring = false;
    this.mossSnail.clearScene();
    this.skyVisitor.clearScene();
    this.gardenVisitor.clearScene();
    this.squirrel.clearScene();
    for (const sprite of this.habitatSprites.values()) sprite.root.destroy({ children: true });
    this.habitatSprites.clear();
  }

  private createHabitatSprite(scene: HabitatScene): HabitatSprite {
    const root = new Container();
    root.alpha = 0;
    const tree = this.gridToBoardLocal(scene.tree.x, scene.tree.y);
    const feature = this.gridToBoardLocal(scene.feature.x, scene.feature.y);
    const side = feature.x > tree.x ? 1 : -1;
    const ground = new Graphics();
    const critter = new Container();
    const classic = new Graphics();
    const art = new VisitorSprite(scene.kind === 'frog' ? 'frog' : 'cat');
    art.anchor.set(scene.kind === 'frog' ? .5 : .52, scene.kind === 'frog' ? .94 : .88);
    if (scene.kind === 'frog') art.y = 3;
    critter.addChild(classic,art);
    const accent = new Graphics();
    root.addChild(ground, accent, critter);
    this.habitatContainer.addChild(root);

    let walk: WalkingCat | undefined;
    let shelterHop: HabitatSprite['shelterHop'];
    if (scene.kind === 'frog') {
      // Moss sits at the tree's foot; the ripples sit on the nearby spring.
      ground.ellipse(tree.x + side * 7, tree.y + 8, 14, 5)
        .fill({ color: 0x4ade80, alpha: 0.45 });
      for (let i = 0; i < 4; i += 1) {
        ground.circle(tree.x + side * (3 + i * 4), tree.y + 6 + (i % 2) * 3, 2)
          .fill({ color: 0x86efac, alpha: 0.8 });
      }
      const shelter = scene.frog?.habit === 'shelter';
      const lamp = scene.frog?.habit === 'lantern';
      const perch = scene.frog ? this.gridToBoardLocal(scene.frog.perch.x, scene.frog.perch.y) : feature;
      if (lamp) {
        ground.ellipse(feature.x, feature.y + 4, 19, 8).fill({ color: 0xfbbf24, alpha: 0.26 });
        accent.position.set(feature.x, feature.y - 6);
        accent.ellipse(0, 0, 15, 6).stroke({ color: 0xffdc83, width: 1.7, alpha: 0.94 });
        accent.ellipse(0, 0, 8, 3).stroke({ color: 0xfff4cb, width: 1.1, alpha: 0.73 });
      } else if (shelter) {
        ground.ellipse(perch.x, perch.y + 11, 14, 6).fill({ color: 0x071a27, alpha: 0.63 });
        accent.position.set(perch.x + 10, perch.y + 8);
        accent.moveTo(0, -8).quadraticCurveTo(5, -3, 1, 0).stroke({ color: 0xb2e9ff, width: 1.4, alpha: 0.85 });
        accent.ellipse(0, 4, 6, 2.3).stroke({ color: 0x82c7ef, width: 1.1, alpha: 0.7 });
      } else {
        accent.position.set(feature.x, feature.y - 6);
        accent.ellipse(0, 0, 13, 5).stroke({ color: 0x7dd3fc, width: 1.4, alpha: 0.9 });
        accent.ellipse(0, 0, 8, 3).stroke({ color: 0xe0f2fe, width: 1, alpha: 0.65 });
      }
      critter.position.set(shelter ? perch.x - 5 : perch.x - side * 10, perch.y + (shelter ? 10 : 5));
      if (shelter) {
        const to = { x: critter.x, y: critter.y };
        const from = { x: feature.x - side * 10, y: feature.y + 5 };
        const reduced = this.reduceFrogMotion.matches;
        shelterHop = { from, to, elapsed: reduced ? FROG_SHELTER_ARRIVAL_MS + 160 : 0 };
        if (!reduced) {
          critter.position.set(from.x, from.y);
          accent.alpha = 0;
        }
      }
      classic.ellipse(0, 0, 8, 5).fill(0x86efac).stroke({ color: 0x123a2d, width: 1.4 });
      for (const x of [-4, 4]) {
        classic.circle(x, -4, 3.2).fill(0x86efac).stroke({ color: 0x123a2d, width: 1 });
        classic.circle(x, -4.5, 1.1).fill(0x0b2921);
      }
    } else {
      if (scene.walk) {
        walk = this.createWalkingCat(scene.walk, root, scene.resonance);
        const last = walk.stops[walk.stops.length - 1];
        ground.ellipse(last.x, last.y, 17, 7)
          .fill({ color: 0xfbbf24, alpha: 0.22 });
      } else {
        ground.ellipse(tree.x + side * 9, tree.y + 5, 20, 9)
          .fill({ color: 0xfbbf24, alpha: 0.19 });
        accent.ellipse(tree.x + side * 9, tree.y + 5, 13, 5)
          .fill({ color: 0xfcd34d, alpha: 0.22 });
        if (scene.resonance) {
          accent.ellipse(tree.x + side * 9, tree.y + 5, 18, 7)
            .stroke({ color: 0xfde68a, alpha: 0.64, width: 1.2 });
          for (let i = 0; i < 3; i++) {
            accent.circle(tree.x + side * (4 + i * 6), tree.y - 10 - i % 2 * 4, 1.3)
              .fill({ color: 0xffecae, alpha: 0.8 });
          }
        }
      }
      critter.position.set(tree.x + side * 10, tree.y + 5);
      critter.scale.x = side;
      classic.moveTo(-6, -1).quadraticCurveTo(-17, 1, -14, -6)
        .stroke({ color: 0xc4b5fd, width: 2, cap: 'round' });
      classic.ellipse(-2, 0, 7, 4.5).fill(0x292442).stroke({ color: 0xc4b5fd, width: 1 });

      const head = walk?.head ?? new Graphics();
      head.poly([2, -6, 3, -11, 6, -8, 9, -11, 10, -5, 8, -2, 3, -2])
        .fill(0x292442).stroke({ color: 0xc4b5fd, width: 1 });
      head.circle(5, -5, 0.8).fill(0xfde68a);
      head.circle(8, -5, 0.8).fill(0xfde68a);
      classic.addChild(head);
      if (walk) {
        classic.addChild(walk.paw);
        this.updateWalkingCat(critter, art, walk, 0);
      }
    }

    return { root, critter, classic, art, accent, active: true, age: 0, critterY: shelterHop?.to.y ?? critter.y, kind: scene.kind, frog: scene.frog, walk, shelterHop };
  }

  private createWalkingCat(plan: MoonshadowWalk, root: Container, resonance?: MoonshadowResonance): WalkingCat {
    const toBoard = ({ x, y }: GridCoord) => this.gridToBoardLocal(x, y);
    const first = plan.path[0];
    const origin = toBoard({ x: plan.tree.x * 0.55 + first.x * 0.45, y: plan.tree.y * 0.55 + first.y * 0.45 });
    const stops = [origin, ...plan.path.map(toBoard)];
    const last = stops[stops.length - 1];
    const lamp = toBoard(plan.lantern);
    stops.push({ x: last.x + (lamp.x - last.x) * 0.30, y: last.y + (lamp.y - last.y) * 0.30 });

    const ripple = new Graphics();
    let waterSide = 1;
    let moon: Graphics | undefined;
    if (plan.spring && plan.springStop >= 0) {
      const dry = stops[plan.springStop + 1];
      const water = toBoard(plan.spring);
      waterSide = Math.sign(water.x - dry.x) || 1;
      ripple.position.set(dry.x + (water.x - dry.x) * 0.40, dry.y + (water.y - dry.y) * 0.40);
      ripple.ellipse(0, 0, 9, 3.5).stroke({ color: 0xbae6fd, width: 1.2 });
      if (resonance === 'moonlit_spring') {
        ripple.position.set(water.x, water.y + 4);
        ripple.ellipse(0, 0, 14, 5).stroke({ color: 0xc4b5fd, width: 1.3 });
        moon = new Graphics();
        moon.position.set(water.x, water.y + 3);
        moon.ellipse(0, 0, 15, 6).fill({ color: 0xa5b4fc, alpha: 0.3 });
        moon.moveTo(2, -5).quadraticCurveTo(-8, -4, -6, 2)
          .quadraticCurveTo(-2, 6, 5, 1).quadraticCurveTo(-4, 2, 2, -5).fill(0xffedbc);
        moon.circle(7, -2, 1.2).fill(0xf0f9ff);
        moon.circle(-8, 4, 1).fill(0xc4b5fd);
        moon.alpha = 0;
        root.addChildAt(moon, 1);
      }
    }
    ripple.alpha = 0;
    root.addChildAt(ripple, 1);

    const paw = new Graphics();
    paw.moveTo(2, 2).quadraticCurveTo(7, 6, 10, 2)
      .stroke({ color: 0xc4b5fd, width: 1.3, cap: 'round' });
    let home: WalkingCat['home'];
    if (plan.home) {
      const house = toBoard(plan.home.lodge);
      const doorstep = { x: house.x, y: house.y + 4 };
      const glow = new Graphics();
      const paintedLodge = Boolean(this.facilityTextures);
      glow.position.set(house.x + (paintedLodge ? this.tileWidth * 0.21 : 10),
        house.y - (paintedLodge ? this.tileHeight * 0.23 : 1));
      glow.ellipse(0, 0, 15, 10).fill({ color: 0xf59e0b, alpha: 0.16 });
      glow.ellipse(0, 0, 9, 6).fill({ color: 0xfbbf24, alpha: 0.32 });
      if (!paintedLodge) {
        glow.roundRect(-3.5, -4, 7, 8, 2).fill(0xffdf93);
        glow.moveTo(0, -3).lineTo(0, 3).moveTo(-2.5, 0).lineTo(2.5, 0)
          .stroke({ color: 0xae6635, width: 0.7 });
      }
      glow.alpha = 0;
      root.addChild(glow);
      home = {
        stops: [stops[stops.length - 1], ...plan.home.path.map(toBoard), doorstep], glow,
        keepsake: planMoonshadowKeepsake(plan), giftReported: false
      };
    }
    let warmth: Graphics | undefined;
    if (resonance) {
      warmth = new Graphics();
      const resting = stops[stops.length - 1];
      warmth.position.set(resting.x, resting.y);
      warmth.ellipse(0, 4, 16, 6).stroke({ color: 0xfde68a, width: 1.3 });
      for (let i = 0; i < 3; i++) {
        warmth.circle((i - 1) * 6, -11 - i % 2 * 4, 1.4).fill(0xffe4a3);
      }
      warmth.alpha = 0;
      root.addChildAt(warmth, 1);
    }
    return { stops, springStop: plan.springStop + 1, waterSide, head: new Graphics(), paw, ripple, home, warmth, moon };
  }

  private updateWalkingCat(cat: Container, art: VisitorSprite, walk: WalkingCat, age: number): void {
    const stepMs = 630;
    const waitMs = 800;
    const waterMs = walk.moon ? 2400 : 1450;
    const groomMs = walk.warmth ? 3500 : 2700;
    const gapMs = 4600;
    const hasWater = walk.springStop > 0;
    const last = walk.stops.length - 1;
    const outingMs = waitMs + stepMs * last + (hasWater ? waterMs : 0) + groomMs;
    const homeMs = (walk.home ? walk.home.stops.length - 1 : 0) * stepMs;
    const windowMs = 4200;
    const activeMs = outingMs + homeMs;
    const beat = age % (activeMs + (walk.home ? windowMs : 0) + gapMs);
    cat.alpha = Math.min(1, (beat + 80) / 350, Math.max(0, (activeMs - beat) / (walk.home ? 340 : 720)));
    walk.ripple.alpha = 0;
    if (walk.moon) walk.moon.alpha = 0;
    if (walk.warmth) walk.warmth.alpha = 0;
    walk.paw.alpha = 0;
    walk.head.y = 0;
    art.rotation = 0;
    art.draw(0,28);

    const face = (from: GridCoord, to: GridCoord) => Math.sign(to.x - from.x) || 1;
    const step = (from: GridCoord, to: GridCoord, progress: number) => {
      cat.position.set(
        from.x + (to.x - from.x) * progress,
        from.y + (to.y - from.y) * progress + 4 - Math.abs(Math.sin(progress * Math.PI * 2)) * 2
      );
      cat.scale.x = face(from, to);
      if (!this.reduceFrogMotion.matches && progress > 0) art.draw(Math.min(3,Math.floor(progress*4)),28);
    };

    if (walk.home) {
      const atHome = beat - activeMs;
      // Light the window just after the cat has disappeared into the doorway.
      walk.home.glow.alpha = Math.max(0, Math.min(1, (atHome - 120) / 400, (windowMs - atHome) / 900));
      if (walk.home.glow.alpha > 0.55) this.reportObservation('moonshadow_home');
      if (walk.home.glow.alpha > 0.7 && walk.home.keepsake && !walk.home.giftReported &&
          !document.hidden && this.isWatchingSecrets?.()) {
        walk.home.giftReported = this.onMoonshadowArrival?.(walk.home.keepsake) ?? false;
      }
      if (beat >= outingMs) {
        if (beat < activeMs) {
          const homeStep = (beat - outingMs) / stepMs;
          const i = Math.floor(homeStep);
          step(walk.home.stops[i], walk.home.stops[i + 1], homeStep - i);
        }
        return;
      }
    }

    let t = beat - waitMs;
    for (let i = 0; i < last; i += 1) {
      const from = walk.stops[i];
      const to = walk.stops[i + 1];
      if (hasWater && i === walk.springStop) {
        if (t < waterMs) {
          const motion = Math.max(0, Math.sin((t / waterMs) * Math.PI));
          cat.position.set(from.x, from.y + 4);
          cat.scale.x = walk.waterSide;
          walk.head.y = motion * 2;
          walk.paw.alpha = motion;
          art.rotation = motion * .16 * walk.waterSide;
          const ring = Math.max(0, (t - 430) / (waterMs - 430));
          walk.ripple.scale.set(0.4 + ring * 1.1);
          walk.ripple.alpha = t > 430 ? (1 - ring) * 0.9 : 0;
          if (walk.moon) {
            walk.moon.alpha = Math.max(0, Math.min(1, (t - 160) / 340, (waterMs - t) / 560));
            if (walk.moon.alpha > 0.75 && walk.ripple.alpha > 0.35 && !document.hidden && !this.exhibitionTiles
                && !this.reportedMoonlitSpring) {
              this.reportedMoonlitSpring = this.onMoonlitSpring?.() ?? false;
            }
          }
          return;
        }
        t -= waterMs;
      }
      if (t < stepMs) {
        step(from, to, Math.max(0, t / stepMs));
        if (t > 100 && cat.alpha > 0.55) this.reportObservation('moonshadow_walk');
        return;
      }
      t -= stepMs;
    }

    const end = walk.stops[last];
    cat.position.set(end.x, end.y + 4);
    cat.scale.x = face(walk.stops[last - 1], end);
    const groom = Math.max(0, Math.sin(t / 135)) * Math.min(1, t / 350);
    walk.head.y = groom * 2.5;
    walk.paw.alpha = groom;
    art.rotation = groom * .16 * cat.scale.x;
    if (walk.warmth) {
      walk.warmth.alpha = Math.max(0, Math.min(1, t / 320, (groomMs - t) / 450)) * (0.72 + Math.sin(t / 180) * 0.22);
    }
  }

  private updateHabitats(deltaMs: number): void {
    const dt = Math.min(deltaMs, 50);
    for (const [id, sprite] of this.habitatSprites) {
      const role = this.rainLantern.kind;
      const commissionedActor = (role === 'spring' && sprite.kind === 'moonshadow_cat') ||
        (role === 'eaves' && sprite.kind === 'frog');
      sprite.root.renderable = !commissionedActor;
      if (commissionedActor) continue;
      sprite.root.alpha = Math.max(0, Math.min(1, sprite.root.alpha + (sprite.active ? dt : -dt) / 260));
      if (!sprite.active && sprite.root.alpha === 0) {
        sprite.root.destroy({ children: true });
        this.habitatSprites.delete(id);
        continue;
      }
      sprite.age += dt;
      if (sprite.kind === 'frog') {
        sprite.classic.visible = !sprite.art.draw(0,18);
        const shelter = sprite.frog?.habit === 'shelter';
        const lamp = sprite.frog?.habit === 'lantern';
        const ripple = (sprite.age % (shelter ? 2130 : lamp ? 1050 : 1500)) / (shelter ? 2130 : lamp ? 1050 : 1500);
        sprite.accent.scale.set(0.55 + ripple * 0.65);
        sprite.accent.alpha = (1 - ripple) * 0.9;
        sprite.critter.y = sprite.critterY - Math.max(0, Math.sin(sprite.age / 520)) * (shelter ? .6 : 2);
        if (sprite.shelterHop) {
          const hop = sprite.shelterHop;
          const end = FROG_SHELTER_ARRIVAL_MS + 160;
          if (this.reduceFrogMotion.matches) {
            hop.elapsed = end;
          } else if (sprite.active && !document.hidden && !this.exhibitionTiles &&
                     (this.isWatchingSecrets?.() ?? true)) {
            hop.elapsed = Math.min(end, hop.elapsed + dt);
          }
          const pose = frogShelterPose(hop.from, hop.to, hop.elapsed);
          sprite.critter.position.set(pose.x, hop.elapsed >= end ? sprite.critter.y : pose.y);
          sprite.critter.scale.set(pose.scaleX, pose.scaleY);
          if (!pose.arrived) sprite.accent.alpha = 0;
        }
        if (lamp) {
          sprite.critter.scale.y = 1 + Math.max(0, Math.sin((sprite.age % 1050) / 78)) * (1 - ripple) * .22;
          const beat = (sprite.age + 3500) % 4200;
          if (beat < dt && sprite.active && !document.hidden && !this.exhibitionTiles && this.isWatchingSecrets?.()) {
            const now = performance.now();
            if (now - this.lastFrogCall >= 4000) {
              this.lastFrogCall = now;
              this.onFrogCall?.();
            }
          }
        }
      } else if (sprite.walk) {
        this.updateWalkingCat(sprite.critter,sprite.art,sprite.walk,sprite.age);
        sprite.classic.visible = !sprite.art.visible;
      } else {
        sprite.classic.visible = !sprite.art.draw(0,28);
        sprite.accent.alpha = 0.72 + Math.sin(sprite.age / 650) * 0.23;
        sprite.critter.scale.y = 1 + Math.max(0, Math.sin(sprite.age / 570)) * 0.12;
      }
    }
  }

  public setBubbles(bubbles: ActiveBubble[]): void {
    if (bubbles.length === this.bubbles.length && bubbles.every((bubble, i) => bubble === this.bubbles[i])) return;
    this.bubbles = [...bubbles];
    this.renderBubbles();
  }

  public setSelectedCoord(coord: GridCoord | null): void {
    this.selectedCoord = coord;
    this.syncTileOpacity();
    this.renderHighlight();
  }

  public setPreviewPlacement(
    coord: GridCoord | null,
    facilityId?: keyof typeof TERRARIUM_CONFIG.facilities
  ): void {
    this.previewPlacement = coord && facilityId ? { coord, facilityId } : null;
    this.renderSynergyHints();
  }

  public spawnFloatingText(gx: number, gy: number, text: string, color = 0x6ee7b7): void {
    const { x, y } = this.gridToBoardLocal(gx, gy);
    const floatLabel = new Text({
      text,
      style: {
        fontSize: 12,
        fontWeight: 'bold',
        fill: color
      }
    });
    floatLabel.anchor.set(0.5);
    floatLabel.x = x;
    floatLabel.y = y - 34;
    this.bubblesContainer.addChild(floatLabel);

    let elapsed = 0;
    const onTick = (ticker: { deltaMS: number }) => {
      elapsed += ticker.deltaMS;
      floatLabel.y -= 0.025 * ticker.deltaMS;
      floatLabel.alpha = Math.max(0, 1 - elapsed / 850);
      if (elapsed >= 850) {
        this.app.ticker.remove(onTick);
        floatLabel.destroy();
      }
    };

    this.app.ticker.add(onTick);
  }

  private canSeeGardenVisitor(point: {x:number;y:number}): boolean {
    return this.canSeeBoardPoints(this.gardenVisitor, point);
  }

  private canSeeBoardPoints(layer: Container, point: {x:number;y:number}, marginX = 18, marginY = 14): boolean {
    const { x, y } = layer.toGlobal(point);
    const { width, height } = this.app.screen;
    // Require the center and its immediate surroundings, not one clipped wing at the edge.
    if (x < marginX || x > width - marginX || y < marginY || y > height - marginY) return false;
    const canvas = this.app.canvas;
    const box = canvas.getBoundingClientRect();
    const px = box.left + x * box.width / width;
    const py = box.top + y * box.height / height;
    const pad = 10 * box.height / height;
    // The real painted viewport excludes HUD bars, dialogs, and any covered part of the canvas.
    const horizontal = marginX > 18 ? marginX * box.width / width : 0;
    return [-pad, 0, pad].every(dy => [-horizontal, 0, horizontal]
      .every(dx => document.elementFromPoint(px + dx, py + dy) === canvas));
  }

  public getBoardCenter(): GridCoord {
    const { width, height } = this.app.screen;
    return { x: width / 2, y: Math.max(116, (height - this.gridSize * this.tileHeight) / 2) };
  }

  public centerBoard(): void {
    this.setBoardCamera(this.getBoardCenter());
  }

  private drawBaseGrid(): void {
    const ground = this.baseGridGraphics.clear();
    const guide = this.browsingGrid.clear();
    const halfW = this.tileWidth / 2;
    const halfH = this.tileHeight / 2;
    const n = this.gridSize;
    const palette = AMBIENCE_PALETTE[this.ambience];

    // The continuous ground remains visible even when Quiet View hides every interior line.
    ground.poly([0, -halfH, n * halfW, (n - 1) * halfH, 0, (2 * n - 1) * halfH, -n * halfW, (n - 1) * halfH])
      .fill({ color: palette.tileB, alpha: 0.96 });
    for (let gy = 0; gy < n; gy += 1) {
      for (let gx = gy % 2; gx < n; gx += 2) {
        const { x, y } = this.gridToBoardLocal(gx, gy);
        guide.poly([x, y - halfH, x + halfW, y, x, y + halfH, x - halfW, y])
          .fill({ color: palette.tileA, alpha: 0.33 });
      }
    }
    // Trace each segment once, unlike stroking all four shared edges of every tile.
    this.traceGrid(guide);
    guide.stroke({ color: palette.stroke, width: 1, alpha: 0.23 });
  }

  private drawBoardFrame(): void {
    this.frameGraphics.clear();
    const halfW = this.tileWidth / 2;
    const halfH = this.tileHeight / 2;
    const n = this.gridSize;

    const top = { x: 0, y: -halfH };
    const right = { x: n * halfW, y: (n - 1) * halfH };
    const bottom = { x: 0, y: (2 * n - 1) * halfH };
    const left = { x: -n * halfW, y: (n - 1) * halfH };

    const isAurora = this.ambience === 'aurora_night';
    const frameColor = isAurora ? 0x5eead4 : this.hasStarlightFrame ? 0xfef08a : 0x6ee7b7;

    this.frameGraphics
      .poly([top.x, top.y, right.x, right.y, bottom.x, bottom.y, left.x, left.y])
      .stroke({
        color: frameColor,
        width: isAurora || this.hasStarlightFrame ? 3 : 1.5,
        alpha: isAurora || this.hasStarlightFrame ? 0.95 : 0.45
      });
  }

  private drawCategoryMicroDetail(
    g: Graphics,
    category: string,
    level: 1 | 2 | 3,
    cx: number,
    topY: number,
    halfW: number,
    halfH: number
  ): void {
    if (category === 'water') {
      g.ellipse(cx, topY + halfH * 0.45, halfW * 0.42, halfH * 0.34).fill({
        color: 0xbae6fd,
        alpha: 0.34
      });
      g.moveTo(cx - halfW * 0.24, topY + halfH * 0.45)
        .lineTo(cx + halfW * 0.24, topY + halfH * 0.45)
        .stroke({ color: 0xe0f2fe, width: 1.2, alpha: 0.8 });
      if (level >= 2) {
        g.circle(cx + halfW * 0.14, topY - 3, 2.5).fill({ color: 0x7dd3fc, alpha: 0.9 });
      }
    } else if (category === 'flora') {
      const leafCount = level + 1;
      for (let i = 0; i < leafCount; i += 1) {
        const offsetX = (i - (leafCount - 1) / 2) * 7;
        g.circle(cx + offsetX, topY - 2, 3.2).fill({ color: 0x86efac, alpha: 0.92 });
      }
    } else if (category === 'light') {
      g.circle(cx, topY - 3, 3.5 + level * 1.1).fill({ color: 0xfef08a, alpha: 0.95 });
      g.ellipse(cx, topY + halfH * 0.2, halfW * 0.52, halfH * 0.4).stroke({
        color: 0xfde047,
        width: 1.1,
        alpha: 0.65
      });
    } else if (category === 'sanctuary') {
      g.ellipse(cx, topY + halfH * 0.35, halfW * 0.46, halfH * 0.36).stroke({
        color: 0xe9d5ff,
        width: 1.4,
        alpha: 0.78
      });
      g.circle(cx, topY + halfH * 0.35, 2.6).fill({ color: 0xf3e8ff, alpha: 0.9 });
    }
  }

  public refreshTreeGrowth(): void {
    if (document.hidden || this.exhibitionTiles || !this.tiles.some(tile => tile.treeGrowth)) return;
    this.renderTiles();
    this.mossSnail.setScene(planMossSnail(this.tiles, this.ambience, this.gridSize), this.placeScene);
  }

  private renderTiles(): void {
    for (const tile of this.tilesContainer.removeChildren()) tile.destroy({ children: true });
    this.tileArtNodes.clear();

    const now = Date.now();
    const sorted = [...(this.exhibitionTiles ?? this.tiles)].sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x);
    const halfW = this.tileWidth / 2;
    const halfH = this.tileHeight / 2;
    const isDarkMode =
      this.ambience === 'night' ||
      this.ambience === 'rain_night' ||
      this.ambience === 'aurora_night';

    for (const tile of sorted) {
      const def = TERRARIUM_CONFIG.facilities[tile.facilityId];
      if (!def) continue;

      const { x, y } = this.gridToBoardLocal(tile.x, tile.y);
      const color = CATEGORY_COLORS[def.category] ?? 0x64748b;
      const elevation = 8 + tile.level * 5;
      const topY = y - elevation;

      const skin = this.facilitySkins?.[tile.facilityId as FacilitySkinSlot];
      const art = skin ? createFacilitySkinArt(skin, tile, x, y, this.tileWidth, this.ambience)
        : createFacilitySprite(this.facilityTextures, tile, x, y, this.tileWidth, this.tileHeight, this.ambience);
      const growth = tile.facilityId === 'ancient_tree' && !this.exhibitionTiles
        ? drawTreeGrowth(tile, x, y, this.tileWidth, this.tileHeight, this.ambience, now) : undefined;
      if (art) {
        const node = new Container();
        node.eventMode = 'none';
        const lamp = tile.facilityId === 'lantern';
        const mushroom = tile.facilityId === 'bp_glowshroom_cluster';
        if ((lamp || mushroom) && (isDarkMode || this.ambience === 'dusk')) {
          const halo = new Graphics();
          halo.ellipse(x, y, halfW * 0.9, halfH * 0.68).fill({ color: lamp ? 0xfac773 : 0x65e4dd, alpha: lamp ? 0.16 : 0.23 });
          node.addChild(halo);
        }
        node.addChild(art);
        if (growth) node.addChild(growth);
        this.tilesContainer.addChild(node);
        this.tileArtNodes.set(node, tile);
        continue;
      }

      const g = new Graphics();
      g.eventMode = 'none';

      if (isDarkMode && (def.category === 'light' || tile.facilityId === 'bp_glowshroom_cluster')) {
        g.ellipse(x, y, halfW * 1.15, halfH * 1.15).fill({
          color: def.category === 'light' ? 0xfbbf24 : 0x38bdf8,
          alpha: 0.22
        });
      }

      g.poly([
        x,
        topY - halfH,
        x + halfW * 0.78,
        topY,
        x,
        topY + halfH,
        x - halfW * 0.78,
        topY
      ]).fill({ color, alpha: 0.94 });

      g.poly([
        x - halfW * 0.78,
        topY,
        x,
        topY + halfH,
        x,
        y + halfH,
        x - halfW * 0.78,
        y
      ]).fill({ color: 0x0f172a, alpha: 0.35 });

      g.poly([
        x + halfW * 0.78,
        topY,
        x,
        topY + halfH,
        x,
        y + halfH,
        x + halfW * 0.78,
        y
      ]).fill({ color: 0x0f172a, alpha: 0.55 });

      this.drawCategoryMicroDetail(g, def.category, tile.level, x, topY, halfW, halfH);

      if (tile.facilityId === 'bp_glowshroom_cluster') {
        g.circle(x, topY - halfH - 4, 7).fill({ color: 0x67e8f9, alpha: 0.95 });
      } else if (tile.facilityId === 'bp_hollow_oak_lodge') {
        g.poly([
          x - 10,
          topY - 4,
          x,
          topY - halfH - 10,
          x + 10,
          topY - 4
        ]).fill({ color: 0xfde68a, alpha: 0.9 });
        g.roundRect(x - 5, y - 5, 10, 15, 4).fill(0x211b26)
          .stroke({ color: 0x986c45, width: 1 });
        g.roundRect(x + 6.5, y - 5, 7, 8, 2).fill(0x384450)
          .stroke({ color: 0x9f794f, width: 0.9 });
      }

      this.tilesContainer.addChild(g);
      if (growth) this.tilesContainer.addChild(growth);
      this.tileArtNodes.set(g, tile);
    }
    this.syncTileOpacity();
  }

  private renderSynergyHints(): void {
    this.synergyGraphic.clear();
    if (!this.previewPlacement) return;

    const { coord, facilityId } = this.previewPlacement;
    const targetDef = TERRARIUM_CONFIG.facilities[facilityId];
    if (!targetDef) return;

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];
    const origin = this.gridToBoardLocal(coord.x, coord.y);

    for (const [dx, dy] of dirs) {
      const nx = coord.x + dx;
      const ny = coord.y + dy;
      const neighbor = this.tiles.find((t) => t.x === nx && t.y === ny);
      if (!neighbor) continue;

      const nSpec = TERRARIUM_CONFIG.facilities[neighbor.facilityId]?.levels[neighbor.level] as
        | { adjacentCategoryBonus?: Partial<Record<string, number>> }
        | undefined;
      const hasBonus = Boolean(nSpec?.adjacentCategoryBonus?.[targetDef.category]);
      if (!hasBonus) continue;

      const nPos = this.gridToBoardLocal(nx, ny);
      this.synergyGraphic
        .moveTo(origin.x, origin.y)
        .lineTo(nPos.x, nPos.y)
        .stroke({ color: 0x38bdf8, width: 2, alpha: 0.9 });
    }
  }

  private renderBubbles(): void {
    this.bubblesContainer.removeChildren();
    this.bubbleTargets.length = 0;

    for (const bubble of this.bubbles) {
      const { x, y } = this.gridToBoardLocal(bubble.gridX, bubble.gridY);
      const pill = new Container();
      pill.x = x;
      pill.y = y - 28;
      pill.eventMode = 'static';
      pill.cursor = 'pointer';
      pill.interactiveChildren = false;
      pill.hitArea = new Rectangle(-48, -22, 96, 44);

      const bg = new Graphics();
      bg.roundRect(-44, -16, 88, 32, 16)
        .fill({ color: 0x10b981, alpha: 0.95 })
        .stroke({ color: 0xecfdf5, width: 1.5 });

      const label = new Text({
        text: `✨${bubble.cardName}`,
        style: {
          fontSize: 12,
          fontWeight: 'bold',
          fill: 0x052e16
        }
      });
      label.anchor.set(0.5);
      pill.addChild(bg, label);
      this.bubblesContainer.addChild(pill);
      this.bubbleTargets.push({ bubble, pill });
    }
  }

  private bubbleAt(screenPoint: { x: number; y: number }): ActiveBubble | undefined {
    if (!this.bubblesContainer.visible) return;
    // Topmost pill wins if touch areas overlap, just like the display order.
    const { x, y } = this.bubblesContainer.toLocal(screenPoint);
    for (let i = this.bubbleTargets.length - 1; i >= 0; i -= 1) {
      const { bubble, pill } = this.bubbleTargets[i];
      if (pill.hitArea?.contains(x - pill.x, y - pill.y)) return bubble;
    }
    return undefined;
  }

  private renderHighlight(): void {
    this.highlightGraphic.clear();
    if (!this.selectedCoord) return;

    const { x, y } = this.gridToBoardLocal(this.selectedCoord.x, this.selectedCoord.y);
    const halfW = this.tileWidth / 2;
    const halfH = this.tileHeight / 2;

    this.highlightGraphic
      .poly([x, y - halfH, x + halfW, y, x, y + halfH, x - halfW, y])
      .fill({ color: 0xfde047, alpha: this.layoutEditing ? 0.18 : 0 })
      .stroke({ color: 0xfde047, width: this.layoutEditing ? 3 : 2.5, alpha: 1 });
  }

  private initParticles(): void {
    const w = Math.max(320, this.app.screen.width);
    const h = Math.max(560, this.app.screen.height);
    const count =
      this.ambience === 'rain_night'
        ? 36
        : this.ambience === 'aurora_night'
          ? 28
          : this.ambience === 'misty_dawn'
            ? 24
            : this.ambience === 'night' || this.hasStarlightFrame
              ? 20
              : this.ambience === 'dusk'
                ? 10
                : 0;

    this.particles = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx:
        this.ambience === 'rain_night'
          ? -1.4
          : this.ambience === 'misty_dawn'
            ? 0.25 + Math.random() * 0.2
            : (Math.random() - 0.5) * 0.35,
      vy:
        this.ambience === 'rain_night'
          ? 6.5 + Math.random() * 2.5
          : this.ambience === 'misty_dawn'
            ? -0.12 - Math.random() * 0.15
            : -0.25 - Math.random() * 0.25,
      size:
        this.ambience === 'rain_night'
          ? 9
          : this.ambience === 'misty_dawn'
            ? 4 + Math.random() * 5
            : 2 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      hue: idx % 2 === 0 ? 'emerald' : 'violet'
    }));
  }

  private updateWeather(deltaMs: number): void {
    this.weatherGraphics.clear();
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    const dt = deltaMs / 16.67;

    if (this.ambience === 'aurora_night') {
      this.auroraTime += 0.018 * dt;
      const waveA = Math.sin(this.auroraTime) * 18;
      const waveB = Math.cos(this.auroraTime * 0.8) * 16;

      this.weatherGraphics
        .ellipse(w * 0.38 + waveA, 155, w * 0.42, 34)
        .fill({ color: 0x34d399, alpha: 0.11 });
      this.weatherGraphics
        .ellipse(w * 0.64 + waveB, 178, w * 0.38, 28)
        .fill({ color: 0xa78bfa, alpha: 0.11 });
    }

    if (this.particles.length === 0) return;

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.phase += 0.05 * dt;

      if (p.y > h + 16) {
        p.y = -12;
        p.x = Math.random() * w;
      } else if (p.y < -16) {
        p.y = h + 12;
        p.x = Math.random() * w;
      }

      if (p.x < -16) p.x = w + 12;
      if (p.x > w + 16) p.x = -12;

      if (this.ambience === 'rain_night') {
        this.weatherGraphics
          .moveTo(p.x, p.y)
          .lineTo(p.x - 2.2, p.y + p.size)
          .stroke({ color: 0x93c5fd, width: 1.2, alpha: 0.35 });
      } else if (this.ambience === 'misty_dawn') {
        const pulse = 0.12 + 0.16 * (0.5 + 0.5 * Math.sin(p.phase));
        this.weatherGraphics
          .circle(p.x, p.y, p.size)
          .fill({ color: 0x99f6e4, alpha: pulse });
      } else if (this.ambience === 'aurora_night') {
        const pulse = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(p.phase));
        const color = p.hue === 'emerald' ? 0x6ee7b7 : 0xc4b5fd;
        this.weatherGraphics.circle(p.x, p.y, p.size).fill({ color, alpha: pulse });
      } else {
        const pulse = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(p.phase));
        this.weatherGraphics
          .circle(p.x, p.y, p.size)
          .fill({ color: 0xfef08a, alpha: pulse });
      }
    }
  }

  private bindTouchEvents(): void {
    this.app.stage.eventMode = 'static';
    this.app.stage.hitArea = this.app.screen;

    this.app.stage.on('pointerdown', (e: FederatedPointerEvent) => {
      if (this.activePointerId !== null) return;
      this.activePointerId = e.pointerId;
      this.pressedBubbleId = this.decorating || this.quietView ? null : this.bubbleAt(e.global)?.id ?? null;
      this.isDraggingBoard = false;
      this.pointerDownScreen = { x: e.global.x, y: e.global.y };
      this.boardStartScreen = { x: this.boardContainer.x, y: this.boardContainer.y };
    });

    this.app.stage.on('pointermove', (e: FederatedPointerEvent) => {
      if (e.pointerId !== this.activePointerId) return;

      const dx = e.global.x - this.pointerDownScreen.x;
      const dy = e.global.y - this.pointerDownScreen.y;

      if (!this.isDraggingBoard && Math.hypot(dx, dy) > this.dragThresholdPx) {
        this.isDraggingBoard = true;
      }

      if (this.isDraggingBoard) {
        this.boardContainer.x = this.boardStartScreen.x + dx;
        this.boardContainer.y = this.boardStartScreen.y + dy;
      }
    });

    const cancelGesture = (e: FederatedPointerEvent) => {
      if (e.pointerId !== this.activePointerId) return;
      this.activePointerId = null;
      this.pressedBubbleId = null;
      this.isDraggingBoard = false;
    };

    const handleRelease = (e: FederatedPointerEvent) => {
      if (e.pointerId !== this.activePointerId) return;
      const wasDragging = this.isDraggingBoard || Math.hypot(
        e.global.x - this.pointerDownScreen.x,
        e.global.y - this.pointerDownScreen.y
      ) > this.dragThresholdPx;
      const startedOn = this.pressedBubbleId;
      cancelGesture(e);
      if (wasDragging || this.quietView) return;

      // Resolve a tap once. Letting pointerup place a tile first would race pointertap.
      const bubble = this.decorating ? null : this.bubbleAt(e.global);
      if (startedOn || bubble) {
        if (bubble && bubble.id === startedOn) this.onBubbleTap?.(bubble);
        return;
      }

      const coord = this.screenToGrid(e.global.x, e.global.y);
      if (!coord) return;

      this.setSelectedCoord(coord);
      const existingTile = this.tiles.find((t) => t.x === coord.x && t.y === coord.y);
      this.onTileTap?.(coord, existingTile);
    };

    this.app.stage.on('pointerup', handleRelease);
    this.app.stage.on('pointerupoutside', cancelGesture);
    this.app.stage.on('pointercancel', cancelGesture);
  }
}
