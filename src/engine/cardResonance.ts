import type { BottleId } from './bottleSystem.ts';
import type { MoonshadowWalk } from './moonshadowWalk.ts';

export const CAT_CARD = 'moonshadow_cat_spirit';
export const WATER_CARD = 'springheart_spirit';
export const RESONANCE_CARDS = [CAT_CARD, WATER_CARD] as const;
export type ResonanceCard = typeof RESONANCE_CARDS[number];
export type MoonshadowResonance = 'lamplight' | 'moonlit_spring';

export const MOONLIT_SPRING_CLUE = '牠以為水裡也有一輪月亮。';
export const MOONLIT_SPRING_VOICE = '「我碰了一下，月亮就碎成好多小片。別擔心，等泉水安靜下來，我會把它們一片片等回來。」';

type CardLocks = Readonly<Record<string, { unlocked: boolean }>>;
export interface CardResonance {
  bottles: Partial<Record<BottleId, ResonanceCard[]>>;
  sawMoonlitSpring?: true;
}

export function isResonanceCard(value: unknown): value is ResonanceCard {
  return value === CAT_CARD || value === WATER_CARD;
}

export function normalizeCardResonance(
  raw: unknown, cards: CardLocks, hasSecondBottle: boolean
): CardResonance | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const value = raw as { bottles?: Partial<Record<BottleId, unknown>>; sawMoonlitSpring?: unknown };
  const bottles: CardResonance['bottles'] = {};
  for (const bottle of ['original', 'second'] as const) {
    if (bottle === 'second' && !hasSecondBottle) continue;
    const entry = value.bottles?.[bottle];
    if (!Array.isArray(entry)) continue;
    const equipped = RESONANCE_CARDS.filter(id => Boolean(cards[id]?.unlocked) && entry.includes(id));
    if (equipped.length) bottles[bottle] = equipped;
  }
  const heard = value.sawMoonlitSpring === true && RESONANCE_CARDS.every(id => cards[id]?.unlocked);
  return heard || Object.keys(bottles).length
    ? { bottles, ...(heard ? { sawMoonlitSpring: true } : {}) }
    : undefined;
}

export function toggleResonanceCard(
  state: CardResonance | undefined, cards: CardLocks, bottle: BottleId, id: ResonanceCard
): CardResonance | null {
  if (!isResonanceCard(id) || !cards[id]?.unlocked) return null;
  const slots = state?.bottles[bottle] ?? [];
  const next = RESONANCE_CARDS.filter(card => card === id ? !slots.includes(card) : slots.includes(card));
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
