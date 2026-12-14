import type { ExtraMemories } from './extraMemories.ts';
import { extraMemoryProgress } from './extraMemories.ts';
import type { ObservationJournal } from './observationJournal';
import type { TidalDiscoveryId } from './tidalBottle';

export interface ExtraMemorySource {
  observations?: ObservationJournal;
  extraMemories?: ExtraMemories;
  tidalBottle?: { discoveries?: TidalDiscoveryId[] };
  cardResonance?: { sawMoonlitSpring?: true };
}

// String observations let the catalog recognize hand-written journal additions without
// owning those definitions. Catalog integration tests check that every source exists.
type Beat = `note:${string}` | `tide:${TidalDiscoveryId}` | 'photo:deliver' | 'photo:bathe' | 'resonance:moonlit';
type Plate = `observations/${string}` | `tidal-discoveries/${TidalDiscoveryId}.webp` | `extra-memories/${string}` | `max-star/${string}`;
type Scene = readonly [beat: Beat, label: string, plate: Plate];
interface MemoryChapter {
  id: string;
  group: '林中日常' | '手札番外' | '潮岸往返';
  title: string;
  scenes: readonly [Scene, Scene];
  story: string;
}

export const LEGACY_EXTRA_MEMORIES = ['two-dusk-letters', 'after-the-rain'] as const;
export const MEMORY_CHAPTERS: readonly MemoryChapter[] = [
  {
    id: 'second-ripple', group: '林中日常', title: '雨蛙《第二圈漣漪》',
    scenes: [
      ['note:frog', '雨夜在古樹與泉眼旁看雨蛙', 'observations/rain-frog.webp'],
      ['note:after_rain_reflection', '看見雨後水窪中的古樹倒影', 'observations/after-rain-reflection.webp']
    ],
    story: '第一圈是雨蛙唱的，第二圈是天亮後的回音。'
  },
  {
    id: 'leaf-doorstep', group: '林中日常', title: '拾光雀與月影貓《門前兩片葉》',
    scenes: [
      ['photo:deliver', '在手札的拾光雀頁拍下暖燈送葉', 'extra-memories/two-dusk-letters.webp'],
      ['note:moonshadow_keepsake', '天亮後看見月影貓留在屋外的私藏', 'observations/moonshadow-keepsake.webp']
    ],
    story: '一片葉放在燈下，一件寶物留在門邊。沒有碰面的兩個住戶，像是交換了禮物。'
  },
  {
    id: 'light-returned', group: '林中日常', title: '燈蕊小仙子《歸還的燈》',
    scenes: [
      ['note:borrowed_glow', '在手札記下兩瓶借光', 'observations/borrowed-glow.webp'],
      ['note:lantern_fairy', '留在滿庭微光的終點，等燈蕊小仙子出現', 'observations/lantern-fairy.webp']
    ],
    story: '仙子一路護著那點暖光，最後把它放回原來的一盞燈。'
  },
  {
    id: 'silver-trajectories', group: '林中日常', title: '苔帽小蝸與星尾鰩《兩道銀線》',
    scenes: [
      ['note:moss_snail', '在霧晨看苔帽小蝸留下銀線', 'observations/moss-snail.webp'],
      ['note:aurora_ray', '在極光下看星尾鰩游過兩座泉眼', 'observations/aurora-ray.webp']
    ],
    story: '一筆寫在泥土，一筆寫在高空。要等到天黑，才看得出兩個筆畫原來連得起來。'
  },
  {
    id: 'well-without-moon', group: '林中日常', title: '月影貓靈《水裡的月亮還在》',
    scenes: [
      ['resonance:moonlit', '將月影貓靈與泉心聖靈一起入瓶，觸發泉邊月影', 'max-star/moonshadow-spring.jpg'],
      ['note:dewdrop_deer', '見到雨後倒影裡的露珠鹿', 'extra-memories/after-the-rain.webp']
    ],
    story: '昨晚貓爪撥過的那片水，天亮後居然借給一頭小鹿當鏡子。'
  },
  {
    id: 'flight-school', group: '林中日常', title: '拾光雀《洗過羽毛再出門》',
    scenes: [
      ['note:dusk_bird', '在黃昏古樹旁遇見拾光雀', 'observations/dusk-bird.webp'],
      ['photo:bathe', '在手札的拾光雀頁拍下泉邊洗羽', 'extra-memories/two-dusk-letters.webp']
    ],
    story: '牠不怕水，怕的是飛起來前尾巴還沒甩乾。一串水珠就這樣被帶上了樹。'
  },
  {
    id: 'path-of-small-lights', group: '林中日常', title: '月影貓《沿光走的地圖》',
    scenes: [
      ['note:moonshadow_walk', '在雨夜看月影貓沿空地走到暖燈', 'observations/moonshadow-walk.webp'],
      ['note:full_garden_light', '滿格瓶景從霧晨轉日間，觀察微光接力', 'observations/full-garden-light.webp']
    ],
    story: '空著的地方有腳印，放滿的地方有光。兩張不同的地圖，都指向一個可以回去的地方。'
  },
  {
    id: 'under-the-sun', group: '手札番外', title: '日間篇《光打開第一頁》',
    scenes: [
      ['note:fern_scroll', '完成日間的蕨芽手札：古木相鄰泉眼與生態小屋', 'observations/fern-scroll.svg'],
      ['note:sun_dial', '完成日間的屋影手札：生態小屋兩側各有泉眼', 'observations/sun-dial.svg']
    ],
    story: '葉尖先展開，屋影才慢慢移過去。瓶中的早晨就這樣不聲不響地開始。'
  },
  {
    id: 'morning-silver', group: '手札番外', title: '晨霧篇《銀露的寄件人》',
    scenes: [
      ['note:reed_pearls', '在霧靄晨曦讓泉眼兩側各有一棵古木', 'observations/reed-pearls.svg'],
      ['note:moss_snail', '在蘑菇叢與泉眼旁遇見苔帽小蝸', 'observations/moss-snail.webp']
    ],
    story: '是樹枝把露水掛得這麼整齊，還是蝸牛昨夜畫錯了線？再晚一點來，信就會被太陽收走。'
  },
  {
    id: 'one-cap-two-weathers', group: '手札番外', title: '蘑菇篇《借一把傘》',
    scenes: [
      ['note:spore_parasol', '霧靄晨曦時，讓發光蘑菇貼著古木與生態小屋', 'observations/spore-parasol.svg'],
      ['note:rain_cups', '雨夜時，讓泉眼同時貼著發光蘑菇和暖燈', 'observations/rain-cups.svg']
    ],
    story: '薄霧用菇傘托住孢子，雨夜則借它接水。直到停雨，誰也沒想起要把傘收起來。'
  },
  {
    id: 'nightshift', group: '手札番外', title: '暮色篇《接手天色》',
    scenes: [
      ['note:ember_seed', '暮色黃昏讓生態小屋貼著古木與暖燈', 'observations/ember-seed.svg'],
      ['note:lantern_bridge', '暮色黃昏讓古木兩側各有一盞暖燈', 'observations/lantern-bridge.svg']
    ],
    story: '最後一點夕陽落到屋邊；樹兩側的人依序點燈，把黃昏留得稍微久一點。'
  },
  {
    id: 'eave-concert', group: '手札番外', title: '暖簷篇《讓雨先唱》',
    scenes: [
      ['note:rain_eave', '雨夜讓生態小屋貼著泉眼與暖燈', 'observations/rain-eave.svg'],
      ['note:frog', '雨夜在古樹與泉眼旁看雨蛙', 'observations/rain-frog.webp']
    ],
    story: '水沿簷口滴了三聲，泉邊才回一聲。住得近一點，就有一整夜的曲目可聽。'
  },
  {
    id: 'door-visitor', group: '手札番外', title: '樹洞篇《不敲門的訪客》',
    scenes: [
      ['note:night_insect', '星夜讓古木樹洞屋貼著發光蘑菇與暖燈', 'observations/night-insect.svg'],
      ['note:moonshadow_home', '雨夜讓月影貓沿著空地走回樹洞屋', 'observations/moonshadow-home.webp']
    ],
    story: '小蟲不敲門，只繞著暖光飛一圈。屋裡的窗亮了又暗，貓已經睡了。'
  },
  {
    id: 'sky-windows', group: '手札番外', title: '星夜篇《窗內外的天色》',
    scenes: [
      ['note:star_windows', '星夜讓暖燈兩側各有一座生態小屋', 'observations/star-windows.svg'],
      ['note:aurora_halo', '極光夜空讓泉眼貼著古木、暖燈和生態小屋', 'observations/aurora-halo.svg']
    ],
    story: '兩扇窗從裡面照亮瓶子，泉眼卻從外頭收進一圈極光。這天晚上，沒人捨得拉窗簾。'
  },
  {
    id: 'shell-exchange', group: '潮岸往返', title: '夕殼蟹與珠紋海螺《兩扇殼門》',
    scenes: [
      ['tide:hermit', '在潮汐圖鑑觀察夕殼蟹', 'tidal-discoveries/hermit.webp'],
      ['tide:snail', '在潮汐圖鑑觀察珠紋海螺', 'tidal-discoveries/snail.webp']
    ],
    story: '最合腳的門要自己背著走，最漂亮的門卻慢得像永遠沒開過。'
  },
  {
    id: 'visitors-at-low-tide', group: '潮岸往返', title: '蘆岸白鷺與漂木小狐《低潮的兩位客人》',
    scenes: [
      ['tide:egret', '在潮汐圖鑑觀察蘆岸白鷺', 'tidal-discoveries/egret.webp'],
      ['tide:fox', '在潮汐圖鑑觀察漂木小狐', 'tidal-discoveries/fox.webp']
    ],
    story: '白鷺知道哪片水最淺，小狐知道哪截木頭最暖。退潮時牠們各坐一邊，誰也不趕誰。'
  },
  {
    id: 'amber-and-rust', group: '潮岸往返', title: '岸星海星與琥珀潮蛾《沙上的兩顆星》',
    scenes: [
      ['tide:star', '在潮汐圖鑑觀察岸星海星', 'tidal-discoveries/star.webp'],
      ['tide:moth', '在潮汐圖鑑觀察琥珀潮蛾', 'tidal-discoveries/moth.webp']
    ],
    story: '一顆掉在石縫裡，另一顆從潮燈飛下來。晚一點漲潮，還能多看一會。'
  },
  {
    id: 'common-current', group: '潮岸往返', title: '潮光水母與銀弧潮鰩《一道水路》',
    scenes: [
      ['tide:jelly', '在潮汐圖鑑觀察潮光水母', 'tidal-discoveries/jelly.webp'],
      ['tide:ray', '在潮汐圖鑑觀察銀弧潮鰩', 'tidal-discoveries/ray.webp']
    ],
    story: '水母把光放在水流上，潮鰩從三座小池之間接走它，像接走一枚漂來的信封。'
  },
  {
    id: 'kelp-theatre', group: '潮岸往返', title: '藻庭海馬與折光小烏賊《海藻布幕》',
    scenes: [
      ['tide:seahorse', '在潮汐圖鑑觀察藻庭海馬', 'tidal-discoveries/seahorse.webp'],
      ['tide:squid', '在潮汐圖鑑觀察折光小烏賊', 'tidal-discoveries/squid.webp']
    ],
    story: '海馬拉住布幕，小烏賊把彩光推上舞台。觀眾只有一池水，卻看得目不轉睛。'
  },
  {
    id: 'high-tide-neighbors', group: '潮岸往返', title: '石窗花園鰻與望潮月鹿《隔著水打招呼》',
    scenes: [
      ['tide:eel', '在潮汐圖鑑觀察石窗花園鰻', 'tidal-discoveries/eel.webp'],
      ['tide:moon', '在潮汐圖鑑觀察望潮月鹿', 'tidal-discoveries/moon.webp']
    ],
    story: '鰻從石窗探頭，鹿在岸上低頭。從水面看，兩個動作竟像在互相行禮。'
  },
  {
    id: 'reed-holiday', group: '潮岸往返', title: '蘆岸白鷺《從露水走到海邊》',
    scenes: [
      ['note:reed_pearls', '在一般瓶的霧靄晨曦，讓泉眼兩側各有古木', 'observations/reed-pearls.svg'],
      ['tide:egret', '在潮汐圖鑑觀察蘆岸白鷺', 'tidal-discoveries/egret.webp']
    ],
    story: '露珠黏在樹下，潮滴懸在蘆葉。對白鷺而言，瓶和瓶之間只差幾步。'
  },
  {
    id: 'two-water-mirrors', group: '潮岸往返', title: '露珠鹿與望潮月鹿《兩面水鏡》',
    scenes: [
      ['note:dewdrop_deer', '一般瓶從雨夜轉日間時，在水窪看見露珠鹿', 'extra-memories/after-the-rain.webp'],
      ['tide:moon', '在潮汐圖鑑觀察望潮月鹿', 'tidal-discoveries/moon.webp']
    ],
    story: '一面鏡子留給清晨，一面鏡子留給漲潮。兩隻鹿只在收起鏡子的片刻看見對方。'
  }
];

export const EXTRA_MEMORY_TOTAL = LEGACY_EXTRA_MEMORIES.length + MEMORY_CHAPTERS.length;

export function hasMemoryBeat(save: ExtraMemorySource, beat: Beat): boolean {
  if (beat === 'photo:deliver') return save.extraMemories?.bird?.deliver === true;
  if (beat === 'photo:bathe') return save.extraMemories?.bird?.bathe === true;
  if (beat === 'resonance:moonlit') return save.cardResonance?.sawMoonlitSpring === true;
  if (beat.startsWith('tide:')) return save.tidalBottle?.discoveries?.includes(beat.slice(5) as TidalDiscoveryId) ?? false;
  return Object.prototype.hasOwnProperty.call(save.observations ?? {}, beat.slice(5));
}

export function extraMemoryCount(save: ExtraMemorySource): number {
  const progress = extraMemoryProgress(save.extraMemories, save.observations);
  return Number(progress.bird) + Number(progress.deer) +
    MEMORY_CHAPTERS.filter(chapter => chapter.scenes.every(([beat]) => hasMemoryBeat(save, beat))).length;
}
