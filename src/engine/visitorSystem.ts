import { MemoryCardDefinition, TERRARIUM_CONFIG } from '@/config/terrariumConfig';
import { buildEvaluationContext, checkCardConditions } from '@/engine/cardSystem';
import {
  aggregateCardAndAlbumModifiers,
  calculateBePerMinute,
  calculateEnvironmentStats
} from '@/engine/terrariumCalculator';
import { GameSaveData } from '@/storage/saveStorage';

export interface ActiveBubble {
  id: string;
  cardId: string;
  cardCode: string;
  cardName: string;
  gridX: number;
  gridY: number;
  beReward: number;
  spawnedAt: number;
  expiresAt: number;
}

const MAX_ACTIVE_BUBBLES = 4;
const BUBBLE_LIFETIME_MS = 45_000;

export function pickEligibleVisitorCard(save: GameSaveData): MemoryCardDefinition {
  const ctx = buildEvaluationContext(save);

  const eligible = TERRARIUM_CONFIG.cards.filter((card) => {
    const { met } = checkCardConditions(card, ctx);
    return met;
  });

  const pool =
    eligible.length > 0
      ? eligible
      : TERRARIUM_CONFIG.cards.filter((c) => c.rarity === 'N');

  const weighted: MemoryCardDefinition[] = [];
  for (const card of pool) {
    const state = save.cards[card.id];
    const weight = !state?.unlocked ? 3 : state.stars < 3 ? 2 : 1;
    for (let i = 0; i < weight; i += 1) {
      weighted.push(card);
    }
  }

  return weighted[Math.floor(Math.random() * weighted.length)];
}

export function trySpawnBubble(
  save: GameSaveData,
  existingBubbles: ActiveBubble[],
  now = Date.now(),
  extraFlatBePerMin = 0
): ActiveBubble | null {
  const alive = existingBubbles.filter((b) => b.expiresAt > now);
  if (alive.length >= MAX_ACTIVE_BUBBLES) return null;

  const occupiedBubbleCoords = new Set(alive.map((b) => `${b.gridX},${b.gridY}`));
  const candidateTiles = save.tiles.filter(
    (t) => !occupiedBubbleCoords.has(`${t.x},${t.y}`)
  );

  const anchor =
    candidateTiles.length > 0
      ? candidateTiles[Math.floor(Math.random() * candidateTiles.length)]
      : {
          x: Math.floor(Math.random() * TERRARIUM_CONFIG.gridSize),
          y: Math.floor(Math.random() * TERRARIUM_CONFIG.gridSize)
        };

  const card = pickEligibleVisitorCard(save);
  const modifiers = aggregateCardAndAlbumModifiers(save.cards);
  const envStats = calculateEnvironmentStats(save.tiles, modifiers);
  const bePerMinute = calculateBePerMinute(save.tiles, envStats, modifiers, extraFlatBePerMin);

  const multiplier = 0.6 + Math.random() * 0.5;
  const beReward = Math.max(8, Math.round(bePerMinute * multiplier));

  return {
    id: `bubble_${now}_${Math.random().toString(36).slice(2, 7)}`,
    cardId: card.id,
    cardCode: card.code,
    cardName: card.name,
    gridX: anchor.x,
    gridY: anchor.y,
    beReward,
    spawnedAt: now,
    expiresAt: now + BUBBLE_LIFETIME_MS
  };
}
