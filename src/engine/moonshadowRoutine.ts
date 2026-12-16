import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';
import type { GridPoint } from './moonshadowWalk.ts';

export interface MoonshadowRoutine {
  key: string;
  kind: 'spring' | 'lodge';
  tree: GridPoint;
  lantern: GridPoint;
  target: GridPoint;
  /** Grid seams, not cell centers, so the cat can pass even when all 64 facilities are occupied. */
  path: GridPoint[];
}

const coord = ({x,y}: GridPoint): GridPoint => ({x,y});
const order = (a: GridPoint,b: GridPoint) => a.y-b.y || a.x-b.x;
const distance = (a: GridPoint,b: GridPoint) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const seam = (p: GridPoint): GridPoint => ({x:p.x+.5,y:p.y+.5});
const key = (p: GridPoint) => p.x+','+p.y;
export const MOONSHADOW_ROUTINE_RANGE = 2;
export const MOONSHADOW_ROUTINE_TITLES = {
  spring:'泉邊碰水', lodge:'屋簷歇腳'
} as const;

function followSeam(path: GridPoint[], end: GridPoint, xFirst: boolean): void {
  const start = path[path.length-1];
  let {x,y} = start;
  for (const axis of xFirst ? ['x','y'] : ['y','x']) {
    if (axis === 'x') {
      while (x !== end.x) { x += Math.sign(end.x-x); path.push({x,y}); }
    } else {
      while (y !== end.y) { y += Math.sign(end.y-y); path.push({x,y}); }
    }
  }
}

export function planMoonshadowRoutine(tiles: readonly PlacedTile[], ambience: AmbienceMode, size: number): MoonshadowRoutine | null {
  // The existing rainy walks, card resonance, homecoming and gifts are separate.
  if (ambience !== 'night') return null;
  const valid = tiles.filter(p => Number.isInteger(p.x) && Number.isInteger(p.y) && p.x>=0 && p.y>=0 && p.x<size && p.y<size);
  const trees = valid.filter(p=>p.facilityId==='ancient_tree').sort(order);
  const lamps = valid.filter(p=>p.facilityId==='lantern');
  const stops = valid.filter(p=>p.facilityId==='spring'||p.facilityId==='bp_hollow_oak_lodge');
  if (!trees.length || !lamps.length || !stops.length) return null;
  const tree = trees[0];
  // The closest lamp to the first ancient tree leads the route; ties resolve by row, then column.
  const lantern = lamps.sort((a,b)=>distance(tree,a)-distance(tree,b)||order(a,b))[0];
  const target = stops.sort((a,b)=>distance(lantern,a)-distance(lantern,b)||order(a,b))[0];
  if (distance(lantern,target)>MOONSHADOW_ROUTINE_RANGE) return null;
  const kind = target.facilityId==='spring'?'spring':'lodge';
  const path = [seam(tree)];
  followSeam(path,seam(lantern),kind==='spring');
  followSeam(path,seam(target),kind!=='spring');
  return {key:[kind,tree,lantern,target].map(v=>typeof v==='string'?v:key(v)).join(':'),kind,tree:coord(tree),
    lantern:coord(lantern),target:coord(target),path};
}

export const MOONSHADOW_SAMPLE_SWAP = {from:{x:2,y:4},to:{x:4,y:4}} as const;
export const MOONSHADOW_SAMPLE: readonly PlacedTile[] = Array.from({length:64},(_,i)=>{
  const x=i%8,y=Math.floor(i/8);
  const facilityId: PlacedTile['facilityId'] =
    x===3&&y===3?'ancient_tree':
    x===2&&y===4?'lantern':
    x===1&&y===4?'spring':
    x===5&&y===4?'bp_hollow_oak_lodge':
    'sanctuary';
  return {x,y,facilityId,level:1};
});
