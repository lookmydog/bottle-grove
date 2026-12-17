export type NestWind = 'outbound' | 'returning';
export type LeafSocket = 'eave' | 'gap';
export type NestLanding = 'lantern' | 'eave';
export type NestChoice = 'invite' | 'wait';
export const NEST_TALE_TITLE = '風停以前，燈留著';
export const NEST_TALE = {
  opening: [
    '近處屋簷下，牠把鼻尖往外探了一點。對岸那盞燈，剛好亮到能照出一小截空枝。',
    '你挪開擋風葉。雲縫裡透進一陣順風，飛鼠攏起尾巴，在下一陣風來以前張開滑翔膜。',
    '落地後牠沒急著回頭，只用前爪把沾在尾尖的樹屑一點點梳掉。你要敲一下欄杆，還是陪牠坐一會兒？'
  ],
  ending: {
    invite: ['你輕敲欄杆。牠豎起耳朵，卻沒有立刻飛回來，只朝這端伸了個懶腰。', '你把手收回來，留了一截空枝。牠想回來的時候，自然有地方落腳。'],
    wait: ['你沒有出聲。風小下來，對岸的暖燈照著牠放鬆的尾巴，像一小團還沒收起來的毛毯。', '今晚不用飛第二趟。燈留著就好。']
  }
} as const;

export function planCloudNest(wind: NestWind, leaf: LeafSocket): { landing: NestLanding; note: string } {
  if (wind === 'returning') return { landing: 'eave', note: '回風從對岸吹回來，飛鼠會沿短路鑽進近處屋簷。' };
  if (leaf === 'gap') return { landing: 'eave', note: '擋風葉截住了跨谷的順風；飛鼠改走近處的屋簷。' };
  return { landing: 'lantern', note: '雲縫沒被擋住，順風能把飛鼠送到對岸暖燈。' };
}
export function rememberCloudLanding(seen: readonly NestLanding[], landing: NestLanding): readonly NestLanding[] {
  return seen.includes(landing) ? seen : [...seen,landing];
}
export function canReadNestTale(seen: readonly NestLanding[]): boolean {
  return seen.includes('lantern') && seen.includes('eave');
}
