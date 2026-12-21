import type { TreeGrowth } from './treeGrowth.ts';
import {
  AmbienceMode,
  CardStarBonus,
  EnvironmentStats,
  FacilityCategory,
  FacilityLevelSpec,
  TERRARIUM_CONFIG
} from '@/config/terrariumConfig';

export interface PlacedTile {
  x: number;
  y: number;
  facilityId: keyof typeof TERRARIUM_CONFIG.facilities;
  level: 1 | 2 | 3;
  treeGrowth?: TreeGrowth;
}

export interface CardProgressState {
  unlocked: boolean;
  stars: 0 | 1 | 2 | 3;
  shards: number;
  clicksOrEvents: number;
  firstMetAt?: number;
}

export interface AggregatedModifiers {
  categoryBeBonus: Record<FacilityCategory, number>;
  globalBeRateBonus: number;
  harmonyCapBonus: number;
  harmonyBonusCap: number;
  visitorSpawnBonus: number;
  offlineEfficiencyBonus: number;
  offlineCapBonusHours: number;
  postcardChanceBonus: number;
  upgradeCostDiscount: number;
  dailyLoginBonusBe: number;
  unlockedAmbiences: Set<AmbienceMode>;
  completedAlbumIds: string[];
}

export interface OfflineRewardResult {
  elapsedMinutes: number;
  effectiveMinutes: number;
  maxOfflineHours: number;
  offlineEfficiency: number;
  bePerMinute: number;
  rewardBe: number;
  isTimeRewindDetected: boolean;
}

const EMPTY_CATEGORY_BONUS = (): Record<FacilityCategory, number> => ({
  water: 0,
  flora: 0,
  light: 0,
  sanctuary: 0
});

const CARD_MAP = new Map(TERRARIUM_CONFIG.cards.map((card) => [card.id, card]));

function getFacilityLevelSpec(
  facilityId: keyof typeof TERRARIUM_CONFIG.facilities,
  level: 1 | 2 | 3
): FacilityLevelSpec | undefined {
  return TERRARIUM_CONFIG.facilities[facilityId]?.levels[level] as FacilityLevelSpec | undefined;
}

export function aggregateCardAndAlbumModifiers(
  cardsState: Record<string, CardProgressState>
): AggregatedModifiers {
  const result: AggregatedModifiers = {
    categoryBeBonus: EMPTY_CATEGORY_BONUS(),
    globalBeRateBonus: 0,
    harmonyCapBonus: 0,
    harmonyBonusCap: TERRARIUM_CONFIG.defaultHarmonyBonusCap,
    visitorSpawnBonus: 0,
    offlineEfficiencyBonus: 0,
    offlineCapBonusHours: 0,
    postcardChanceBonus: 0,
    upgradeCostDiscount: 0,
    dailyLoginBonusBe: 0,
    unlockedAmbiences: new Set<AmbienceMode>(['day', 'dusk', 'night', 'rain_night']),
    completedAlbumIds: []
  };

  const unlockedSet = new Set<string>();

  for (const [cardId, state] of Object.entries(cardsState)) {
    if (!state.unlocked || state.stars < 1) continue;
    const def = CARD_MAP.get(cardId);
    if (!def) continue;

    unlockedSet.add(cardId);
    const starLevel = state.stars as 1 | 2 | 3;
    const bonus = def.starBonuses[starLevel];
    const mod = bonus.modifiers as CardStarBonus['modifiers'];

    if (mod.categoryBeBonus) {
      (Object.keys(mod.categoryBeBonus) as FacilityCategory[]).forEach((cat) => {
        result.categoryBeBonus[cat] += mod.categoryBeBonus?.[cat] ?? 0;
      });
    }
    if (mod.globalBeRateBonus) result.globalBeRateBonus += mod.globalBeRateBonus;
    if (mod.harmonyCapBonus) result.harmonyCapBonus += mod.harmonyCapBonus;
    if (typeof mod.harmonyBonusCapOverride === 'number') {
      result.harmonyBonusCap = Math.max(result.harmonyBonusCap, mod.harmonyBonusCapOverride);
    }
    if (mod.visitorSpawnBonus) result.visitorSpawnBonus += mod.visitorSpawnBonus;
    if (mod.offlineEfficiencyBonus) result.offlineEfficiencyBonus += mod.offlineEfficiencyBonus;
    if (mod.offlineCapBonusHours) result.offlineCapBonusHours += mod.offlineCapBonusHours;
    if (mod.postcardChanceBonus) result.postcardChanceBonus += mod.postcardChanceBonus;
    if (mod.upgradeCostDiscount) result.upgradeCostDiscount += mod.upgradeCostDiscount;
    if (mod.dailyLoginBonusBe) result.dailyLoginBonusBe += mod.dailyLoginBonusBe;
    if (mod.unlocksAmbience) result.unlockedAmbiences.add(mod.unlocksAmbience);
  }

  for (const album of TERRARIUM_CONFIG.albums) {
    const isCompleted = album.cardIds.every((id) => unlockedSet.has(id));
    if (isCompleted) {
      result.completedAlbumIds.push(album.id);
      if (album.completionReward.globalBeRateBonus) {
        result.globalBeRateBonus += album.completionReward.globalBeRateBonus;
      }
    }
  }

  result.upgradeCostDiscount = Math.min(0.5, result.upgradeCostDiscount);
  return result;
}

export function calculateEnvironmentStats(
  tiles: PlacedTile[],
  modifiers: AggregatedModifiers
): EnvironmentStats {
  const total: EnvironmentStats = {
    verdure: 0,
    moisture: 0,
    aether: 0,
    harmony: 0
  };

  for (const tile of tiles) {
    const spec = getFacilityLevelSpec(tile.facilityId, tile.level);
    if (!spec) continue;

    const stats = spec.stats as Partial<EnvironmentStats>;
    total.verdure += stats.verdure ?? 0;
    total.moisture += stats.moisture ?? 0;
    total.aether += stats.aether ?? 0;
    total.harmony += stats.harmony ?? 0;
  }

  for (const albumId of modifiers.completedAlbumIds) {
    const album = TERRARIUM_CONFIG.albums.find((a) => a.id === albumId);
    const rewardStats = album?.completionReward.stats as Partial<EnvironmentStats> | undefined;
    if (!rewardStats) continue;

    total.verdure += rewardStats.verdure ?? 0;
    total.moisture += rewardStats.moisture ?? 0;
    total.aether += rewardStats.aether ?? 0;
    total.harmony += rewardStats.harmony ?? 0;
  }

  const maxHarmony = 100 + modifiers.harmonyCapBonus;
  total.harmony = Math.min(maxHarmony, total.harmony);

  return total;
}

/**
 * Apply diminishing marginal returns to production, never to the saved balance.
 * The first band stays at full value, and every extra point still adds income.
 * Apply once after the existing habitat and collection bonuses so neither
 * online nor offline gains can compound separately beyond these bands.
 */
export function applyBeProductionCurve(rawBePerMinute: number): number {
  const starterBand = Math.min(rawBePerMinute, 150);
  const growingBand = Math.min(Math.max(0, rawBePerMinute - 150), 450);
  const matureBand = Math.max(0, rawBePerMinute - 600);
  return starterBand + growingBand * 0.45 + matureBand * 0.08;
}

export function calculateBePerMinute(
  tiles: PlacedTile[],
  envStats: EnvironmentStats,
  modifiers: AggregatedModifiers,
  extraFlatBePerMin = 0
): number {
  const tileMap = new Map<string, PlacedTile>();
  for (const tile of tiles) {
    tileMap.set(`${tile.x},${tile.y}`, tile);
  }

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ];

  let totalTileBePerMin = 0;

  for (const tile of tiles) {
    const facilityDef = TERRARIUM_CONFIG.facilities[tile.facilityId];
    const spec = getFacilityLevelSpec(tile.facilityId, tile.level);
    if (!facilityDef || !spec) continue;

    let adjacentMultiplier = 1;
    for (const [dx, dy] of dirs) {
      const neighbor = tileMap.get(`${tile.x + dx},${tile.y + dy}`);
      if (!neighbor) continue;
      const neighborSpec = getFacilityLevelSpec(neighbor.facilityId, neighbor.level);
      const bonus = neighborSpec?.adjacentCategoryBonus?.[facilityDef.category];
      if (bonus) {
        adjacentMultiplier += bonus;
      }
    }

    const cardCategoryMultiplier = 1 + (modifiers.categoryBeBonus[facilityDef.category] ?? 0);
    totalTileBePerMin += spec.baseBePerMin * adjacentMultiplier * cardCategoryMultiplier;
  }

  for (const albumId of modifiers.completedAlbumIds) {
    const album = TERRARIUM_CONFIG.albums.find((a) => a.id === albumId);
    if (album?.completionReward.baseBePerMin) {
      totalTileBePerMin += album.completionReward.baseBePerMin;
    }
  }

  totalTileBePerMin += Math.max(0, extraFlatBePerMin);

  const harmonyBonus = Math.min(
    modifiers.harmonyBonusCap,
    envStats.harmony / TERRARIUM_CONFIG.harmonyDivisor
  );

  const finalRate = totalTileBePerMin * (1 + harmonyBonus) * (1 + modifiers.globalBeRateBonus);
  return Number(applyBeProductionCurve(finalRate).toFixed(2));
}

export function calculateOfflineReward(params: {
  lastActiveAt: number;
  now?: number;
  tiles: PlacedTile[];
  cardsState: Record<string, CardProgressState>;
  extraFlatBePerMin?: number;
}): OfflineRewardResult {
  const now = params.now ?? Date.now();
  const modifiers = aggregateCardAndAlbumModifiers(params.cardsState);
  const envStats = calculateEnvironmentStats(params.tiles, modifiers);
  const bePerMinute = calculateBePerMinute(
    params.tiles,
    envStats,
    modifiers,
    params.extraFlatBePerMin ?? 0
  );

  let maxOfflineHours = TERRARIUM_CONFIG.defaultOfflineCapHours;
  let offlineEfficiency = TERRARIUM_CONFIG.defaultOfflineEfficiency;

  for (const tile of params.tiles) {
    const spec = getFacilityLevelSpec(tile.facilityId, tile.level);
    if (!spec) continue;
    if (spec.offlineCapBonusHours) {
      maxOfflineHours = Math.max(maxOfflineHours, spec.offlineCapBonusHours);
    }
    if (typeof spec.offlineEfficiencyOverride === 'number') {
      offlineEfficiency = Math.max(offlineEfficiency, spec.offlineEfficiencyOverride);
    }
  }

  maxOfflineHours += modifiers.offlineCapBonusHours;
  offlineEfficiency = Math.min(0.98, offlineEfficiency + modifiers.offlineEfficiencyBonus);

  if (now < params.lastActiveAt) {
    return {
      elapsedMinutes: 0,
      effectiveMinutes: 0,
      maxOfflineHours,
      offlineEfficiency,
      bePerMinute,
      rewardBe: 0,
      isTimeRewindDetected: true
    };
  }

  const elapsedMinutes = Math.max(0, (now - params.lastActiveAt) / 60000);
  const effectiveMinutes = Math.min(elapsedMinutes, maxOfflineHours * 60);
  const rewardBe = Math.floor(bePerMinute * effectiveMinutes * offlineEfficiency);

  return {
    elapsedMinutes: Number(elapsedMinutes.toFixed(1)),
    effectiveMinutes: Number(effectiveMinutes.toFixed(1)),
    maxOfflineHours,
    offlineEfficiency: Number(offlineEfficiency.toFixed(2)),
    bePerMinute,
    rewardBe,
    isTimeRewindDetected: false
  };
}
