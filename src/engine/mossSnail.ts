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
  size: number
): MossSnailScene | null {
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
