import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export const SQUIRREL_NOTE = {
  kind: 'lantern_squirrel', weather: '星夜靜謐', title: '燈帽小飛鼠', icon: '🐿️',
  hiddenTitle: '從枝頭滑下的暖色影子',
  clue: '燈亮後，枝頭落下一道影子。沒有拍翅，卻滑得很遠。',
  hint: '切到「星夜靜謐」，讓古木與暖光燈柱相距一至兩格（上下左右計算）。燈旁若上下左右貼著生態小屋，牠會改落屋簷。滿格也可以。',
  sighting: '燈帽小飛鼠展開薄薄的滑翔膜，從古木滑向暖光。落地後把膜收起來，低頭理了理毛。',
  motif: 'M3 18q3-9 8-7l5-5 2 4q6-1 7 4l-5 2-4 5-4-1-5 3 1-5Z'
} as const;

export const SQUIRREL_LANDINGS = { lantern: '燈旁理毛', eave: '屋簷探頭' } as const;
export type SquirrelPoint = Pick<PlacedTile, 'x' | 'y'>;
export interface SquirrelGlide {
  id: string;
  tree: SquirrelPoint;
  lamp: SquirrelPoint;
  landing: SquirrelPoint;
  kind: keyof typeof SQUIRREL_LANDINGS;
}

const point = ({x,y}: SquirrelPoint) => ({x,y});
const compare = (a: SquirrelPoint,b: SquirrelPoint) => a.y-b.y || a.x-b.x;
const distance = (a: SquirrelPoint,b: SquirrelPoint) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);

export function planSquirrelGlide(tiles: readonly PlacedTile[], weather: AmbienceMode, size: number): SquirrelGlide | null {
  if (weather !== 'night') return null;
  const valid = tiles.filter(({x,y}) => Number.isInteger(x) && Number.isInteger(y) && x>=0 && y>=0 && x<size && y<size);
  const lamps = valid.filter(p=>p.facilityId==='lantern');
  const cottages = valid.filter(p=>p.facilityId==='sanctuary').sort(compare);
  for (const tree of valid.filter(p=>p.facilityId==='ancient_tree').sort(compare)) {
    const lamp = lamps.filter(p=>distance(tree,p)<=2).sort((a,b)=>distance(tree,a)-distance(tree,b)||compare(a,b))[0];
    if (!lamp) continue;
    const roof = cottages.find(p=>distance(lamp,p)===1);
    const landing = roof ?? lamp, kind = roof ? 'eave' : 'lantern';
    const id = [tree,lamp,landing].map(({x,y})=>x+','+y).join(':') + ':' + kind;
    return {id,tree:point(tree),lamp:point(lamp),landing:point(landing),kind};
  }
  return null;
}

export const SQUIRREL_SAMPLE_SWAP = {from:{x:2,y:4},to:{x:4,y:4}} as const;
export const SQUIRREL_SAMPLE: readonly PlacedTile[] = Array.from({length:64},(_,i)=>{
  const x=i%8,y=Math.floor(i/8);
  return {x,y,level:1,facilityId:
    x===3&&y===3?'ancient_tree':x===2&&y===4?'lantern':x===5&&y===4?'sanctuary':'spring'};
});
