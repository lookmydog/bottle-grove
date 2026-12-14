export const TIDAL_SIZE = 8;
export const TIDAL_BOTTLE_COST = 90_000;

export const TIDAL_OBJECTS = {
  pool: { name: '潮水池', detail: '高水位時留下倒影' },
  reed: { name: '銀葉蘆葦', detail: '靠近潮水池時是水中訪客的藏身處' },
  rock: { name: '潮痕石', detail: '退潮後露出石縫' },
  wood: { name: '浮木', detail: '辨認低潮路徑的地標' },
  shell: { name: '貝殼', detail: '低潮時，螺與海星最喜歡的藏身處' },
  lamp: { name: '潮燈', detail: '放在水線之外，留一盞暖光' },
  kelp: { name: '海藻', detail: '漲潮時成為小生物的水下森林' },
  glass: { name: '潮玻璃', detail: '水下仍會折射淡彩光芒' },
} as const;
export type TidalObject = keyof typeof TIDAL_OBJECTS;
export type Tide = 'low' | 'high';
export interface TidalPoint { x: number; y: number }
export interface TidalTile extends TidalPoint { kind: TidalObject }
export interface TidalBottle { tide: Tide; tiles: TidalTile[]; discoveries?: TidalDiscoveryId[] }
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
  const discoveries = 'discoveries' in raw && Array.isArray(raw.discoveries) ?
    TIDAL_DISCOVERIES.map(item => item.id).filter(id => (raw.discoveries as unknown[]).includes(id)) : [];
  return { tide: 'tide' in raw && raw.tide === 'high' ? 'high' : 'low', tiles, ...(discoveries.length ? { discoveries } : {}) };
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

export const TIDAL_DISCOVERIES = [
  {
    "id": "hermit",
    "name": "夕殼蟹",
    "hint": "低潮｜潮痕石旁各貼一個潮水池、露出水面的浮木。",
    "caption": "把浮木當作家門，把退去的潮聲收進殼裡。",
    "tide": "low",
    "anchor": "rock"
  },
  {
    "id": "jelly",
    "name": "潮光水母",
    "hint": "高水位｜被淹沒的潮水池貼著銀葉蘆葦。",
    "caption": "透明的傘下，一道微光跟著銀葉的倒影游。",
    "tide": "high",
    "anchor": "pool"
  },
  {
    "id": "snail",
    "name": "珠紋海螺",
    "hint": "低潮｜露出的貝殼和潮水池相鄰。",
    "caption": "第一縷潮光照進螺口，粉白螺旋像一封沒拆開的信。",
    "tide": "low",
    "anchor": "shell"
  },
  {
    "id": "egret",
    "name": "蘆岸白鷺",
    "hint": "低潮｜露出的蘆葦兩側都挨著潮水池。",
    "caption": "牠站在兩片水影之間，悄悄把一隻腳藏進羽毛裡。",
    "tide": "low",
    "anchor": "reed"
  },
  {
    "id": "star",
    "name": "岸星海星",
    "hint": "低潮｜潮痕石與貝殼拼成棋盤：兩石兩殼，對角同類。",
    "caption": "小小一顆赭紅星，在石縫把五隻手慢慢打開。",
    "tide": "low",
    "anchor": "rock"
  },
  {
    "id": "fox",
    "name": "漂木小狐",
    "hint": "低潮｜露出的浮木同時貼著蘆葦與貝殼。",
    "caption": "小狐把耳朵靠上浮木，在木紋裡聽見海浪。",
    "tide": "low",
    "anchor": "wood"
  },
  {
    "id": "moth",
    "name": "琥珀潮蛾",
    "hint": "低潮｜潮燈四面是潮水池、蘆葦、潮痕石與浮木。",
    "caption": "暮色落到沙上時，橘色薄翼攏起一束暖光。",
    "tide": "low",
    "anchor": "lamp"
  },
  {
    "id": "seahorse",
    "name": "藻庭海馬",
    "hint": "高水位｜海藻貼著潮水池和潮痕石，三格皆在水下。",
    "caption": "牠用尾巴捉住一枝浪，像抱著一株會跳舞的海藻。",
    "tide": "high",
    "anchor": "kelp"
  },
  {
    "id": "ray",
    "name": "銀弧潮鰩",
    "hint": "高水位｜三個水下潮水池排成一直線。",
    "caption": "銀翼貼著水線掠過，三面小池像同一片天空。",
    "tide": "high",
    "anchor": "pool"
  },
  {
    "id": "squid",
    "name": "折光小烏賊",
    "hint": "高水位｜水下的潮玻璃左右各貼一株海藻。",
    "caption": "七彩亮紋順著觸腕收攏，最後只剩兩隻好奇的眼睛。",
    "tide": "high",
    "anchor": "glass"
  },
  {
    "id": "eel",
    "name": "石窗花園鰻",
    "hint": "高水位｜水下的兩塊潮痕石夾住一格空沙，空沙另一面貼海藻。",
    "caption": "小鰻從石窗探頭，排隊等這一波潮水帶來晚餐。",
    "tide": "high",
    "anchor": "empty"
  },
  {
    "id": "moon",
    "name": "望潮月鹿",
    "hint": "高水位｜潮燈留在岸上，正下方是水下潮水池，池邊要有貝殼。",
    "caption": "月鹿低頭喝水，鹿角間的潮燈在池裡亮了第二次。",
    "tide": "high",
    "anchor": "lamp"
  }
] as const;
export type TidalDiscoveryId = (typeof TIDAL_DISCOVERIES)[number]['id'];
export type TidalDiscovery = (typeof TIDAL_DISCOVERIES)[number];
export type TidalSighting = { id: TidalDiscoveryId; at: TidalPoint };

export function tidalSightings(bottle: TidalBottle): TidalSighting[] {
  const dirs = [{x:1,y:0},{x:0,y:1},{x:-1,y:0},{x:0,y:-1}];
  const tiles = new Map(bottle.tiles.map(t => [key(t), t] as const));
  const at = (x: number,y: number) => x >= 0 && x < TIDAL_SIZE && y >= 0 && y < TIDAL_SIZE ? tiles.get(y*TIDAL_SIZE+x) : undefined;
  const covered = (p: TidalPoint) => tideCovers(p,bottle.tide);
  const cells = Array.from({length:TIDAL_SIZE*TIDAL_SIZE}, (_,i) => ({x:i % TIDAL_SIZE,y:Math.floor(i/TIDAL_SIZE)}));
  const hits: TidalSighting[] = [];
  for (const entry of TIDAL_DISCOVERIES) {
    if(entry.tide!==bottle.tide) continue;
    for(const p of cells) {
      const {x,y}=p, center=at(x,y);
      if(entry.anchor==='empty' ? center!==undefined : center?.kind!==entry.anchor) continue;
      const around=dirs.map(d=>at(x+d.x,y+d.y));
      const where=(kind:TidalObject, wet?:boolean) => around.some(t=>t?.kind===kind && (wet===undefined || covered(t)===wet));
      const pair=(a:number,b:number,kind:TidalObject,wet?:boolean)=>[around[a],around[b]].every(t=>t?.kind===kind&&(wet===undefined||covered(t)===wet));
      let match=false;
      switch(entry.id) {
        case 'hermit': match=!covered(p)&&where('pool')&&where('wood',false); break;
        case 'jelly': match=covered(p)&&where('reed'); break;
        case 'snail': match=!covered(p)&&where('pool'); break;
        case 'egret': match=!covered(p)&&(pair(0,2,'pool')||pair(1,3,'pool')); break;
        case 'star': match=!covered(p)&&[
          [1,1], [1,-1], [-1,1], [-1,-1]
        ].some(([dx,dy])=>at(x+dx,y)?.kind==='shell'&&at(x,y+dy)?.kind==='shell'&&at(x+dx,y+dy)?.kind==='rock'&&
            !covered({x:x+dx,y})&&!covered({x,y:y+dy})&&!covered({x:x+dx,y:y+dy})); break;
        case 'fox': match=!covered(p)&&where('reed',false)&&where('shell',false); break;
        case 'moth': match=!covered(p)&&where('pool')&&where('reed')&&where('rock')&&where('wood'); break;
        case 'seahorse': match=covered(p)&&where('pool',true)&&where('rock',true); break;
        case 'ray': match=covered(p)&&(pair(0,2,'pool',true)||pair(1,3,'pool',true)); break;
        case 'squid': match=covered(p)&&pair(0,2,'kelp',true); break;
        case 'eel': match=covered(p)&&pair(0,2,'rock',true)&&(around[1]?.kind==='kelp'||around[3]?.kind==='kelp'); break;
        case 'moon': match=!covered(p)&&around[1]?.kind==='pool'&&covered(around[1])&&
          dirs.some(d=>at(x+d.x,y+1+d.y)?.kind==='shell'); break;
      }
      if(match) { hits.push({id:entry.id,at:p}); break; }
    }
  }
  return hits;
}

export function collectTidalDiscovery(bottle: TidalBottle | undefined, id: TidalDiscoveryId): TidalBottle | undefined {
  if (!bottle || bottle.discoveries?.includes(id) || !tidalSightings(bottle).some(s => s.id === id)) return undefined;
  return { ...bottle, discoveries: [...(bottle.discoveries ?? []), id] };
}
