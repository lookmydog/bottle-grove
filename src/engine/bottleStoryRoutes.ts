import type { AmbienceMode } from '../config/terrariumConfig.ts';
import type { PlacedTile } from './terrariumCalculator.ts';
import { detectHabitats } from './habitatSystem.ts';

export const BOTTLE_STORY = 'moonGarden';
export const BOTTLE_STORY_ROUTES = ['spring', 'eave'] as const;
export type BottleStoryRoute = typeof BOTTLE_STORY_ROUTES[number];

export const BOTTLE_STORY_HINTS: Record<BottleStoryRoute,string> = {
  spring: '雨夜微光。讓同一棵古木貼著泉眼與暖燈，泉眼旁不要有生態小屋。',
  eave: '雨夜微光。讓同一棵古木貼著泉眼與暖燈，再讓生態小屋貼著那座泉眼。'
};

export function planBottleStory(tiles: readonly PlacedTile[], ambience:AmbienceMode, size:number): BottleStoryRoute | undefined {
  if (ambience !== 'rain_night') return;
  const valid = tiles.filter(({ x,y }) => Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<size&&y<size);
  const habitats=detectHabitats(valid,ambience,size);
  const cats = new Set(habitats.filter(scene=>scene.kind==='moonshadow_cat').map(({tree})=>`${tree.x},${tree.y}`));
  const lamps = valid.filter(tile=>tile.facilityId==='lantern');
  const frog = habitats.filter(scene=>scene.kind==='frog' && cats.has(`${scene.tree.x},${scene.tree.y}`) &&
    lamps.some(lamp=>Math.abs(lamp.x-scene.tree.x)+Math.abs(lamp.y-scene.tree.y)===1))
    .sort((a,b)=>a.tree.y-b.tree.y || a.tree.x-b.tree.x)[0];
  return frog ? frog.frog?.habit==='shelter'?'eave':'spring' : undefined;
}

export function availableBottleStoryRoutes(
  tiles: readonly PlacedTile[], ambience:AmbienceMode, size:number, record?: { seen: readonly string[] }
): BottleStoryRoute[] {
  const current=planBottleStory(tiles,ambience,size);
  return BOTTLE_STORY_ROUTES.filter(route=>route===current || record?.seen.includes(route));
}

export const BOTTLE_CHAPTERS = {
  moonGarden: BOTTLE_STORY_HINTS,
  dewFluteGarden: {
    roots: '霧靄晨曦。讓古木貼著泉眼，泉眼旁不要有暖燈。',
    lamp: '霧靄晨曦。讓古木和暖燈都貼著同一座泉眼。'
  },
  mothGarden: {
    lamp: '星夜靜謐。讓古木貼著暖燈，暖燈旁不要有泉眼。',
    mirror: '星夜靜謐。讓古木和泉眼都貼著同一盞暖燈。'
  }
} satisfies Record<string, Record<string,string>>;

export type BottleChapterId = keyof typeof BOTTLE_CHAPTERS;
export function isBottleChapter(id: string): id is BottleChapterId {
  return Object.hasOwn(BOTTLE_CHAPTERS,id);
}

export const bottleChapterHints = (id: BottleChapterId): Readonly<Record<string,string>> => BOTTLE_CHAPTERS[id];

export function planBottleChapter(
  id: BottleChapterId, tiles: readonly PlacedTile[], ambience: AmbienceMode, size: number
): string | undefined {
  if (id==='moonGarden') return planBottleStory(tiles,ambience,size);
  const morning=id==='dewFluteGarden';
  if (ambience!==(morning?'misty_dawn':'night')) return;
  const valid=tiles.filter(({x,y})=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<size&&y<size);
  const board=new Map(valid.map(tile=>[tile.y*size+tile.x,tile.facilityId]));
  const adjacent=({x,y}:PlacedTile,facilityId:string)=>(
    (x>0&&board.get(y*size+x-1)===facilityId) ||
    (x+1<size&&board.get(y*size+x+1)===facilityId) ||
    (y>0&&board.get((y-1)*size+x)===facilityId) ||
    (y+1<size&&board.get((y+1)*size+x)===facilityId)
  );
  const anchor=valid.filter(t=>t.facilityId===(morning?'spring':'lantern')&&adjacent(t,'ancient_tree'))
    .sort((a,b)=>a.y-b.y||a.x-b.x)[0];
  if (!anchor) return;
  if (morning) return adjacent(anchor,'lantern')?'lamp':'roots';
  return adjacent(anchor,'spring')?'mirror':'lamp';
}

export function availableBottleChapterRoutes(
  id:BottleChapterId, tiles:readonly PlacedTile[], ambience:AmbienceMode, size:number, record?:{ seen:readonly string[] }
):string[] {
  const current=planBottleChapter(id,tiles,ambience,size);
  return Object.keys(bottleChapterHints(id)).filter(route=>route===current || record?.seen.includes(route));
}

export function bottleChapterSignature(tiles:readonly PlacedTile[], ambience:AmbienceMode, size:number):string {
  return (Object.keys(BOTTLE_CHAPTERS) as BottleChapterId[])
    .map(id=>planBottleChapter(id,tiles,ambience,size)??'').join('/');
}
