import { TIDAL_SIZE, tideCovers, type TidalBottle, type TidalPoint } from './tidalBottle';

const index = (p: TidalPoint) => p.y * TIDAL_SIZE + p.x;
const inside = (p: TidalPoint) => p.x >= 0 && p.y >= 0 && p.x < TIDAL_SIZE && p.y < TIDAL_SIZE;
const neighbors = ({x,y}: TidalPoint): TidalPoint[] =>
  [{x:x-1,y},{x,y:y-1},{x:x+1,y},{x,y:y+1}].filter(inside);
const MAX_WALK = 8;

export type TidalCrabStop = TidalPoint & { stop: 'pool' | 'rock' | 'shell' | 'sand' | 'wood' };

/** A routine, not a new discovery rule. Returning crabs can wait by a pool if their old shelter is gone. */
export function tidalCrabRoute(bottle: TidalBottle, anchor?: TidalPoint, returning = false): TidalCrabStop[] {
  if (bottle.tide !== 'low') return [];
  const dry = (p: TidalPoint) => !tideCovers(p, bottle.tide);
  const tiles = new Map(bottle.tiles.map(p => [index(p),p]));
  const poolBy = (p: TidalPoint) => neighbors(p).find(q => dry(q) && tiles.get(index(q))?.kind === 'pool');
  const rock = anchor ?? (returning ? [...bottle.tiles].sort((a,b) => index(a)-index(b))
    .find(p => p.kind === 'rock' && dry(p) && poolBy(p)) : undefined);
  if (!rock) return [];
  const pool = poolBy(rock);
  const first: TidalCrabStop[] = [
    ...(pool ? [{...pool,stop:'pool' as const}] : []), {x:rock.x,y:rock.y,stop:'rock'},
  ];
  const queue: TidalCrabStop[][] = [first];
  const visited = new Set([index(rock)]);
  for (let i=0; i<queue.length; i++) {
    const path = queue[i], end = path[path.length-1];
    if (end.stop === 'wood') return path;
    if (path.length >= MAX_WALK + first.length) continue;
    for (const pos of neighbors(end)) {
      const id = index(pos), kind = tiles.get(id)?.kind;
      if (visited.has(id) || !dry(pos)) continue;
      if (kind && kind !== 'rock' && kind !== 'wood' && kind !== 'shell') continue;
      visited.add(id);
      queue.push([...path,{...pos,stop:kind ?? 'sand'}]);
    }
  }
  return first;
}

export function tidalCrabDemo(alternate: boolean): TidalBottle {
  return { tide:'low', tiles:[
    {x:4,y:4,kind:'pool'}, {x:3,y:4,kind:'rock'},
    {x:2,y:4,kind:'shell'}, {x:3,y:3,kind:'shell'},
    {x:2,y:2,kind:'reed'}, {x:5,y:5,kind:'reed'},
    {...(alternate ? {x:3,y:2} : {x:1,y:4}),kind:'wood'},
  ] };
}
