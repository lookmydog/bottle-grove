import { Application, Container, FederatedPointerEvent, Graphics } from 'pixi.js';
import { TERRARIUM_CONFIG } from '@/config/terrariumConfig';
import { PlacedTile } from '@/engine/terrariumCalculator';

export interface GridCoord {
  x: number;
  y: number;
}

export interface IsoGridOptions {
  tileWidth?: number;
  tileHeight?: number;
  dragThresholdPx?: number;
  onTileTap?: (coord: GridCoord, existingTile?: PlacedTile) => void;
}

const CATEGORY_COLORS: Record<string, number> = {
  water: 0x3b82f6,
  flora: 0x22c55e,
  light: 0xf59e0b,
  sanctuary: 0xa855f7
};

export class IsoTerrariumGrid {
  private readonly app: Application;
  private readonly stageContainer = new Container();
  private readonly boardContainer = new Container();
  private readonly tilesContainer = new Container();
  private readonly highlightGraphic = new Graphics();

  private readonly gridSize: number;
  private readonly tileWidth: number;
  private readonly tileHeight: number;
  private readonly dragThresholdPx: number;
  private readonly onTileTap?: (coord: GridCoord, existingTile?: PlacedTile) => void;

  private tiles: PlacedTile[] = [];
  private selectedCoord: GridCoord | null = null;

  private isPointerDown = false;
  private pointerDownScreen = { x: 0, y: 0 };
  private boardStartScreen = { x: 0, y: 0 };
  private isDraggingBoard = false;

  constructor(app: Application, options: IsoGridOptions = {}) {
    this.app = app;
    this.gridSize = TERRARIUM_CONFIG.gridSize;
    this.tileWidth = options.tileWidth ?? 64;
    this.tileHeight = options.tileHeight ?? 32;
    this.dragThresholdPx = options.dragThresholdPx ?? 10;
    this.onTileTap = options.onTileTap;

    this.stageContainer.addChild(this.boardContainer);
    this.boardContainer.addChild(this.tilesContainer);
    this.boardContainer.addChild(this.highlightGraphic);
    this.app.stage.addChild(this.stageContainer);

    this.drawBaseGrid();
    this.centerBoard();
    this.bindTouchEvents();
  }

  public gridToBoardLocal(gx: number, gy: number): { x: number; y: number } {
    const x = (gx - gy) * (this.tileWidth / 2);
    const y = (gx + gy) * (this.tileHeight / 2);
    return { x, y };
  }

  public screenToGrid(sx: number, sy: number): GridCoord | null {
    const localPoint = this.boardContainer.toLocal({ x: sx, y: sy });
    const halfW = this.tileWidth / 2;
    const halfH = this.tileHeight / 2;

    const u = localPoint.x / halfW;
    const v = localPoint.y / halfH;

    const gx = Math.floor((u + v) / 2);
    const gy = Math.floor((v - u) / 2);

    if (gx < 0 || gx >= this.gridSize || gy < 0 || gy >= this.gridSize) {
      return null;
    }
    return { x: gx, y: gy };
  }

  public setTiles(tiles: PlacedTile[]): void {
    this.tiles = tiles;
    this.renderTiles();
  }

  public setSelectedCoord(coord: GridCoord | null): void {
    this.selectedCoord = coord;
    this.renderHighlight();
  }

  public centerBoard(): void {
    const viewW = this.app.screen.width;
    const viewH = this.app.screen.height;
    const totalIsoHeight = this.gridSize * this.tileHeight;
    this.boardContainer.x = viewW / 2;
    this.boardContainer.y = Math.max(80, (viewH - totalIsoHeight) / 2 + this.tileHeight / 2);
  }

  private drawBaseGrid(): void {
    const baseGraphics = new Graphics();
    const halfW = this.tileWidth / 2;
    const halfH = this.tileHeight / 2;

    for (let gy = 0; gy < this.gridSize; gy += 1) {
      for (let gx = 0; gx < this.gridSize; gx += 1) {
        const { x, y } = this.gridToBoardLocal(gx, gy);
        const isAlt = (gx + gy) % 2 === 0;

        baseGraphics
          .poly([
            x,
            y - halfH,
            x + halfW,
            y,
            x,
            y + halfH,
            x - halfW,
            y
          ])
          .fill({ color: isAlt ? 0x243b2f : 0x1e3328, alpha: 0.95 })
          .stroke({ color: 0x4b735c, width: 1, alpha: 0.65 });
      }
    }

    this.boardContainer.addChildAt(baseGraphics, 0);
  }

  private renderTiles(): void {
    this.tilesContainer.removeChildren();

    const sorted = [...this.tiles].sort((a, b) => a.x + a.y - (b.x + b.y));
    const halfW = this.tileWidth / 2;
    const halfH = this.tileHeight / 2;

    for (const tile of sorted) {
      const def = TERRARIUM_CONFIG.facilities[tile.facilityId];
      if (!def) continue;

      const { x, y } = this.gridToBoardLocal(tile.x, tile.y);
      const color = CATEGORY_COLORS[def.category] ?? 0x64748b;
      const elevation = 8 + tile.level * 5;

      const g = new Graphics();
      g.poly([
        x,
        y - halfH - elevation,
        x + halfW * 0.78,
        y - elevation,
        x,
        y + halfH - elevation,
        x - halfW * 0.78,
        y - elevation
      ]).fill({ color, alpha: 0.92 });

      g.poly([
        x - halfW * 0.78,
        y - elevation,
        x,
        y + halfH - elevation,
        x,
        y + halfH,
        x - halfW * 0.78,
        y
      ]).fill({ color: 0x0f172a, alpha: 0.35 });

      g.poly([
        x + halfW * 0.78,
        y - elevation,
        x,
        y + halfH - elevation,
        x,
        y + halfH,
        x + halfW * 0.78,
        y
      ]).fill({ color: 0x0f172a, alpha: 0.55 });

      this.tilesContainer.addChild(g);
    }
  }

  private renderHighlight(): void {
    this.highlightGraphic.clear();
    if (!this.selectedCoord) return;

    const { x, y } = this.gridToBoardLocal(this.selectedCoord.x, this.selectedCoord.y);
    const halfW = this.tileWidth / 2;
    const halfH = this.tileHeight / 2;

    this.highlightGraphic
      .poly([
        x,
        y - halfH,
        x + halfW,
        y,
        x,
        y + halfH,
        x - halfW,
        y
      ])
      .stroke({ color: 0xfde047, width: 2.5, alpha: 1 });
  }

  private bindTouchEvents(): void {
    this.app.stage.eventMode = 'static';
    this.app.stage.hitArea = this.app.screen;

    this.app.stage.on('pointerdown', (e: FederatedPointerEvent) => {
      this.isPointerDown = true;
      this.isDraggingBoard = false;
      this.pointerDownScreen = { x: e.global.x, y: e.global.y };
      this.boardStartScreen = { x: this.boardContainer.x, y: this.boardContainer.y };
    });

    this.app.stage.on('pointermove', (e: FederatedPointerEvent) => {
      if (!this.isPointerDown) return;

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

    const handleRelease = (e: FederatedPointerEvent) => {
      if (!this.isPointerDown) return;
      const wasDragging = this.isDraggingBoard;
      this.isPointerDown = false;
      this.isDraggingBoard = false;

      if (wasDragging) return;

      const coord = this.screenToGrid(e.global.x, e.global.y);
      if (!coord) return;

      this.setSelectedCoord(coord);
      const existingTile = this.tiles.find((t) => t.x === coord.x && t.y === coord.y);
      this.onTileTap?.(coord, existingTile);
    };

    this.app.stage.on('pointerup', handleRelease);
    this.app.stage.on('pointerupoutside', handleRelease);
  }
}
