import type { PlacedTile } from '@/engine/terrariumCalculator';
import type { GameSaveData } from '@/storage/saveStorage';

type Cell = Pick<PlacedTile, 'x' | 'y' | 'level'>;

export interface BorrowedGlowPlan {
  id: string;
  lantern: Cell;
  spring: Cell;
  /** Relative world position projected onto the reflected image, in water-local pixels. */
  reflectionX: number;
  reflectionY: number;
}

const cell = ({ x, y, level }: Cell): Cell => ({ x, y, level });
const sortCells = (a: Cell, b: Cell) => a.y - b.y || a.x - b.x || b.level - a.level;
const distance = (a: Cell, b: Cell) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function planBorrowedGlow(save: GameSaveData, size: number): BorrowedGlowPlan | undefined {
  if (save.bottlePair?.active !== 'second' || save.bottlePair.parked.ambience !== 'dusk' ||
      save.ambience !== 'misty_dawn' || size < 1) return undefined;

  const inBounds = (t: Cell) => Number.isInteger(t.x) && Number.isInteger(t.y) &&
    t.x >= 0 && t.y >= 0 && t.x < size && t.y < size;
  const lanterns = save.bottlePair.parked.tiles.filter(t => t.facilityId === 'lantern' && inBounds(t)).sort(sortCells);
  const springs = save.tiles.filter(t => t.facilityId === 'spring' && inBounds(t)).sort(sortCells);
  let nearest = Infinity;
  let best: { lantern: Cell; spring: Cell } | undefined;
  // The closest projected pair wins. Stable grid order breaks ties.
  for (const spring of springs) for (const lantern of lanterns) {
    const gap = distance(spring, lantern);
    if (gap < nearest) {
      best = { lantern: cell(lantern), spring: cell(spring) };
      nearest = gap;
    }
  }
  if (!best) return undefined;
  const { lantern, spring } = best;
  const dx = lantern.x - spring.x;
  const dy = lantern.y - spring.y;
  const project = (delta: number, magnitude: number) => Math.min(1, Math.max(-1, delta / Math.max(1, size - 1))) * magnitude;
  return {
    ...best,
    id: `borrowed:${lantern.x},${lantern.y},${lantern.level}:${spring.x},${spring.y},${spring.level}`,
    reflectionX: project(dx - dy, 8.4),
    reflectionY: project(dx + dy, 2.4)
  };
}
