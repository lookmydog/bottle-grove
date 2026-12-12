import type { GameSaveData } from '@/storage/saveStorage';
import { activeBottleId } from './bottleSystem.ts';
import { detectHabitats } from './habitatSystem.ts';
import { planMoonshadowWalk } from './moonshadowWalk.ts';

export function firstDiscovery(save: GameSaveData, size: number): 'layout' | 'rain' | 'journal' | null {
  if (activeBottleId(save) !== 'original' || save.firstDiscoveryDismissed || save.bottlePair) return null;
  if (Object.keys(save.observations ?? {}).some(kind => kind !== 'frog')) return null;
  if (Object.values(save.cards).filter(card => card.unlocked).length >= 3) return null;
  if (save.observations?.frog) return 'journal';
  return detectHabitats(save.tiles, 'rain_night', size).some(scene => scene.kind === 'frog') ? 'rain' : 'layout';
}

export const LODGE_BLUEPRINT = 'bp_hollow_oak_lodge';
export type HomecomingStage = 'bottle' | 'blueprint' | 'switch' | 'build' | 'path' | 'rain' | 'ready';

export function homecomingStage(save: GameSaveData, size: number): HomecomingStage {
  if (!save.bottlePair) return 'bottle';
  if (!save.unlockedBlueprintIds.includes(LODGE_BLUEPRINT)) return 'blueprint';
  if (activeBottleId(save) !== 'second') return 'switch';
  if (!['ancient_tree', 'lantern', LODGE_BLUEPRINT].every(id => save.tiles.some(tile => tile.facilityId === id))) return 'build';
  if (!planMoonshadowWalk(save.tiles, size)?.home) return 'path';
  return save.ambience === 'rain_night' ? 'ready' : 'rain';
}
