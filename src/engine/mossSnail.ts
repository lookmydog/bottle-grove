import { matureGrowthTree } from './treeGrowth.ts';
import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';

type Point = Pick<PlacedTile, 'x' | 'y'>;

export interface MossSnailScene {
  id: string;
  mushroom: Point;
  clearing: Point;
}

const key = ({ x, y }: Point) => `${x},${y}`;
const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const point = ({ x, y }: Point): Point => ({ x, y });

export function planMossSnail(
  tiles: readonly PlacedTile[],
  ambience: AmbienceMode,
  size: number, now = Date.now()
): MossSnailScene | null {
  if (ambience !== 'misty_dawn' && ambience !== 'rain_night') return null;
  const moss = matureGrowthTree(tiles, 'moss', now);
  if (moss && moss.treeGrowth?.moss) {
    const { x,y } = moss;
    // A short crawl across the roots fits even in a full layout.
    const sign = ['north','east'].includes(moss.treeGrowth.moss.side) ? 1 : -1;
    return { id: `roots:${x},${y}:${sign}`, mushroom: { x: x + .06, y: y + .12 },
      clearing: { x: x + .23 + sign * .16, y: y + .25 - sign * .13 } };
  }
  if (ambience !== 'misty_dawn') return null;

  const occupied = new Map(tiles.map(tile => [key(tile), tile]));
  const mushrooms = tiles.filter(tile => tile.facilityId === 'bp_glowshroom_cluster')
    .sort((a, b) => a.y - b.y || a.x - b.x);
  for (const tile of mushrooms) {
    const mushroom = point(tile);
    const neighbors = directions.map(([dx, dy]) => ({ x: tile.x + dx, y: tile.y + dy }));
    const spring = neighbors.find(p => occupied.get(key(p))?.facilityId === 'spring');
    if (!spring) continue;
    const distance = (p: Point) => Math.abs(p.x - spring.x) + Math.abs(p.y - spring.y);
    const [clearing] = neighbors.filter(p => p.x >= 0 && p.y >= 0 && p.x < size && p.y < size && !occupied.has(key(p)))
      .sort((a, b) => distance(a) - distance(b));
    if (clearing) return { id: `${key(mushroom)}:${key(clearing)}`, mushroom, clearing };
  }
  return null;
}
