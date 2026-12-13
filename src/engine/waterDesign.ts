import { TERRARIUM_CONFIG } from '@/config/terrariumConfig';
import { planCommission, type CommissionPlan } from '@/engine/gardenCommission';
import type { FestivalPoint } from '@/engine/mistFestival';
import type { BottleId } from '@/engine/bottleSystem';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export const WATER_DESIGN_COST = 12_000;
export const WATER_STYLES = { relay: '逐泉接力', chorus: '鏡湖合奏' } as const;
export type WaterStyle = keyof typeof WATER_STYLES;
export type WaterDesign = { style: WaterStyle; tiles: PlacedTile[]; anchor?: FestivalPoint };
export type WaterDesignbook = Partial<Record<BottleId, Partial<Record<WaterStyle, WaterDesign>>>>;
export type WaterDraft = { style: WaterStyle; from?: FestivalPoint; to?: FestivalPoint; anchor?: FestivalPoint };

const styles = Object.keys(WATER_STYLES) as WaterStyle[];
const record = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const same = (a: FestivalPoint, b: FestivalPoint) => a.x === b.x && a.y === b.y;
const step = (a: FestivalPoint, b: FestivalPoint) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
function validPoint(x: unknown, size: number): x is FestivalPoint {
  const pos = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < size;
  return record(x) && pos(x.x) && pos(x.y);
}
const point = ({ x, y }: FestivalPoint) => ({ x, y });

function cleanDesign(x: unknown, style: WaterStyle, size: number): WaterDesign | undefined {
  if (!record(x) || !Array.isArray(x.tiles) || x.tiles.length > size * size) return;
  const seen = new Set<number>();
  const tiles: PlacedTile[] = [];
  for (const t of x.tiles) {
    if (!validPoint(t, size)) return;
    const id: unknown = (t as Record<string, unknown>).facilityId;
    const level: unknown = (t as Record<string, unknown>).level;
    if (typeof id !== 'string' || !Object.hasOwn(TERRARIUM_CONFIG.facilities, id) ||
        (level !== 1 && level !== 2 && level !== 3)) return;
    const key = t.x + t.y * size;
    if (seen.has(key)) return;
    seen.add(key);
    tiles.push({ ...point(t), facilityId: id as PlacedTile['facilityId'], level });
  }
  if (!tiles.some(t => t.facilityId === 'spring')) return;
  const anchor = validPoint(x.anchor, size) && tiles.some(t => t.facilityId === 'spring' && same(t, x.anchor as FestivalPoint))
    ? point(x.anchor) : undefined;
  return { style, tiles, ...(anchor ? { anchor } : {}) };
}

export function cleanWaterDesignbook(raw: unknown, size: number, hasSecond: boolean): WaterDesignbook | undefined {
  if (!record(raw)) return;
  const result: WaterDesignbook = {};
  for (const id of (hasSecond ? ['original', 'second'] : ['original']) as BottleId[]) {
    const bottle = raw[id];
    if (!record(bottle)) continue;
    for (const style of styles) {
      const design = cleanDesign(bottle[style], style, size);
      if (design) (result[id] ??= {})[style] = design;
    }
  }
  return Object.keys(result).length ? result : undefined;
}

/** Rearranges a copy only. Moving to an empty cell is supported, but nothing is added or removed. */
export function makeWaterDesign(tiles: readonly PlacedTile[], draft: WaterDraft, size: number): WaterDesign | undefined {
  if (!styles.includes(draft.style)) return;
  const { from, to } = draft;
  if (Boolean(from) !== Boolean(to) || (from && to &&
      (!validPoint(from, size) || !validPoint(to, size) || same(from, to) || !tiles.some(t => same(t, from))))) return;
  const next = tiles.map(t => {
    const loc = from && to ? same(t, from) ? to : same(t, to) ? from : t : t;
    return { ...t, ...point(loc) };
  });
  let anchor = draft.anchor;
  if (anchor && from && to) anchor = same(anchor, from) ? to : same(anchor, to) ? from : anchor;
  return cleanDesign({ tiles: next, anchor }, draft.style, size);
}

export function planWaterDesign(design: WaterDesign, size: number): CommissionPlan {
  const plan = planCommission('rain', design.tiles, size, design.anchor);
  if (design.style === 'relay') return plan;
  // Connected springs share one pulse; detached clusters answer in turn.
  const all = design.tiles.filter(t => t.facilityId === 'spring').map(point);
  const remaining = all.filter(a => !same(a, plan.focus));
  const groups: FestivalPoint[][] = [];
  let seed = plan.focus;
  while (groups.length < 8) {
    const group = [seed];
    for (let i = 0; i < group.length; i++) {
      for (let j = remaining.length - 1; j >= 0; j--) {
        if (step(group[i], remaining[j]) <= 2) group.push(...remaining.splice(j, 1));
      }
    }
    groups.push(group);
    if (!remaining.length) break;
    remaining.sort((a, b) => step(a, plan.focus) - step(b, plan.focus) || a.y - b.y || a.x - b.x);
    seed = remaining.shift()!;
  }
  return { ...plan, key: 'chorus:' + groups.map(g => g.map(p => `${p.x},${p.y}`).join(';')).join('|'), lamps: [], links: [], waveGroups: groups };
}

export function storeWaterDesign(book: WaterDesignbook | undefined, balance: number, bottle: BottleId,
  ownsRain: boolean, design: WaterDesign): { book: WaterDesignbook; balance: number } | undefined {
  const prior = book?.[bottle]?.[design.style];
  const price = prior ? 0 : WATER_DESIGN_COST;
  if (!ownsRain || balance < price) return;
  return { balance: balance - price, book: { ...book, [bottle]: { ...book?.[bottle], [design.style]: design } } };
}
