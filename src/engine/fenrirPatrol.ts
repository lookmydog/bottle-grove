import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';
import { planGroundTrail, type FoxPoint as Cell } from './whiteFoxWalk.ts';

export type FenrirPatrol = {
  tree: Cell; spring: Cell; destination: Cell; mode: 'spring'|'lantern'; trail: Cell[]; key: string;
};
const distance = (a: Cell,b: Cell) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const rowOrder = (a: Cell,b: Cell) => a.y-b.y||a.x-b.x;
const cell = ({x,y}: Cell): Cell => ({x,y});

/** Match the base habitat without requiring the card or touching its progression. */
export function planFenrirPatrol(tiles: readonly PlacedTile[], ambience: AmbienceMode, size: number): FenrirPatrol|undefined {
  if (ambience!=='night'&&ambience!=='aurora_night') return;
  const inBoard = ({x,y}: Cell) => Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<size&&y<size;
  const trees = tiles.filter(t=>t.facilityId==='ancient_tree'&&inBoard(t));
  const springs = tiles.filter(t=>t.facilityId==='spring'&&inBoard(t));
  const lamps = tiles.filter(t=>t.facilityId==='lantern'&&inBoard(t));
  const center = {x:(size-1)/2,y:(size-1)/2};
  const plans = springs.flatMap(spring=>trees.filter(tree=>distance(spring,tree)===1).map(tree=>{
    const lamp = lamps.filter(t=>distance(t,spring)<=2).sort((a,b)=>distance(a,spring)-distance(b,spring)||rowOrder(a,b))[0];
    return {spring,tree,lamp};
  }));
  plans.sort((a,b)=>Number(Boolean(b.lamp))-Number(Boolean(a.lamp))||
    distance(a.lamp??a.spring,center)-distance(b.lamp??b.spring,center)||rowOrder(a.spring,b.spring)||rowOrder(a.tree,b.tree));
  if (!plans.length) return;
  const {tree,spring,lamp}=plans[0];
  const mode=lamp?'lantern':'spring';
  const trail=[cell(tree),cell(spring),...(lamp?planGroundTrail(tiles,spring,lamp,size).slice(1):[])];
  return { tree:cell(tree), spring:cell(spring), destination:cell(lamp??spring), mode, trail,
    key:[ambience,mode,...trail.map(({x,y})=>x+':'+y)].join('|') };
}

export const fenrirTravelMs = (length:number) => Math.max(1750,(length-1)*1090);

export type FenrirPose = {cell: Cell; face: 1|-1; frame:0|1|2|3; phase:'patrol'|'reflection'|'shake'|'return'; progress:number};
export function fenrirPose(scene: FenrirPatrol, age: number, reduced=false): FenrirPose {
  const trail=scene.trail,last=trail.length-1;
  const travel=fenrirTravelMs(trail.length);
  const stay=5600,cycle=travel*2+stay;
  const time=Math.max(0,age)%cycle;
  const face=(a:Cell,b:Cell):1|-1=>b.x-b.y>=a.x-a.y?1:-1;
  if (reduced||(time>=travel&&time<travel+stay)) {
    return { cell:scene.destination,face:scene.mode==='spring'?1:face(trail[last-1],trail[last]),
      frame:scene.mode==='spring'?2:3,phase:scene.mode==='spring'?'reflection':'shake',
      progress:reduced?.46:(time-travel)/stay };
  }
  const returning=time>=travel+stay;
  const progress=(returning?time-travel-stay:time)/travel;
  const segment=progress*last,i=Math.min(last-1,Math.floor(segment)),fraction=segment-i;
  const a=trail[returning?last-i:i],b=trail[returning?last-i-1:i+1];
  return {cell:{x:a.x+(b.x-a.x)*fraction,y:a.y+(b.y-a.y)*fraction},
    face:face(a,b),frame:Math.floor(time/220)%2===0?0:1,phase:returning?'return':'patrol',progress};
}
