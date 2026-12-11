import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';

type Point = Pick<PlacedTile, 'x' | 'y'>;
export type SkyVisitor =
  | { kind: 'dusk_bird'; id: string; tree: Point; clearing: Point; lamp?: Point }
  | { kind: 'aurora_ray'; id: string; path: Point[] };

const key = ({ x, y }: Point) => `${x},${y}`;
const pt = ({ x, y }: Point): Point => ({ x, y });
const neighbors = ({ x, y }: Point) => [{ x, y: y - 1 }, { x: x + 1, y }, { x, y: y + 1 }, { x: x - 1, y }];

export function planSkyVisitor(tiles: readonly PlacedTile[], mode: AmbienceMode, size: number): SkyVisitor | null {
  if (mode !== 'dusk' && mode !== 'aurora_night') return null;
  const byCell = new Map(tiles.map(tile => [key(tile), tile]));
  const empty = (p: Point) => p.x >= 0 && p.y >= 0 && p.x < size && p.y < size && !byCell.has(key(p));
  const sorted = (id: PlacedTile['facilityId']) =>
    tiles.filter(tile => tile.facilityId === id).sort((a, b) => a.y - b.y || a.x - b.x);

  if (mode === 'dusk') {
    let fallback: SkyVisitor | null = null;
    for (const tree of sorted('ancient_tree')) {
      for (const clearing of neighbors(tree).filter(empty)) {
        const lamp = neighbors(clearing).find(p => byCell.get(key(p))?.facilityId === 'lantern');
        const scene = { kind: 'dusk_bird' as const, id: `bird:${key(tree)}:${key(clearing)}:${lamp ? key(lamp) : ''}`,
          tree: pt(tree), clearing, lamp };
        if (lamp) return scene;
        fallback ??= scene;
      }
    }
    return fallback;
  }

  const springs = sorted('spring');
  if (springs.length < 2) return null;
  let best: Point[] | null = null;
  for (const spring of springs) {
    const open = neighbors(spring).filter(empty);
    const queue = open.map(p => [pt(spring), p]);
    const seen = new Set(open.map(key));
    for (let i = 0; i < queue.length; i += 1) {
      const path = queue[i];
      if (best && path.length + 1 >= best.length) break;
      const nearby = neighbors(path[path.length - 1]);
      const end = nearby.find(p => key(p) !== key(spring) && byCell.get(key(p))?.facilityId === 'spring');
      if (end) {
        best = [...path, end];
        break;
      }
      for (const next of nearby) {
        if (!empty(next) || seen.has(key(next))) continue;
        seen.add(key(next));
        queue.push([...path, next]);
      }
    }
  }
  return best ? { kind: 'aurora_ray', id: `ray:${best.map(key).join(';')}`, path: best } : null;
}
