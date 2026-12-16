export const STORY_CAT = 'moonshadow_cat_spirit';
export const STORY_FROG = 'frog_rain';
export const STORY_TITLE = '今晚，燈留給誰？';

export const STORY_ENDINGS = {
  spring: {label:'泉邊等雨', choice:'陪牠去泉邊', keepsake:'下次迷路的時候，我會先想起這裡。'},
  eave: {label:'屋簷留燈', choice:'替牠在屋簷留燈', keepsake:'明晚不用等我。燈亮著就好。'},
} as const;
export type StoryEnding = keyof typeof STORY_ENDINGS;
export interface CardStoryRecord { first:StoryEnding; seen:StoryEnding[]; }
type Cards = Record<string,{unlocked?:boolean} | undefined>;
export const canReadCardStory = (cards:Cards):boolean =>
  cards[STORY_CAT]?.unlocked===true && cards[STORY_FROG]?.unlocked===true;
export const isStoryEnding = (value:unknown):value is StoryEnding => value==='spring'||value==='eave';

export function normalizeCardStory(value:unknown): CardStoryRecord | undefined {
  if(!value||typeof value!=='object')return;
  const {first,seen} = value as {first?:unknown;seen?:unknown};
  if(!isStoryEnding(first))return;
  return {first,seen:[first,...(Array.isArray(seen)&&seen.includes(first==='spring'?'eave':'spring')?[first==='spring'?'eave':'spring'] as StoryEnding[]:[])]};
}
export function rememberCardStory(previous:CardStoryRecord|undefined, ending:StoryEnding):CardStoryRecord {
  if(!previous)return {first:ending,seen:[ending]};
  return previous.seen.includes(ending)?previous:{first:previous.first,seen:[...previous.seen,ending]};
}

type Speaker = '旁白'|'月影貓靈'|'雨蛙'|'你';
type Scene = 'garden'|'cat'|'pool'|'window';
export type StoryLine = readonly [speaker:Speaker, text:string, scene:Scene];
export const STORY_OPENING: readonly StoryLine[] = [
  ['旁白','雨剛小了一點。玻璃上原本各走各的水珠，碰在一起，滾成一條亮亮的線。','garden'],
  ['旁白','泉眼那邊傳來一聲蛙鳴。只一聲，短得像有人在敲門，敲完又不好意思。','garden'],
  ['月影貓靈','你聽見了嗎？牠今天叫得不太一樣。','cat'],
  ['你','雨蛙連下雨的聲音都聽得懂，怎麼會有你聽不懂的叫聲？','cat'],
  ['月影貓靈','我只聽得懂想走的聲音。腳步往後退時，濕葉子會輕輕響。','cat'],
  ['旁白','她說著，把尾巴往自己身邊收了一點。平常聊到天快亮，她也是這樣，一句再見都不留。','cat'],
  ['雨蛙','呱。','pool'],
  ['月影貓靈','牠是在等雨，還是在等誰？','cat'],
] as const;

export const STORY_ROUTES: Record<StoryEnding, readonly StoryLine[]> = {
  spring: [
    ['你','陪牠去泉邊吧。不用猜，坐近一點就知道了。','pool'],
    ['旁白','你留了一步的空。月影貓靈蹲在你旁邊，尾巴尖小心避開水面。不遠處，雨蛙讓出半片葉子。','pool'],
    ['雨蛙','我在等最後一滴。太早叫的話，會把它嚇回去。','pool'],
    ['旁白','你們真的安靜下來。很久以後，一滴水從葉尖落下。泉面那圈漣漪推著倒影，三個身影終於碰到一起。','pool'],
    ['月影貓靈','我第一次來，也不知道自己在等什麼。只是你那天把燈忘了熄，我就順著光走了進來。','cat'],
    ['你','那盞燈沒有忘。那天我看見屋簷底下有一串濕腳印。','cat'],
    ['旁白','她抬頭看你，沒有說信不信。第二聲蛙鳴響起時，她的尾巴碰到了水，這次沒有收回去。','pool'],
    ['月影貓靈','下次迷路的時候，我會先想起這裡。','cat'],
  ],
  eave: [
    ['你','不如替牠在屋簷留一盞燈。想過來的時候，至少知道路。','garden'],
    ['旁白','你把燈芯挑高了一點。暖光先爬上窗格，再落到泉邊，剛好照見雨蛙正把一片濕葉拖回屋簷。','window'],
    ['雨蛙','這片葉子夠大。你們要坐下嗎？','window'],
    ['月影貓靈','我以前天亮前就走，不是怕天亮。是怕留下來以後，有一天你得開口請我走。','cat'],
    ['你','那今天先坐一會兒。你想走的時候，再走。','window'],
    ['旁白','她真的坐了下來。雨蛙在葉子底下打了個呵欠，窗上的燈影漸漸被晨色沖淡。這次沒有人催她。','window'],
    ['旁白','起身時，月影貓靈用指尖把你擱在窗邊的燈往屋裡推了一寸。','window'],
    ['月影貓靈','明晚不用等我。燈亮著就好。','cat'],
  ],
};
