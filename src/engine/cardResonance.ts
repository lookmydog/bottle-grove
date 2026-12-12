import type { AmbienceMode } from '../config/terrariumConfig.ts';
import type { PlacedTile } from './terrariumCalculator.ts';
import type { BottleId } from './bottleSystem.ts';
import { planMoonshadowWalk, type GridPoint, type MoonshadowWalk } from './moonshadowWalk.ts';

export const CAT_CARD = 'moonshadow_cat_spirit';
export const WATER_CARD = 'springheart_spirit';
export const FROG_CARD = 'frog_rain';
export const STRIDER_CARD = 'water_strider';
export const TIT_CARD = 'tit_bird';
export const TREE_CARD = 'tree_spirit';
export const RESONANCE_CARDS = [CAT_CARD, WATER_CARD, FROG_CARD, STRIDER_CARD, TIT_CARD, TREE_CARD] as const;
export const RESONANCE_SLOT_LIMIT = 2;
export type ResonanceCard = typeof RESONANCE_CARDS[number];
export type MoonshadowResonance = 'lamplight' | 'moonlit_spring';

export const MOONLIT_SPRING_CLUE = '牠以為水裡也有一輪月亮。';
export const MOONLIT_SPRING_VOICE = '「我碰了一下，月亮就碎成好多小片。別擔心，等泉水安靜下來，我會把它們一片片等回來。」';

export const RESONANCE_RECIPES = [
  {
    id: 'moonlit_spring', title: '泉邊月影', cards: [CAT_CARD, WATER_CARD],
    hint: '雨夜微光：古樹苗圃通往暖光燈柱的空地路線須經過泉眼旁。' + MOONLIT_SPRING_CLUE
  },
  {
    id: 'rain_duet', title: '雨聲雙拍', cards: [FROG_CARD, STRIDER_CARD],
    hint: '雨夜微光：古樹苗圃與苔原泉眼相鄰。雨蛙探出身子，水黽在水面踏出回應的漣漪。'
  },
  {
    id: 'dusk_song', title: '返巢暮歌', cards: [TIT_CARD, TREE_CARD],
    hint: '暮色黃昏：古樹苗圃與暖光燈柱相鄰。山雀歸枝，最後一片葉子循著燈光落下。'
  }
] as const;

type CardLocks = Readonly<Record<string, { unlocked: boolean }>>;
export interface CardResonance {
  bottles: Partial<Record<BottleId, ResonanceCard[]>>;
  sawMoonlitSpring?: true;
}

type PairSceneKind = 'rain_duet' | 'dusk_song';
export interface PairScene {
  kind: PairSceneKind;
  tree: GridPoint;
  feature: GridPoint;
}

export function isResonanceCard(value: unknown): value is ResonanceCard {
  return RESONANCE_CARDS.some(id => id === value);
}

// Preserve the existing catalog order on export and cap malformed saves without granting extra slots.
function validSlots(raw: unknown, cards: CardLocks): ResonanceCard[] {
  if (!Array.isArray(raw)) return [];
  return RESONANCE_CARDS.filter(id => Boolean(cards[id]?.unlocked) && raw.includes(id)).slice(0, RESONANCE_SLOT_LIMIT);
}

export function normalizeCardResonance(
  raw: unknown, cards: CardLocks, hasSecondBottle: boolean
): CardResonance | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const value = raw as { bottles?: Partial<Record<BottleId, unknown>>; sawMoonlitSpring?: unknown };
  const bottles: CardResonance['bottles'] = {};
  for (const bottle of ['original', 'second'] as const) {
    if (bottle === 'second' && !hasSecondBottle) continue;
    const equipped = validSlots(value.bottles?.[bottle], cards);
    if (equipped.length) bottles[bottle] = equipped;
  }
  const heard = value.sawMoonlitSpring === true && cards[CAT_CARD]?.unlocked && cards[WATER_CARD]?.unlocked;
  return heard || Object.keys(bottles).length
    ? { bottles, ...(heard ? { sawMoonlitSpring: true } : {}) }
    : undefined;
}

export function toggleResonanceCard(
  state: CardResonance | undefined, cards: CardLocks, bottle: BottleId, id: ResonanceCard
): CardResonance | null {
  if (!isResonanceCard(id) || !cards[id]?.unlocked) return null;
  const slots = validSlots(state?.bottles[bottle], cards);
  const removing = slots.includes(id);
  if (!removing && slots.length >= RESONANCE_SLOT_LIMIT) return null;
  const next = validSlots(removing ? slots.filter(card => card !== id) : [...slots, id], cards);
  const bottles = { ...state?.bottles };
  if (next.length) bottles[bottle] = next;
  else delete bottles[bottle];
  return { ...state, bottles };
}

export function moonshadowResonance(slots: readonly ResonanceCard[], walk?: MoonshadowWalk): MoonshadowResonance | undefined {
  if (!slots.includes(CAT_CARD)) return undefined;
  return slots.includes(WATER_CARD) && walk?.spring && walk.springStop >= 0
    ? 'moonlit_spring' : 'lamplight';
}

export function detectPairScene(
  tiles: readonly PlacedTile[], ambience: AmbienceMode, slots: readonly ResonanceCard[]
): PairScene | undefined {
  let kind: PairSceneKind;
  let facility: 'spring' | 'lantern';
  if (ambience === 'rain_night' && slots.includes(FROG_CARD) && slots.includes(STRIDER_CARD)) {
    kind = 'rain_duet';
    facility = 'spring';
  } else if (ambience === 'dusk' && slots.includes(TIT_CARD) && slots.includes(TREE_CARD)) {
    kind = 'dusk_song';
    facility = 'lantern';
  } else {
    return undefined;
  }

  // One scene per bottle; choose a stable adjacent pair regardless of tile insertion order.
  const byPosition = new Map(tiles.map(tile => [`${tile.x},${tile.y}`, tile.facilityId]));
  const trees = tiles.filter(tile => tile.facilityId === 'ancient_tree')
    .sort((a, b) => a.y - b.y || a.x - b.x);
  for (const tree of trees) {
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const feature = { x: tree.x + dx, y: tree.y + dy };
      if (byPosition.get(`${feature.x},${feature.y}`) === facility) return { kind, tree: { x: tree.x, y: tree.y }, feature };
    }
  }
  return undefined;
}

export function readyResonanceRecipe(
  tiles: readonly PlacedTile[], ambience: AmbienceMode, slots: readonly ResonanceCard[], gridSize: number
): typeof RESONANCE_RECIPES[number]['id'] | undefined {
  if (ambience === 'rain_night' && slots.includes(CAT_CARD) && slots.includes(WATER_CARD)) {
    const walk = planMoonshadowWalk(tiles, gridSize);
    if (walk && moonshadowResonance(slots, walk) === 'moonlit_spring') return 'moonlit_spring';
    return undefined;
  }
  return detectPairScene(tiles, ambience, slots)?.kind;
}
