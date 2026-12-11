import type { PlacedTile } from '@/engine/terrariumCalculator';

export type GridPoint = Pick<PlacedTile, 'x' | 'y'>;

export interface MoonshadowWalk {
  tree: GridPoint;
  lantern: GridPoint;
  path: GridPoint[];
  springStop: number;
  spring?: GridPoint;
}

const DIRECTIONS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const key = ({ x, y }: GridPoint) => `${x},${y}`;
const point = ({ x, y }: GridPoint): GridPoint => ({ x, y });
const neighbors = ({ x, y }: GridPoint) =>
  DIRECTIONS.map(([dx, dy]) => ({ x: x + dx, y: y + dy }));

// Walk from a tree's edge to a lantern's edge without stepping onto facilities.
export function planMoonshadowWalk(tiles: readonly PlacedTile[], size: number): MoonshadowWalk | null {
  if (!tiles.some(tile => tile.facilityId === 'lantern')) return null;
  const occupied = new Map(tiles.map(tile => [key(tile), tile]));
  const isEmpty = (p: GridPoint) =>
    p.x >= 0 && p.y >= 0 && p.x < size && p.y < size && !occupied.has(key(p));
  const trees = tiles.filter(tile => tile.facilityId === 'ancient_tree')
    .sort((a, b) => a.y - b.y || a.x - b.x);
  // One roaming cat per bottle. Seed all trees so the closest viable pair wins.
  const queue: { tree: GridPoint; path: GridPoint[] }[] = [];
  const seen = new Set<string>();
  for (const tree of trees) {
    for (const next of neighbors(tree)) {
      if (!isEmpty(next) || seen.has(key(next))) continue;
      seen.add(key(next));
      queue.push({ tree: point(tree), path: [next] });
    }
  }

  for (let i = 0; i < queue.length; i += 1) {
    const { tree, path } = queue[i];
    const nearby = neighbors(path[path.length - 1]);
    const lantern = nearby.find(p => occupied.get(key(p))?.facilityId === 'lantern');
    if (lantern) {
      for (const [springStop, step] of path.entries()) {
        const spring = neighbors(step).find(p => occupied.get(key(p))?.facilityId === 'spring');
        if (spring) return { tree, lantern, path, springStop, spring };
      }
      return { tree, lantern, path, springStop: -1 };
    }
    for (const next of nearby) {
      if (!isEmpty(next) || seen.has(key(next))) continue;
      seen.add(key(next));
      queue.push({ tree, path: [...path, next] });
    }
  }
  return null;
}
