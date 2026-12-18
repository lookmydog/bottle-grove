import type { GameSaveData } from '@/storage/saveStorage';

// The existing card stars are the saved sightings; no separate save schema or shard currency.
export const MYTHICAL_VISITORS = {
  dream_tapir: { name: '夢貘', finalTitle: '收夢的守夜人', stages: [1, 3] },
  qingluan: { name: '青鸞', finalTitle: '雲端送信人', stages: [1, 3] },
  luoji: { name: '螺姬', finalTitle: '把家帶到潮線以上', stages: [1, 2, 3] },
} as const;
export type MythicalId = keyof typeof MYTHICAL_VISITORS;
export type MythicalStage = 1 | 2 | 3;

export function isMythicalVisitor(id: string): id is MythicalId {
  return Object.prototype.hasOwnProperty.call(MYTHICAL_VISITORS, id);
}

export function mythicalCardStage(cards: GameSaveData['cards'], id: MythicalId): 0 | MythicalStage {
  const state = cards[id];
  return state?.unlocked ? state.stars : 0;
}

export function witnessMythicalVisitor(
  cards: GameSaveData['cards'], id: MythicalId, stage: MythicalStage, now = Date.now(),
): GameSaveData['cards'] {
  const stages: readonly MythicalStage[] = MYTHICAL_VISITORS[id].stages;
  const current = mythicalCardStage(cards, id);
  const next = stages.find(s => s > current);
  if (stage !== next) return cards;
  return {
    ...cards,
    [id]: {
      unlocked: true, stars: stage, shards: 0, clicksOrEvents: 0,
      firstMetAt: cards[id]?.firstMetAt ?? now,
    },
  };
}
