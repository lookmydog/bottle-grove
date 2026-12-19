import type { BottleId } from '@/engine/bottleSystem';
import type { PlacedTile } from '@/engine/terrariumCalculator';
import { planMistFestival, applyFestivalAction, cleanMistFestival, MIST_FESTIVAL_COST,
  type FestivalAction, type FestivalPlan, type FestivalPoint, type MistFestival } from './mistFestival.ts';

export const COMMISSIONS = {
  mist: { title: '霧港燈會', cost: MIST_FESTIVAL_COST, weather: 'dusk', weatherName: '暮色黃昏',
    facility: 'lantern', anchorName: '暖燈', description: '從指定暖燈出發，讓水面、樹冠與沿途的燈逐一亮起。' },
  rain: { title: '雨泉水鏡', cost: 22_000, weather: 'rain_night', weatherName: '雨夜微光',
    facility: 'spring', anchorName: '泉眼', description: '從一座泉眼開始，藍銀水紋逐座接力。把泉眼排成彎曲的水路，漣漪會沿著新路線走。' },
  rain_lantern: { title: '雨夜留燈', cost: 120_000, weather: 'rain_night', weatherName: '雨夜微光',
    facility: 'lantern', anchorName: '暖燈', description: '你決定暖燈的位置：照到泉眼，月影貓會來看倒影；照到生態小屋，雨蛙就到簷下躲雨。' },
  spores: { title: '星菇引路', cost: 30_000, weather: 'aurora_night', weatherName: '極光夜空',
    facility: 'bp_glowshroom_cluster', anchorName: '發光蘑菇叢', description: '蘑菇放出紫金光孢，飛到附近的古樹枝頭。換一處蘑菇或古樹，光路也跟著換。' },
} as const;
export type CommissionId = keyof typeof COMMISSIONS;
export type NewCommissionId = Exclude<CommissionId, 'mist'>;
export type GardenCommissions = Partial<Record<NewCommissionId, MistFestival>>;
export type CommissionPlan = FestivalPlan & {
  commission: CommissionId;
  links: { from: FestivalPoint; to: FestivalPoint }[];
  waveGroups?: FestivalPoint[][];
  rainLantern?: {kind: 'spring' | 'eaves'; lantern: FestivalPoint; target: FestivalPoint};
};
export const commissionIds = Object.keys(COMMISSIONS) as CommissionId[];

const gap = (a: FestivalPoint, b: FestivalPoint) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const order = (a: FestivalPoint, b: FestivalPoint) => a.y - b.y || a.x - b.x;
const point = ({ x, y }: FestivalPoint) => ({ x, y });

export function cleanGardenCommissions(raw: unknown, size: number, hasSecond: boolean): GardenCommissions | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
  const saved = raw as Record<string, unknown>;
  const rain = cleanMistFestival(saved.rain, size, hasSecond);
  const spores = cleanMistFestival(saved.spores, size, hasSecond);
  const rainLantern = cleanMistFestival(saved.rain_lantern, size, hasSecond);
  if (rain || spores || rainLantern) return { ...(rain ? { rain } : {}), ...(spores ? { spores } : {}),
    ...(rainLantern ? { rain_lantern: rainLantern } : {}) };
}

function rainLanternTarget(lantern: FestivalPoint, tiles: readonly PlacedTile[]): CommissionPlan['rainLantern'] {
  const neighbors = tiles.filter(t => gap(lantern,t) === 1).sort(order);
  // The eave intercepts the light if both possible targets touch the same lantern.
  const house = neighbors.find(t => t.facilityId === 'sanctuary');
  const spring = house ? undefined : neighbors.find(t => t.facilityId === 'spring');
  return house ? {kind:'eaves',lantern:point(lantern),target:point(house)}
    : spring ? {kind:'spring',lantern:point(lantern),target:point(spring)} : undefined;
}

export function activeCommissionForWeather(
  weather: string, enabled: (id: CommissionId) => boolean,
): CommissionId | undefined {
  if (weather === COMMISSIONS.rain_lantern.weather && enabled('rain_lantern')) return 'rain_lantern';
  return commissionIds.find(id => COMMISSIONS[id].weather === weather && enabled(id));
}

export function commissionAnchors(id: CommissionId, tiles: readonly PlacedTile[]): FestivalPoint[] {
  return tiles.filter(t => t.facilityId === COMMISSIONS[id].facility &&
    (id !== 'rain_lantern' || Boolean(rainLanternTarget(t, tiles)))).map(point).sort(order);
}

export function planCommission(id: CommissionId, tiles: readonly PlacedTile[], size: number, choice?: FestivalPoint): CommissionPlan {
  if (id === 'mist') return { ...planMistFestival(tiles, size, choice), commission: id, links: [] };
  const middle = { x: (size - 1) / 2, y: (size - 1) / 2 };
  const anchors = commissionAnchors(id, tiles);
  const start = (choice && anchors.find(a => gap(a, choice) === 0)) ??
    [...anchors].sort((a, b) => gap(a, middle) - gap(b, middle) || order(a, b))[0];
  if (id === 'rain_lantern') {
    const rainLantern = start ? rainLanternTarget(start,tiles) : undefined;
    const focus = rainLantern ? {x:(rainLantern.lantern.x+rainLantern.target.x)/2,y:(rainLantern.lantern.y+rainLantern.target.y)/2} : middle;
    return {commission:id, opening:rainLantern?.kind === 'spring' ? 'water' : 'light', focus,
      ...(rainLantern ? {anchor:rainLantern.lantern,rainLantern} : {}),
      lamps:rainLantern ? [rainLantern.lantern] : [],
      links:rainLantern ? [{from:rainLantern.lantern,to:rainLantern.target}] : [],
      key:rainLantern ? [id,rainLantern.kind,rainLantern.lantern.x,rainLantern.lantern.y,rainLantern.target.x,rainLantern.target.y].join(':') : id+':none'};
  }
  const focus = start ?? middle;
  const nodes: FestivalPoint[] = [focus];
  const links: CommissionPlan['links'] = [];
  if (start && id === 'rain') {
    const remaining = anchors.filter(a => a !== start);
    // Always find the next spring from the last one, rather than shooting from the bottle center.
    while (remaining.length && nodes.length < 12) {
      const from = nodes[nodes.length - 1];
      remaining.sort((a, b) => gap(a, from) - gap(b, from) || order(a, b));
      const to = remaining.shift()!;
      links.push({ from, to });
      nodes.push(to);
    }
  } else if (start) {
    const trees = tiles.filter(t => t.facilityId === 'ancient_tree').map(point).sort(order);
    if (trees.length) {
      const mushrooms = [start, ...anchors.filter(a => a !== start).sort((a, b) => gap(a, start) - gap(b, start) || order(a, b))].slice(0, 8);
      for (const from of mushrooms) {
        const to = trees.reduce((best, tree) => gap(tree, from) < gap(best, from) ? tree : best);
        links.push({ from, to });
        if (from !== start) nodes.push(from);
      }
    }
  }

  return { commission: id, opening: id === 'rain' ? 'water' : 'tree', focus, ...(start ? { anchor: start } : {}),
    lamps: nodes, links, key: [id, focus.x, focus.y, ...links.map(({ from, to }) => `${from.x},${from.y}>${to.x},${to.y}`)].join(':') };
}

export function applyCommissionAction(id: CommissionId, saved: MistFestival | undefined, balance: number, bottle: BottleId,
  tiles: readonly PlacedTile[], action: FestivalAction): ReturnType<typeof applyFestivalAction> {
  if (id === 'mist') return applyFestivalAction(saved, balance, bottle, tiles, action);
  const { cost } = COMMISSIONS[id];
  if (action.type === 'buy' ? saved || balance < cost : !saved) return null;
  if ('anchor' in action && action.anchor && !commissionAnchors(id, tiles).some(a => gap(a, action.anchor!) === 0)) return null;
  const setting = action.type === 'disable'
    ? { ...saved?.bottles[bottle], enabled: false }
    : { enabled: true, ...(action.anchor ? { anchor: point(action.anchor) } : {}) };
  return { balance: action.type === 'buy' ? balance - cost : balance, festival: { owned: true, bottles: { ...saved?.bottles, [bottle]: setting } } };
}
