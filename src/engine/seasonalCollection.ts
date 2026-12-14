/** Optional album frames; no connection to card progression, buffs, or the clock. */
export const SEASONAL_PACKET_PRICE = 12_000;
export const SEASONAL_FRAME_PRICE = 18_000;

export type SolarSeason = 'spring' | 'summer' | 'autumn' | 'winter';

const frame = <T extends string>(id: T, name: string, season: SolarSeason, sign: string, caption: string) =>
  ({ id, name, season, sign, caption } as const);

export const SOLAR_TERM_FRAMES = [
  frame('lichun', '立春', 'spring', '芽', '泥土鬆開，第一枚新芽探出頭。'),
  frame('yushui', '雨水', 'spring', '雨', '細雨從玻璃沿滴下，浸潤青苔。'),
  frame('jingzhe', '驚蟄', 'spring', '雷', '遠處一聲春雷，地底傳來細響。'),
  frame('chunfen', '春分', 'spring', '衡', '白晝與夜色各守著半瓶風景。'),
  frame('qingming', '清明', 'spring', '柳', '柳影在清亮的水面輕輕搖晃。'),
  frame('guyu', '穀雨', 'spring', '禾', '一場暖雨，讓小小的禾苗抬頭。'),
  frame('lixia', '立夏', 'summer', '風', '風翻動闊葉，夏天從葉背來了。'),
  frame('xiaoman', '小滿', 'summer', '穎', '穀穗微微低頭，尚未完全成熟。'),
  frame('mangzhong', '芒種', 'summer', '芒', '日光在金色長芒間來回。'),
  frame('xiazhi', '夏至', 'summer', '日', '最長的白晝把瓶口照得通亮。'),
  frame('xiaoshu', '小暑', 'summer', '蟬', '午後一聲蟬鳴，落進瓶中樹影。'),
  frame('dashu', '大暑', 'summer', '荷', '最熱的時節，荷葉底下仍有涼意。'),
  frame('liqiu', '立秋', 'autumn', '梧', '第一片梧桐葉落在小徑上。'),
  frame('chushu', '處暑', 'autumn', '雲', '暑氣退去，留下一道輕薄雲邊。'),
  frame('bailu', '白露', 'autumn', '露', '露滴凝在葉尖，清晨近乎透明。'),
  frame('qiufen', '秋分', 'autumn', '桂', '桂香漫過日夜交界。'),
  frame('hanlu', '寒露', 'autumn', '雁', '雁影掠過涼下來的水邊。'),
  frame('shuangjiang', '霜降', 'autumn', '霜', '晚葉的邊緣薄薄結了一圈白。'),
  frame('lidong', '立冬', 'winter', '松', '初冬透進松枝，綠色還沒有退。'),
  frame('xiaoxue', '小雪', 'winter', '絮', '一點雪絮落在木屋屋簷。'),
  frame('daxue', '大雪', 'winter', '雪', '厚雪蓋住枝條，連風都安靜了。'),
  frame('dongzhi', '冬至', 'winter', '燈', '最長的夜裡，小屋亮著一盞燈。'),
  frame('xiaohan', '小寒', 'winter', '梅', '枝頭只有一朵梅，卻比燈還醒目。'),
  frame('dahan', '大寒', 'winter', '冰', '薄冰有了裂紋，春水在底下等。')
] as const;

export type SolarTermFrameId = (typeof SOLAR_TERM_FRAMES)[number]['id'];
export interface SeasonalCollection { owned: SolarTermFrameId[]; equipped?: SolarTermFrameId }
export type SeasonalAction =
  | { type: 'open' }
  | { type: 'buy'; id: SolarTermFrameId }
  | { type: 'equip'; id: SolarTermFrameId | null };
const ids = new Set<string>(SOLAR_TERM_FRAMES.map((entry) => entry.id));

export function isSolarTermFrameId(value: unknown): value is SolarTermFrameId {
  return typeof value === 'string' && ids.has(value);
}

/** Gate initial portrait requests on the album's existing ownership, not the selected preview. */
export function getOwnedSolarTermPortrait(id: unknown, owned: ReadonlySet<SolarTermFrameId>): string | undefined {
  if (!isSolarTermFrameId(id) || !owned.has(id)) return undefined;
  return '/art/seasonal-portraits/' + id + '.webp';
}

export function normalizeSeasonalCollection(value: unknown): SeasonalCollection | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const raw = value as Partial<SeasonalCollection>;
  const present = new Set(Array.isArray(raw.owned) ? raw.owned.filter(isSolarTermFrameId) : []);
  const owned = SOLAR_TERM_FRAMES.map(({ id }) => id).filter((id) => present.has(id));
  if (!owned.length) return undefined;
  const equipped = isSolarTermFrameId(raw.equipped) && present.has(raw.equipped) ? raw.equipped : undefined;
  return equipped ? { owned, equipped } : { owned };
}

export function applySeasonalPurchase(
  current: SeasonalCollection | undefined,
  balance: number,
  action: SeasonalAction,
  random: () => number = Math.random
): { seasonalCollection: SeasonalCollection; balance: number; frame?: SolarTermFrameId } | null {
  if (!Number.isFinite(balance) || balance < 0) return null;
  const state = normalizeSeasonalCollection(current) ?? { owned: [] };
  if (action.type === 'equip') {
    if (action.id === null) return state.equipped ? { balance, seasonalCollection: { owned: state.owned } } : null;
    if (!state.owned.includes(action.id) || state.equipped === action.id) return null;
    return { balance, seasonalCollection: { ...state, equipped: action.id } };
  }
  const price = action.type === 'open' ? SEASONAL_PACKET_PRICE : SEASONAL_FRAME_PRICE;
  if (balance < price) return null;
  const unowned = SOLAR_TERM_FRAMES.filter(({ id }) => !state.owned.includes(id));
  if (!unowned.length) return null;
  let frame: SolarTermFrameId;
  if (action.type === 'buy') {
    if (!unowned.some(({ id }) => id === action.id)) return null;
    frame = action.id;
  } else {
    const roll = random();
    if (!Number.isFinite(roll) || roll < 0 || roll >= 1) return null;
    frame = unowned[Math.floor(roll * unowned.length)].id;
  }
  return { balance: balance - price, frame, seasonalCollection: { ...state, owned: [...state.owned, frame] } };
}
