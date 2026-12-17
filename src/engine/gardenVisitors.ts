import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export const GARDEN_VISITOR_NOTES = [
  {
    kind: 'glasswing_dragonfly', mode: 'day', weather: '晨光日間', title: '青翅蜻蜓', icon: '🪽', hiddenTitle: '兩口泉之間的青光',
    clue: '日光下，有一抹青光在兩座泉眼之間來回。',
    hint: '把兩座泉眼上下左右相鄰，切到「晨光日間」。不用留空格；泉眼在畫面邊緣時，可以拖回視野。',
    sighting: '青翅蜻蜓掠過兩座泉眼，在第二座泉面點出漣漪。',
    motif: 'M14 6v16m0-9C6 3 2 5 3 10q2 4 11 3c8-10 12-8 11-3q-2 4-11 3m0 2Q1 10 6 17q3 3 8-2 13-5 8 2-3 3-8-2'
  },
  {
    kind: 'mist_seed_fairy', mode: 'misty_dawn', weather: '霧靄晨曦', title: '霧籽小仙子', icon: '🧚', hiddenTitle: '霧裡送來的種子',
    clue: '霧散之前，屋簷上多了一粒發光的種子。',
    hint: '讓古樹貼著生態小屋，上下左右都可以。在「霧靄晨曦」看看屋簷。',
    sighting: '霧籽小仙子從古樹飛來，把一粒琥珀色的種子放在屋簷上。',
    motif: 'M14 8Q8 1 5 7q-2 6 9 7 11-1 9-7-3-6-9 1m0 6q-6 5 0 9 6-4 0-9Z'
  },
  {
    kind: 'paper_lamp_gecko', mode: 'night', weather: '星夜靜謐', title: '暖窗小壁虎', icon: '🦎', hiddenTitle: '暖窗上的小腳印',
    clue: '一點暖光映在窗上，玻璃像是被誰輕輕拍了一下。',
    hint: '把暖光燈柱放在生態小屋旁，上下左右才算。切到「星夜靜謐」看燈到窗戶之間。',
    sighting: '暖窗小壁虎從燈腳溜到小屋牆邊，爬上窗台，回頭甩了甩尾巴。',
    motif: 'M7 22q-3-5 4-8l4-9q2-4 5-1t-2 6l-4 5m2-4L9 7l-3 3m9 4 8 1 1-4m-12 7-5-2-4 2'
  },
] as const;

export type GardenVisitorKind = typeof GARDEN_VISITOR_NOTES[number]['kind'];
type Point = Pick<PlacedTile, 'x' | 'y'>;
export type GardenVisitor = { kind: GardenVisitorKind; id: string; from: Point; to: Point };

const routes = {
  day: ['spring', 'spring', 'glasswing_dragonfly'],
  misty_dawn: ['ancient_tree', 'sanctuary', 'mist_seed_fairy'],
  night: ['lantern', 'sanctuary', 'paper_lamp_gecko']
} as const;
const key = ({x,y}: Point) => x + ',' + y;
const point = ({x,y}: Point) => ({x,y});

export function planGardenVisitor(tiles: readonly PlacedTile[], mode: AmbienceMode, size: number): GardenVisitor | null {
  if (mode !== 'day' && mode !== 'misty_dawn' && mode !== 'night') return null;
  const [fromFacility, toFacility, kind] = routes[mode];
  const valid = tiles.filter(t => Number.isInteger(t.x) && Number.isInteger(t.y) &&
    t.x >= 0 && t.y >= 0 && t.x < size && t.y < size);
  const byPosition = new Map(valid.map(tile => [key(tile), tile]));
  const origins = valid.filter(tile => tile.facilityId === fromFacility).sort((a,b) => a.y - b.y || a.x - b.x);
  for (const from of origins) {
    for (const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]) {
      const to = byPosition.get(key({x:from.x+dx,y:from.y+dy}));
      if (to?.facilityId === toFacility) {
        return { kind, id: kind + ':' + key(from) + ':' + key(to), from: point(from), to: point(to) };
      }
    }
  }
  return null;
}
