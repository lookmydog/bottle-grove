export const TIDAL_SIZE = 8;
export const TIDAL_BOTTLE_COST = 90_000;

export const TIDAL_OBJECTS = {
  pool: { name: '潮水池', detail: '高水位時留下倒影' },
  reed: { name: '銀葉蘆葦', detail: '靠近潮水池時是水中訪客的藏身處' },
  rock: { name: '潮痕石', detail: '退潮後露出石縫' },
  wood: { name: '浮木', detail: '辨認低潮路徑的地標' },
} as const;
export type TidalObject = keyof typeof TIDAL_OBJECTS;
export type Tide = 'low' | 'high';
export interface TidalPoint { x: number; y: number }
export interface TidalTile extends TidalPoint { kind: TidalObject }
export interface TidalBottle { tide: Tide; tiles: TidalTile[] }
export type TidalEdit =
  | { type: 'tide'; tide: Tide }
  | { type: 'place'; at: TidalPoint; kind: TidalObject }
  | { type: 'remove'; at: TidalPoint }
  | { type: 'move'; from: TidalPoint; to: TidalPoint };
export interface TidalEffects {
  hermit?: TidalPoint;
  jelly?: TidalPoint;
  reflections: TidalPoint[];
}

const objectIds = new Set<string>(Object.keys(TIDAL_OBJECTS));
const isKind = (x: unknown): x is TidalObject => typeof x === 'string' && objectIds.has(x);
const isCoordinate = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < TIDAL_SIZE;
const validPoint = ({ x, y }: Partial<TidalPoint>): boolean => isCoordinate(x) && isCoordinate(y);
const same = (a: TidalPoint, b: TidalPoint): boolean => a.x === b.x && a.y === b.y;
const distance = (a: TidalPoint, b: TidalPoint): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const key = ({ x, y }: TidalPoint): number => y * TIDAL_SIZE + x;

export function createTidalBottle(): TidalBottle {
  return {
    tide: 'low',
    tiles: [
      { x: 2, y: 4, kind: 'wood' },
      { x: 3, y: 4, kind: 'rock' },
      { x: 4, y: 4, kind: 'pool' },
      { x: 4, y: 5, kind: 'reed' },
      { x: 1, y: 5, kind: 'rock' },
      { x: 1, y: 6, kind: 'pool' },
      { x: 6, y: 3, kind: 'reed' },
      { x: 6, y: 6, kind: 'wood' },
    ],
  };
}

export function normalizeTidalBottle(raw: unknown): TidalBottle | undefined {
  if (typeof raw !== 'object' || raw === null || !('tiles' in raw) || !Array.isArray(raw.tiles)) return;
  const used = new Set<number>();
  const tiles: TidalTile[] = [];
  for (const tile of raw.tiles.slice(0, 64)) {
    if (!tile || typeof tile !== 'object' || !validPoint(tile) || !isKind(tile.kind) || used.has(key(tile))) continue;
    used.add(key(tile));
    tiles.push({ x: tile.x, y: tile.y, kind: tile.kind });
  }
  return { tide: 'tide' in raw && raw.tide === 'high' ? 'high' : 'low', tiles };
}

export function buyTidalBottle(bottle: TidalBottle | undefined, balance: number): { bottle: TidalBottle; balance: number } | null {
  if (bottle || !Number.isFinite(balance) || balance < TIDAL_BOTTLE_COST) return null;
  return { bottle: createTidalBottle(), balance: balance - TIDAL_BOTTLE_COST };
}

export function editTidalBottle(bottle: TidalBottle, action: TidalEdit): TidalBottle {
  if (action.type === 'tide') return bottle.tide === action.tide ? bottle : { ...bottle, tide: action.tide };
  if (action.type === 'move') {
    if (!validPoint(action.from) || !validPoint(action.to) || same(action.from, action.to)) return bottle;
    if (!bottle.tiles.some(t => same(t, action.from))) return bottle;
    return { ...bottle, tiles: bottle.tiles.map(t => same(t, action.from) ? { ...action.to, kind: t.kind } :
      same(t, action.to) ? { ...action.from, kind: t.kind } : t) };
  }
  if (!validPoint(action.at)) return bottle;
  const current = bottle.tiles.find(t => same(t, action.at));
  if (action.type === 'remove') return current ? { ...bottle, tiles: bottle.tiles.filter(t => t !== current) } : bottle;
  if (!isKind(action.kind) || current?.kind === action.kind) return bottle;
  return { ...bottle, tiles: [...bottle.tiles.filter(t => t !== current), { ...action.at, kind: action.kind }] };
}

export function tideCovers({ x, y }: TidalPoint, tide: Tide): boolean {
  return y >= (tide === 'high' ? (x < 2 ? 5 : x > 5 ? 3 : 4) : (x < 3 ? 7 : x > 5 ? 6 : 7));
}

export function tidalEffects(bottle: TidalBottle): TidalEffects {
  const tiles = [...bottle.tiles].sort((a, b) => key(a) - key(b));
  const pools = tiles.filter(t => t.kind === 'pool');
  const wet = (t: TidalPoint) => tideCovers(t, bottle.tide);
  if (bottle.tide === 'low') {
    const hermit = tiles.find(t => t.kind === 'rock' && !wet(t) &&
      pools.some(p => distance(t, p) === 1) &&
      tiles.some(w => w.kind === 'wood' && !wet(w) && distance(t, w) === 1));
    return { hermit, reflections: [] };
  }
  const reflections = pools.filter(p => wet(p) && tiles.some(t => t.kind === 'reed' && distance(t, p) === 1));
  const jelly = reflections[0];
  return { jelly, reflections };
}
