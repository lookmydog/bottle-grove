import { TIDAL_SIZE, tideCovers, tidalSightings, type TidalBottle, type TidalPoint, type Tide } from './tidalBottle';

const index = (p: TidalPoint) => p.y * TIDAL_SIZE + p.x;
const inside = (p: TidalPoint) => p.x >= 0 && p.y >= 0 && p.x < TIDAL_SIZE && p.y < TIDAL_SIZE;
const neighbors = ({x,y}: TidalPoint): TidalPoint[] =>
  [{x:x-1,y},{x,y:y-1},{x:x+1,y},{x,y:y+1}].filter(inside);
const MAX_WALK = 8;

export type TidalCrabStop = TidalPoint & { stop: 'pool' | 'rock' | 'shell' | 'sand' | 'wood' | 'stepping-rock' };

function walkToWood(start: TidalCrabStop[], passable: (pos: TidalPoint) => TidalCrabStop['stop'] | undefined, home?: TidalPoint): TidalCrabStop[] | undefined {
  const queue = [start];
  let alternative: TidalCrabStop[] | undefined;
  const visited = new Set(start.map(index));
  for (let i=0; i<queue.length; i++) {
    const path = queue[i], end = path[path.length-1];
    if (end.stop === 'wood') {
      if (!home || index(home) === index(end)) return path;
      alternative ??= path;
    }
    if (path.length >= MAX_WALK + start.length) continue;
    for (const pos of neighbors(end)) {
      const id = index(pos);
      if (visited.has(id)) continue;
      const stop = passable(pos);
      if (!stop) continue;
      visited.add(id);
      queue.push([...path,{...pos,stop}]);
    }
  }
  return alternative;
}

/** Only rocks on the first flooded row still have their tops above the high tide. */
export function isTidalCrabSteppingRock(p: TidalPoint, tide: Tide): boolean {
  return tide === 'high' && p.y > 0 && tideCovers(p,tide) && !tideCovers({x:p.x,y:p.y-1},tide);
}

/** The returning routine does not award a discovery or change tide, terrain or BE. */
export function tidalCrabRoute(bottle: TidalBottle, anchor?: TidalPoint, returning = false): TidalCrabStop[] {
  if (bottle.tide === 'high' && !returning) return [];
  const lowDry = (p: TidalPoint) => !tideCovers(p,'low');
  const tiles = new Map(bottle.tiles.map(p => [index(p),p]));
  const lowPoolBy = (p: TidalPoint) => neighbors(p).find(q => lowDry(q) && tiles.get(index(q))?.kind === 'pool');
  // Treat both tides as the same resident: first look up its usual low-tide rock, not an unrelated high-water visitor.
  const usual = bottle.tide === 'high'
    ? tidalSightings({...bottle,tide:'low'}).find(s=>s.id==='hermit')?.at
    : anchor;
  const rock = usual ?? (returning ? [...bottle.tiles].sort((a,b) => index(a)-index(b))
    .find(p => p.kind === 'rock' && lowDry(p) && lowPoolBy(p)) : undefined);
  if (!rock) return [];

  const passable = (p: TidalPoint): TidalCrabStop['stop'] | undefined => {
    const kind = tiles.get(index(p))?.kind;
    if (tideCovers(p,bottle.tide)) {
      return kind === 'rock' && isTidalCrabSteppingRock(p,bottle.tide) ? 'stepping-rock' : undefined;
    }
    if (!kind || kind === 'rock' || kind === 'wood' || kind === 'shell') return kind ?? 'sand';
  };
  const rockStop = passable(rock);
  if (bottle.tide === 'high') {
    // A buried home rock cannot be occupied; use a directly adjoining safe perch only.
    const begin = rockStop ? rock : neighbors(rock).find(p => {
      const stop = passable(p);
      return stop === 'rock' || stop === 'stepping-rock';
    });
    if (!begin) return [];
    const first: TidalCrabStop[] = [{x:begin.x,y:begin.y,stop:passable(begin)!}];
    const usualHome = tidalCrabRoute({...bottle,tide:'low'},rock,true).at(-1);
    return walkToWood(first,passable,usualHome?.stop === 'wood' ? usualHome : undefined) ?? first;
  }
  if (!rockStop) return [];
  const pool = lowPoolBy(rock);
  const first: TidalCrabStop[] = [
    ...(pool ? [{...pool,stop:'pool' as const}] : []), {x:rock.x,y:rock.y,stop:'rock'},
  ];
  return walkToWood(first,passable) ?? first;
}

export function tidalCrabDemo(alternate: boolean, tide: Tide = 'low'): TidalBottle {
  return { tide, tiles:[
    {x:4,y:4,kind:'pool'}, {x:3,y:4,kind:'rock'},
    {x:2,y:4,kind:'shell'}, {x:3,y:3,kind:'rock'},
    {x:2,y:2,kind:'reed'}, {x:5,y:5,kind:'reed'},
    {...(alternate ? {x:4,y:2} : {x:2,y:3}),kind:'wood'},
  ] };
}
