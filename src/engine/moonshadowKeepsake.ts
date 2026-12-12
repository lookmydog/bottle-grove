import type { AmbienceMode } from '@/config/terrariumConfig';
import type { BottleId } from '@/engine/bottleSystem';
import type { GridPoint, MoonshadowWalk } from '@/engine/moonshadowWalk';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export type MoonshadowKeepsake = {
  kind: 'stone' | 'leaf';
  lodge: GridPoint;
};

export type MoonshadowKeepsakes = Partial<Record<BottleId, MoonshadowKeepsake>>;

const LODGE_ID = 'bp_hollow_oak_lodge';

function sameCell(a: GridPoint, b: GridPoint) {
  return a.x === b.x && a.y === b.y;
}

export function sameMoonshadowKeepsake(a?: MoonshadowKeepsake, b?: MoonshadowKeepsake): boolean {
  return a === b || Boolean(a && b && a.kind === b.kind && sameCell(a.lodge, b.lodge));
}

/** Plan from the actual walk; the caller records this only once the cat has arrived. */
export function planMoonshadowKeepsake(walk: MoonshadowWalk | null | undefined): MoonshadowKeepsake | undefined {
  if (!walk?.home) return;
  return {
    kind: walk.springStop >= 0 ? 'stone' : 'leaf',
    lodge: { x: walk.home.lodge.x, y: walk.home.lodge.y }
  };
}

/** Only daylight reveals the gift, at the lodge the cat really visited. */
export function visibleMoonshadowKeepsake(
  gift: MoonshadowKeepsake | undefined,
  tiles: readonly PlacedTile[],
  ambience: AmbienceMode
): MoonshadowKeepsake | undefined {
  if (!gift || ambience !== 'day') return;
  return tiles.some(tile => tile.facilityId === LODGE_ID && sameCell(tile, gift.lodge)) ? gift : undefined;
}

const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

export function normalizeMoonshadowKeepsakes(
  raw: unknown, size: number, hasSecondBottle = true
): MoonshadowKeepsakes | undefined {
  const input = object(raw);
  const result: MoonshadowKeepsakes = {};
  const isCoord = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < size;

  for (const bottle of (hasSecondBottle ? ['original', 'second'] : ['original']) as BottleId[]) {
    const { kind, lodge } = object(input[bottle]);
    const { x, y } = object(lodge);
    if ((kind === 'stone' || kind === 'leaf') && isCoord(x) && isCoord(y)) {
      result[bottle] = { kind, lodge: { x, y } };
    }
  }
  return result.original || result.second ? result : undefined;
}
