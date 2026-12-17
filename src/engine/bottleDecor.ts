export type DecorBottle = 'original' | 'second';
type Slot = 'base' | 'frame';
export type AnimatedStyle = 'christmas' | 'rgb';
interface Item { id: string; label: string; cost: number; animation?: AnimatedStyle }
export const ANIMATED_STYLES = {
  christmas: { title: '耶誕雪夜', base: 'christmas_base', frame: 'christmas_frame',
    detail: '松枝暖燈與細雪，雪橇偶爾飛過。開啟聲音可聽到幾聲清脆的《叮叮噹》。' },
  rgb: { title: '電競 RGB', base: 'rgb_base', frame: 'rgb_frame',
    detail: '霧黑機身與光帶，青藍、紫紅慢慢流過瓶景外緣，不閃爍。' }
} as const;
interface Ornament extends Item { icon: string; seasonal?: true; crafted?: true; christmas?: true; span?: 2 }
export interface SceneCard { id: string; bottle: DecorBottle; bottleName: string; takenAt: number; image: string }
export const FACILITY_SKINS = [
  { id: 'celadon_moon_pool', facility: 'spring', label: '青瓷月池', cost: 18000, icon: '🏺', detail: '泉眼外觀；雨夜浮出青白釉面倒影。' },
  { id: 'firefly_paper_lantern', facility: 'lantern', label: '螢火紙燈', cost: 20000, icon: '🏮', detail: '暖燈外觀；夜色裡看得見紙罩與細小螢光。' },
  { id: 'birch_dusk_bough', facility: 'ancient_tree', label: '白樺暮枝', cost: 24000, icon: '🌿', detail: '古木外觀；黃昏將白樺樹冠染成琥珀色。' }
] as const;
export type FacilitySkinId = (typeof FACILITY_SKINS)[number]['id'];
export type FacilitySkinSlot = (typeof FACILITY_SKINS)[number]['facility'];
export type FacilitySkinStyle = Partial<Record<FacilitySkinSlot, FacilitySkinId>>;

export const CHRISTMAS_TREE = 'christmas_grand_tree';
export type OrnamentCell = { x: number; y: number };
export type GardenOrnament = OrnamentCell & { id: string };
export interface BottleStyling { facilitySkins?: FacilitySkinStyle; base: string; frame: string; ornaments: GardenOrnament[]; featuredCardId?: string }
export interface BottleDecor {
  owned: Record<Slot, string[]>;
  ownedFacilitySkins?: FacilitySkinId[];
  bottles: Partial<Record<DecorBottle, BottleStyling>>;
  cards: SceneCard[];
}
export const BASES: readonly Item[] = [
  { id: 'none', label: '原始底座', cost: 0 }, { id: 'wood', label: '深色木座', cost: 1200 }, { id: 'stone', label: '青石底座', cost: 2000 },
  { id: 'porcelain', label: '青釉陶座', cost: 1800 }, { id: 'rootwood', label: '盤根木座', cost: 2600 },
  { id: 'gilt_basalt', label: '金繕玄岩座', cost: 3600 }, { id: 'tidal_sandstone', label: '潮紋砂岩座', cost: 3100 },
  { id: ANIMATED_STYLES.christmas.base, label: '耶誕雪夜底座', cost: 85000, animation: 'christmas' },
  { id: ANIMATED_STYLES.rgb.base, label: '電競 RGB 底座', cost: 100000, animation: 'rgb' }
];
export const FRAMES: readonly Item[] = [
  { id: 'none', label: '原始瓶框', cost: 0 }, { id: 'mist', label: '霧面瓶框', cost: 1600 }, { id: 'moon', label: '月紋瓶框', cost: 2800 },
  { id: 'amber', label: '琥珀瓶框', cost: 2400 },
  { id: 'ivy', label: '藤蔓瓶框', cost: 1900 }, { id: 'prism', label: '稜光瓶框', cost: 3400 },
  { id: 'dew_rim', label: '凝露瓶框', cost: 3200 }, { id: 'maple_rim', label: '楓影瓶框', cost: 2900 },
  { id: ANIMATED_STYLES.christmas.frame, label: '耶誕雪夜瓶框', cost: 125000, animation: 'christmas' },
  { id: ANIMATED_STYLES.rgb.frame, label: '電競 RGB 瓶框', cost: 150000, animation: 'rgb' }
];
export const ORNAMENTS: readonly Ornament[] = [
  { id: 'step', label: '踏石', cost: 90, icon: '🪨' },
  { id: 'leaf', label: '落葉', cost: 50, icon: '🍂' },
  { id: 'sign', label: '小木牌', cost: 160, icon: '🪧' },
  { id: 'lily_bowl', label: '夏・睡蓮缸', cost: 180, icon: '🪷', seasonal: true },
  { id: 'persimmon_basket', label: '秋・柿籃', cost: 240, icon: '🧺', seasonal: true },
  { id: 'frost_twigs', label: '冬・霜枝', cost: 320, icon: '❄️', seasonal: true },
  { id: 'fern_pot', label: '蕨芽盆', cost: 140, icon: '🌿', crafted: true },
  { id: 'birch_bench', label: '白樺小椅', cost: 220, icon: '🪑', crafted: true },
  { id: 'ceramic_basin', label: '青釉水缽', cost: 260, icon: '💧', crafted: true },
  { id: 'wind_chimes', label: '竹風鈴', cost: 280, icon: '🎐', crafted: true },
  { id: 'mushroom_stones', label: '菌菇石景', cost: 340, icon: '🍄', crafted: true },
  { id: 'paper_lantern', label: '星紙燈', cost: 420, icon: '🏮', crafted: true },
  { id: 'blue_hydrangea', label: '森藍繡球', cost: 380, icon: '🪻', crafted: true },
  { id: 'rain_gauge', label: '銅杯雨量器', cost: 520, icon: '🌧️', crafted: true },
  { id: 'acorn_feeder', label: '橡果鳥食盤', cost: 460, icon: '🌰', crafted: true },
  { id: 'driftwood_boat', label: '漂木小舟', cost: 560, icon: '⛵', crafted: true },
  { id: CHRISTMAS_TREE, label: '大聖誕樹', cost: 48000, icon: '🎄', christmas: true, span: 2 },
  { id: 'christmas_snowman', label: '迎賓雪人', cost: 3600, icon: '⛄', christmas: true },
  { id: 'christmas_wreath', label: '紅結松枝花環', cost: 3200, icon: '🎀', christmas: true },
  { id: 'christmas_arch', label: '金鈴拱門', cost: 6800, icon: '🔔', christmas: true },
  { id: 'christmas_nutcracker', label: '胡桃鉗衛兵', cost: 4200, icon: '💂', christmas: true },
  { id: 'christmas_candy', label: '糖果杖小徑', cost: 2800, icon: '🍬', christmas: true },
  { id: 'christmas_gingerbread', label: '薑餅小屋', cost: 7500, icon: '🍪', christmas: true },
  { id: 'christmas_gifts', label: '緞帶禮物堆', cost: 3900, icon: '🎁', christmas: true },
  { id: 'christmas_sleigh', label: '馴鹿雪橇', cost: 8800, icon: '🦌', christmas: true },
  { id: 'christmas_candle', label: '雪夜燭燈', cost: 3400, icon: '🕯️', christmas: true },
  { id: 'christmas_mailbox', label: '雪地郵筒', cost: 4200, icon: '📮', christmas: true }
];
export const POSTCARD_COST = 600;
export const MAX_SCENE_CARDS = 6;

export type DecorAction =
  | { type: 'style'; slot: Slot; id: string }
  | { type: 'facilitySkin'; facility: FacilitySkinSlot; id: FacilitySkinId | null }
  | { type: 'place'; id: string; x: number; y: number }
  | { type: 'remove'; x: number; y: number }
  | { type: 'print'; card: SceneCard }
  | { type: 'discard'; id: string }
  | { type: 'feature'; id: string | null };

const bottles = ['original', 'second'] as const;
const catalog = { base: BASES, frame: FRAMES };
const defaults = (): BottleStyling => ({ base: 'none', frame: 'none', ornaments: [] });
const obj = (x: unknown): Record<string, unknown> => x && typeof x === 'object' ? x as Record<string, unknown> : {};
const list = (x: unknown): unknown[] => Array.isArray(x) ? x : [];
const validCell = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < 8;

export function ornamentSpan(id: string): 1 | 2 {
  return id === CHRISTMAS_TREE ? 2 : 1;
}

export function ornamentCovers(piece: GardenOrnament, cell: OrnamentCell): boolean {
  const size = ornamentSpan(piece.id);
  return cell.x >= piece.x && cell.x < piece.x + size && cell.y >= piece.y && cell.y < piece.y + size;
}

export function ornamentCells(piece: GardenOrnament): OrnamentCell[] {
  const { x,y } = piece;
  return ornamentSpan(piece.id) === 2 ? [{x,y},{x:x+1,y},{x,y:y+1},{x:x+1,y:y+1}] : [{x,y}];
}

export function ornamentPlacementIssue(piece: GardenOrnament, ornaments: readonly GardenOrnament[],
  facilities: readonly OrnamentCell[] = []): string | undefined {
  const item = ORNAMENTS.find(it => it.id === piece.id);
  if (!item || !validCell(piece.x) || !validCell(piece.y)) return '不能放在這裡。';
  const cells = ornamentCells(piece);
  if (cells.some(({x,y}) => !validCell(x) || !validCell(y))) return '大聖誕樹需要完整的 2×2 空地，不能超出瓶景。';
  if (facilities.some(cell => ornamentCovers(piece,cell))) return item.span ?
    '這 4 格裡有設施，請找完整的 2×2 空地。' : '請選沒有設施的格子。';
  if (ornaments.some(other => cells.some(cell => ornamentCovers(other,cell)))) return item.span ?
    '這 4 格裡已有小物，請找完整的 2×2 空地。' : '這格已經有小物。';
}

export function layoutHitsLargeOrnament(ornaments: readonly GardenOrnament[], cells: readonly OrnamentCell[]): boolean {
  return ornaments.some(piece => ornamentSpan(piece.id) > 1 && cells.some(cell => ornamentCovers(piece,cell)));
}

function cardFrom(raw: unknown): SceneCard | undefined {
  const { id, bottle, bottleName, takenAt, image } = obj(raw);
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(id) ||
      (bottle !== 'original' && bottle !== 'second') || typeof bottleName !== 'string' ||
      typeof takenAt !== 'number' || !Number.isSafeInteger(takenAt) || takenAt < 0 || takenAt > 8.64e15 ||
      typeof image !== 'string' || image.length > 68000 || !image.startsWith('data:image/jpeg;base64,')) return;
  const encoded = image.slice('data:image/jpeg;base64,'.length);
  if (encoded.length < 8 || encoded.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return;
  try {
    const head = atob(encoded.slice(0, 4)), foot = atob(encoded.slice(-8));
    if (!head.startsWith(String.fromCharCode(255, 216, 255)) || !foot.endsWith(String.fromCharCode(255, 217))) return;
  } catch { return; }
  const name = [...bottleName.trim()].slice(0, 32).join('');
  if (name) return { id, bottle, bottleName: name, takenAt, image };
}

export function normalizeDecor(raw: unknown): BottleDecor | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
  const src = obj(raw);
  const owned: BottleDecor['owned'] = { base: [], frame: [] };
  for (const slot of ['base', 'frame'] as const) {
    const ids = new Set(list(obj(src.owned)[slot]));
    owned[slot] = catalog[slot].filter(item => item.cost > 0 && ids.has(item.id)).map(item => item.id);
  }
  const cards: SceneCard[] = [];
  for (const value of list(src.cards)) {
    const card = cardFrom(value);
    if (card && !cards.some(c => c.id === card.id)) cards.push(card);
    if (cards.length === MAX_SCENE_CARDS) break;
  }
  const skinIds = new Set(list(src.ownedFacilitySkins));
  const ownedFacilitySkins = FACILITY_SKINS.filter(skin => skinIds.has(skin.id)).map(skin => skin.id);
  const scenery: BottleDecor['bottles'] = {};
  for (const bottle of bottles) {
    const value = obj(src.bottles)[bottle];
    if (!value || typeof value !== 'object') continue;
    const rawStyle = obj(value), style = defaults();
    for (const slot of ['base', 'frame'] as const) {
      const id = rawStyle[slot];
      if (typeof id === 'string' && owned[slot].includes(id)) style[slot] = id;
    }
    for (const rawOrnament of list(rawStyle.ornaments)) {
      const { id, x, y } = obj(rawOrnament);
      if (typeof id === 'string' && validCell(x) && validCell(y)) {
        const piece = { id,x,y };
        if (!ornamentPlacementIssue(piece,style.ornaments)) style.ornaments.push(piece);
      }
      if (style.ornaments.length === 64) break;
    }
    if (cards.some(c => c.id === rawStyle.featuredCardId && c.bottle === bottle)) style.featuredCardId = rawStyle.featuredCardId as string;
    const facilitySkins: FacilitySkinStyle = {};
    for (const skin of FACILITY_SKINS) {
      if (ownedFacilitySkins.includes(skin.id) && obj(rawStyle.facilitySkins)[skin.facility] === skin.id) {
        facilitySkins[skin.facility] = skin.id;
      }
    }
    if (Object.keys(facilitySkins).length) style.facilitySkins = facilitySkins;
    scenery[bottle] = style;
  }
  return { owned, bottles: scenery, cards, ...(ownedFacilitySkins.length ? { ownedFacilitySkins } : {}) };
}

type Result = { ok: true; decor: BottleDecor; balance: number } | { ok: false; reason: string };
const fail = (reason: string): Result => ({ ok: false, reason });

export function applyDecorAction(current: BottleDecor | undefined, bottle: DecorBottle, balance: number, action: DecorAction, facilities: readonly OrnamentCell[] = []): Result {
  const decor: BottleDecor = normalizeDecor(current) ?? { owned: { base: [], frame: [] }, bottles: {}, cards: [] };
  const style = decor.bottles[bottle] ?? defaults();
  if (!Number.isFinite(balance) || balance < 0) return fail('BE 餘額無效。');
  let cost = 0;
  switch (action.type) {
    case 'style': {
      const item = catalog[action.slot].find(it => it.id === action.id);
      if (!item) return fail('找不到這件瓶架外觀。');
      if (item.cost > 0 && !decor.owned[action.slot].includes(item.id)) {
        cost = item.cost;
        decor.owned[action.slot].push(item.id);
      }
      style[action.slot] = item.id;
      break;
    }
    case 'facilitySkin': {
      const skin = FACILITY_SKINS.find(item => item.facility === action.facility);
      if (!skin || (action.id !== null && action.id !== skin.id)) return fail('找不到這件設施外觀。');
      const equipped = { ...style.facilitySkins };
      if (action.id === null) delete equipped[skin.facility];
      else {
        decor.ownedFacilitySkins ??= [];
        if (!decor.ownedFacilitySkins.includes(skin.id)) {
          cost = skin.cost;
          decor.ownedFacilitySkins.push(skin.id);
        }
        equipped[skin.facility] = skin.id;
      }
      if (Object.keys(equipped).length) style.facilitySkins = equipped;
      else delete style.facilitySkins;
      break;
    }
    case 'place': {
      const issue = ornamentPlacementIssue(action,style.ornaments,facilities);
      if (issue) return fail(issue);
      const item = ORNAMENTS.find(it => it.id === action.id)!;
      cost = item.cost;
      style.ornaments.push({ id: item.id, x: action.x, y: action.y });
      break;
    }
    case 'remove': {
      const i = style.ornaments.findIndex(p => ornamentCovers(p,action));
      if (i < 0) return fail('這格沒有小物。');
      style.ornaments.splice(i, 1);
      break;
    }
    case 'print': {
      const card = cardFrom(action.card);
      if (!card || card.bottle !== bottle) return fail('這張照片無法製成明信片。');
      if (decor.cards.some(c => c.id === card.id)) return fail('這張照片已經印過。');
      if (decor.cards.length >= MAX_SCENE_CARDS) return fail('瓶景明信片已滿。');
      cost = POSTCARD_COST;
      decor.cards.push(card);
      break;
    }
    case 'discard': {
      if (!decor.cards.some(c => c.id === action.id && c.bottle === bottle)) return fail('找不到這張明信片。');
      decor.cards = decor.cards.filter(c => c.id !== action.id);
      if (style.featuredCardId === action.id) delete style.featuredCardId;
      break;
    }
    case 'feature':
      if (action.id === null) delete style.featuredCardId;
      else {
        if (!decor.cards.some(c => c.id === action.id && c.bottle === bottle)) return fail('只能展示這個瓶子的明信片。');
        style.featuredCardId = action.id;
      }
      break;
  }
  if (balance < cost) return fail('BE 不足。');
  decor.bottles[bottle] = style;
  return { ok: true, decor, balance: balance - cost };
}
