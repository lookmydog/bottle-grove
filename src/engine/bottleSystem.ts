import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';
import type { GameSaveData } from '@/storage/saveStorage';

export const SECOND_BOTTLE_PRICE = 10_000;
export type BottleId = 'original' | 'second';

export interface BottleLayout {
  ambience: AmbienceMode;
  tiles: PlacedTile[];
}

// Existing game systems read the active layout from save.tiles/save.ambience.
export interface BottlePair {
  active: BottleId;
  parked: BottleLayout;
}

export function activeBottleId(save: GameSaveData): BottleId {
  return save.bottlePair?.active ?? 'original';
}

export function buySecondBottle(save: GameSaveData): GameSaveData | null {
  if (save.bottlePair || save.resources.bioEssence < SECOND_BOTTLE_PRICE) return null;
  return {
    ...save,
    resources: { ...save.resources, bioEssence: save.resources.bioEssence - SECOND_BOTTLE_PRICE },
    tiles: [],
    ambience: 'day',
    bottlePair: {
      active: 'second',
      parked: { tiles: save.tiles, ambience: save.ambience }
    }
  };
}

export function switchBottle(save: GameSaveData, target: BottleId): GameSaveData | null {
  if (!save.bottlePair || save.bottlePair.active === target) return null;
  const { parked } = save.bottlePair;
  return {
    ...save,
    tiles: parked.tiles,
    ambience: parked.ambience,
    bottlePair: {
      active: target,
      parked: { tiles: save.tiles, ambience: save.ambience }
    }
  };
}
