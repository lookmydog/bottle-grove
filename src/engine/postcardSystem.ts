import { AmbienceMode } from '@/config/terrariumConfig';
import {
  aggregateCardAndAlbumModifiers,
  OfflineRewardResult
} from '@/engine/terrariumCalculator';
import type { ObservationKind } from '@/engine/observationJournal';
import type { TidalDiscoveryId } from '@/engine/tidalBottle';
import type { GameSaveData } from '@/storage/saveStorage';

type PostcardEvidence =
  | { type: 'observation'; key: ObservationKind; hint: string }
  | { type: 'tidal'; key: TidalDiscoveryId; hint: string };

export interface PostcardDefinition {
  id: string;
  code: string;
  title: string;
  cardId?: string;
  field?: PostcardEvidence;
  ambienceHint: AmbienceMode | 'any';
  caption: string;
  bonusBePerMin: number;
}

export interface SaveWithPostcards extends GameSaveData {
  unlockedPostcardIds?: string[];
  postcardCounts?: Record<string, number>;
}

export interface PostcardDropOutcome {
  dropped: boolean;
  postcard?: PostcardDefinition;
  chanceUsed: number;
  isFirstTime: boolean;
  updatedSave: SaveWithPostcards;
}

const RANDOM_POSTCARDS: PostcardDefinition[] = [
  {
    id: 'pc_hedgehog_moss',
    code: 'PC-01',
    title: '刺蝟的苔原散步',
    cardId: 'hedgehog',
    ambienceHint: 'day',
    caption: '在古樹根部發現捲成一團的刺蝟，背上還沾著幾片小苔蘚。',
    bonusBePerMin: 0.5
  },
  {
    id: 'pc_firefly_lantern',
    code: 'PC-02',
    title: '雨夜燈籠下的螢光',
    cardId: 'firefly',
    ambienceHint: 'rain_night',
    caption: '雨滴敲打著玻璃瓶，螢火蟲在暖光燈柱旁畫出小小的弧線。',
    bonusBePerMin: 0.8
  },
  {
    id: 'pc_moth_stardust',
    code: 'PC-03',
    title: '星塵夜蛾的寄語',
    cardId: 'stardust_moth',
    ambienceHint: 'night',
    caption: '夜深時分停留在葉尖的星塵夜蛾，抖落了帶著微光的鱗粉。',
    bonusBePerMin: 1.2
  },
  {
    id: 'pc_mist_brook_song',
    code: 'PC-04',
    title: '霧溪邊的銀色歌聲',
    cardId: 'mist_brook_singer',
    ambienceHint: 'misty_dawn',
    caption: '薄霧漫過溪面時，傳來一陣像泉水叮咚般的清亮歌聲。',
    bonusBePerMin: 0.9
  },
  {
    id: 'pc_frost_clover_vow',
    code: 'PC-05',
    title: '冰晶與三葉草的約定',
    cardId: 'frost_crystal_fairy',
    ambienceHint: 'any',
    caption: '小冰晶停在三葉草尖久久不化，像是替微森留下一份清涼祝福。',
    bonusBePerMin: 0.7
  },
  {
    id: 'pc_leaf_flute_tea',
    code: 'PC-06',
    title: '葉笛吹響的午後茶會',
    cardId: 'leaf_flute_pixie',
    ambienceHint: 'day',
    caption: '陽光穿過樹葉灑下斑駁光影，葉笛聲讓花冠小妖精也跟著打拍子。',
    bonusBePerMin: 0.65
  },
  {
    id: 'pc_amber_hollow_secret',
    code: 'PC-07',
    title: '琥珀樹洞裡的秘密',
    cardId: 'amber_sap_spirit',
    ambienceHint: 'dusk',
    caption: '暮色染紅天邊時，樹洞深處的琥珀泛起溫暖的蜂蜜光澤。',
    bonusBePerMin: 0.85
  },
  {
    id: 'pc_moonshadow_pawprint',
    code: 'PC-08',
    title: '月影屋簷下的貓咪腳印',
    cardId: 'moonshadow_cat_spirit',
    ambienceHint: 'night',
    caption: '月光灑在微森角落，留下幾串輕巧無聲的銀色小腳印。',
    bonusBePerMin: 1.0
  },
  {
    id: 'pc_aurora_bottle_night',
    code: 'PC-09',
    title: '極光灑落玻璃瓶之夜',
    cardId: 'aurora_dancer_spirit',
    ambienceHint: 'aurora_night',
    caption: '翡翠與紫羅蘭的極光在夜空舞動，整座瓶中微森彷彿漂浮在星海裡。',
    bonusBePerMin: 1.5
  }
];
const FIELD_POSTCARDS: PostcardDefinition[] = [
  {
    id: 'pc_rain_frog_letter', code: 'PC-10',
    title: '樹根下的雨聲', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'observation', key: 'frog', hint: '手札｜雨夜微光，讓泉眼與古樹相鄰，留在瓶邊聽一聲呱。' },
    caption: '雨蛙把一顆雨滴按進水裡。寄到手上的，卻是一圈又一圈的回音。'
  },
  {
    id: 'pc_hollow_window_letter', code: 'PC-11',
    title: '樹洞那扇窗', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'observation', key: 'moonshadow_home', hint: '手札｜雨夜裡，用空格連通古樹、暖燈和古木樹洞屋，等月影貓回家。' },
    caption: '牠回家時沒出聲。窗紙亮起來，我才知道有人把夜留在門外了。'
  },
  {
    id: 'pc_first_clear_puddle', code: 'PC-12',
    title: '水窪借來的天空', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'observation', key: 'after_rain_reflection', hint: '手札｜留一格空地同時貼著古樹與泉眼，從雨夜直接轉為晨光日間。' },
    caption: '地上的水窪比天色早一點放晴。枝條倒著伸向天空，雨聲終於停了。'
  },
  {
    id: 'pc_snail_silver_road', code: 'PC-13',
    title: '一條銀線的早晨', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'observation', key: 'moss_snail', hint: '手札｜霧靄晨曦，發光蘑菇叢貼泉眼，蘑菇旁留空讓小蝸出門。' },
    caption: '小蝸過了整個早晨才繞過蘑菇。身後的銀線，剛好夠畫一條回家的路。'
  },
  {
    id: 'pc_bird_amber_post', code: 'PC-14',
    title: '黃昏郵差', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'observation', key: 'dusk_bird', hint: '手札｜暮色黃昏，到古樹旁等拾光雀第一次落下。' },
    caption: '拾光雀叼著一片葉從樹梢掠過。這封信沒寫地址，卻把暮光帶到了窗邊。'
  },
  {
    id: 'pc_ray_airwater_post', code: 'PC-15',
    title: '星光游過兩座泉', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'observation', key: 'aurora_ray', hint: '手札｜極光夜空，以至少一格連通的空地接起兩座泉眼，等星尾鰩游過。' },
    caption: '泉眼各留了一小截星光。牠不在水裡游，反倒把兩座泉之間的空氣游成了一條河。'
  },
  {
    id: 'pc_glow_across_glass', code: 'PC-16',
    title: '對岸寄來的一盞燈', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'observation', key: 'borrowed_glow', hint: '手札｜原始瓶留在暮色並擺暖燈，切到有泉眼的第二瓶，於霧靄晨曦看水面。' },
    caption: '這一瓶入了晨霧，那一瓶還在黃昏。隔著玻璃，兩邊的時間借了同一盞燈。'
  },
  {
    id: 'pc_tide_snail_letter', code: 'PC-17',
    title: '寄自一圈粉色螺紋', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'tidal', key: 'snail', hint: '潮汐圖鑑｜低潮時，讓露出的貝殼貼著潮水池，記錄珠紋海螺。' },
    caption: '螺紋越繞越小，像一句話縮進信裡。靠近一點，還能在粉沙上看到牠昨天的路。'
  },
  {
    id: 'pc_tide_egret_letter', code: 'PC-18',
    title: '白鷺的兩面水鏡', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'tidal', key: 'egret', hint: '潮汐圖鑑｜低潮時，在蘆葦相對的兩側各放潮水池，記錄蘆岸白鷺。' },
    caption: '牠站了很久才換一隻腳。左右兩片倒影同時抖了一下，又恢復安靜。'
  },
  {
    id: 'pc_tide_star_letter', code: 'PC-19',
    title: '把岸上的星留下', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'tidal', key: 'star', hint: '潮汐圖鑑｜低潮時，以兩石兩殼排成對角同類的方格，記錄岸星海星。' },
    caption: '潮水退下去的時候，留下了這顆赭紅的小星。等下一次浪來，它會自己把地址藏好。'
  },
  {
    id: 'pc_tide_fox_letter', code: 'PC-20',
    title: '浮木裡的午睡', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'tidal', key: 'fox', hint: '潮汐圖鑑｜低潮時，讓浮木貼著露出的蘆葦和貝殼，記錄漂木小狐。' },
    caption: '浮木自己不會說話。小狐把耳朵貼上去，聽著聽著，尾巴就不再動了。'
  },
  {
    id: 'pc_tide_moth_letter', code: 'PC-21',
    title: '最後亮起的潮燈', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'tidal', key: 'moth', hint: '潮汐圖鑑｜低潮時，用潮水池、蘆葦、潮痕石和浮木圍住潮燈，記錄琥珀潮蛾。' },
    caption: '四件從海邊撿來的東西，圍出一間沒有牆的小客廳。潮蛾把兩扇薄翅停在光邊。'
  },
  {
    id: 'pc_tide_seahorse_letter', code: 'PC-22',
    title: '海藻替牠留的座位', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'tidal', key: 'seahorse', hint: '潮汐圖鑑｜高水位時，讓水下海藻同時貼著水下潮水池與潮痕石，記錄藻庭海馬。' },
    caption: '浪一搖，整片藻林都彎腰。海馬用尾巴圈住細枝，等水慢慢把牠送回原位。'
  },
  {
    id: 'pc_tide_ray_letter', code: 'PC-23',
    title: '三池連成一片海', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'tidal', key: 'ray', hint: '潮汐圖鑑｜高水位時，讓三座水下潮水池排成直線，記錄銀弧潮鰩。' },
    caption: '牠從第一池滑到第三池，從沒停下來看兩池之間的邊界。從水下望去，本來就只有一片海。'
  },
  {
    id: 'pc_tide_squid_letter', code: 'PC-24',
    title: '玻璃折好的彩虹', ambienceHint: 'any', bonusBePerMin: 0,
    field: { type: 'tidal', key: 'squid', hint: '潮汐圖鑑｜高水位時，讓潮玻璃左右各貼一株水下海藻，記錄折光小烏賊。' },
    caption: '小烏賊從藻門探出來，用腕足把一小段彩虹摺好。再張開時，只剩一雙亮晶晶的眼。'
  }
];

export const POSTCARD_CATALOG = [...RANDOM_POSTCARDS, ...FIELD_POSTCARDS];

function hasFieldEvidence(save: SaveWithPostcards, field: PostcardEvidence): boolean {
  return field.type === 'observation'
    ? Boolean(save.observations?.[field.key])
    : Boolean(save.tidalBottle?.discoveries?.includes(field.key));
}

export function claimableFieldPostcardIds(save: SaveWithPostcards): string[] {
  const owned = new Set(save.unlockedPostcardIds ?? []);
  return FIELD_POSTCARDS.filter(pc => pc.field && !owned.has(pc.id) && hasFieldEvidence(save, pc.field))
    .map(pc => pc.id);
}

export function claimFieldPostcard(save: SaveWithPostcards, id: string): PostcardDropOutcome | undefined {
  const pc = FIELD_POSTCARDS.find(entry => entry.id === id);
  if (!pc?.field || save.unlockedPostcardIds?.includes(pc.id) || !hasFieldEvidence(save, pc.field)) return;
  return grantPostcard(save, pc, 1);
}

export function calculatePostcardChance(
  save: SaveWithPostcards,
  baseChance: number
): number {
  const modifiers = aggregateCardAndAlbumModifiers(save.cards);
  const total = baseChance + (modifiers.postcardChanceBonus ?? 0);
  return Math.max(0, Math.min(0.85, total));
}

function pickPostcardCandidate(
  save: SaveWithPostcards,
  rng: () => number,
  preferredCardId?: string
): PostcardDefinition {
  const unlockedSet = new Set(save.unlockedPostcardIds ?? []);
  const uncollected = RANDOM_POSTCARDS.filter((pc) => !unlockedSet.has(pc.id));
  const pool = uncollected.length > 0 ? uncollected : RANDOM_POSTCARDS;

  if (preferredCardId) {
    const matched = pool.find((pc) => pc.cardId === preferredCardId);
    if (matched) return matched;
  }

  return pool[Math.floor(rng() * pool.length)];
}

function grantPostcard(
  save: SaveWithPostcards,
  postcard: PostcardDefinition,
  chanceUsed: number
): PostcardDropOutcome {
  const unlockedSet = new Set(save.unlockedPostcardIds ?? []);
  const counts: Record<string, number> = { ...(save.postcardCounts ?? {}) };
  const isFirstTime = !unlockedSet.has(postcard.id);

  unlockedSet.add(postcard.id);
  counts[postcard.id] = (counts[postcard.id] ?? 0) + 1;

  const updatedSave: SaveWithPostcards = {
    ...save,
    unlockedPostcardIds: Array.from(unlockedSet),
    postcardCounts: counts
  };

  return {
    dropped: true,
    postcard,
    chanceUsed,
    isFirstTime,
    updatedSave
  };
}

export function rollOfflinePostcard(
  save: SaveWithPostcards,
  offlineResult: OfflineRewardResult,
  rng = Math.random
): PostcardDropOutcome {
  if (offlineResult.elapsedMinutes < 30 || offlineResult.rewardBe <= 0) {
    return { dropped: false, chanceUsed: 0, isFirstTime: false, updatedSave: save };
  }

  const durationRatio = Math.min(1, offlineResult.effectiveMinutes / 360);
  const baseChance = 0.1 + durationRatio * 0.15;
  const chanceUsed = calculatePostcardChance(save, baseChance);

  if (rng() >= chanceUsed) {
    return { dropped: false, chanceUsed, isFirstTime: false, updatedSave: save };
  }

  const chosen = pickPostcardCandidate(save, rng);
  return grantPostcard(save, chosen, chanceUsed);
}

export function rollBubblePostcard(
  save: SaveWithPostcards,
  sourceCardId: string,
  rng = Math.random
): PostcardDropOutcome {
  const baseChance = 0.06;
  const chanceUsed = calculatePostcardChance(save, baseChance);

  if (rng() >= chanceUsed) {
    return { dropped: false, chanceUsed, isFirstTime: false, updatedSave: save };
  }

  const chosen = pickPostcardCandidate(save, rng, sourceCardId);
  return grantPostcard(save, chosen, chanceUsed);
}

export function getPostcardBonusBePerMin(save: SaveWithPostcards): number {
  const unlockedSet = new Set(save.unlockedPostcardIds ?? []);
  let bonus = 0;
  for (const pc of POSTCARD_CATALOG) {
    if (unlockedSet.has(pc.id)) {
      bonus += pc.bonusBePerMin;
    }
  }
  return Number(bonus.toFixed(2));
}
