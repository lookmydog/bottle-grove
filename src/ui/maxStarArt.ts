export type MaxStarArtState =
  | { status: 'locked' }
  | { status: 'ready'; title: string; imageUrl: string; alt: string };

const MAX_STAR_ART: Readonly<Partial<Record<string, Omit<Extract<MaxStarArtState, { status: 'ready' }>, 'status'>>>> = {
  dream_tapir: { title: '收夢的守夜人', imageUrl: '/art/max-star/dream_tapir-max.jpg', alt: '夢貘化為人形，在夜色裡將紫色夢霧引入提燈' },
  qingluan: { title: '雲端送信人', imageUrl: '/art/max-star/qingluan-max.jpg', alt: '青鸞化為人形，在雲巢屋頂把濕葉收入信封' },
  luoji: { title: '把家帶到潮線以上', imageUrl: '/art/max-star/luoji-max.jpg', alt: '螺姬穿著白布海女裝，在夕陽的淺海提網撈魚' },
  fenrir: {
    title: '銀絲鬆開之後',
    imageUrl: '/art/max-star/fenrir-max.jpg',
    alt: '芬里爾化為人形，側坐雪林的泉邊解開腕上的銀絲，回頭望來'
  },
  nine_tailed_fox: {
    title: '捧住一點秋光',
    imageUrl: '/art/max-star/nine-tailed-fox-max.jpg',
    alt: '九尾狐化成人形，在秋溪邊捧著一點螢火'
  },
  frog_rain: {
    title: '葉傘下的雨歌',
    imageUrl: '/art/max-star/rain-frog-leaf-song.jpg',
    alt: '雨蛙蹲在葉傘下，望著滴入溪中的雨滴與漣漪'
  },
  moonshadow_cat_spirit: {
    title: '泉邊的月影',
    imageUrl: '/art/max-star/moonshadow-spring.jpg',
    alt: '月影貓靈蹲在苔石上，輕觸泉水裡的月亮倒影'
  },
  moss_stone: {
    title: '夜露小徑',
    imageUrl: '/art/max-star/moss-stone-max.jpg',
    alt: '雨後的苔石上，一串露珠映著蕨葉'
  },
  water_strider: {
    title: '踏過碎星',
    imageUrl: '/art/max-star/water-strider-max.jpg',
    alt: '水黽踏過星光倒影，足尖蕩開漣漪'
  },
  dewdrop_sprite: {
    title: '第一滴晨光',
    imageUrl: '/art/max-star/dewdrop-sprite-max.jpg',
    alt: '晨露精靈把一滴朝露送給苔芽'
  },
  red_bellied_squirrel: {
    title: '樹洞裡的秋藏',
    imageUrl: '/art/max-star/red-bellied-squirrel-max.jpg',
    alt: '赤腹松鼠在樹洞裡捧著橡實'
  },
  hedgehog: {
    title: '苔窩裡的午睡',
    imageUrl: '/art/max-star/hedgehog-max.jpg',
    alt: '刺蝟蜷在苔窩裡午睡'
  },
  tit_bird: {
    title: '風來前的枝頭',
    imageUrl: '/art/max-star/tit-bird-max.jpg',
    alt: '山雀在起風的枝頭張開一邊翅膀'
  },
  tree_spirit: {
    title: '年輪的祕密',
    imageUrl: '/art/max-star/tree-spirit-max.jpg',
    alt: '樹靈在古木深處照亮年輪'
  },
  firefly: {
    title: '點亮草尖',
    imageUrl: '/art/max-star/firefly-max.jpg',
    alt: '螢火蟲在細草尖上照亮一滴露珠'
  },
  lantern_wisp: {
    title: '霧橋引路',
    imageUrl: '/art/max-star/lantern-wisp-max.jpg',
    alt: '提燈山靈提著燈走過霧中的小橋'
  },
  stardust_moth: {
    title: '夜花收信',
    imageUrl: '/art/max-star/stardust-moth-max.jpg',
    alt: '星塵夜蛾停在夜間盛開的花上'
  },
  nightfall_guardian: {
    title: '換班前的星門',
    imageUrl: '/art/max-star/nightfall-guardian-max.jpg',
    alt: '夜空守護者在樹拱下等待天亮'
  },
  tundra_water_nymph: {
    title: '凍湖初醒',
    imageUrl: '/art/max-star/tundra-water-nymph-max.jpg',
    alt: '苔原水精靈輕觸逐漸解凍的湖面'
  },
  frost_crystal_fairy: {
    title: '六角霜窗',
    imageUrl: '/art/max-star/frost-crystal-fairy-max.jpg',
    alt: '冰晶小仙子在冰窗上凝出六角霜花'
  },
  mist_brook_singer: {
    title: '霧裡的回聲',
    imageUrl: '/art/max-star/mist-brook-singer-max.jpg',
    alt: '霧溪歌姬坐在霧中石頭上，身旁溪水泛起漣漪'
  },
  springheart_spirit: {
    title: '泉底的回光',
    imageUrl: '/art/max-star/springheart-spirit-max.jpg',
    alt: '泉心聖靈潛到泉底，指尖點亮古石的金紋'
  },
  leaf_flute_pixie: {
    title: '林梢的試音',
    imageUrl: '/art/max-star/leaf-flute-pixie-max.jpg',
    alt: '葉笛精靈站在高枝上迎風吹奏'
  },
  flower_crown_sylph: {
    title: '順流的花冠',
    imageUrl: '/art/max-star/flower-crown-sylph-max.jpg',
    alt: '花冠小妖精在溪邊讓花冠順流漂走'
  },
  amber_sap_spirit: {
    title: '琥珀修枝人',
    imageUrl: '/art/max-star/amber-sap-spirit-max.jpg',
    alt: '琥珀樹脂使者在雨中修補裂開的枝幹'
  },
  sylvan_flora_deity: {
    title: '林冠初花',
    imageUrl: '/art/max-star/sylvan-flora-deity-max.jpg',
    alt: '森羅花神站在盤根上喚開林冠的花'
  },
  stardust_witchlet: {
    title: '屋瓦上的補星課',
    imageUrl: '/art/max-star/stardust-witchlet-max.jpg',
    alt: '星屑小魔女站在屋瓦上用網接住一顆星'
  },
  aurora_dancer_spirit: {
    title: '冰湖上的第一步',
    imageUrl: '/art/max-star/aurora-dancer-spirit-max.jpg',
    alt: '極光舞者在冰湖旋步，腳下留下一道冰痕'
  },
  astral_bottle_oracle: {
    title: '星瓶對位之夜',
    imageUrl: '/art/max-star/astral-bottle-oracle-max.jpg',
    alt: '瓶中星穹使徒轉動觀星台的銅環，讓星瓶投出星圖'
  }
};

export function getMaxStarArt(
  cardId: string, state?: { unlocked: boolean; stars: number }
): MaxStarArtState | undefined {
  if (!state?.unlocked || !Object.hasOwn(MAX_STAR_ART, cardId)) return undefined;
  const art = MAX_STAR_ART[cardId]!;
  return state.stars === 3 ? { status: 'ready', ...art } : { status: 'locked' };
}
