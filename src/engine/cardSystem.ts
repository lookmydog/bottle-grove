import { isMythicalVisitor } from '@/engine/mythicalVisitors';
import {
  AmbienceMode,
  CardAlbumDefinition,
  EnvironmentStats,
  MemoryCardDefinition,
  TERRARIUM_CONFIG
} from '@/config/terrariumConfig';
import {
  aggregateCardAndAlbumModifiers,
  calculateEnvironmentStats,
  CardProgressState,
  PlacedTile
} from '@/engine/terrariumCalculator';
import { GameSaveData } from '@/storage/saveStorage';

export interface CardEvaluationContext {
  tiles: PlacedTile[];
  ambience: AmbienceMode;
  envStats: EnvironmentStats;
  unlockedCardCount: number;
}

export interface CardProgressReport {
  card: MemoryCardDefinition;
  state: CardProgressState;
  conditionsMet: boolean;
  unmetReasons: string[];
  canUnlockNow: boolean;
  canUpgradeStarNow: boolean;
  nextStarRequiredShards: number | null;
}

export interface CardEventOutcome {
  updatedSave: GameSaveData;
  newlyUnlockedCards: MemoryCardDefinition[];
  convertedShardsCards: Array<{ card: MemoryCardDefinition; shardsGained: number }>;
  newlyCompletedAlbums: Array<{
    album: CardAlbumDefinition;
    grantedRewardId: string;
    rewardType: 'blueprint' | 'skin';
  }>;
}

const CARD_MAP = new Map(TERRARIUM_CONFIG.cards.map((c) => [c.id, c]));

const AMBIENCE_NAME_MAP: Record<AmbienceMode, string> = {
  day: '晨光日間',
  dusk: '暮色黃昏',
  misty_dawn: '霧靄晨曦',
  night: '星夜靜謐',
  rain_night: '雨夜微光',
  aurora_night: '極光夜空'
};

export function countUnlockedCards(cardsState: Record<string, CardProgressState>): number {
  return TERRARIUM_CONFIG.albums.flatMap(album => album.cardIds)
    .filter(id => cardsState[id]?.unlocked).length;
}

export function buildEvaluationContext(save: GameSaveData): CardEvaluationContext {
  const modifiers = aggregateCardAndAlbumModifiers(save.cards);
  const envStats = calculateEnvironmentStats(save.tiles, modifiers);
  const unlockedCardCount = countUnlockedCards(save.cards);

  return {
    tiles: save.tiles,
    ambience: save.ambience,
    envStats,
    unlockedCardCount
  };
}

export function findCardHabitatAnchors(card: MemoryCardDefinition, tiles: PlacedTile[]): PlacedTile[] {
  const pair = card.trigger.adjacentFacilities;
  if (!pair) return [];
  const neighbors = new Set(tiles.filter(tile => tile.facilityId === pair.neighbor).map(tile => `${tile.x},${tile.y}`));
  return tiles.filter(tile => tile.facilityId === pair.anchor &&
    [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => neighbors.has(`${tile.x + dx},${tile.y + dy}`)));
}

export function checkCardConditions(
  card: MemoryCardDefinition,
  ctx: CardEvaluationContext
): { met: boolean; unmetReasons: string[] } {
  const unmetReasons: string[] = [];
  const { trigger } = card;

  if (trigger.minStats) {
    if (typeof trigger.minStats.verdure === 'number' && ctx.envStats.verdure < trigger.minStats.verdure) {
      unmetReasons.push(`綠意需達 ${trigger.minStats.verdure}（目前 ${ctx.envStats.verdure}）`);
    }
    if (typeof trigger.minStats.moisture === 'number' && ctx.envStats.moisture < trigger.minStats.moisture) {
      unmetReasons.push(`水氣需達 ${trigger.minStats.moisture}（目前 ${ctx.envStats.moisture}）`);
    }
    if (typeof trigger.minStats.aether === 'number' && ctx.envStats.aether < trigger.minStats.aether) {
      unmetReasons.push(`靈氣需達 ${trigger.minStats.aether}（目前 ${ctx.envStats.aether}）`);
    }
    if (typeof trigger.minStats.harmony === 'number' && ctx.envStats.harmony < trigger.minStats.harmony) {
      unmetReasons.push(`和諧度需達 ${trigger.minStats.harmony}（目前 ${ctx.envStats.harmony}）`);
    }
  }

  if (trigger.requiredAmbience && trigger.requiredAmbience.length > 0) {
    if (!trigger.requiredAmbience.includes(ctx.ambience)) {
      const names = trigger.requiredAmbience.map((m) => AMBIENCE_NAME_MAP[m] ?? m);
      unmetReasons.push(`需處於指定氛圍：${names.join(' / ')}`);
    }
  }

  if (trigger.requiredFacilityIds && trigger.requiredFacilityIds.length > 0) {
    const placedIds = new Set(ctx.tiles.map((t) => t.facilityId));
    for (const reqId of trigger.requiredFacilityIds) {
      if (!placedIds.has(reqId as keyof typeof TERRARIUM_CONFIG.facilities)) {
        const name =
          TERRARIUM_CONFIG.facilities[reqId as keyof typeof TERRARIUM_CONFIG.facilities]?.levels[1]
            ?.name ?? reqId;
        unmetReasons.push(`場上需放置「${name}」`);
      }
    }
  }

  if (trigger.adjacentFacilities && findCardHabitatAnchors(card, ctx.tiles).length === 0) {
    const { anchor, neighbor } = trigger.adjacentFacilities;
    const facilities = TERRARIUM_CONFIG.facilities;
    const title = (id: string) => facilities[id as keyof typeof facilities]?.levels[1].name ?? id;
    unmetReasons.push(`讓「${title(anchor)}」與「${title(neighbor)}」上下或左右相鄰`);
  }

  if (typeof trigger.minUnlockedCards === 'number') {
    if (ctx.unlockedCardCount < trigger.minUnlockedCards) {
      unmetReasons.push(
        `需解鎖至少 ${trigger.minUnlockedCards} 張卡片（目前 ${ctx.unlockedCardCount} 張）`
      );
    }
  }

  return {
    met: unmetReasons.length === 0,
    unmetReasons
  };
}

export function getCardProgressReport(
  cardId: string,
  save: GameSaveData
): CardProgressReport | null {
  const card = CARD_MAP.get(cardId);
  if (!card) return null;

  const state: CardProgressState = save.cards[cardId] ?? {
    unlocked: false,
    stars: 0,
    shards: 0,
    clicksOrEvents: 0
  };

  if (isMythicalVisitor(cardId)) {
    return { card, state, conditionsMet: state.unlocked, unmetReasons: [],
      canUnlockNow: false, canUpgradeStarNow: false, nextStarRequiredShards: null };
  }
  const ctx = buildEvaluationContext(save);
  const { met, unmetReasons } = checkCardConditions(card, ctx);
  const canUnlockNow = !state.unlocked && met && state.clicksOrEvents >= card.trigger.requiredClicksOrEvents;

  const nextStar = state.stars === 0 ? null : ((state.stars + 1) as 2 | 3);
  const nextStarRequiredShards =
    state.unlocked && state.stars < 3 && nextStar ? card.starBonuses[nextStar].requiredShards : null;
  const canUpgradeStarNow =
    state.unlocked &&
    state.stars < 3 &&
    nextStarRequiredShards !== null &&
    state.shards >= nextStarRequiredShards;

  return {
    card,
    state,
    conditionsMet: met,
    unmetReasons,
    canUnlockNow,
    canUpgradeStarNow,
    nextStarRequiredShards
  };
}

export function syncCompletedAlbums(save: GameSaveData): {
  updatedSave: GameSaveData;
  newlyCompletedAlbums: Array<{
    album: CardAlbumDefinition;
    grantedRewardId: string;
    rewardType: 'blueprint' | 'skin';
  }>;
} {
  const unlockedSet = new Set(
    Object.entries(save.cards)
      .filter(([, state]) => state.unlocked)
      .map(([id]) => id)
  );

  const blueprintSet = new Set(save.unlockedBlueprintIds);
  const skinSet = new Set(save.unlockedSkinIds);
  const newlyCompletedAlbums: Array<{
    album: CardAlbumDefinition;
    grantedRewardId: string;
    rewardType: 'blueprint' | 'skin';
  }> = [];

  for (const album of TERRARIUM_CONFIG.albums) {
    const allUnlocked = album.cardIds.every((id) => unlockedSet.has(id));
    if (!allUnlocked) continue;

    const { type, rewardId } = album.completionReward;
    if (type === 'blueprint' && !blueprintSet.has(rewardId)) {
      blueprintSet.add(rewardId);
      newlyCompletedAlbums.push({ album, grantedRewardId: rewardId, rewardType: type });
    } else if (type === 'skin' && !skinSet.has(rewardId)) {
      skinSet.add(rewardId);
      newlyCompletedAlbums.push({ album, grantedRewardId: rewardId, rewardType: type });
    }
  }

  return {
    updatedSave: {
      ...save,
      unlockedBlueprintIds: Array.from(blueprintSet),
      unlockedSkinIds: Array.from(skinSet)
    },
    newlyCompletedAlbums
  };
}

export function recordCardInteraction(
  save: GameSaveData,
  cardId: string,
  delta = 1,
  now = Date.now()
): CardEventOutcome {
  const card = CARD_MAP.get(cardId);
  if (!card || isMythicalVisitor(cardId)) {
    return {
      updatedSave: save,
      newlyUnlockedCards: [],
      convertedShardsCards: [],
      newlyCompletedAlbums: []
    };
  }

  const ctx = buildEvaluationContext(save);
  const { met } = checkCardConditions(card, ctx);

  const currentState: CardProgressState = save.cards[cardId] ?? {
    unlocked: false,
    stars: 0,
    shards: 0,
    clicksOrEvents: 0
  };

  if (!met) {
    return {
      updatedSave: save,
      newlyUnlockedCards: [],
      convertedShardsCards: [],
      newlyCompletedAlbums: []
    };
  }

  const nextClicks = currentState.clicksOrEvents + Math.max(1, delta);
  const threshold = card.trigger.requiredClicksOrEvents;

  const newlyUnlockedCards: MemoryCardDefinition[] = [];
  const convertedShardsCards: Array<{ card: MemoryCardDefinition; shardsGained: number }> = [];

  let nextState: CardProgressState = {
    ...currentState,
    clicksOrEvents: nextClicks
  };

  if (!currentState.unlocked) {
    if (nextClicks >= threshold) {
      nextState = {
        unlocked: true,
        stars: 1,
        shards: currentState.shards,
        clicksOrEvents: 0,
        firstMetAt: currentState.firstMetAt ?? now
      };
      newlyUnlockedCards.push(card);
    }
  } else if (currentState.stars < 3 && nextClicks >= threshold) {
    const gained = Math.floor(nextClicks / threshold);
    const remainder = nextClicks % threshold;
    nextState = {
      ...currentState,
      shards: currentState.shards + gained,
      clicksOrEvents: remainder
    };
    convertedShardsCards.push({ card, shardsGained: gained });
  }

  const baseUpdated: GameSaveData = {
    ...save,
    cards: {
      ...save.cards,
      [cardId]: nextState
    }
  };

  const { updatedSave, newlyCompletedAlbums } = syncCompletedAlbums(baseUpdated);

  return {
    updatedSave,
    newlyUnlockedCards,
    convertedShardsCards,
    newlyCompletedAlbums
  };
}

export function upgradeCardStar(
  save: GameSaveData,
  cardId: string
): { ok: boolean; reason?: string; updatedSave: GameSaveData; newStars?: 2 | 3 } {
  const card = CARD_MAP.get(cardId);
  if (!card) {
    return { ok: false, reason: '找不到對應的記憶卡設定', updatedSave: save };
  }

  if (isMythicalVisitor(cardId)) {
    return { ok: false, reason: '觀察牠的專屬行為即可升星，不需碎片。', updatedSave: save };
  }
  const state = save.cards[cardId];
  if (!state || !state.unlocked || state.stars < 1) {
    return { ok: false, reason: '尚未解鎖此卡片', updatedSave: save };
  }

  if (state.stars >= 3) {
    return { ok: false, reason: '此卡片已達最高 3 星', updatedSave: save };
  }

  const targetStar = (state.stars + 1) as 2 | 3;
  const costShards = card.starBonuses[targetStar].requiredShards;

  if (state.shards < costShards) {
    return {
      ok: false,
      reason: `碎片不足（需要 ${costShards} 片，目前 ${state.shards} 片）`,
      updatedSave: save
    };
  }

  const updatedSave: GameSaveData = {
    ...save,
    cards: {
      ...save.cards,
      [cardId]: {
        ...state,
        stars: targetStar,
        shards: state.shards - costShards
      }
    }
  };

  return {
    ok: true,
    updatedSave,
    newStars: targetStar
  };
}
