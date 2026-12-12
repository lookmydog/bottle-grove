import {
  FacilityCategory,
  FacilityDefinition,
  FacilityLevelSpec,
  TERRARIUM_CONFIG
} from '@/config/terrariumConfig';
import {
  aggregateCardAndAlbumModifiers,
  PlacedTile
} from '@/engine/terrariumCalculator';
import { GameSaveData } from '@/storage/saveStorage';

export type FacilityId = keyof typeof TERRARIUM_CONFIG.facilities;

export interface BuildOrUpgradeResult {
  ok: boolean;
  reason?: string;
  costBe: number;
  updatedSave: GameSaveData;
}

export function getDiscountedCost(baseCost: number, discount: number): number {
  const clamped = Math.max(0, Math.min(0.5, discount));
  return Math.max(1, Math.floor(baseCost * (1 - clamped)));
}

export function getFacilityDef(facilityId: FacilityId): FacilityDefinition {
  return TERRARIUM_CONFIG.facilities[facilityId] as FacilityDefinition;
}

export function getFacilitySpec(
  facilityId: FacilityId,
  level: 1 | 2 | 3
): FacilityLevelSpec {
  return getFacilityDef(facilityId).levels[level];
}

export function isBlueprintFacility(facilityId: FacilityId): boolean {
  return Boolean(getFacilityDef(facilityId).unlockRequiredBlueprintId);
}

export function getAvailableBuildFacilities(save: GameSaveData): FacilityDefinition[] {
  const unlockedBlueprints = new Set(save.unlockedBlueprintIds);
  return (Object.keys(TERRARIUM_CONFIG.facilities) as FacilityId[])
    .map((id) => getFacilityDef(id))
    .filter(
      (def) =>
        !def.unlockRequiredBlueprintId ||
        unlockedBlueprints.has(def.unlockRequiredBlueprintId)
    );
}

export function getFacilityCategoryLabel(category: FacilityCategory): string {
  const map: Record<FacilityCategory, string> = {
    water: '水氣',
    flora: '綠意',
    light: '靈氣',
    sanctuary: '和諧'
  };
  return map[category];
}

export function buildFacilityOnTile(
  save: GameSaveData,
  coord: { x: number; y: number },
  facilityId: FacilityId
): BuildOrUpgradeResult {
  const occupied = save.tiles.some((t) => t.x === coord.x && t.y === coord.y);
  if (occupied) {
    return { ok: false, reason: '此格子已有設施', costBe: 0, updatedSave: save };
  }

  const def = getFacilityDef(facilityId);
  if (
    def.unlockRequiredBlueprintId &&
    !save.unlockedBlueprintIds.includes(def.unlockRequiredBlueprintId)
  ) {
    return { ok: false, reason: '尚未解鎖此卡冊藍圖', costBe: 0, updatedSave: save };
  }

  const modifiers = aggregateCardAndAlbumModifiers(save.cards);
  const spec = getFacilitySpec(facilityId, 1);
  const costBe = getDiscountedCost(spec.upgradeCostBe, modifiers.upgradeCostDiscount);

  if (save.resources.bioEssence < costBe) {
    return {
      ok: false,
      reason: `生態精華不足（需要 ${costBe} BE）`,
      costBe,
      updatedSave: save
    };
  }

  const updatedSave: GameSaveData = {
    ...save,
    resources: {
      ...save.resources,
      bioEssence: save.resources.bioEssence - costBe
    },
    tiles: [...save.tiles, { x: coord.x, y: coord.y, facilityId, level: 1 }]
  };

  return { ok: true, costBe, updatedSave };
}

export function upgradeFacilityOnTile(
  save: GameSaveData,
  coord: { x: number; y: number }
): BuildOrUpgradeResult {
  const index = save.tiles.findIndex((t) => t.x === coord.x && t.y === coord.y);
  if (index === -1) {
    return { ok: false, reason: '找不到目標設施', costBe: 0, updatedSave: save };
  }

  const currentTile = save.tiles[index];
  if (isBlueprintFacility(currentTile.facilityId)) {
    return { ok: false, reason: '特殊藍圖建築無需再升級', costBe: 0, updatedSave: save };
  }

  if (currentTile.level >= 3) {
    return { ok: false, reason: '此設施已達最高 Lv.3', costBe: 0, updatedSave: save };
  }

  const nextLevel = (currentTile.level + 1) as 2 | 3;
  const modifiers = aggregateCardAndAlbumModifiers(save.cards);
  const nextSpec = getFacilitySpec(currentTile.facilityId, nextLevel);
  const costBe = getDiscountedCost(nextSpec.upgradeCostBe, modifiers.upgradeCostDiscount);

  if (save.resources.bioEssence < costBe) {
    return {
      ok: false,
      reason: `生態精華不足（升級需 ${costBe} BE）`,
      costBe,
      updatedSave: save
    };
  }

  const nextTiles: PlacedTile[] = [...save.tiles];
  nextTiles[index] = { ...currentTile, level: nextLevel };

  const updatedSave: GameSaveData = {
    ...save,
    resources: {
      ...save.resources,
      bioEssence: save.resources.bioEssence - costBe
    },
    tiles: nextTiles
  };

  return { ok: true, costBe, updatedSave };
}

export function isFullFacilityLayout(tiles: readonly PlacedTile[], size: number): boolean {
  return tiles.length === size * size && tiles.every(({ x, y }) =>
    Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < size && y < size
  ) && new Set(tiles.map(({ x, y }) => x + y * size)).size === tiles.length;
}

export function moveFacilityOnTile(
  save: GameSaveData,
  fromCoord: { x: number; y: number },
  toCoord: { x: number; y: number }
): { ok: boolean; reason?: string; updatedSave: GameSaveData } {
  if (fromCoord.x === toCoord.x && fromCoord.y === toCoord.y) {
    return { ok: false, reason: '目標位置與目前相同', updatedSave: save };
  }

  const targetIndex = save.tiles.findIndex((t) => t.x === toCoord.x && t.y === toCoord.y);
  if (targetIndex !== -1 && !isFullFacilityLayout(save.tiles, TERRARIUM_CONFIG.gridSize)) {
    return { ok: false, reason: '目標格子已有設施', updatedSave: save };
  }

  const index = save.tiles.findIndex((t) => t.x === fromCoord.x && t.y === fromCoord.y);
  if (index === -1) {
    return { ok: false, reason: '找不到要移動的設施', updatedSave: save };
  }

  const nextTiles = [...save.tiles];
  nextTiles[index] = { ...nextTiles[index], x: toCoord.x, y: toCoord.y };
  if (targetIndex !== -1) {
    nextTiles[targetIndex] = { ...nextTiles[targetIndex], x: fromCoord.x, y: fromCoord.y };
  }

  return {
    ok: true,
    updatedSave: {
      ...save,
      tiles: nextTiles
    }
  };
}

export function removeFacilityOnTile(
  save: GameSaveData,
  coord: { x: number; y: number }
): { ok: boolean; reason?: string; refundBe: number; updatedSave: GameSaveData } {
  if (save.tiles.length <= 1 && save.bottlePair?.active !== 'second') {
    return { ok: false, reason: '箱庭內至少需保留 1 個生態設施', refundBe: 0, updatedSave: save };
  }

  const target = save.tiles.find((t) => t.x === coord.x && t.y === coord.y);
  if (!target) {
    return { ok: false, reason: '找不到目標設施', refundBe: 0, updatedSave: save };
  }

  const spec = getFacilitySpec(target.facilityId, target.level);
  const refundBe = Math.floor(spec.upgradeCostBe * 0.5);

  const updatedSave: GameSaveData = {
    ...save,
    resources: {
      ...save.resources,
      bioEssence: save.resources.bioEssence + refundBe
    },
    tiles: save.tiles.filter((t) => !(t.x === coord.x && t.y === coord.y))
  };

  return { ok: true, refundBe, updatedSave };
}
