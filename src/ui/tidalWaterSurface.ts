import { rippleLight, TIDAL_RIPPLE_MS, type TidalRipple } from '@/engine/tidalRipple';

type WaterPixel = { index: number; x: number; y: number; edge: number; pool: boolean };
const SIZE = 152;

export class TidalWaterSurface {
  private readonly canvas = document.createElement('canvas');
  private readonly ctx = this.canvas.getContext('2d');
  private readonly image = this.ctx?.createImageData(SIZE, SIZE);
  private readonly motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => this.rebuild()) : undefined;
  private grid: HTMLElement | null = null;
  private pixels: WaterPixel[] = [];
  private pulses: TidalRipple[] = [];
  private lastFrame = -Infinity;

  constructor() {
    this.canvas.className = 'bg-tidal-water-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.width = SIZE;
    this.canvas.height = SIZE;
  }

  bind(grid: HTMLElement | null): void {
    if (grid !== this.grid) {
      this.observer?.disconnect();
      this.grid = grid;
      if (grid) {
        grid.prepend(this.canvas);
        this.observer?.observe(grid);
      } else {
        this.canvas.remove();
        this.pixels = [];
      }
    }
    if (grid) this.rebuild();
  }

  splash(pulse: TidalRipple): void {
    // Keep a small train, rather than resetting the preceding wave mid-flight.
    this.pulses = [...this.pulses.filter(p => pulse.start - p.start < TIDAL_RIPPLE_MS).slice(-2), pulse];
  }

  reset(): void {
    if (!this.pulses.length) return;
    this.pulses = [];
    this.lastFrame = -Infinity;
    this.paint(performance.now());
  }

  frame(time: number): boolean {
    if (!this.pulses.length) return false;
    this.pulses = this.pulses.filter(p => time - p.start < TIDAL_RIPPLE_MS);
    if (time - this.lastFrame >= 24 || !this.pulses.length) this.paint(time);
    return this.pulses.length > 0;
  }

  private rebuild(): void {
    const grid = this.grid;
    if (!grid || !this.image) return;
    const bounds = this.canvas.getBoundingClientRect();
    if (bounds.width < 1 || bounds.height < 1) return;
    const normalized = (r: DOMRect) => ({
      left: (r.left - bounds.left) / bounds.width, right: (r.right - bounds.left) / bounds.width,
      top: (r.top - bounds.top) / bounds.height, bottom: (r.bottom - bounds.top) / bounds.height,
    });
    const cells = Array.from(grid.querySelectorAll<HTMLElement>('[data-tidal-water]'), cell => ({
      ...normalized(cell.getBoundingClientRect()), pool: cell.dataset.tidalWater === 'pool',
    }));
    const sea = cells.filter(cell => !cell.pool);
    const seaTop = Math.min(...sea.map(cell => cell.top));
    const seaHeight = Math.max(...sea.map(cell => cell.bottom)) - seaTop;
    const pixels = new Map<number, WaterPixel>();
    for (const cell of cells) {
      const w = cell.right - cell.left, h = cell.bottom - cell.top;
      if (w <= 0 || h <= 0) continue;
      const left = Math.max(0, Math.floor(cell.left * SIZE)), right = Math.min(SIZE, Math.ceil(cell.right * SIZE));
      const top = Math.max(0, Math.floor(cell.top * SIZE)), bottom = Math.min(SIZE, Math.ceil(cell.bottom * SIZE));
      for (let j = top; j < bottom; j++) {
        for (let i = left; i < right; i++) {
          const x = (i + 0.5) / SIZE, y = (j + 0.5) / SIZE;
          const index = (i + j * SIZE) * 4;
          if (cell.pool) {
            const u = (x - cell.left - w * 0.50) / (w * 0.356);
            const v = (y - cell.top - h * 0.67) / (h * 0.157);
            const radius = Math.hypot(u, v);
            if (radius >= 1.04) continue;
            pixels.set(index, { index, x: 0.5 + u * 0.5, y: 0.5 + v * 0.5, edge: Math.min(1, (1.04 - radius) * 12), pool: true });
          } else {
            pixels.set(index, { index, x, y: (y - seaTop) / Math.max(0.04, seaHeight), edge: 1, pool: false });
          }
        }
      }
    }
    this.pixels = [...pixels.values()];
    this.image.data.fill(0);
    this.paint(performance.now());
  }

  private paint(time: number): void {
    if (!this.ctx || !this.image) return;
    this.lastFrame = time;
    const reduced = this.motionPreference.matches;
    const waves = this.pulses.map(pulse => ({ pulse, age: time - pulse.start }));
    const data = this.image.data;
    for (const { index, x, y, pool, edge } of this.pixels) {
      let light = 0;
      for (const { pulse, age } of waves) light += rippleLight(pulse, x, y, age, pool, reduced);
      const wash = pool ? 5 : 15 + Math.max(0, Math.min(1, y)) * 8;
      const glint = Math.min(1, Math.abs(light)) * (reduced ? 0.44 : 1);
      const bright = light > 0;
      data[index] = bright ? 186 : 17;
      data[index + 1] = bright ? 234 : 55;
      data[index + 2] = bright ? 220 : 68;
      data[index + 3] = edge * (bright ? 7 + 124 * glint : wash + 94 * glint);
    }
    this.ctx.putImageData(this.image, 0, 0);
  }
}
