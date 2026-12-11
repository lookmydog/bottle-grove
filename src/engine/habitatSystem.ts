import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';

import { planMoonshadowWalk, type GridPoint, type MoonshadowWalk } from './moonshadowWalk.ts';
export type HabitatKind = 'frog' | 'moonshadow_cat';

export interface HabitatScene {
  id: string;
  kind: HabitatKind;
  tree: GridPoint;
  feature: GridPoint;
  walk?: MoonshadowWalk;
}

// Clockwise priority makes a scene stable when multiple matching neighbors exist.
const NEIGHBORS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const coordinateKey = ({ x, y }: GridPoint) => `${x},${y}`;

export function detectHabitats(tiles: readonly PlacedTile[], ambience: AmbienceMode, gridSize: number): HabitatScene[] {
  if (ambience !== 'rain_night') return [];

  const byCoord = new Map(tiles.map((tile) => [coordinateKey(tile), tile]));
  const walk = planMoonshadowWalk(tiles, gridSize);
  const scenes: HabitatScene[] = [];
  for (const tile of tiles) {
    if (tile.facilityId !== 'ancient_tree') continue;
    const tree = { x: tile.x, y: tile.y };
    const neighbors = NEIGHBORS.map(([dx, dy]) => byCoord.get(coordinateKey({
      x: tree.x + dx,
      y: tree.y + dy
    })));
    const addScene = (kind: HabitatKind, facilityId: 'spring' | 'lantern') => {
      const match = neighbors.find((neighbor) => neighbor?.facilityId === facilityId);
      if (!match) return;
      const feature = { x: match.x, y: match.y };
      scenes.push({
        id: `${kind}:${coordinateKey(tree)}:${coordinateKey(feature)}`,
        kind,
        tree,
        feature
      });
    };
    addScene('frog', 'spring');
    if (walk && coordinateKey(walk.tree) === coordinateKey(tree)) {
      const routeId = walk.path.map(coordinateKey).join(';');
      const homeId = walk.home
        ? `:home:${coordinateKey(walk.home.lodge)}:${walk.home.path.map(coordinateKey).join(';')}`
        : '';
      scenes.push({
        id: `moonshadow_walk:${coordinateKey(tree)}:${coordinateKey(walk.lantern)}:${routeId}:${walk.springStop}:${walk.spring ? coordinateKey(walk.spring) : ''}${homeId}`,
        kind: 'moonshadow_cat',
        tree,
        feature: walk.lantern,
        walk
      });
    } else {
      addScene('moonshadow_cat', 'lantern');
    }
  }
  return scenes;
}
