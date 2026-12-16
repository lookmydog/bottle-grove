import { STORY_CAT, STORY_FROG, STORY_ENDINGS, STORY_OPENING, STORY_ROUTES, STORY_TITLE } from './cardStory.ts';

type Line = readonly [speaker:string, text:string, scene:string];
type Scene = {art:string; label:string; alt?:string; fallback?:string};
type Ending = {label:string; choice:string; keepsake:string};
type Route = Ending & {lines: readonly Line[]; scene:string};
export type StoryRecord = { first:string; seen:string[] };
type CardFlags = Record<string,{unlocked?:boolean}|undefined>;
type Chapter = {
  title:string; card:string; partner:string; name:string; guest:string;
  scenes:Record<string,Scene>; opening:readonly Line[]; routes:Record<string,Route>;
};
const card = (id:string,label:string):Scene => ({art:`/cards/${id}.jpg`,label});
const art = (slug:string,label:string):Scene => ({art:`/art/postcards/${slug}.webp`,label});
const cg = (slug:string,label:string,alt:string,fallback:string):Scene =>
  ({art:`/art/card-stories/${slug}.webp`,label,alt,fallback});

export const CARD_STORIES = {
  moon: {
    title:STORY_TITLE, card:STORY_CAT,partner:STORY_FROG,name:'月影貓靈',guest:'雨蛙',
    opening:STORY_OPENING,
    scenes:{
      garden:art('moonshadow-pawprint','雨後的瓶景'),
      cat:card(STORY_CAT,'月影貓靈'),
      pool:{art:'/art/observations/rain-frog.webp',label:'泉眼旁的雨蛙'},
      window:art('hollow-window-letter','亮起暖燈的屋簷'),
      'eave-ending':cg('eave-dawn','天亮後的屋簷','月影貓靈和雨蛙在屋簷下一起等到天亮，窗邊仍留著一盞暖燈。','window'),
    },
    routes:{
      spring:{...STORY_ENDINGS.spring,lines:STORY_ROUTES.spring,scene:'pool'},
      eave:{...STORY_ENDINGS.eave,lines:STORY_ROUTES.eave,scene:'eave-ending'},
    }
  },
  leaf: {
    title:'留一拍給樹聽',card:'leaf_flute_pixie',partner:'tree_spirit',name:'葉笛精靈',guest:'樹靈',
    scenes:{
      grove:art('leaf-flute-tea','午後的林間'),
      flute:card('leaf_flute_pixie','葉笛精靈'),
      tree:card('tree_spirit','樹靈'),
      'leaf-ending':cg('leaf-duet','樹根旁的合奏','葉笛精靈在樹樁一側吹奏，樹靈在另一側用指尖打拍子。','grove'),
    },
    opening:[
      ['旁白','午後起風，葉笛精靈換了三片葉子。每次吹到第四拍，他就停住。','grove'],
      ['你','那一拍有什麼不對嗎？','flute'],
      ['葉笛精靈','這是我跟樹靈學的曲子。以前我吹三個音，他就敲一下樹根。現在多半是我一個人在吹。','flute'],
      ['旁白','你們往古木看去。樹靈把一片落葉翻了個面，慢慢放到你們中間。','tree'],
      ['樹靈','我還記得曲子。只是今年的風，比我記得的要急。','tree'],
      ['葉笛精靈','我可以替你敲那一下。可是都由我來，還算合奏嗎？','flute'],
      ['旁白','風又把樹樁上的葉尖掀起。這次，他沒有急著用手按住。','grove'],
    ],
    routes:{
      listen:{
        label:'聽風一拍',choice:'先停下來，聽樹的拍子',keepsake:'原來沒吹的那一拍，也有人在聽。',
        scene:'grove',
        lines:[
          ['你','先別接著吹。聽聽這棵樹會怎麼數。','grove'],
          ['旁白','你們等了片刻。枝條沒動，倒是踩在樹根旁的泥裡冒出一個小泡。','grove'],
          ['樹靈','你聽，雨水還沒走完。以前我們也會等它。','tree'],
          ['旁白','葉笛精靈把笛子橫在膝頭，這次沒有拿起來。風吹過葉尖，才聽得出原來它有兩個音。','grove'],
          ['葉笛精靈','那今天的第四拍，就讓它自己唱吧。','flute'],
          ['葉笛精靈','原來沒吹的那一拍，也有人在聽。','flute'],
        ],
      },
      duet:{
        label:'樹根合奏',choice:'吹慢一點，留一拍給樹',keepsake:'下次合奏，別把那一拍替我填滿。',
        scene:'leaf-ending',
        lines:[
          ['你','吹慢一點吧。那一拍留在原地，不必替他。','grove'],
          ['旁白','第一個音幾乎被風帶走，第二個音便輕了些。吹到第三個音時，葉笛精靈閉上了眼。','flute'],
          ['旁白','樹靈還是慢了一點。敲下去時是雙響，第一聲是指節，第二聲是樹樁上的葉子彈了起來。','tree'],
          ['葉笛精靈','不是那樣敲的。……不過，再一次好嗎？','flute'],
          ['旁白','他從頭吹了一遍。這回第四拍也響了兩聲，你們都沒有笑場。','grove'],
          ['樹靈','下次合奏，別把那一拍替我填滿。','tree'],
        ],
      },
    },
  },
  aurora: {
    title:'把最後一束光還給夜色',card:'aurora_dancer_spirit',partner:'stardust_moth',name:'極光舞者',guest:'星塵夜蛾',
    scenes:{
      sky:art('aurora-bottle-night','極光下的泉面'),
      dancer:card('aurora_dancer_spirit','極光舞者'),
      moth:card('stardust_moth','星塵夜蛾'),
      'aurora-ending':cg('aurora-farewell','水中的最後一舞','極光舞者俯身把一束光放到泉面，星塵夜蛾循著倒影飛過。','sky'),
    },
    opening:[
      ['旁白','夜快結束了，極光舞者還捏著一縷沒有散掉的光。星塵夜蛾在她指尖繞了第三圈。','sky'],
      ['極光舞者','泉眼沒留住整片天空，卻留住了這一束。你說，該把它放在哪裡？','dancer'],
      ['你','妳不是一直說，舞只跳給今晚看嗎？','dancer'],
      ['極光舞者','以前這麼說，是因為沒有人問我，最後一步去了哪裡。','dancer'],
      ['旁白','夜蛾落在泉沿，翅膀合起來時，比一片乾葉還安靜。牠好像看見水裡也有一隻自己。','moth'],
      ['極光舞者','留下來會怎樣？放開它又會怎樣？這兩個我都想知道。','dancer'],
      ['旁白','她鬆了一點指尖，讓那束光剛好夠照亮你看不清的水邊。','sky'],
    ],
    routes:{
      stay:{
        label:'借光一宿',choice:'留在泉邊，陪夜蛾一會兒',keepsake:'今晚的光，留到你想睡的時候就好。',
        scene:'moth',
        lines:[
          ['你','讓它照著泉沿吧。夜蛾在那裡，還沒想走。','moth'],
          ['旁白','她把光拴在一根低低垂下的蕨葉上，離夜蛾兩步遠。夜蛾起先往光飛，後來落回了原來那塊石頭。','sky'],
          ['極光舞者','牠好像不是想要光，只是想看清楚有沒有人在。','dancer'],
          ['旁白','你們在泉邊坐著，沒有再說。光變細了一些，夜蛾把觸角放低了，像終於打算休息。','moth'],
          ['極光舞者','如果明天再遇到牠，我想先坐下來。這次不用跳舞。','dancer'],
          ['極光舞者','今晚的光，留到你想睡的時候就好。','dancer'],
        ],
      },
      release:{
        label:'水中最後一舞',choice:'放進水面，讓夜色接回去',keepsake:'有些光不必留住，你看過，它就沒有白亮。',
        scene:'aurora-ending',
        lines:[
          ['你','放回泉面吧。說不定水知道要送它去哪裡。','sky'],
          ['旁白','光碰到水時沒有碎。一條細亮的影子從她指尖滑出去，貼著泉面慢慢往前。','sky'],
          ['旁白','夜蛾沿著那道光飛，也不追得太近。像是這支舞原本就需要兩個人隔著水完成。','moth'],
          ['極光舞者','你看，它會自己走完。我以前總在最後一拍回頭，怕一回頭就找不到它。','dancer'],
          ['旁白','水裡的光越來越淡。她等到看不見了才抬頭，這一次沒有回頭，只向你伸手，讓你從泉邊站起來。','sky'],
          ['極光舞者','有些光不必留住，你看過，它就沒有白亮。','dancer'],
        ],
      },
    },
  },
  mist: {
    title:'霧散前的第一聲',card:'mist_brook_singer',partner:'dewdrop_sprite',name:'霧溪歌姬',guest:'晨露精靈',
    scenes:{
      creek:art('mist-brook-song','霧裡的溪岸'),
      singer:card('mist_brook_singer','霧溪歌姬'),
      dew:card('dewdrop_sprite','晨露精靈'),
      'mist-ending':cg('mist-first-note','一滴露水的回聲','晨露精靈把露珠放進泉水，霧溪歌姬在岸邊俯身聽第一聲回音。','creek'),
    },
    opening:[
      ['旁白','天還沒亮。霧溪歌姬站在水邊，嘴唇動了一下，卻沒有發出聲音。','creek'],
      ['霧溪歌姬','以前我一開口，對岸會回一句。這幾天水漲了，什麼都聽不見。','singer'],
      ['晨露精靈','我在上游找了一圈，沒有看見妳的回聲。但這顆露水是我特地接住的。','dew'],
      ['旁白','晨露精靈把捧著的露珠舉到鼻尖。裡面的樹倒著長，連你們也倒了過來。','dew'],
      ['你','妳想再唱一次，還是今天先聽點別的？','creek'],
      ['霧溪歌姬','我怕一開口，又只剩我自己。','singer'],
      ['旁白','岸邊沒有誰催她。直到露珠在精靈的手裡輕輕一晃。','dew'],
    ],
    routes:{
      hum:{
        label:'霧裡輕哼',choice:'我陪妳哼第一句',keepsake:'不是每一句都要有回音，才算有人聽見。',
        scene:'creek',
        lines:[
          ['你','不用唱給對岸。我坐在這裡，妳唱第一句就好。','creek'],
          ['旁白','你先哼了半個音。調子有點不準，晨露精靈卻正好跟上。','dew'],
          ['霧溪歌姬','原來你也會唱錯。','singer'],
          ['你','我還有第二個音，也可以唱錯給妳聽。','creek'],
          ['旁白','她笑了。下一句是她接的，並沒有再望向對岸。','singer'],
          ['霧溪歌姬','不是每一句都要有回音，才算有人聽見。','singer'],
        ],
      },
      ripple:{
        label:'露水先開口',choice:'讓露珠先落進泉裡',keepsake:'等我不知道怎麼開口時，我會記得那一聲。',
        scene:'mist-ending',
        lines:[
          ['你','要不要今天讓小露珠先唱？','dew'],
          ['晨露精靈','那你們要坐近一點。牠可沒有學過怎麼唱得很大聲。','dew'],
          ['旁白','露珠離開葉尖時像一顆玻璃星星。碰到水面，只響了一聲，很輕。','creek'],
          ['旁白','霧溪歌姬俯下身。她沒有馬上跟唱，只看著水紋一圈一圈回到腳邊。','singer'],
          ['霧溪歌姬','原來不用唱得比河水大聲。明天我還想來聽。','singer'],
          ['霧溪歌姬','等我不知道怎麼開口時，我會記得那一聲。','singer'],
        ],
      },
    },
  },
  amber: {
    title:'夏天留不留得住？',card:'amber_sap_spirit',partner:'flower_crown_sylph',name:'琥珀樹脂使者',guest:'花冠小妖精',
    scenes:{
      clearing:art('amber-hollow-secret','夏末的林地'),
      keeper:card('amber_sap_spirit','琥珀樹脂使者'),
      sylph:card('flower_crown_sylph','花冠小妖精'),
      'amber-ending':cg('amber-last-petal','琥珀裡的最後一瓣','琥珀樹脂使者與花冠小妖精在夏末的陽光裡捧起封著一片花瓣的琥珀。','clearing'),
    },
    opening:[
      ['旁白','花冠小妖精拆下那頂戴了一整夏的花冠。只碰了一下，就掉了一片花瓣。','clearing'],
      ['花冠小妖精','這片有個缺口。第一次編花冠時，我太用力，把它捏破了。','sylph'],
      ['琥珀樹脂使者','我可以用樹脂留住它。曬一會兒就會透光，以後還看得見那個缺口。','keeper'],
      ['旁白','小妖精看看花瓣，又看看花蕊中幾顆還沒掉落的種子。','sylph'],
      ['花冠小妖精','每次夏天走掉，我就想把它留下來。可是明年如果長出別的花，我也想認識它。','sylph'],
      ['你','那這次，妳想留住哪一部分？','clearing'],
      ['旁白','她把手攤開。種子很小，舊花瓣也沒有你以為的那麼脆。','sylph'],
    ],
    routes:{
      sow:{
        label:'留一點空地',choice:'把種子種下去',keepsake:'明年回來時，別先猜它會開什麼顏色。',
        scene:'sylph',
        lines:[
          ['你','把種子留給下一個夏天吧。我們找一點空地。','clearing'],
          ['旁白','你們在背陰處挖了幾個小洞。花冠小妖精挖得太淺，使者也沒有替她重挖。','clearing'],
          ['琥珀樹脂使者','讓它自己試試。樹根也不是第一天就知道往哪長。','keeper'],
          ['旁白','小妖精把那片缺角的花瓣放在土上，當作記號。風一吹，記號就飄走了。','clearing'],
          ['花冠小妖精','沒關係，我還認得這裡。明年我們再坐一次這塊石頭。','sylph'],
          ['花冠小妖精','明年回來時，別先猜它會開什麼顏色。','sylph'],
        ],
      },
      seal:{
        label:'留住一瓣夏天',choice:'只封存那片缺角的花瓣',keepsake:'留一片就夠了，其他的夏天還可以往前走。',
        scene:'amber-ending',
        lines:[
          ['你','不用封整頂花冠。就留下那片妳認得的。','clearing'],
          ['旁白','使者用一根細草把花瓣推進樹脂。小妖精伸手想撫平那個缺口，想了一下，又停住了。','keeper'],
          ['花冠小妖精','還是留這樣吧。這是我第一次編花冠才會有的樣子。','sylph'],
          ['旁白','她們一起把琥珀舉到陽光下。光穿過那道缺口，照出一小塊沒有花瓣的亮斑。','clearing'],
          ['琥珀樹脂使者','剩下的種子放妳口袋。哪天想種，我陪妳找地方。','keeper'],
          ['花冠小妖精','留一片就夠了，其他的夏天還可以往前走。','sylph'],
        ],
      },
    },
  },
} satisfies Record<string,Chapter>;
export type CardStoryId = keyof typeof CARD_STORIES;
export type AddedStoryId = Exclude<CardStoryId,'moon'>;
export type CardStoryShelf = Partial<Record<AddedStoryId,StoryRecord>>;
export const STORY_IDS = Object.keys(CARD_STORIES) as CardStoryId[];
export function isCardStoryId(id:unknown):id is CardStoryId {
  return typeof id==='string' && Object.hasOwn(CARD_STORIES,id);
}
export const cardChapter=(id:CardStoryId):Chapter=>CARD_STORIES[id];
export function canPlayChapter(id:CardStoryId,cards:CardFlags):boolean {
  const {card,partner}=cardChapter(id);
  return Boolean(cards[card]?.unlocked===true&&cards[partner]?.unlocked===true);
}
export function isChapterRoute(id:CardStoryId,key:unknown):key is string {
  return typeof key==='string'&&Object.hasOwn(cardChapter(id).routes,key);
}
export function normalizeStoryShelf(raw:unknown,cards:CardFlags):CardStoryShelf|undefined {
  if(!raw||typeof raw!=='object')return;
  const input=raw as Record<string,unknown>, out:CardStoryShelf={};
  for(const id of STORY_IDS){
    if(id==='moon'||!canPlayChapter(id,cards))continue;
    const candidate=input[id];
    if(!candidate||typeof candidate!=='object')continue;
    const {first,seen}=candidate as {first:unknown;seen:unknown};
    if(!isChapterRoute(id,first))continue;
    const valid=Array.isArray(seen)?seen.filter(v=>isChapterRoute(id,v)):[];
    out[id]={first,seen:[...new Set([first,...valid])]};
  }
  return Object.keys(out).length?out:undefined;
}
export function completeChapter(prior:StoryRecord|undefined,route:string):StoryRecord {
  if(!prior)return {first:route,seen:[route]};
  return prior.seen.includes(route)?prior:{first:prior.first,seen:[...prior.seen,route]};
}
