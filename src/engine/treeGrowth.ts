import type { PlacedTile } from './terrariumCalculator.ts';

export type GrowthKind = 'moss' | 'amber';
export type GrowthSide = 'north' | 'east' | 'south' | 'west';
export interface GrowthTrail { amount: number; side: GrowthSide }
export interface TreeGrowth {
  preferred: GrowthKind;
  changedAt: number;
  target?: GrowthKind;
  moss?: GrowthTrail;
  amber?: GrowthTrail;
}

export const GROWTH_MS = 20 * 60_000;
export const GROWTH_NAMES = { moss: '苔泉古木', amber: '琥珀古木' } as const;
export const GROWTH_KEYS = ['moss', 'amber'] as const;
export const GROWTH_DIRECTIONS = [
  ['north', 0, -1], ['east', 1, 0], ['south', 0, 1], ['west', -1, 0]
] as const;
export const SIDE_NAMES = { north: '上側', east: '右側', south: '下側', west: '左側' } as const;
export type GrowthNeighbours = Partial<Record<GrowthKind, GrowthSide>>;

export function growthNeighbours(tiles: readonly PlacedTile[], tree: Pick<PlacedTile, 'x'|'y'>): GrowthNeighbours {
  const result: GrowthNeighbours = {};
  for (const [side, dx, dy] of GROWTH_DIRECTIONS) {
    const near = tiles.find(t => t.x === tree.x + dx && t.y === tree.y + dy);
    if (near?.facilityId === 'spring') result.moss ??= side;
    if (near?.facilityId === 'lantern') result.amber ??= side;
  }
  return result;
}

export function growthAmounts(growth: TreeGrowth, now: number): Partial<Record<GrowthKind, GrowthTrail>> {
  const elapsed = Math.max(0, Math.min(1, (now - growth.changedAt) / GROWTH_MS));
  const result: Partial<Record<GrowthKind, GrowthTrail>> = {};
  for (const kind of GROWTH_KEYS) {
    const trail = growth[kind];
    if (!trail) continue;
    const amount = Math.max(0, Math.min(1, trail.amount + (growth.target === kind ? elapsed : -elapsed)));
    if (amount || growth.target === kind) result[kind] = { amount, side: trail.side };
  }
  return result;
}

export function syncTreeGrowth(growth: TreeGrowth, neighbours: GrowthNeighbours, now: number, preferred = growth.preferred): TreeGrowth {
  const other = preferred === 'moss' ? 'amber' : 'moss';
  const target = neighbours[preferred] ? preferred : neighbours[other] ? other : undefined;
  if (preferred === growth.preferred && target === growth.target &&
      (!target || growth[target]?.side === neighbours[target])) return growth;
  const trails = growthAmounts(growth, now);
  if (target) trails[target] = { amount: trails[target]?.amount ?? 0, side: neighbours[target]! };
  return { preferred, changedAt: Math.max(growth.changedAt, now), target, ...trails };
}

function cleanGrowth(raw: TreeGrowth, now: number): TreeGrowth | undefined {
  if (!GROWTH_KEYS.includes(raw?.preferred) || !Number.isFinite(raw.changedAt)) return;
  const out: TreeGrowth = { preferred: raw.preferred, changedAt: Math.min(now, Math.max(0, raw.changedAt)) };
  if (raw.target && GROWTH_KEYS.includes(raw.target)) out.target = raw.target;
  for (const kind of GROWTH_KEYS) {
    const trail = raw[kind];
    if (trail && Number.isFinite(trail.amount) && GROWTH_DIRECTIONS.some(([side]) => side === trail.side)) {
      out[kind] = { side: trail.side, amount: Math.max(0, Math.min(1, trail.amount)) };
    }
  }
  if (out.target && !out[out.target]) delete out.target;
  return out;
}

export function syncGrowthTiles(tiles: PlacedTile[], now: number): PlacedTile[] {
  let hasTree = false;
  return tiles.map(tile => {
    if (!('treeGrowth' in tile)) return tile;
    const { treeGrowth, ...base } = tile;
    if (!treeGrowth || hasTree || tile.facilityId !== 'ancient_tree') return base;
    const clean = cleanGrowth(treeGrowth, now);
    if (!clean) return base;
    hasTree = true;
    return { ...base, treeGrowth: syncTreeGrowth(clean, growthNeighbours(tiles, tile), now) };
  });
}

export function chooseTreeGrowth(tiles: PlacedTile[], at: Pick<PlacedTile, 'x'|'y'>, kind: GrowthKind, now: number): PlacedTile[] | undefined {
  const tree = tiles.find(t => t.facilityId === 'ancient_tree' && t.x === at.x && t.y === at.y);
  if (!tree || tiles.some(t => t !== tree && t.treeGrowth)) return;
  const neighbours = growthNeighbours(tiles, tree);
  if (!neighbours[kind] || tree.treeGrowth?.preferred === kind && tree.treeGrowth.target === kind) return;
  return tiles.map(t => t === tree ? { ...t, treeGrowth: syncTreeGrowth(t.treeGrowth ?? { preferred: kind, changedAt: now }, neighbours, now, kind) } : t);
}

export function treeGrowthStage(growth: TreeGrowth, now: number): string {
  if (!growth.target) return '原有的苔或芽會慢慢淡回樹根；靠近泉眼或暖燈可再長。';
  const amount = growthAmounts(growth, now)[growth.target]?.amount ?? 0;
  const name = GROWTH_NAMES[growth.target];
  return amount >= 1 ? name + '・已成形' : amount >= 0.4 ? name + '・正在長大' : name + '・剛冒芽';
}

export function matureGrowthTree(tiles: readonly PlacedTile[], kind: GrowthKind, now: number) {
  return tiles.find(t => t.treeGrowth?.target === kind && (growthAmounts(t.treeGrowth, now)[kind]?.amount ?? 0) >= 1);
}
