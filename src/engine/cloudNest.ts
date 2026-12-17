export const NEST_WINDS = ['outbound','returning','rising'] as const;
export const NEST_LANDINGS = ['eave','lantern','cloud','crown'] as const;
export type NestWind = typeof NEST_WINDS[number];
export type LeafSocket = 'eave' | 'gap';
export type NestLanding = typeof NEST_LANDINGS[number];
export type NestChoice = 'invite' | 'wait';
export type BellSocket = 'valley' | 'crown';
export type PadSocket = 'shore' | 'cloud';
export interface NestLayout { leaf: LeafSocket; bell: BellSocket; pad: PadSocket }
export interface CloudNestSave { wind: NestWind; layout: NestLayout; seen: readonly NestLanding[] }
export const NEST_PRESETS = {
  lantern: { title:'暖燈夜航', wind:'outbound', layout:{leaf:'eave',bell:'valley',pad:'shore'} },
  cloud: { title:'棉雲渡口', wind:'outbound', layout:{leaf:'eave',bell:'valley',pad:'cloud'} },
  crown: { title:'高枝聽風', wind:'rising', layout:{leaf:'eave',bell:'crown',pad:'shore'} },
} as const satisfies Record<string,{title:string; wind:NestWind; layout:NestLayout}>;
export const NEST_DEFAULT = NEST_PRESETS.lantern;
export const NEST_TALE_TITLE = '風停以前，燈留著';

export const NEST_TALES = {
  lantern: {
    title:NEST_TALE_TITLE, required:['eave','lantern'],
    opening: [
      '近處屋簷下，牠把鼻尖往外探了一點。對岸那盞燈，剛好亮到能照出一小截空枝。',
      '你挪開擋風葉。雲縫裡透進一陣順風，飛鼠攏起尾巴，在下一陣風來以前張開滑翔膜。',
      '落地後牠沒急著回頭，只用前爪把沾在尾尖的樹屑一點點梳掉。你要敲一下欄杆，還是陪牠坐一會兒？'
    ],
    choices:['輕敲欄杆','陪牠坐一會兒'],
    ending: {
      invite: ['你輕敲欄杆。牠豎起耳朵，卻沒有立刻飛回來，只朝這端伸了個懶腰。','你把手收回來，留了一截空枝。牠想回來的時候，自然有地方落腳。'],
      wait: ['你沒有出聲。風小下來，對岸的暖燈照著牠放鬆的尾巴，像一小團還沒收起來的毛毯。','今晚不用飛第二趟。燈留著就好。']
    }
  },
  cloud: {
    title:'借一角雲睡', required:['cloud'],
    opening:[
      '棉雲墊往下陷了一點。飛鼠原本把爪子縮著，等發現墊子沒有散開，才放心把整條尾巴放下來。',
      '一小團雲沾在牠耳尖。牠甩了兩下，沒甩掉，乾脆歪著頭靠在墊邊。',
      '風鈴還在下面響。你可以撥掉牠耳尖那團雲，或把那一角墊子留給牠。'
    ],
    choices:['替牠撥掉雲絮','把墊子讓給牠'],
    ending:{
      invite:['你伸手時，牠先縮了一下，然後自己把耳朵往你手邊送。','雲絮飄走了。牠挪開半個身位，好像那一小塊空地原本就留給你。'],
      wait:['你挪到風鈴聽不太見的地方。回頭時，牠的尾巴已經蓋住鼻子。','耳尖那團雲沒有走，和牠一起打了個小盹。']
    }
  },
  crown:{
    title:'鈴響一次就好', required:['crown'],
    opening:[
      '最高的樹枝上沒有暖燈。飛鼠落在暗處，抬起一隻爪子，等風鈴自己靠過來。',
      '第一下鈴聲很輕，連遠處的雲都沒有動。牠轉頭確認你也聽見了，才收起爪子。',
      '下一陣上升風正要來。你想跟牠合奏一聲，還是把這個安靜的地方還給牠？'
    ],
    choices:['也輕碰一次','讓樹梢安靜下來'],
    ending:{
      invite:['你的那一下比牠慢半拍。飛鼠沒有催，尾巴在枝上掃了一小圈。','你們只合奏了一次，卻記得清楚是哪一陣風。'],
      wait:['你沒有再碰鈴。牠沿著枝條往高處走了兩步，坐到最靠近月亮的地方。','一聲就夠了。剩下的夜色不必填滿。']
    }
  }
} as const satisfies Record<string,{title:string;required:readonly NestLanding[];opening:readonly string[];choices:readonly [string,string];ending:Record<NestChoice,readonly string[]>}>;
export type NestTaleId = keyof typeof NEST_TALES;
export const NEST_TALE=NEST_TALES.lantern;

function clean<T extends string>(x:unknown, choices:readonly T[], fallback:T):T {
  return choices.includes(x as T)?x as T:fallback;
}
export function normalizeCloudNest(raw:unknown): CloudNestSave|undefined {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
  const s=raw as Record<string,unknown>;
  const l=s.layout&&typeof s.layout==='object'&&!Array.isArray(s.layout)?s.layout as Record<string,unknown>:{};
  const seen=new Set(Array.isArray(s.seen)?s.seen.slice(0,32):[]);
  return {
    wind:clean(s.wind,NEST_WINDS,NEST_DEFAULT.wind),
    layout:{leaf:clean(l.leaf,['eave','gap'],'eave'),bell:clean(l.bell,['valley','crown'],'valley'),pad:clean(l.pad,['shore','cloud'],'shore')},
    seen:NEST_LANDINGS.filter(v=>seen.has(v))
  };
}

export function planCloudNest(wind:NestWind, choice:NestLayout|LeafSocket):{landing:NestLanding;note:string} {
  const {leaf,bell,pad}=typeof choice==='string'?{...NEST_DEFAULT.layout,leaf:choice}:choice;
  if(wind==='returning')return {landing:'eave',note:'回風從對岸吹回來，飛鼠會沿短路到近處屋簷。'};
  if(leaf==='gap')return {landing:'eave',note:'擋風葉截住雲縫的氣流，飛鼠改去屋簷。'};
  if(wind==='rising'&&bell==='crown')return {landing:'crown',note:'高枝的風鈴標出上升風口，飛鼠會借風上去碰鈴。'};
  if(pad==='cloud')return {landing:'cloud',note:'棉雲墊在雲島上，飛鼠有地方停下來蹭雲休息。'};
  if(wind==='rising')return {landing:'eave',note:'上升風在，但高枝還沒掛風鈴，雲島也沒有軟墊。牠會先去屋簷。'};
  return {landing:'lantern',note:'雲縫沒被擋住，順風會把飛鼠送到對岸暖燈。'};
}

export function rememberCloudLanding(seen:readonly NestLanding[],landing:NestLanding):readonly NestLanding[] {
  return seen.includes(landing)?seen:[...seen,landing];
}
export function canReadNestTale(seen:readonly NestLanding[],tale:NestTaleId='lantern'):boolean {
  return NEST_TALES[tale].required.every(site=>seen.includes(site));
}
export function nextNestWind(wind:NestWind):NestWind {
  return NEST_WINDS[(NEST_WINDS.indexOf(wind)+1)%NEST_WINDS.length];
}
