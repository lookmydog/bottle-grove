import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export type FoxPoint = { x:number; y:number };
export type FoxWalk = {
  tree:FoxPoint; spring:FoxPoint; destination:FoxPoint;
  mode:'spring'|'lantern'; trail:FoxPoint[]; key:string;
};
const span = (a:FoxPoint,b:FoxPoint) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const order = (a:FoxPoint,b:FoxPoint) => a.y-b.y || a.x-b.x;
const point = ({x,y}:FoxPoint):FoxPoint => ({x,y});
const cellKey = ({x,y}:FoxPoint) => x+':'+y;

// Prefer open lanes, but use the margins of occupied tiles in a full bottle.
// Orthogonal paths prevent cutting diagonally across an intervening building.
export function planGroundTrail(tiles:readonly PlacedTile[], from:FoxPoint,to:FoxPoint,size:number): FoxPoint[] {
  const occupied = new Map(tiles.map(t=>[cellKey(t),t.facilityId]));
  const start = cellKey(from);
  const seen = new Set<string>();
  const best = new Map<string,{ weight:number; trail:FoxPoint[] }>([[start,{weight:0,trail:[point(from)]}]]);
  const queue = [point(from)];
  while (queue.length) {
    queue.sort((a,b)=>best.get(cellKey(a))!.weight-best.get(cellKey(b))!.weight||order(a,b));
    const current=queue.shift()!, id=cellKey(current);
    if(seen.has(id))continue;
    seen.add(id);
    const route=best.get(id)!;
    if(span(current,to)===0)return route.trail;
    for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]) {
      const next={x:current.x+dx,y:current.y+dy};
      if(next.x<0||next.y<0||next.x>=size||next.y>=size)continue;
      const key=cellKey(next);
      if(seen.has(key))continue;
      const facility=occupied.get(key);
      const weight=route.weight+1+(span(next,to)===0?0:
        facility==='ancient_tree'||facility==='sanctuary'||facility==='bp_hollow_oak_lodge'?2.1:facility?.startsWith('bp_')?1.2:facility?0.65:0);
      if(weight<(best.get(key)?.weight??Infinity)) {
        best.set(key,{weight,trail:[...route.trail,next]});queue.push(next);
      }
    }
  }
  return [point(from),point(to)];
}

export function planWhiteFoxWalk(tiles:readonly PlacedTile[], ambience:AmbienceMode, size:number):FoxWalk|undefined {
  if(ambience!=='dusk')return;
  const trees=tiles.filter(t=>t.facilityId==='ancient_tree').sort(order);
  const springs=tiles.filter(t=>t.facilityId==='spring').sort(order);
  const lamps=tiles.filter(t=>t.facilityId==='lantern').sort(order);
  if(!trees.length||!springs.length)return;
  const center={x:(size-1)/2,y:(size-1)/2};
  const options=trees.flatMap(tree=>springs.map(spring=>({
    tree:point(tree),spring:point(spring),
    lamp:lamps.filter(lamp=>span(lamp,spring)<=2).sort((a,b)=>span(a,spring)-span(b,spring)||order(a,b)).map(point)[0],
  })));
  options.sort((a,b)=>Number(Boolean(b.lamp))-Number(Boolean(a.lamp))||
    span(a.tree,a.spring)-span(b.tree,b.spring)||
    span(a.lamp??a.spring,center)-span(b.lamp??b.spring,center)||order(a.tree,b.tree)||order(a.spring,b.spring));
  const {tree,spring,lamp}=options[0];
  const destination=lamp??spring;
  const first = planGroundTrail(tiles,tree,spring,size);
  const second=lamp?planGroundTrail(tiles,spring,lamp,size).slice(1):[];
  const trail=[...first,...second];
  const mode=lamp?'lantern':'spring';
  return {tree,spring,destination,mode,trail,key:[mode,...trail.map(cellKey)].join('|')};
}

export type FoxWalkPose = {
  phase:'walking'|'resting'|'lookback'|'returning'; cell:FoxPoint; face:1|-1; step:0|1|2|3
};

export function whiteFoxPose(trail:readonly FoxPoint[], age:number, reduced=false):FoxWalkPose {
  const last=trail.length-1;
  const travel=Math.max(1750,Math.min(5400,last*670));
  const rest=5600;
  const wait=1900;
  const cycle=travel*2+rest+wait;
  const time=((age%cycle)+cycle)%cycle;
  const faceAt=(a:FoxPoint,b:FoxPoint):1|-1 => b.x-b.y>=a.x-a.y ? 1:-1;
  const arriving=faceAt(trail[Math.max(0,last-1)],trail[last]);
  if(reduced||last===0)return {phase:'resting',cell:trail[last],face:arriving,step:2};
  if(time>=travel&&time<travel+rest) {
    const check=time>=travel+2400&&time<travel+3950;
    return {phase:check?'lookback':'resting',cell:trail[last],face:arriving,step:check?3:2};
  }
  if(time>=travel*2+rest)return {phase:'resting',cell:trail[0],face:arriving,step:2};
  const reversed=time>=travel+rest;
  const distance=(reversed?(time-travel-rest):time)/travel*last;
  const index=Math.min(last-1,Math.floor(distance)), f=distance-index;
  const a=trail[reversed?last-index:index],b=trail[reversed?last-index-1:index+1];
  return {phase:reversed?'returning':'walking',cell:{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f},
    face:faceAt(a,b),step:(Math.floor(time/185)%2) as 0|1};
}
