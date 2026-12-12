import type { BottleId } from '@/engine/bottleSystem';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export const MIST_FESTIVAL_COST = 15_000;
export type FestivalPoint = Pick<PlacedTile, 'x' | 'y'>;
export type FestivalSetting = { enabled: boolean; anchor?: FestivalPoint };
export type MistFestival = { owned: true; bottles: Partial<Record<BottleId, FestivalSetting>> };
export type FestivalAction = { type: 'buy' | 'apply'; anchor?: FestivalPoint } | { type: 'disable' };
export type FestivalMotif = 'water' | 'tree' | 'light';
export interface FestivalPlan {
  key: string;
  opening: FestivalMotif;
  focus: FestivalPoint;
  anchor?: FestivalPoint;
  lamps: FestivalPoint[];
}

const isRecord = (x: unknown): x is Record<string, unknown> => Boolean(x && typeof x === 'object' && !Array.isArray(x));
const at = (a: FestivalPoint, b: FestivalPoint) => a.x === b.x && a.y === b.y;
const gap = (a: FestivalPoint, b: FestivalPoint) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const order = (a: FestivalPoint, b: FestivalPoint) => a.y - b.y || a.x - b.x;
const point = ({ x, y }: FestivalPoint): FestivalPoint => ({ x, y });
function validPoint(raw: unknown, size: number): raw is FestivalPoint {
  if (!isRecord(raw)) return false;
  const good = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < size;
  return good(raw.x) && good(raw.y);
}

export function cleanMistFestival(raw: unknown, size: number, hasSecond: boolean): MistFestival | undefined {
  if (!isRecord(raw) || raw.owned !== true) return;
  const bottles: MistFestival['bottles'] = {};
  if (isRecord(raw.bottles)) {
    for (const id of (hasSecond ? ['original', 'second'] : ['original']) as BottleId[]) {
      const setting = raw.bottles[id];
      if (!isRecord(setting) || typeof setting.enabled !== 'boolean') continue;
      bottles[id] = {
        enabled: setting.enabled,
        ...(validPoint(setting.anchor, size) ? { anchor: point(setting.anchor) } : {})
      };
    }
  }
  return { owned: true, bottles };
}

export function festivalLanterns(tiles: readonly PlacedTile[]): FestivalPoint[] {
  return tiles.filter(t => t.facilityId === 'lantern').map(point).sort(order);
}

export function planMistFestival(
  tiles: readonly PlacedTile[], size: number, choice?: FestivalPoint
): FestivalPlan {
  const lamps = festivalLanterns(tiles);
  const middle = { x: (size - 1) / 2, y: (size - 1) / 2 };
  const anchor = (choice && lamps.find(lamp => at(lamp, choice))) ??
    [...lamps].sort((a, b) => gap(a, middle) - gap(b, middle) || order(a, b))[0];
  const nearby = anchor ? tiles.filter(tile => gap(tile, anchor) === 1).sort(order) : [];
  const spring = nearby.find(tile => tile.facilityId === 'spring');
  const tree = nearby.find(tile => tile.facilityId === 'ancient_tree');
  const opening = spring ? 'water' : tree ? 'tree' : 'light';
  const focus = spring ?? tree ?? anchor ?? middle;
  const path = anchor ? lamps.sort((a, b) => gap(a, anchor) - gap(b, anchor) || order(a, b)) : [];
  return {
    key: [opening, focus.x, focus.y, ...path.map(p => p.x + ',' + p.y)].join(':'),
    opening, focus: point(focus), ...(anchor ? { anchor } : {}), lamps: path
  };
}

export function applyFestivalAction(
  festival: MistFestival | undefined, balance: number, bottle: BottleId,
  tiles: readonly PlacedTile[], action: FestivalAction
): { festival: MistFestival; balance: number } | null {
  if (action.type === 'buy' ? (festival || balance < MIST_FESTIVAL_COST) : !festival) return null;
  if ('anchor' in action && action.anchor &&
    !tiles.some(t => t.facilityId === 'lantern' && at(t, action.anchor!))) return null;
  const setting: FestivalSetting = action.type === 'disable'
    ? { ...festival?.bottles[bottle], enabled: false }
    : { enabled: true, ...(action.anchor ? { anchor: point(action.anchor) } : {}) };
  return {
    balance: action.type === 'buy' ? balance - MIST_FESTIVAL_COST : balance,
    festival: { owned: true, bottles: { ...festival?.bottles, [bottle]: setting } }
  };
}
