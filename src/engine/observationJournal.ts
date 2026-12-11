import type { BottleId } from '@/engine/bottleSystem';

export interface ObservationRecord {
  bottle: BottleId;
  firstSeenAt: number;
}

export const OBSERVATION_NOTES = [
  {
    kind: 'frog',
    weather: '雨夜微光',
    title: '雨聲停在樹根旁',
    icon: '🐸',
    clue: '昨晚下雨時，我在老樹根旁聽見一聲呱，水面卻還是靜的。',
    hint: '切到「雨夜微光」，讓泉眼和古樹上下左右相鄰。斜角不算。',
    sighting: '雨蛙在泉邊探頭，水面慢慢泛起一圈漣漪。'
  },
  {
    kind: 'moonshadow_cat',
    weather: '雨夜微光',
    title: '暖光下的腳印',
    icon: '🐈',
    clue: '雨把地面打濕了，只有暖燈照著的樹根旁，留著一串小腳印。',
    hint: '切到「雨夜微光」。暖燈貼著古樹時能看到牠探頭；留出連通的空格，牠會沿著沒種東西的地方走。',
    sighting: '月影貓從樹根下探頭，朝暖光張望。'
  },
  {
    kind: 'moonshadow_walk', weather: '雨夜微光', title: '月影貓散步', icon: '🐾',
    clue: '空地上留著一串腳印，中途還在水邊停了一下。',
    hint: '切到「雨夜微光」，用上下左右相連的空格接通古樹和暖光燈柱，再等牠走出來。路過泉眼時，牠有機會伸爪拍水。',
    sighting: '月影貓沿著空地走向暖燈，在光裡低頭舔了舔爪。'
  },
  {
    kind: 'moonshadow_home', weather: '雨夜微光', title: '月影貓回家', icon: '🏡',
    clue: '牠離開暖燈後，樹洞裡竟亮起一扇小窗。',
    hint: '用空格連通古樹、暖光燈柱和古木樹洞屋。留在「雨夜微光」，等月影貓散完步、走進樹洞屋。',
    sighting: '月影貓鑽進古木樹洞屋，窗裡亮起一小點暖光。'
  },
  {
    kind: 'after_rain_reflection', weather: '雨夜轉晴', title: '雨後倒影', icon: '💧',
    clue: '雨停了，地上的小水窪還留著古樹的影子。',
    hint: '留一個同時貼著古樹和泉眼的空格。讓「雨夜微光」直接切到「晨光日間」，不要經過其他氛圍。',
    sighting: '雨停後，水窪映出倒過來的枝條，一圈漣漪把它輕輕晃開。'
  },
  {
    kind: 'dewdrop_deer', weather: '雨夜轉晴', title: '露珠鹿', icon: '🦌',
    clue: '水裡閃過一對金色小角，抬頭卻什麼也沒有。',
    hint: '讓暖光燈柱也貼著雨後倒影的那個空格。從「雨夜微光」直接切到「晨光日間」後，多等幾秒看看水面。',
    sighting: '露珠鹿沒有現身，只在水面留下小小的金色身影。'
  },
  {
    kind: 'moss_snail', weather: '霧靄晨曦', title: '苔帽小蝸', icon: '🐌',
    clue: '霧裡先冒出兩根觸角，後面跟著一小串銀光。',
    hint: '讓發光蘑菇叢上下左右貼著泉眼，並在蘑菇旁留一格空地。切到「霧靄晨曦」，等牠探頭。',
    sighting: '苔帽小蝸頂著蘑菇帽爬過霧氣，身後留了一小段亮亮的痕跡。'
  },
  {
    kind: 'dusk_bird', weather: '暮色黃昏', title: '拾光雀', icon: '🐦',
    clue: '黃昏前，有隻小鳥落在樹旁，彷彿在找什麼。',
    hint: '在古樹旁留一格空地，切到「暮色黃昏」。如果暖光燈柱也貼著空地，牠會把葉子放在燈旁。',
    sighting: '拾光雀向地上低了一下頭，把一片金色落葉叼了起來。'
  },
  {
    kind: 'aurora_ray', weather: '極光夜空', title: '星尾鰩', icon: '🌌',
    clue: '泉眼之間有一串星光，像是什麼游了過去。',
    hint: '用上下左右相連的空格接通兩座泉眼，切到「極光夜空」。兩座泉眼之間至少留一格空地。',
    sighting: '透明的小鰩游過兩座泉眼，尾巴灑出青紫色的星光。'
  }
] as const;

export type ObservationKind = typeof OBSERVATION_NOTES[number]['kind'];
export type ObservationJournal = Partial<Record<ObservationKind, ObservationRecord>>;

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
  habitats: readonly { kind: ObservationKind }[],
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
