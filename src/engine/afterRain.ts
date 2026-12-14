import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export interface ReflectionPuddle {
  x: number;
  y: number;
  lanternLit: boolean;
  deer: boolean;
  twinSpring?: true;
  memoryGlow?: true;
}

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const MAX_PUDDLES = 4;
const key = (x: number, y: number) => `${x},${y}`;

export function eligiblePuddles(tiles: readonly PlacedTile[], gridSize: number): ReflectionPuddle[] {
  const byPosition = new Map(tiles.map((t) => [key(t.x, t.y), t.facilityId]));
  const result: ReflectionPuddle[] = [];

  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      if (byPosition.has(key(x, y))) continue;
      const neighbors = SIDES.map(([dx, dy]) => byPosition.get(key(x + dx, y + dy)));
      if (neighbors.includes('spring') && neighbors.includes('ancient_tree')) {
        result.push({ x, y, lanternLit: neighbors.includes('lantern'), deer: false,
          ...(neighbors.filter(id => id === 'spring').length >= 2 ? { twinSpring: true as const } : {}) });
      }
    }
  }
  return result;
}

export function planAfterRain(
  previous: AmbienceMode,
  next: AmbienceMode,
  tiles: readonly PlacedTile[],
  gridSize: number, deerMemoryEquipped = false
): ReflectionPuddle[] {
  if (previous !== 'rain_night' || next !== 'day') return [];
  const puddles = eligiblePuddles(tiles, gridSize);
  // Put the lantern-lit scene first so even a dense layout can reveal the easter egg.
  const enhanced = deerMemoryEquipped ? puddles.find(p => p.lanternLit && p.twinSpring) : undefined;
  const special = enhanced ?? puddles.find(({ lanternLit }) => lanternLit);
  if (!special) return puddles.slice(0, MAX_PUDDLES);
  return [{ ...special, deer: true, ...(enhanced ? { memoryGlow: true as const } : {}) }, ...puddles.filter((p) => p !== special)].slice(0, MAX_PUDDLES);
}
