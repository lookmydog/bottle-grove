import { TIDAL_SIZE, tideCovers, type TidalBottle, type TidalPoint } from './tidalBottle';

export type ShellSpiritAction = 'first' | 'climb' | 'fish';
export interface ShellSpiritScene {
  action: ShellSpiritAction;
  from: TidalPoint;
  to: TidalPoint;
  pool: TidalPoint;
  naturalLedge: boolean;
  witness?: 1 | 2 | 3;
}

const cell = (p: TidalPoint) => p.y * TIDAL_SIZE + p.x;
const distance = (a: TidalPoint, b: TidalPoint) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const same = (a: TidalPoint, b: TidalPoint) => distance(a, b) === 0;
const cells: readonly TidalPoint[] = Array.from({ length: TIDAL_SIZE ** 2 }, (_, i) =>
  ({ x: i % TIDAL_SIZE, y: Math.floor(i / TIDAL_SIZE) }));

/** A low-water rock beside a pool gives her a home; she moves to an actual dry refuge at high tide. */
export function tidalShellSpiritScene(bottle: TidalBottle, stage: number): ShellSpiritScene | undefined {
  const rocks = bottle.tiles.filter(tile => tile.kind === 'rock');
  const pools = bottle.tiles.filter(tile => tile.kind === 'pool').sort((a, b) => cell(a) - cell(b));
  const anchors = rocks
    .filter(rock => !tideCovers(rock, 'low'))
    .map(rock => ({ rock, pool: pools.find(pool => distance(rock, pool) === 1) }))
    .filter((a): a is { rock: typeof rocks[number]; pool: typeof pools[number] } => !!a.pool)
    .sort((a, b) => Number(tideCovers(b.rock, 'high')) - Number(tideCovers(a.rock, 'high')) || cell(a.rock) - cell(b.rock));
  const home = anchors[0];
  if (!home) return;
  const { rock, pool } = home;
  if (bottle.tide === 'low') {
    if (stage >= 2) {
      return { action: 'fish', from: rock, to: pool, pool, naturalLedge: false, ...(stage === 2 && { witness: 3 }) };
    }
    const shore = cells.find(point => !tideCovers(point, 'low') && distance(point, rock) === 1 &&
      !bottle.tiles.some(tile => same(point, tile)));
    return { action: 'first', from: shore ?? rock, to: rock, pool, naturalLedge: false, ...(stage === 0 && { witness: 1 }) };
  }
  const dry = (p: TidalPoint) => !tideCovers(p, 'high');
  const nearby = (p: TidalPoint) => distance(p, rock) > 0 && distance(p, rock) <= 3;
  const closest = (a: TidalPoint, b: TidalPoint) => distance(a, rock) - distance(b, rock) || cell(a) - cell(b);
  const ledge = rocks.filter(p => dry(p) && nearby(p)).sort(closest)[0];
  const beach = cells.filter(p => dry(p) && nearby(p) && !bottle.tiles.some(tile => same(p, tile))).sort(closest)[0];
  const to = ledge ?? beach;
  if (!to) return;
  return { action: 'climb', from: rock, to, pool, naturalLedge: !ledge, ...(stage === 1 && { witness: 2 }) };
}
