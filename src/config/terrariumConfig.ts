export type Rarity = 'N' | 'R' | 'SR' | 'SSR';
export type AmbienceMode =
  | 'day'
  | 'dusk'
  | 'night'
  | 'rain_night'
  | 'misty_dawn'
  | 'aurora_night';
export type FacilityCategory = 'water' | 'flora' | 'light' | 'sanctuary';

export interface EnvironmentStats {
  verdure: number;
  moisture: number;
  aether: number;
  harmony: number;
}

export interface FacilityLevelSpec {
  level: 1 | 2 | 3;
  name: string;
  upgradeCostBe: number;
  baseBePerMin: number;
  stats: Partial<EnvironmentStats>;
  offlineCapBonusHours?: number;
  offlineEfficiencyOverride?: number;
  visitorSpawnBonus?: number;
  adjacentCategoryBonus?: Partial<Record<FacilityCategory, number>>;
  notes?: string;
}

export interface FacilityDefinition {
  id: string;
  category: FacilityCategory;
  unlockRequiredBlueprintId?: string;
  levels: Record<1 | 2 | 3, FacilityLevelSpec>;
}

export interface CardStarBonus {
  stars: 1 | 2 | 3;
  requiredShards: number;
  summary: string;
  modifiers: {
    categoryBeBonus?: Partial<Record<FacilityCategory, number>>;
    globalBeRateBonus?: number;
    harmonyCapBonus?: number;
    harmonyBonusCapOverride?: number;
    visitorSpawnBonus?: number;
    offlineEfficiencyBonus?: number;
    offlineCapBonusHours?: number;
    postcardChanceBonus?: number;
    upgradeCostDiscount?: number;
    dailyLoginBonusBe?: number;
    unlocksAmbience?: AmbienceMode;
  };
}

export interface MemoryCardFlavor {
  speaker: string;
  portraitTag: string;
  accentColor: string;
  imageUrl?: string;
  quote: string;
}

export interface MemoryCardDefinition {
  id: string;
  code: string;
  name: string;
  albumId: 'album_tundra' | 'album_forest' | 'album_starlight';
  rarity: Rarity;
  flavor?: MemoryCardFlavor;
  trigger: {
    description: string;
    requiredClicksOrEvents: number;
    minStats?: Partial<EnvironmentStats>;
    requiredAmbience?: AmbienceMode[];
    requiredFacilityIds?: string[];
    minUnlockedCards?: number;
    adjacentFacilities?: { anchor: string; neighbor: string };
  };
  starBonuses: Record<1 | 2 | 3, CardStarBonus>;
}

export interface CardAlbumDefinition {
  id: 'album_tundra' | 'album_forest' | 'album_starlight';
  title: string;
  cardIds: string[];
  bonusCardIds?: string[];
  completionReward: {
    type: 'blueprint' | 'skin';
    rewardId: string;
    name: string;
    description: string;
    stats?: Partial<EnvironmentStats>;
    baseBePerMin?: number;
    globalBeRateBonus?: number;
  };
}

export const TERRARIUM_CONFIG = {
  gridSize: 8,
  defaultOfflineCapHours: 6,
  defaultOfflineEfficiency: 0.6,
  harmonyDivisor: 200,
  defaultHarmonyBonusCap: 0.5,

  facilities: {
    spring: {
      id: 'spring',
      category: 'water',
      levels: {
        1: { level: 1, name: '苔原泉眼', upgradeCostBe: 100, baseBePerMin: 2, stats: { moisture: 5 } },
        2: { level: 2, name: '湧泉石潭', upgradeCostBe: 350, baseBePerMin: 6, stats: { moisture: 12 }, notes: '解鎖兩棲訪客條件' },
        3: { level: 3, name: '靈泉瀑布', upgradeCostBe: 900, baseBePerMin: 11, stats: { moisture: 22, aether: 4 }, adjacentCategoryBonus: { flora: 0.15 } }
      }
    },
    ancient_tree: {
      id: 'ancient_tree',
      category: 'flora',
      levels: {
        1: { level: 1, name: '古樹苗圃', upgradeCostBe: 120, baseBePerMin: 3, stats: { verdure: 6 } },
        2: { level: 2, name: '枝繁大樹', upgradeCostBe: 400, baseBePerMin: 8, stats: { verdure: 15 }, notes: '解鎖林間訪客條件' },
        3: { level: 3, name: '樹靈巨木', upgradeCostBe: 1000, baseBePerMin: 14, stats: { verdure: 28, aether: 6 }, offlineCapBonusHours: 2 }
      }
    },
    lantern: {
      id: 'lantern',
      category: 'light',
      levels: {
        1: { level: 1, name: '暖光燈柱', upgradeCostBe: 90, baseBePerMin: 1, stats: { aether: 4 }, notes: '夜間光暈範圍 1 格' },
        2: { level: 2, name: '石燈籠', upgradeCostBe: 320, baseBePerMin: 4, stats: { aether: 10, harmony: 3 }, notes: '吸引夜行訪客' },
        3: { level: 3, name: '晶石燈塔', upgradeCostBe: 850, baseBePerMin: 9, stats: { aether: 20, harmony: 8 }, visitorSpawnBonus: 0.2 }
      }
    },
    sanctuary: {
      id: 'sanctuary',
      category: 'sanctuary',
      levels: {
        1: { level: 1, name: '生態觀察小屋', upgradeCostBe: 150, baseBePerMin: 2, stats: { harmony: 4 }, offlineCapBonusHours: 6, offlineEfficiencyOverride: 0.65 },
        2: { level: 2, name: '玻璃溫室', upgradeCostBe: 500, baseBePerMin: 5, stats: { verdure: 6, moisture: 6, harmony: 8 }, offlineCapBonusHours: 12, offlineEfficiencyOverride: 0.75 },
        3: { level: 3, name: '生態工坊', upgradeCostBe: 1200, baseBePerMin: 10, stats: { verdure: 10, moisture: 10, aether: 10, harmony: 15 }, offlineCapBonusHours: 24, offlineEfficiencyOverride: 0.9 }
      }
    },
    bp_glowshroom_cluster: {
      id: 'bp_glowshroom_cluster',
      category: 'water',
      unlockRequiredBlueprintId: 'bp_glowshroom_cluster',
      levels: {
        1: { level: 1, name: '發光蘑菇叢', upgradeCostBe: 450, baseBePerMin: 7, stats: { moisture: 6, aether: 5 }, notes: '集滿《苔原微光》解鎖藍圖' },
        2: { level: 2, name: '發光蘑菇叢', upgradeCostBe: 450, baseBePerMin: 7, stats: { moisture: 6, aether: 5 } },
        3: { level: 3, name: '發光蘑菇叢', upgradeCostBe: 450, baseBePerMin: 7, stats: { moisture: 6, aether: 5 } }
      }
    },
    bp_hollow_oak_lodge: {
      id: 'bp_hollow_oak_lodge',
      category: 'flora',
      unlockRequiredBlueprintId: 'bp_hollow_oak_lodge',
      levels: {
        1: { level: 1, name: '古木樹洞屋', upgradeCostBe: 680, baseBePerMin: 11, stats: { verdure: 12, harmony: 6 }, notes: '集滿《林間絮語》解鎖藍圖' },
        2: { level: 2, name: '古木樹洞屋', upgradeCostBe: 680, baseBePerMin: 11, stats: { verdure: 12, harmony: 6 } },
        3: { level: 3, name: '古木樹洞屋', upgradeCostBe: 680, baseBePerMin: 11, stats: { verdure: 12, harmony: 6 } }
      }
    }
  } satisfies Record<string, FacilityDefinition>,

  albums: [
    {
      id: 'album_tundra',
      title: '苔原微光',
      cardIds: [
        'frog_rain',
        'moss_stone',
        'water_strider',
        'dewdrop_sprite',
        'tundra_water_nymph',
        'frost_crystal_fairy',
        'mist_brook_singer',
        'springheart_spirit'
      ],
      completionReward: {
        type: 'blueprint',
        rewardId: 'bp_glowshroom_cluster',
        name: '發光蘑菇叢',
        description: '解鎖特殊建築藍圖：發光蘑菇叢',
        stats: { moisture: 6, aether: 5 },
        baseBePerMin: 4
      }
    },
    {
      id: 'album_forest',
      title: '林間絮語',
      cardIds: [
        'red_bellied_squirrel',
        'hedgehog',
        'tit_bird',
        'tree_spirit',
        'leaf_flute_pixie',
        'flower_crown_sylph',
        'amber_sap_spirit',
        'sylvan_flora_deity'
      ],
      completionReward: {
        type: 'blueprint',
        rewardId: 'bp_hollow_oak_lodge',
        name: '古木樹洞屋',
        description: '解鎖特殊建築藍圖：古木樹洞屋',
        stats: { verdure: 12, harmony: 6 },
        baseBePerMin: 7
      }
    },
    {
      id: 'album_starlight',
      title: '星夜精靈',
      cardIds: [
        'firefly',
        'lantern_wisp',
        'stardust_moth',
        'nightfall_guardian',
        'stardust_witchlet',
        'moonshadow_cat_spirit',
        'aurora_dancer_spirit',
        'astral_bottle_oracle'
      ],
      bonusCardIds: ['nine_tailed_fox', 'fenrir', 'dream_tapir', 'qingluan', 'luoji'],
      completionReward: {
        type: 'skin',
        rewardId: 'skin_starlight_frame',
        name: '星空玻璃瓶外框',
        description: '箱庭邊緣增加星塵微光特效，全場 BE 產出 +8%',
        globalBeRateBonus: 0.08
      }
    }
  ] satisfies CardAlbumDefinition[],

  cards: [
    {
      id: 'frog_rain', code: '#01', name: '雨蛙', albumId: 'album_tundra', rarity: 'N',
      flavor: {
        speaker: '雨蛙',
        portraitTag: '🐸💧',
        accentColor: '#38bdf8',
        imageUrl: '/cards/frog_rain.jpg',
        quote: '「呱……水氣剛剛好濕潤呢，今天也想在葉片間跳一跳嗎？」'
      },
      trigger: { description: '水氣 >= 10，累計點擊雨蛙氣泡 5 次', requiredClicksOrEvents: 5, minStats: { moisture: 10 } },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '水氣類物件產出 +5%', modifiers: { categoryBeBonus: { water: 0.05 } } },
        2: { stars: 2, requiredShards: 2, summary: '水氣類物件產出 +10%', modifiers: { categoryBeBonus: { water: 0.10 } } },
        3: { stars: 3, requiredShards: 4, summary: '水氣類物件產出 +15%，雨夜訪客機率 +10%', modifiers: { categoryBeBonus: { water: 0.15 }, visitorSpawnBonus: 0.10 } }
      }
    },
    {
      id: 'moss_stone', code: '#02', name: '苔石', albumId: 'album_tundra', rarity: 'N',
      flavor: {
        speaker: '古老苔石',
        portraitTag: '🪨🌿',
        accentColor: '#34d399',
        imageUrl: '/cards/moss_stone.jpg',
        quote: '「靜靜地吸飽露水，時間就會在絨絨的青苔裡慢慢變柔軟。」'
      },
      trigger: { description: '場上有苔原泉眼，點擊收集 4 次', requiredClicksOrEvents: 4, requiredFacilityIds: ['spring'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '和諧度上限 +10', modifiers: { harmonyCapBonus: 10 } },
        2: { stars: 2, requiredShards: 2, summary: '和諧度上限 +20', modifiers: { harmonyCapBonus: 20 } },
        3: { stars: 3, requiredShards: 4, summary: '和諧度上限 +35，水氣類物件產出 +5%', modifiers: { harmonyCapBonus: 35, categoryBeBonus: { water: 0.05 } } }
      }
    },
    {
      id: 'water_strider', code: '#03', name: '水黽', albumId: 'album_tundra', rarity: 'R',
      flavor: {
        speaker: '水黽',
        portraitTag: '🌊✨',
        accentColor: '#7dd3fc',
        imageUrl: '/cards/water_strider.jpg',
        quote: '「踩在水面的波紋上滑行時，整座微森的天空都會跟著輕輕晃動喔！」'
      },
      trigger: { description: '水氣 >= 18 且有泉水設施，點擊收集 6 次', requiredClicksOrEvents: 6, minStats: { moisture: 18 }, requiredFacilityIds: ['spring'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '訪客刷新率 +8%', modifiers: { visitorSpawnBonus: 0.08 } },
        2: { stars: 2, requiredShards: 2, summary: '訪客刷新率 +16%', modifiers: { visitorSpawnBonus: 0.16 } },
        3: { stars: 3, requiredShards: 4, summary: '訪客刷新率 +25%，水氣類物件產出 +8%', modifiers: { visitorSpawnBonus: 0.25, categoryBeBonus: { water: 0.08 } } }
      }
    },
    {
      id: 'dewdrop_sprite', code: '#04', name: '晨露精靈', albumId: 'album_tundra', rarity: 'SR',
      flavor: {
        speaker: '晨露精靈',
        portraitTag: '💧🧚',
        accentColor: '#22d3ee',
        imageUrl: '/cards/dewdrop_sprite.jpg',
        quote: '「晨光剛穿過葉尖的時候，水珠最甜也最安靜……你今天也來聽聽草葉醒來的聲音了嗎？」'
      },
      trigger: { description: '白天或霧靄晨曦下，水氣 >= 22 且綠意 >= 15，觸發事件 3 次', requiredClicksOrEvents: 3, minStats: { moisture: 22, verdure: 15 }, requiredAmbience: ['day', 'misty_dawn'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '離線效率 +3%', modifiers: { offlineEfficiencyBonus: 0.03 } },
        2: { stars: 2, requiredShards: 2, summary: '離線效率 +6%', modifiers: { offlineEfficiencyBonus: 0.06 } },
        3: { stars: 3, requiredShards: 4, summary: '離線效率 +10%，每日首登贈 150 BE', modifiers: { offlineEfficiencyBonus: 0.10, dailyLoginBonusBe: 150 } }
      }
    },
    {
      id: 'red_bellied_squirrel', code: '#05', name: '赤腹松鼠', albumId: 'album_forest', rarity: 'N',
      flavor: {
        speaker: '赤腹松鼠',
        portraitTag: '🐿️🌰',
        accentColor: '#fb923c',
        imageUrl: '/cards/red_bellied_squirrel.jpg',
        quote: '「這顆橡果先借放在你這棵大樹下，下次我再帶新的森林消息回來換！」'
      },
      trigger: { description: '綠意 >= 12，累計點擊松鼠氣泡 5 次', requiredClicksOrEvents: 5, minStats: { verdure: 12 } },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '綠意類物件產出 +5%', modifiers: { categoryBeBonus: { flora: 0.05 } } },
        2: { stars: 2, requiredShards: 2, summary: '綠意類物件產出 +10%', modifiers: { categoryBeBonus: { flora: 0.10 } } },
        3: { stars: 3, requiredShards: 4, summary: '綠意類物件產出 +15%，全場 BE 產出 +5%', modifiers: { categoryBeBonus: { flora: 0.15 }, globalBeRateBonus: 0.05 } }
      }
    },
    {
      id: 'hedgehog', code: '#06', name: '刺蝟', albumId: 'album_forest', rarity: 'N',
      flavor: {
        speaker: '小刺蝟',
        portraitTag: '🦔🍂',
        accentColor: '#fbbf24',
        imageUrl: '/cards/hedgehog.jpg',
        quote: '「落葉堆裡暖呼呼的……只要你不突然大聲說話，我就把背上的小葉子分你一片。」'
      },
      trigger: { description: '場上有古樹苗圃且和諧度 >= 20，點擊收集 5 次', requiredClicksOrEvents: 5, minStats: { harmony: 20 }, requiredFacilityIds: ['ancient_tree'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '基礎產出率 +3%', modifiers: { globalBeRateBonus: 0.03 } },
        2: { stars: 2, requiredShards: 2, summary: '基礎產出率 +6%', modifiers: { globalBeRateBonus: 0.06 } },
        3: { stars: 3, requiredShards: 4, summary: '基礎產出率 +10%，離線奇遇明信片機率 +10%', modifiers: { globalBeRateBonus: 0.10, postcardChanceBonus: 0.10 } }
      }
    },
    {
      id: 'tit_bird', code: '#07', name: '山雀', albumId: 'album_forest', rarity: 'R',
      flavor: {
        speaker: '林間山雀',
        portraitTag: '🐦🎵',
        accentColor: '#a3e635',
        imageUrl: '/cards/tit_bird.jpg',
        quote: '「啾啾！枝頭越茂盛，風吹過樹葉的旋律就越清脆呢！」'
      },
      trigger: { description: '綠意 >= 20 且有古樹設施，點擊收集 6 次', requiredClicksOrEvents: 6, minStats: { verdure: 20 }, requiredFacilityIds: ['ancient_tree'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '全場 BE 產出 +4%', modifiers: { globalBeRateBonus: 0.04 } },
        2: { stars: 2, requiredShards: 2, summary: '全場 BE 產出 +8%', modifiers: { globalBeRateBonus: 0.08 } },
        3: { stars: 3, requiredShards: 4, summary: '全場 BE 產出 +12%，升級費用折扣 5%', modifiers: { globalBeRateBonus: 0.12, upgradeCostDiscount: 0.05 } }
      }
    },
    {
      id: 'tree_spirit', code: '#08', name: '樹靈', albumId: 'album_forest', rarity: 'SR',
      flavor: {
        speaker: '古木樹靈',
        portraitTag: '🌳🍃',
        accentColor: '#4ade80',
        imageUrl: '/cards/tree_spirit.jpg',
        quote: '「每一道年輪都記得你細心照料的模樣……就算你暫時離開，森林也會替你守住這份生機。」'
      },
      trigger: { description: '綠意 >= 30 且和諧度 >= 50，觸發林間共鳴 3 次', requiredClicksOrEvents: 3, minStats: { verdure: 30, harmony: 50 }, requiredFacilityIds: ['ancient_tree'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '離線收益上限 +2 小時', modifiers: { offlineCapBonusHours: 2 } },
        2: { stars: 2, requiredShards: 2, summary: '離線收益上限 +4 小時', modifiers: { offlineCapBonusHours: 4 } },
        3: { stars: 3, requiredShards: 4, summary: '離線收益上限 +6 小時，綠意類物件產出 +12%', modifiers: { offlineCapBonusHours: 6, categoryBeBonus: { flora: 0.12 } } }
      }
    },
    {
      id: 'firefly', code: '#09', name: '螢火蟲', albumId: 'album_starlight', rarity: 'N',
      flavor: {
        speaker: '螢火蟲',
        portraitTag: '✨🪲',
        accentColor: '#fde047',
        imageUrl: '/cards/firefly.jpg',
        quote: '「天色暗下來的時候別怕，我們會提著小小的光點在水邊等你。」'
      },
      trigger: { description: '夜間、雨夜或極光氛圍下，靈氣 >= 8 且水氣 >= 8，點擊收集 5 次', requiredClicksOrEvents: 5, minStats: { aether: 8, moisture: 8 }, requiredAmbience: ['night', 'rain_night', 'aurora_night'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '靈氣類物件產出 +5%', modifiers: { categoryBeBonus: { light: 0.05 } } },
        2: { stars: 2, requiredShards: 2, summary: '靈氣類物件產出 +10%', modifiers: { categoryBeBonus: { light: 0.10 } } },
        3: { stars: 3, requiredShards: 4, summary: '靈氣類物件產出 +15%，訪客刷新率 +10%', modifiers: { categoryBeBonus: { light: 0.15 }, visitorSpawnBonus: 0.10 } }
      }
    },
    {
      id: 'lantern_wisp', code: '#10', name: '提燈山靈', albumId: 'album_starlight', rarity: 'R',
      flavor: {
        speaker: '提燈山靈',
        portraitTag: '🏮👻',
        accentColor: '#f59e0b',
        imageUrl: '/cards/lantern_wisp.jpg',
        quote: '「雨夜裡的燈火最容易吸引迷路的小精靈了，今晚也把燈芯點亮吧？」'
      },
      trigger: { description: '雨夜氛圍下有燈籠設施且靈氣 >= 15，點擊收集 6 次', requiredClicksOrEvents: 6, minStats: { aether: 15 }, requiredAmbience: ['rain_night'], requiredFacilityIds: ['lantern'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '和諧度加成上限升至 +55%', modifiers: { harmonyBonusCapOverride: 0.55 } },
        2: { stars: 2, requiredShards: 2, summary: '和諧度加成上限升至 +60%', modifiers: { harmonyBonusCapOverride: 0.60 } },
        3: { stars: 3, requiredShards: 4, summary: '和諧度加成上限升至 +68%，全場 BE 產出 +6%', modifiers: { harmonyBonusCapOverride: 0.68, globalBeRateBonus: 0.06 } }
      }
    },
    {
      id: 'stardust_moth', code: '#11', name: '星塵夜蛾', albumId: 'album_starlight', rarity: 'SR',
      flavor: {
        speaker: '星塵夜蛾',
        portraitTag: '🦋🌌',
        accentColor: '#818cf8',
        imageUrl: '/cards/stardust_moth.jpg',
        quote: '「翅膀上落下的不是灰塵，是昨夜星光凝結成的秘密信箋。」'
      },
      trigger: { description: '夜間、雨夜或極光氛圍下靈氣 >= 24 且和諧度 >= 60，觸發星光事件 3 次', requiredClicksOrEvents: 3, minStats: { aether: 24, harmony: 60 }, requiredAmbience: ['night', 'rain_night', 'aurora_night'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '離線效率 +4%', modifiers: { offlineEfficiencyBonus: 0.04 } },
        2: { stars: 2, requiredShards: 2, summary: '離線效率 +8%', modifiers: { offlineEfficiencyBonus: 0.08 } },
        3: { stars: 3, requiredShards: 4, summary: '離線效率 +12%，離線明信片機率 +25%', modifiers: { offlineEfficiencyBonus: 0.12, postcardChanceBonus: 0.25 } }
      }
    },
    {
      id: 'nightfall_guardian', code: '#12', name: '夜空守護者', albumId: 'album_starlight', rarity: 'SSR',
      flavor: {
        speaker: '夜空守護者',
        portraitTag: '🌙👑',
        accentColor: '#c084fc',
        imageUrl: '/cards/nightfall_guardian.jpg',
        quote: '「這座玻璃瓶裡的小小宇宙，正因為你的每次凝望而閃閃發亮。」'
      },
      trigger: { description: '至少解鎖 8 張卡片，且夜間/極光下靈氣 >= 30、綠意 >= 25、水氣 >= 25', requiredClicksOrEvents: 1, minStats: { aether: 30, verdure: 25, moisture: 25 }, requiredAmbience: ['night', 'rain_night', 'aurora_night'], minUnlockedCards: 8 },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '全場 BE +8%，離線效率 +5%', modifiers: { globalBeRateBonus: 0.08, offlineEfficiencyBonus: 0.05 } },
        2: { stars: 2, requiredShards: 2, summary: '全場 BE +15%，離線效率 +8%', modifiers: { globalBeRateBonus: 0.15, offlineEfficiencyBonus: 0.08 } },
        3: { stars: 3, requiredShards: 4, summary: '全場 BE +25%，離線效率 +12%，解鎖極光夜空氛圍', modifiers: { globalBeRateBonus: 0.25, offlineEfficiencyBonus: 0.12, unlocksAmbience: 'aurora_night' } }
      }
    },

    // === 苔原微光 新增 4 張精靈卡 (#13 ~ #16) ===
    {
      id: 'tundra_water_nymph', code: '#13', name: '苔原水精靈', albumId: 'album_tundra', rarity: 'R',
      flavor: {
        speaker: '苔原水精靈',
        portraitTag: '💧🌿',
        accentColor: '#2dd4bf',
        imageUrl: '/cards/tundra_water_nymph.jpg',
        quote: '「泉水與青苔呼吸的節奏很輕……只要閉上眼，就能聽見水流在說故事。」'
      },
      trigger: { description: '水氣 >= 15，累計點擊氣泡 5 次', requiredClicksOrEvents: 5, minStats: { moisture: 15 } },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '水氣類物件產出 +6%', modifiers: { categoryBeBonus: { water: 0.06 } } },
        2: { stars: 2, requiredShards: 2, summary: '水氣類物件產出 +12%', modifiers: { categoryBeBonus: { water: 0.12 } } },
        3: { stars: 3, requiredShards: 4, summary: '水氣類物件產出 +18%，訪客刷新率 +10%', modifiers: { categoryBeBonus: { water: 0.18 }, visitorSpawnBonus: 0.10 } }
      }
    },
    {
      id: 'frost_crystal_fairy', code: '#14', name: '冰晶小仙子', albumId: 'album_tundra', rarity: 'R',
      flavor: {
        speaker: '冰晶小仙子',
        portraitTag: '❄️🧚',
        accentColor: '#7dd3fc',
        imageUrl: '/cards/frost_crystal_fairy.jpg',
        quote: '「這顆不會融化的小水珠送給你，握在手心裡會涼涼的、很安心喔！」'
      },
      trigger: { description: '霧靄晨曦或雨夜氛圍下，水氣 >= 20，點擊收集 5 次', requiredClicksOrEvents: 5, minStats: { moisture: 20 }, requiredAmbience: ['misty_dawn', 'rain_night'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '離線效率 +4%', modifiers: { offlineEfficiencyBonus: 0.04 } },
        2: { stars: 2, requiredShards: 2, summary: '離線效率 +8%', modifiers: { offlineEfficiencyBonus: 0.08 } },
        3: { stars: 3, requiredShards: 4, summary: '離線效率 +12%，水氣類物件產出 +10%', modifiers: { offlineEfficiencyBonus: 0.12, categoryBeBonus: { water: 0.10 } } }
      }
    },
    {
      id: 'mist_brook_singer', code: '#15', name: '霧溪歌姬', albumId: 'album_tundra', rarity: 'SR',
      flavor: {
        speaker: '霧溪歌姬',
        portraitTag: '🎶🌊',
        accentColor: '#38bdf8',
        imageUrl: '/cards/mist_brook_singer.jpg',
        quote: '「晨霧還沒散去的時候，我的歌聲會順著溪流傳到整座玻璃瓶的每一個角落。」'
      },
      trigger: { description: '霧靄晨曦氛圍下，水氣 >= 26 且和諧度 >= 35，觸發事件 3 次', requiredClicksOrEvents: 3, minStats: { moisture: 26, harmony: 35 }, requiredAmbience: ['misty_dawn'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '和諧度上限 +15，明信片機率 +8%', modifiers: { harmonyCapBonus: 15, postcardChanceBonus: 0.08 } },
        2: { stars: 2, requiredShards: 2, summary: '和諧度上限 +25，明信片機率 +15%', modifiers: { harmonyCapBonus: 25, postcardChanceBonus: 0.15 } },
        3: { stars: 3, requiredShards: 4, summary: '和諧度上限 +40，明信片機率 +22%', modifiers: { harmonyCapBonus: 40, postcardChanceBonus: 0.22 } }
      }
    },
    {
      id: 'springheart_spirit', code: '#16', name: '泉心聖靈', albumId: 'album_tundra', rarity: 'SSR',
      flavor: {
        speaker: '泉心聖靈',
        portraitTag: '💠👑',
        accentColor: '#06b6d4',
        imageUrl: '/cards/springheart_spirit.jpg',
        quote: '「清澈的水源映照著你溫柔的目光……願這座微森永遠保有最初的純淨。」'
      },
      trigger: { description: '至少解鎖 10 張卡片，且水氣 >= 35、和諧度 >= 55', requiredClicksOrEvents: 1, minStats: { moisture: 35, harmony: 55 }, minUnlockedCards: 10 },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '水氣類 +15%，全場 BE +6%', modifiers: { categoryBeBonus: { water: 0.15 }, globalBeRateBonus: 0.06 } },
        2: { stars: 2, requiredShards: 2, summary: '水氣類 +25%，全場 BE +12%', modifiers: { categoryBeBonus: { water: 0.25 }, globalBeRateBonus: 0.12 } },
        3: { stars: 3, requiredShards: 4, summary: '水氣類 +35%，全場 BE +20%', modifiers: { categoryBeBonus: { water: 0.35 }, globalBeRateBonus: 0.20 } }
      }
    },

    // === 林間絮語 新增 4 張精靈卡 (#17 ~ #20) ===
    {
      id: 'leaf_flute_pixie', code: '#17', name: '葉笛精靈', albumId: 'album_forest', rarity: 'R',
      flavor: {
        speaker: '葉笛精靈',
        portraitTag: '🍃🎶',
        accentColor: '#4ade80',
        imageUrl: '/cards/leaf_flute_pixie.jpg',
        quote: '「這片嫩葉吹出來的音符，連最害羞的林間小精靈都會忍不住探頭呢！」'
      },
      trigger: { description: '綠意 >= 16，累計點擊氣泡 5 次', requiredClicksOrEvents: 5, minStats: { verdure: 16 } },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '綠意類物件產出 +6%', modifiers: { categoryBeBonus: { flora: 0.06 } } },
        2: { stars: 2, requiredShards: 2, summary: '綠意類物件產出 +12%', modifiers: { categoryBeBonus: { flora: 0.12 } } },
        3: { stars: 3, requiredShards: 4, summary: '綠意類物件產出 +18%，全場 BE 產出 +5%', modifiers: { categoryBeBonus: { flora: 0.18 }, globalBeRateBonus: 0.05 } }
      }
    },
    {
      id: 'flower_crown_sylph', code: '#18', name: '花冠小妖精', albumId: 'album_forest', rarity: 'R',
      flavor: {
        speaker: '花冠小妖精',
        portraitTag: '🌼🧚',
        accentColor: '#a3e635',
        imageUrl: '/cards/flower_crown_sylph.jpg',
        quote: '「今天編的花環特別香，偷偷戴在古樹的樹枝上，應該不會被發現吧？」'
      },
      trigger: { description: '白天或霧靄晨曦氛圍下，綠意 >= 22，點擊收集 5 次', requiredClicksOrEvents: 5, minStats: { verdure: 22 }, requiredAmbience: ['day', 'misty_dawn'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '升級費用折扣 4%', modifiers: { upgradeCostDiscount: 0.04 } },
        2: { stars: 2, requiredShards: 2, summary: '升級費用折扣 8%', modifiers: { upgradeCostDiscount: 0.08 } },
        3: { stars: 3, requiredShards: 4, summary: '升級費用折扣 12%，綠意類產出 +10%', modifiers: { upgradeCostDiscount: 0.12, categoryBeBonus: { flora: 0.10 } } }
      }
    },
    {
      id: 'amber_sap_spirit', code: '#19', name: '琥珀樹脂使者', albumId: 'album_forest', rarity: 'SR',
      flavor: {
        speaker: '琥珀樹脂使者',
        portraitTag: '🍯🌳',
        accentColor: '#f59e0b',
        imageUrl: '/cards/amber_sap_spirit.jpg',
        quote: '「金黃色的樹汁把陽光都封存起來了，就算在黃昏裡也能散發暖意。」'
      },
      trigger: { description: '暮色黃昏氛圍下，綠意 >= 28 且和諧度 >= 40，觸發事件 3 次', requiredClicksOrEvents: 3, minStats: { verdure: 28, harmony: 40 }, requiredAmbience: ['dusk'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '離線收益上限 +3 小時', modifiers: { offlineCapBonusHours: 3 } },
        2: { stars: 2, requiredShards: 2, summary: '離線收益上限 +6 小時', modifiers: { offlineCapBonusHours: 6 } },
        3: { stars: 3, requiredShards: 4, summary: '離線收益上限 +10 小時，全場 BE +8%', modifiers: { offlineCapBonusHours: 10, globalBeRateBonus: 0.08 } }
      }
    },
    {
      id: 'sylvan_flora_deity', code: '#20', name: '森羅花神', albumId: 'album_forest', rarity: 'SSR',
      flavor: {
        speaker: '森羅花神',
        portraitTag: '🌸👑',
        accentColor: '#22c55e',
        imageUrl: '/cards/sylvan_flora_deity.jpg',
        quote: '「萬千花葉因你的耐心而綻放……整片森林的呼吸，此刻正與你同頻。」'
      },
      trigger: { description: '至少解鎖 10 張卡片，且綠意 >= 36、和諧度 >= 55', requiredClicksOrEvents: 1, minStats: { verdure: 36, harmony: 55 }, minUnlockedCards: 10 },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '綠意類 +15%，全場 BE +6%', modifiers: { categoryBeBonus: { flora: 0.15 }, globalBeRateBonus: 0.06 } },
        2: { stars: 2, requiredShards: 2, summary: '綠意類 +25%，全場 BE +12%', modifiers: { categoryBeBonus: { flora: 0.25 }, globalBeRateBonus: 0.12 } },
        3: { stars: 3, requiredShards: 4, summary: '綠意類 +35%，全場 BE +20%', modifiers: { categoryBeBonus: { flora: 0.35 }, globalBeRateBonus: 0.20 } }
      }
    },

    // === 星夜精靈 新增 4 張精靈卡 (#21 ~ #24) ===
    {
      id: 'stardust_witchlet', code: '#21', name: '星屑小魔女', albumId: 'album_starlight', rarity: 'R',
      flavor: {
        speaker: '星屑小魔女',
        portraitTag: '🧙‍♀️✨',
        accentColor: '#818cf8',
        imageUrl: '/cards/stardust_witchlet.jpg',
        quote: '「咳咳、我才沒有迷路呢！只是順便來幫你的燈籠加一點點星塵魔法而已！」'
      },
      trigger: { description: '星夜或極光氛圍下，靈氣 >= 14，點擊收集 5 次', requiredClicksOrEvents: 5, minStats: { aether: 14 }, requiredAmbience: ['night', 'aurora_night'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '靈氣類物件產出 +6%', modifiers: { categoryBeBonus: { light: 0.06 } } },
        2: { stars: 2, requiredShards: 2, summary: '靈氣類物件產出 +12%', modifiers: { categoryBeBonus: { light: 0.12 } } },
        3: { stars: 3, requiredShards: 4, summary: '靈氣類物件產出 +18%，訪客刷新率 +10%', modifiers: { categoryBeBonus: { light: 0.18 }, visitorSpawnBonus: 0.10 } }
      }
    },
    {
      id: 'moonshadow_cat_spirit', code: '#22', name: '月影貓靈', albumId: 'album_starlight', rarity: 'R',
      flavor: {
        speaker: '月影貓靈',
        portraitTag: '🐱🌙',
        accentColor: '#a78bfa',
        imageUrl: '/cards/moonshadow_cat_spirit.jpg',
        quote: '「喵……月亮升起來之後，這座玻璃瓶裡最安靜的屋頂歸我巡邏喔。」'
      },
      trigger: { description: '星夜或極光氛圍下，靈氣 >= 18 且和諧度 >= 30，點擊收集 5 次', requiredClicksOrEvents: 5, minStats: { aether: 18, harmony: 30 }, requiredAmbience: ['night', 'aurora_night'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '明信片掉落機率 +10%', modifiers: { postcardChanceBonus: 0.10 } },
        2: { stars: 2, requiredShards: 2, summary: '明信片掉落機率 +18%', modifiers: { postcardChanceBonus: 0.18 } },
        3: { stars: 3, requiredShards: 4, summary: '明信片掉落機率 +28%，每日首登贈 200 BE', modifiers: { postcardChanceBonus: 0.28, dailyLoginBonusBe: 200 } }
      }
    },
    {
      id: 'aurora_dancer_spirit', code: '#23', name: '極光舞者', albumId: 'album_starlight', rarity: 'SR',
      flavor: {
        speaker: '極光舞者',
        portraitTag: '🌌💃',
        accentColor: '#34d399',
        imageUrl: '/cards/aurora_dancer_spirit.jpg',
        quote: '「當光帶在夜空劃出弧線時，整座瓶中森林都披上了星河的披風。」'
      },
      trigger: { description: '星夜或極光氛圍下靈氣 >= 22 且和諧度 >= 55，觸發事件 3 次', requiredClicksOrEvents: 3, minStats: { aether: 22, harmony: 55 }, requiredAmbience: ['night', 'aurora_night'] },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '全場 BE 產出 +6%，離線效率 +4%', modifiers: { globalBeRateBonus: 0.06, offlineEfficiencyBonus: 0.04 } },
        2: { stars: 2, requiredShards: 2, summary: '全場 BE 產出 +11%，離線效率 +7%', modifiers: { globalBeRateBonus: 0.11, offlineEfficiencyBonus: 0.07 } },
        3: { stars: 3, requiredShards: 4, summary: '全場 BE 產出 +16%，解鎖極光夜空氛圍', modifiers: { globalBeRateBonus: 0.16, unlocksAmbience: 'aurora_night' } }
      }
    },
    {
      id: 'astral_bottle_oracle', code: '#24', name: '瓶中星穹使徒', albumId: 'album_starlight', rarity: 'SSR',
      flavor: {
        speaker: '瓶中星穹使徒',
        portraitTag: '🔮🌠',
        accentColor: '#e879f9',
        imageUrl: '/cards/astral_bottle_oracle.jpg',
        quote: '「每一顆落進瓶中的微光，都是你與這座小小世界共同寫下的星象。」'
      },
      trigger: { description: '至少解鎖 14 張卡片，且極光夜空下靈氣 >= 32、和諧度 >= 65', requiredClicksOrEvents: 1, minStats: { aether: 32, harmony: 65 }, requiredAmbience: ['aurora_night'], minUnlockedCards: 14 },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '全場 BE +12%，靈氣類 +15%', modifiers: { globalBeRateBonus: 0.12, categoryBeBonus: { light: 0.15 } } },
        2: { stars: 2, requiredShards: 2, summary: '全場 BE +20%，靈氣類 +25%', modifiers: { globalBeRateBonus: 0.20, categoryBeBonus: { light: 0.25 } } },
        3: { stars: 3, requiredShards: 4, summary: '全場 BE +30%，靈氣類 +35%', modifiers: { globalBeRateBonus: 0.30, categoryBeBonus: { light: 0.35 } } }
      }
    },
    {
      id: 'nine_tailed_fox', code: '#25', name: '九尾狐', albumId: 'album_starlight', rarity: 'R',
      flavor: {
        speaker: '九尾狐',
        portraitTag: '🦊🍁',
        accentColor: '#ed936f',
        imageUrl: '/cards/nine_tailed_fox.jpg',
        quote: '「別急著抓住那點光。你把手放低一點，牠自己就會飛過來。」'
      },
      trigger: {
        description: '暮色黃昏中同時有古木與泉眼；收下九尾狐氣泡 3 次',
        requiredAmbience: ['dusk'], requiredFacilityIds: ['ancient_tree', 'spring'], requiredClicksOrEvents: 3
      },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '收藏白狐立繪《秋溪逐光》', modifiers: {} },
        2: { stars: 2, requiredShards: 2, summary: '向人形立繪再靠近一步', modifiers: {} },
        3: { stars: 3, requiredShards: 4, summary: '解鎖人形立繪《捧住一點秋光》', modifiers: {} }
      }
    },
    {
      id: 'fenrir', code: '#26', name: '芬里爾', albumId: 'album_starlight', rarity: 'R',
      flavor: {
        speaker: '芬里爾', portraitTag: '🐺❄️', accentColor: '#a4d8ee',
        imageUrl: '/cards/fenrir.jpg',
        quote: '「先別替我解開。等雪停了，我想試試自己來。」'
      },
      trigger: {
        description: '星夜靜謐或極光夜空，讓泉眼與古木上下或左右相鄰，收下泉邊的芬里爾氣泡。',
        requiredAmbience: ['night', 'aurora_night'],
        adjacentFacilities: { anchor: 'spring', neighbor: 'ancient_tree' },
        requiredClicksOrEvents: 1
      },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '收藏雪白狼立繪《月下初見》', modifiers: {} },
        2: { stars: 2, requiredShards: 1, summary: '銀絲鬆了一些，再去泉邊看看。', modifiers: {} },
        3: { stars: 3, requiredShards: 2, summary: '解鎖人形立繪《銀絲鬆開之後》', modifiers: {} }
      }
    },
    {
      id: 'dream_tapir', code: '#27', name: '夢貘', albumId: 'album_starlight', rarity: 'SR',
      flavor: { speaker: '夢貘', portraitTag: '🐾', accentColor: '#b8a0d9',
        imageUrl: '/cards/dream_tapir.jpg', quote: '「夢裡沒說完的話，就先借我收一晚吧。」' },
      trigger: { description: '星夜靜謐時，在生態小屋旁等夢貘露面。', requiredClicksOrEvents: 1 },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '已在星夜遇見夢貘，開啟靜觀，看牠把夢霧收進提燈。', modifiers: {} },
        2: { stars: 2, requiredShards: 0, summary: '已在星夜遇見夢貘，開啟靜觀，看牠把夢霧收進提燈。', modifiers: {} },
        3: { stars: 3, requiredShards: 0, summary: '解鎖人形立繪《收夢的守夜人》', modifiers: {} }
      }
    },
    {
      id: 'qingluan', code: '#28', name: '青鸞', albumId: 'album_starlight', rarity: 'SR',
      flavor: { speaker: '青鸞', portraitTag: '🪶', accentColor: '#6dc5af',
        imageUrl: '/cards/qingluan.jpg', quote: '「這片葉子還帶著雨，要不要夾進信裡？」' },
      trigger: { description: '在雲巢瓶讓兩朵雲重疊下雨，再分開雲朵，看看屋簷。', requiredClicksOrEvents: 1 },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '再次在雲巢瓶製造局部小雨，雨停後看青鸞把濕葉夾進信封。', modifiers: {} },
        2: { stars: 2, requiredShards: 0, summary: '再次在雲巢瓶製造局部小雨，雨停後看青鸞把濕葉夾進信封。', modifiers: {} },
        3: { stars: 3, requiredShards: 0, summary: '解鎖人形立繪《雲端送信人》', modifiers: {} }
      }
    },
    {
      id: 'luoji', code: '#29', name: '螺姬', albumId: 'album_starlight', rarity: 'SR',
      flavor: { speaker: '螺姬', portraitTag: '🐚', accentColor: '#e5a88d',
        imageUrl: '/cards/luoji.jpg', quote: '「潮水還沒回來，來看看今天的魚群。」' },
      trigger: { description: '在潮汐瓶的低潮，找潮痕石與潮水池旁推著殼的螺姬。', requiredClicksOrEvents: 1 },
      starBonuses: {
        1: { stars: 1, requiredShards: 0, summary: '切到高潮，看看螺姬把殼搬去哪。', modifiers: {} },
        2: { stars: 2, requiredShards: 0, summary: '看過螺姬搬家了。再切回低潮，看看淺灘的魚群。', modifiers: {} },
        3: { stars: 3, requiredShards: 0, summary: '解鎖人形立繪《把家帶到潮線以上》', modifiers: {} }
      }
    }
  ] satisfies MemoryCardDefinition[]
};
