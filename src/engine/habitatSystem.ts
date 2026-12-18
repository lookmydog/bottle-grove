import { frogRoutine, type FrogHabit } from './bottleDraft.ts';
import { moonshadowResonance, type MoonshadowResonance, type ResonanceCard } from './cardResonance.ts';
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
  resonance?: MoonshadowResonance;
  frog?: { habit: FrogHabit; perch: GridPoint };
}

// Clockwise priority makes a scene stable when multiple matching neighbors exist.
const NEIGHBORS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const coordinateKey = ({ x, y }: GridPoint) => `${x},${y}`;

export function detectHabitats(tiles: readonly PlacedTile[], ambience: AmbienceMode, gridSize: number, slots: readonly ResonanceCard[] = []): HabitatScene[] {
  if (ambience !== 'rain_night') return [];

  const byCoord = new Map(tiles.map((tile) => [coordinateKey(tile), tile]));
  const walk = planMoonshadowWalk(tiles, gridSize);
  const scenes: HabitatScene[] = [];
  const trees = tiles.filter(tile => tile.facilityId === 'ancient_tree');
  const adjacent = (tree: GridPoint, facilityId: 'spring' | 'lantern'): GridPoint | undefined => {
    const match = NEIGHBORS
      .map(([dx, dy]) => byCoord.get(coordinateKey({ x: tree.x + dx, y: tree.y + dy })))
      .find(tile => tile?.facilityId === facilityId);
    return match && { x: match.x, y: match.y };
  };

  for (const {x,y} of trees) {
    const tree = {x,y};
    const feature = adjacent(tree, 'spring');
    if (!feature) continue;
    const routine = frogRoutine(tiles, feature);
    const frog = routine.habit === 'spring' ? undefined : routine;
    scenes.push({
      id: `frog:${coordinateKey(tree)}:${coordinateKey(feature)}${frog ? ':' + frog.habit + ':' + coordinateKey(frog.perch) : ''}`,
      kind: 'frog', tree, feature, ...(frog ? { frog } : {})
    });
  }

  // The Moonshadow spirit is a single character. Prefer the existing walk,
  // including its spring/home stops; on a full board pick just one nearby lamp.
  if (walk) {
    const resonance = moonshadowResonance(slots, walk);
    const routeId = walk.path.map(coordinateKey).join(';');
    const homeId = walk.home
      ? `:home:${coordinateKey(walk.home.lodge)}:${walk.home.path.map(coordinateKey).join(';')}`
      : '';
    scenes.push({
      id: `moonshadow_walk:${coordinateKey(walk.tree)}:${coordinateKey(walk.lantern)}:${routeId}:${walk.springStop}:${walk.spring ? coordinateKey(walk.spring) : ''}${homeId}${resonance ? ':' + resonance : ''}`,
      kind: 'moonshadow_cat', tree: walk.tree, feature: walk.lantern, walk,
      ...(resonance ? { resonance } : {})
    });
  } else {
    const center = (gridSize - 1) / 2;
    const distance = ({x,y}: GridPoint) => Math.abs(x - center) + Math.abs(y - center);
    for (const {x,y} of trees.sort((a,b) => distance(a) - distance(b) || a.y - b.y || a.x - b.x)) {
      const tree = {x,y};
      const feature = adjacent(tree, 'lantern');
      if (!feature) continue;
      const resonance = moonshadowResonance(slots);
      scenes.push({
        id: `moonshadow_cat:${coordinateKey(tree)}:${coordinateKey(feature)}${resonance ? ':' + resonance : ''}`,
        kind: 'moonshadow_cat', tree, feature, ...(resonance ? { resonance } : {})
      });
      break;
    }
  }
  return scenes;
}
