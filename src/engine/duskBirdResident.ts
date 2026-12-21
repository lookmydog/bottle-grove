import { matureGrowthTree } from './treeGrowth.ts';
import type { AmbienceMode } from '@/config/terrariumConfig';
import type { BottleId } from '@/engine/bottleSystem';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export type BirdPoint = Pick<PlacedTile, 'x' | 'y'>;
export type DuskBirdResident = { bottle: BottleId; home: BirdPoint };
export type BirdActivity = 'preen' | 'bathe' | 'deliver' | 'roost' | 'shelter' | 'buds';
export type BirdPhotoActivity = Extract<BirdActivity, 'deliver' | 'bathe'>;
export const birdPhotoTitles: Record<BirdPhotoActivity, string> = { deliver: '暖燈送葉', bathe: '泉邊洗羽' };

/** The photo waits for the displayed pose, not a timer measured from the tap. */
export function isBirdPhotoMoment(activity: BirdActivity, flightMs: number, ageMs: number): boolean {
  const pose = ageMs - flightMs;
  return activity === 'deliver' ? pose >= 740 && pose <= 1550 : activity === 'bathe' && pose >= 145 && pose <= 405;
}

export type BirdStop = { activity: BirdActivity; at: BirdPoint; ms: number };
export type BirdRoutine = { key: string; home: BirdPoint; rim: boolean; stops: BirdStop[]; invitation?: true };

const record = (x: unknown): x is Record<string, unknown> => Boolean(x && typeof x === 'object' && !Array.isArray(x));
const point = ({ x, y }: BirdPoint) => ({ x, y });
const isCell = (n: unknown, size: number): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < size;
const distance = (a: BirdPoint, b: BirdPoint) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const label = ({ x, y }: BirdPoint) => x + ',' + y;
function closest(tiles: readonly PlacedTile[], facility: PlacedTile['facilityId'], near: BirdPoint, limit = Infinity) {
  return tiles.filter(t => t.facilityId === facility && distance(t, near) <= limit)
    .sort((a, b) => distance(a, near) - distance(b, near) || a.y - b.y || a.x - b.x)[0];
}

export function cleanDuskBird(raw: unknown, size: number, hasSecond: boolean): DuskBirdResident | undefined {
  if (!record(raw) || (raw.bottle !== 'original' && !(hasSecond && raw.bottle === 'second')) || !record(raw.home)) return;
  const { x, y } = raw.home;
  if (isCell(x, size) && isCell(y, size)) return { bottle: raw.bottle, home: { x, y } };
}

/** A full bottle still has branches to land on, even without the old clearing. */
export function duskBirdBranch(tiles: readonly PlacedTile[], size: number): BirdPoint | undefined {
  const tree = closest(tiles, 'ancient_tree', { x: (size - 1) / 2, y: (size - 1) / 2 });
  if (tree) return point(tree);
}

export function planResidentBird(
  resident: DuskBirdResident | undefined, active: BottleId, tiles: readonly PlacedTile[],
  ambience: AmbienceMode, size: number, now = Date.now()
): BirdRoutine | undefined {
  if (!resident || resident.bottle !== active) return;
  const tree = closest(tiles, 'ancient_tree', resident.home);
  const home = tree ? point(tree) : { x: size - 0.5, y: size - 0.5 };
  const rim = !tree;
  const spring = closest(tiles, 'spring', home, 3);
  const lamp = closest(tiles, 'lantern', home, 4);
  const stops: BirdStop[] = [];
  const add = (activity: BirdActivity, at: BirdPoint, ms: number) => stops.push({ activity, at: point(at), ms });
  if (ambience === 'rain_night') {
    add('shelter', home, 5200);
  } else if (ambience === 'night' || ambience === 'aurora_night') {
    add('roost', home, 6200);
  } else {
    if (ambience === 'dusk') {
      const amber = matureGrowthTree(tiles, 'amber', now);
      if (amber?.treeGrowth?.amber) {
        const sign = ['north','east'].includes(amber.treeGrowth.amber.side) ? 1 : -1;
        add('buds', { x: amber.x + 0.21 * sign, y: amber.y - 0.21 * sign }, 1850);
      }
      if (lamp) add('deliver', lamp, 2500);
    }
    if (spring) add('bathe', spring, ambience === 'dusk' ? 1900 : 2650);
    add('preen', home, 3100);
  }
  return { home, rim, stops, key: [active, ambience, label(home), rim,
    ...stops.map(s => s.activity + '@' + label(s.at))].join(':') };
}

export function birdRoutineText(routine?: BirdRoutine): string {
  if (!routine) return '';
  const activities = routine.stops.map(s => s.activity);
  if (activities.includes('shelter')) return routine.rim ? '正在瓶沿避雨。' : '正在古樹下躲雨。';
  if (activities.includes('roost')) return routine.rim ? '停在瓶沿睡覺。' : '回古樹休息了。';
  const place = routine.rim ? '瓶沿' : '枝頭';
  if (activities.includes('buds')) return '到琥珀古木啄一下亮芽，再沿著瓶景巡一圈。';
  if (activities.includes('deliver') && activities.includes('bathe')) return '會在暖燈和泉水之間來回，累了就回' + place + '。';
  if (activities.includes('deliver')) return '會把金葉叼到暖燈下，再回' + place + '。';
  if (activities.includes('bathe')) return '會到附近的泉眼洗羽，再回' + place + '。';
  return '附近沒有牠會用的泉眼或暖燈。牠會先在' + place + '理羽。';
}
