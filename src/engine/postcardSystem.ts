import { AmbienceMode } from '@/config/terrariumConfig';
import {
  aggregateCardAndAlbumModifiers,
  OfflineRewardResult
} from '@/engine/terrariumCalculator';
import { GameSaveData } from '@/storage/saveStorage';

export interface PostcardDefinition {
  id: string;
  code: string;
  title: string;
  cardId: string;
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

export const POSTCARD_CATALOG: PostcardDefinition[] = [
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
  preferredCardId?: string
): PostcardDefinition {
  const unlockedSet = new Set(save.unlockedPostcardIds ?? []);
  const uncollected = POSTCARD_CATALOG.filter((pc) => !unlockedSet.has(pc.id));
  const pool = uncollected.length > 0 ? uncollected : POSTCARD_CATALOG;

  if (preferredCardId) {
    const matched = pool.find((pc) => pc.cardId === preferredCardId);
    if (matched) return matched;
  }

  return pool[Math.floor(Math.random() * pool.length)];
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

  const chosen = pickPostcardCandidate(save);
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

  const chosen = pickPostcardCandidate(save, sourceCardId);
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
