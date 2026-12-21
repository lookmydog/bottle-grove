import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';
import type { BottleId } from './bottleSystem.ts';

export type GridCell = Pick<PlacedTile, 'x' | 'y'>;
export type FrogHabit = 'spring' | 'lantern' | 'shelter';
export const sameCell = (a: GridCell, b: GridCell) => a.x === b.x && a.y === b.y;
const nearby = (a: GridCell, b: GridCell) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
const cellOrder = (a: GridCell, b: GridCell) => a.y - b.y || a.x - b.x;
const validCell = (cell: GridCell, size: number) => Number.isInteger(cell.x) && Number.isInteger(cell.y) &&
  cell.x >= 0 && cell.y >= 0 && cell.x < size && cell.y < size;

export function frogRoutine(tiles: readonly PlacedTile[], spring: GridCell): { habit: FrogHabit; perch: GridCell } {
  const neighbors = tiles.filter(tile => nearby(tile, spring)).sort(cellOrder);
  const shelter = neighbors.find(tile => tile.facilityId === 'sanctuary');
  if (shelter) return { habit: 'shelter', perch: { x: shelter.x, y: shelter.y } };
  const lantern = neighbors.find(tile => tile.facilityId === 'lantern');
  if (lantern) return { habit: 'lantern', perch: { ...spring } };
  return { habit: 'spring', perch: { ...spring } };
}

export function frogDraftSites(tiles: readonly PlacedTile[], ambience: AmbienceMode) {
  if (ambience !== 'rain_night') return [];
  const springs = new Set<PlacedTile>();
  const offsets = [[0,-1],[1,0],[0,1],[-1,0]] as const;
  for (const tree of tiles.filter(tile => tile.facilityId === 'ancient_tree')) {
    const spring = offsets.map(([dx,dy]) => tiles.find(tile => tile.facilityId === 'spring' &&
      tile.x === tree.x + dx && tile.y === tree.y + dy)).find(Boolean);
    if (spring) springs.add(spring);
  }
  return [...springs].sort(cellOrder).map(spring => ({ spring, ...frogRoutine(tiles, spring) }));
}

type FrogGoal = 'lantern' | 'shelter';
export const FROG_GOALS: Record<FrogGoal, { title: string; short: string }> = {
  lantern: { title: '雨蛙・燈邊鳴叫', short: '燈邊鳴叫' },
  shelter: { title: '雨蛙・屋簷躲雨', short: '屋簷躲雨' }
};

export function frogGoalHint(tiles: readonly PlacedTile[], weather: AmbienceMode, goal: FrogGoal): string {
  const sites = frogDraftSites(tiles, 'rain_night');
  if (!sites.length) return '先讓古木和泉眼上下或左右相鄰。';
  if (!sites.some(site => site.habit === goal)) {
    const target = goal === 'lantern' ? 'lantern' : 'sanctuary';
    if (!tiles.some(tile => tile.facilityId === target)) return goal === 'lantern'
      ? '瓶內還沒有暖燈。可先試範例，或在正式瓶景建一盞。'
      : '瓶內還沒有生態小屋。可先試範例，或等解鎖小屋後再試。';
    if (goal === 'lantern' && sites.some(site => site.habit === 'shelter' &&
      tiles.some(t => t.facilityId === 'lantern' && nearby(t, site.spring)))) {
      return '這座泉眼旁有屋簷，雨蛙會先去躲雨。把小屋移離泉邊，再留暖燈。';
    }
    return goal === 'lantern' ? '把一盞暖燈移到同一座泉眼旁；這座泉眼旁先不要放小屋。'
      : '把一間生態小屋移到同一座泉眼旁。若同時有暖燈，雨蛙會先找屋簷。';
  }
  return weather !== 'rain_night' ? '擺法合適了，切到「雨夜微光」看看。'
    : '天候和擺法都合適。回瓶景看看雨蛙。';
}

const copy = (tiles: readonly PlacedTile[]) => tiles.map(t => ({ ...t }));
const siteSignature = (tiles: readonly PlacedTile[]) => [...tiles].sort(cellOrder)
  .map(t => [t.x, t.y, t.facilityId, t.level, t.treeGrowth?.preferred ?? ''].join(':')).join('|');
const inventorySignature = (tiles: readonly PlacedTile[]) =>
  tiles.map(t => [t.facilityId, t.level, JSON.stringify(t.treeGrowth ?? null)].join(':')).sort().join('|');

export interface BottleDraft {
  bottle: BottleId;
  base: string;
  tiles: PlacedTile[];
}

export function openBottleDraft(bottle: BottleId, tiles: readonly PlacedTile[]): BottleDraft {
  return { bottle, base: siteSignature(tiles), tiles: copy(tiles) };
}

export function swapDraftTiles(draft: BottleDraft, from: GridCell, to: GridCell, size: number): BottleDraft {
  if (!validCell(from, size) || !validCell(to, size) || sameCell(from, to) ||
    !draft.tiles.some(t => sameCell(t, from))) return draft;
  return { ...draft, tiles: draft.tiles.map(t => sameCell(t, from) ? { ...t, x: to.x, y: to.y }
    : sameCell(t, to) ? { ...t, x: from.x, y: from.y } : { ...t }) };
}

export function hasDraftChanges(draft: BottleDraft): boolean {
  return draft.base !== siteSignature(draft.tiles);
}

export function prepareDraftApply(draft: BottleDraft, bottle: BottleId, live: readonly PlacedTile[], size: number): PlacedTile[] | null {
  if (draft.bottle !== bottle || draft.base !== siteSignature(live) ||
    !hasDraftChanges(draft) || inventorySignature(draft.tiles) !== inventorySignature(live) ||
    draft.tiles.some(t => !validCell(t, size)) ||
    new Set(draft.tiles.map(t => t.y * size + t.x)).size !== draft.tiles.length) return null;
  return copy(draft.tiles);
}

export const FROG_SAMPLE: readonly PlacedTile[] = [
  { x: 3, y: 3, facilityId: 'spring', level: 1 }, { x: 3, y: 2, facilityId: 'ancient_tree', level: 1 },
  { x: 4, y: 3, facilityId: 'lantern', level: 1 }, { x: 5, y: 3, facilityId: 'sanctuary', level: 1 },
  { x: 5, y: 4, facilityId: 'ancient_tree', level: 1 }
];
