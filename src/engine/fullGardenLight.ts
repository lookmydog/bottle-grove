import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export type FullGardenTone = 'water' | 'warm' | 'leaf' | 'violet';
export type FullGardenLightPoint = Pick<PlacedTile, 'x' | 'y' | 'level'> & { tone: FullGardenTone };
export interface FullGardenLightPlan {
  readonly id: string;
  readonly path: readonly FullGardenLightPoint[];
}

const tones: Record<PlacedTile['facilityId'], FullGardenTone> = {
  spring: 'water',
  bp_glowshroom_cluster: 'water',
  lantern: 'warm',
  ancient_tree: 'leaf',
  bp_hollow_oak_lodge: 'leaf',
  sanctuary: 'violet'
};
const distance = (a: Pick<PlacedTile, 'x' | 'y'>, b: Pick<PlacedTile, 'x' | 'y'>) =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function planFullGardenLight(
  previous: AmbienceMode, next: AmbienceMode, tiles: readonly PlacedTile[], size: number
): FullGardenLightPlan | undefined {
  if (previous !== 'misty_dawn' || next !== 'day' || size < 2 || !Number.isInteger(size)) return;
  if (tiles.length !== size * size) return;
  const grid = new Map<number, PlacedTile>();
  const indexOf = (x: number, y: number) => x + y * size;
  for (const tile of tiles) {
    const { x, y } = tile;
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= size || y >= size
      || !Object.hasOwn(tones, tile.facilityId) || (tile.level !== 1 && tile.level !== 2 && tile.level !== 3)) return;
    const key = indexOf(x, y);
    if (grid.has(key)) return;
    grid.set(key, tile);
  }

  // Prefer actual spring and lamp anchors. Favor the board's central diagonal
  // so the finished fairy and as much of the route as possible stay in view on narrow screens.
  const centerQuality = (tile: PlacedTile, at: number) =>
    Math.abs(tile.x - tile.y) * 4 + Math.abs(tile.x + tile.y - at * 2);
  const coordinateOrder = (a: PlacedTile, b: PlacedTile) => a.y - b.y || a.x - b.x;
  const closest = (choices: readonly PlacedTile[], band: number) =>
    [...choices].sort((a, b) => centerQuality(a, band) - centerQuality(b, band) || coordinateOrder(a, b))[0];
  const waters = tiles.filter(tile => tones[tile.facilityId] === 'water');
  const lamps = tiles.filter(tile => tones[tile.facilityId] === 'warm');
  let start = closest(waters.length ? waters : tiles, (size - 1) * 0.27);
  let end = closest(lamps.length ? lamps : tiles, (size - 1) * 0.73);
  const minSpan = Math.min(4, size - 1);
  if (distance(start, end) < minSpan) {
    // Keep the final lantern as the fairy's destination whenever there is one.
    if (lamps.length) {
      const longWaters = waters.filter(tile => distance(tile, end) >= minSpan);
      start = closest(longWaters.length ? longWaters : tiles.filter(tile => distance(tile, end) >= minSpan), (size - 1) * 0.22);
    } else {
      end = closest(tiles.filter(tile => distance(tile, start) >= minSpan), (size - 1) * 0.78);
    }
  }

  // Among shortest orthogonal paths, prefer the central screen area and a
  // sequence of different colors; moving a facility can thus change the route itself.
  const memo = new Map<number, { score: number; path: PlacedTile[] }>();
  const walk = (from: PlacedTile): { score: number; path: PlacedTile[] } => {
    if (from === end) return { score: 0, path: [from] };
    const key = indexOf(from.x, from.y);
    const cached = memo.get(key);
    if (cached) return cached;
    const options: PlacedTile[] = [];
    if (from.x !== end.x) options.push(grid.get(indexOf(from.x + Math.sign(end.x - from.x), from.y))!);
    if (from.y !== end.y) options.push(grid.get(indexOf(from.x, from.y + Math.sign(end.y - from.y)))!);
    options.sort(coordinateOrder);
    let best: { score: number; path: PlacedTile[] } | undefined;
    for (const step of options) {
      const rest = walk(step);
      const currentTone = tones[from.facilityId], tone = tones[step.facilityId];
      const mid = Math.abs(step.x - step.y);
      const score = rest.score - mid * 3 + (tone !== currentTone ? 3 : 0)
        + (tone === 'water' || tone === 'warm' ? 2 : 0);
      if (!best || score > best.score) best = { score, path: [from, ...rest.path] };
    }
    memo.set(key, best!);
    return best!;
  };

  const path = walk(start).path.map(({ x, y, facilityId, level }) => ({ x, y, level, tone: tones[facilityId] }));
  return {
    id: path.map(({ x, y, level, tone }) => `${x},${y},${level},${tone}`).join(';'),
    path
  };
}
