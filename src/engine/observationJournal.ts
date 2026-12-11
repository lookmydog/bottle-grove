import type { BottleId } from '@/engine/bottleSystem';
import type { HabitatKind } from '@/engine/habitatSystem';

export interface ObservationRecord {
  bottle: BottleId;
  firstSeenAt: number;
}

export type ObservationJournal = Partial<Record<HabitatKind, ObservationRecord>>;

export const OBSERVATION_NOTES = [
  {
    kind: 'frog',
    title: '雨聲停在樹根旁',
    icon: '🐸',
    clue: '昨晚下雨時，我在老樹根旁聽見一聲呱，水面卻還是靜的。',
    hint: '切到「雨夜微光」，讓泉眼和古樹上下左右相鄰。斜角不算。',
    sighting: '雨蛙在泉邊探頭，水面慢慢泛起一圈漣漪。'
  },
  {
    kind: 'moonshadow_cat',
    title: '暖光下的腳印',
    icon: '🐈',
    clue: '雨把地面打濕了，只有暖燈照著的樹根旁，留著一串小腳印。',
    hint: '切到「雨夜微光」。暖燈貼著古樹時能看到牠探頭；留出連通的空格，牠會沿著沒種東西的地方走。',
    sighting: '月影貓從樹根下探頭，朝暖光張望。要是從燈旁能走到古木樹洞屋，散完步的牠也許會回家。'
  }
] as const;

export function normalizeObservations(raw: unknown): ObservationJournal | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const source = raw as Record<string, unknown>;
  const observations: ObservationJournal = {};
  for (const { kind } of OBSERVATION_NOTES) {
    const value = source[kind] as Partial<ObservationRecord> | null;
    if (
      value && (value.bottle === 'original' || value.bottle === 'second') &&
      typeof value.firstSeenAt === 'number' && Number.isFinite(value.firstSeenAt) &&
      value.firstSeenAt >= 0 && value.firstSeenAt <= 8.64e15
    ) {
      observations[kind] = { bottle: value.bottle, firstSeenAt: value.firstSeenAt };
    }
  }
  return Object.keys(observations).length ? observations : undefined;
}

export function recordObservations(
  current: ObservationJournal | undefined,
  habitats: readonly { kind: HabitatKind }[],
  bottle: BottleId,
  now: number
): ObservationJournal | undefined {
  let updated = current;
  for (const { kind } of habitats) {
    if (updated?.[kind]) continue;
    updated = { ...updated, [kind]: { bottle, firstSeenAt: now } };
  }
  return updated;
}
