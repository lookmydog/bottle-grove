import type { BottleId } from '@/engine/bottleSystem';
import { SQUIRREL_NOTE } from './lanternSquirrel.ts';
import { GARDEN_VISITOR_NOTES } from './gardenVisitors.ts';
import { JOURNAL_STUDIES } from './journalStudies.ts';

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
    hint: '切到「暮色黃昏」，看拾光雀在古樹附近落下。滿格也能在枝頭遇見牠。先留在瓶景等一會，牠可能會在這瓶住下。',
    sighting: '拾光雀向地上低了一下頭，把一片金色落葉叼了起來。'
  },
  {
    kind: 'aurora_ray', weather: '極光夜空', title: '星尾鰩', icon: '🌌',
    clue: '泉眼之間有一串星光，像是什麼游了過去。',
    hint: '用上下左右相連的空格接通兩座泉眼，切到「極光夜空」。兩座泉眼之間至少留一格空地。',
    sighting: '透明的小鰩游過兩座泉眼，尾巴灑出青紫色的星光。'
  },
  {
    kind: 'borrowed_glow',
    weather: '暮色與晨霧',
    title: '兩瓶借光',
    icon: '🕯️',
    clue: '今早這瓶明明沒點燈，水裡卻有一盞。',
    hint: '讓原始瓶留在「暮色黃昏」並擺一盞暖光燈柱。切到有泉眼的第二瓶，在「霧靄晨曦」看向水面。',
    sighting: '光是從另一瓶借來的。挪動原始瓶的燈，水裡那盞也悄悄挪了位置。'
  },
  {
    kind: 'moonshadow_keepsake',
    weather: '雨夜轉日間',
    title: '月影貓的私藏',
    icon: '🍂',
    clue: '天亮後，樹洞門口好像多了一點什麼。',
    hint: '待雨夜裡的月影貓真正走回樹洞屋，再切到「晨光日間」。下次讓牠走一條不一樣的路，看看留下的東西會不會變。',
    sighting: '門邊留著牠昨夜拾回的小東西。泉邊的小石與暖燈下的金葉，藏的是不同一趟散步。'
  },
  {
    kind: 'full_garden_light',
    weather: '晨霧轉日間',
    title: '滿庭微光',
    icon: '✨',
    clue: '每一格都有了住戶，反而有什麼在格子之間走動。',
    hint: '同一瓶的 64 格都建好設施後，讓「霧靄晨曦」直接切到「晨光日間」。庭園小物不算設施。滿格後可用「交換」調整路線，不必拆除。',
    sighting: '微光沿著設施往前傳，經過泉水轉藍，路過暖燈又變成金色。'
  },
  {
    kind: 'lantern_fairy',
    weather: '晨霧轉日間',
    title: '燈蕊小仙子',
    icon: '🧚',
    clue: '那盞光到最後都沒有熄，好像是因為裡面有人。',
    hint: '讓滿庭的微光走完。先收起手札，留在瓶邊看光最後停在哪裡。',
    sighting: '最後一點光長出薄薄一對翅膀。小仙子打了個轉，把光還給了森林。'
  },
  ...JOURNAL_STUDIES,
  ...GARDEN_VISITOR_NOTES, SQUIRREL_NOTE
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
