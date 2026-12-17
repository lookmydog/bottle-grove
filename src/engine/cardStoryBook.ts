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
  shelter: {
    title:'兩片葉子的屋簷',card:'red_bellied_squirrel',partner:'hedgehog',name:'赤腹松鼠',guest:'刺蝟',
    scenes:{
      roots:art('hedgehog-moss','秋雨裡的老樹根'),
      squirrel:card('red_bellied_squirrel','赤腹松鼠'),
      hedgehog:card('hedgehog','刺蝟'),
      'shelter-ending':cg('two-leaf-roof','兩片葉子的屋簷','赤腹松鼠和刺蝟躲在兩片交疊的楓葉下，雨水順著葉尖滴在屋外。','roots'),
    },
    opening:[
      ['旁白','秋雨剛落下，赤腹松鼠就把洞口那片最大的楓葉往下拉。再低一點，藏在裡面的栗子就淋不到了。','roots'],
      ['旁白','樹根另一頭傳來一聲很小的噴嚏。刺蝟還想躲進葉堆，背上卻已經頂了兩片濕葉。','hedgehog'],
      ['赤腹松鼠','你要進來嗎？不過栗子不能挪。最後一顆放到哪裡，我得記得。','squirrel'],
      ['刺蝟','我不用進去。我只想坐在不會滴水的地方，等我的腳乾一點。','hedgehog'],
      ['旁白','松鼠往裡面退了一步，給刺蝟留出位置。刺蝟試著一轉身，背上的濕葉差一點就掃進栗子堆。','roots'],
      ['赤腹松鼠','原來讓出位置，跟讓人坐得下，是兩件事。','squirrel'],
      ['旁白','你在旁邊找到第二片楓葉。它不夠大，卻剛好能和洞口那片搭在一起。','roots'],
    ],
    routes:{
      neighbors:{
        label:'隔著一道樹根',choice:'用第二片葉子做隔壁的小棚',keepsake:'隔一條樹根，也可以算是一起等雨停。',scene:'hedgehog',
        lines:[
          ['你','把它撐在另一邊吧。你們不用擠，也能說話。','roots'],
          ['旁白','刺蝟用鼻尖把短樹枝推進泥裡。松鼠從洞口探出頭，告訴牠哪一頭應該再抬高一點。','roots'],
          ['刺蝟','這樣好多了。腳有地方放，背上的葉子也不用急著拿掉。','hedgehog'],
          ['旁白','雨點在兩片各自的葉子上落出兩種聲音。松鼠把栗子數了一遍，又從另一邊聽見一聲噴嚏。','squirrel'],
          ['赤腹松鼠','還在喔？我沒有在催你。只是剛才那聲，比前一聲小很多。','squirrel'],
          ['刺蝟','隔一條樹根，也可以算是一起等雨停。','hedgehog'],
        ],
      },
      shared:{
        label:'同一個屋簷',choice:'把兩片葉子搭成一個長屋簷',keepsake:'栗子有自己的地方，你也有。','scene':'shelter-ending',
        lines:[
          ['你','不必擠進同一個洞。把屋簷往外接一點，外面也坐得下。','roots'],
          ['旁白','松鼠按住裡側那片，刺蝟把樹枝頂到外側。第一滴雨從接縫漏下來，兩個同時往旁邊讓。','roots'],
          ['刺蝟','把外面那片墊低一點。雨就會往外走，不會走到你的栗子那邊。','hedgehog'],
          ['旁白','這次雨水沿著葉脈流到最外面的葉尖。刺蝟把濕葉甩掉，松鼠也不用再數一次栗子。','roots'],
          ['赤腹松鼠','明天下雨的話，你不用先問。這一格剛好留著。','squirrel'],
          ['赤腹松鼠','栗子有自己的地方，你也有。','squirrel'],
        ],
      },
    },
  },
  thaw: {
    title:'結冰以前的約定',card:'frost_crystal_fairy',partner:'springheart_spirit',name:'冰晶小仙子',guest:'泉心聖靈',
    scenes:{
      bank:art('frost-clover-vow','清晨的霜岸'),
      frost:card('frost_crystal_fairy','冰晶小仙子'),
      spring:card('springheart_spirit','泉心聖靈'),
      'thaw-ending':cg('half-frost-window','半扇霜窗','冰晶小仙子在泉沿留下一彎霜花，泉心聖靈捧著從缺口流出的泉水。','bank'),
    },
    opening:[
      ['旁白','第一場霜覆上泉眼。冰晶小仙子蹲在泉邊，拿指頭敲了敲自己畫的六角霜花。','bank'],
      ['冰晶小仙子','這次沒有一片畫歪。妳等一下來看，天亮的時候它會透光。','frost'],
      ['旁白','泉心聖靈沒有抬頭。她把手掌貼在冰下，讓一串小氣泡從指縫裡出去。','spring'],
      ['泉心聖靈','我很想看。不過泉水平常會從這個地方出去。妳把出口也畫進去了。','spring'],
      ['冰晶小仙子','那我把它擦掉？可是我昨天練到最後，才終於沒有把第六瓣弄歪。','frost'],
      ['旁白','她伸手去碰霜花，又怕手一暖，整朵就沒了。泉心聖靈把手掌挪到一旁，沒有替她動。','bank'],
      ['泉心聖靈','我們可以重新畫一扇。也可以給這一扇留個缺口。妳想試哪個？','spring'],
    ],
    routes:{
      melt:{
        label:'把霜畫到岸上',choice:'讓泉面解凍，在岸上另畫一朵',keepsake:'下一朵不用畫得一樣，我還是看得出是妳畫的。',scene:'frost',
        lines:[
          ['你','岸上那塊石頭也會接到晨光。不如把下一朵畫在那裡。','bank'],
          ['冰晶小仙子','可是第一朵就沒了。……妳剛才有看見第六瓣嗎？','frost'],
          ['泉心聖靈','看見了。你還沒來的時候，她已經指給我看兩次。','spring'],
          ['旁白','冰鬆開時，整朵花轉了半圈，沿水滑走了。小仙子跑到岸上的石頭旁，這次先從最大的一瓣畫起。','bank'],
          ['冰晶小仙子','這朵只有五瓣。石頭邊緣就到這裡，我不想再硬擠一瓣。','frost'],
          ['泉心聖靈','下一朵不用畫得一樣，我還是看得出是妳畫的。','spring'],
        ],
      },
      gap:{
        label:'半扇霜窗',choice:'留半面霜花，另一半讓泉水走',keepsake:'窗不必關嚴，水才知道怎麼回來。',scene:'thaw-ending',
        lines:[
          ['你','先試著開一條縫。也許不用把整朵花擦掉。','bank'],
          ['旁白','小仙子沿著一條葉脈慢慢劃下去。泉心聖靈用手指托住冰的另一端，免得一整片一起沉下去。','frost'],
          ['旁白','第一道水從下面湧出去。原本看不見的半朵霜花，在水面倒過來，湊成了一整朵。','bank'],
          ['冰晶小仙子','我還以為少一半就不好看了。等等，妳先別動，我想看它們並在一起。','frost'],
          ['泉心聖靈','好。明天我也從這個缺口出來，妳就會知道我到了。','spring'],
          ['泉心聖靈','窗不必關嚴，水才知道怎麼回來。','spring'],
        ],
      },
    },
  },
  starmark: {
    title:'給缺角的星一個位置',card:'stardust_witchlet',partner:'nightfall_guardian',name:'星屑小魔女',guest:'夜空守護者',
    scenes:{
      roof:art('aurora-bottle-night','屋瓦上方的夜空'),
      witch:card('stardust_witchlet','星屑小魔女'),
      guard:card('nightfall_guardian','夜空守護者'),
      'starmark-ending':cg('starless-waypoint','屋瓦上的熄燈約定','星屑小魔女坐在屋瓦上，夜空守護者放下小燈，兩人望向星群裡沒有補亮的位置。','roof'),
    },
    opening:[
      ['旁白','星屑小魔女站在屋脊，數到第七顆星時又數了一遍。她把粉罐翻過來，罐底只掉出一粒砂。','roof'],
      ['星屑小魔女','早知道就不把剩下半罐用在彎角。少一顆，遠遠看會以為我還沒做完。','witch'],
      ['夜空守護者','我剛接班時，就是看著那個地方走回來的。','guard'],
      ['星屑小魔女','看著哪個地方？那裡沒有亮啊。','witch'],
      ['夜空守護者','右邊三顆、左邊三顆，中間沒亮。經過這裡時，我就知道小屋在下面。','guard'],
      ['旁白','守護者把提燈放在屋脊。小魔女捏著最後一粒砂。你看得出來，她還是很想收好今晚的尾。','roof'],
      ['星屑小魔女','如果不補那顆，這一點星粉還可以做什麼？','witch'],
    ],
    routes:{
      eaves:{
        label:'回家的第一級台階',choice:'把最後一點星粉留在踏腳石上',keepsake:'今晚最小的一顆星，在回家的第一級台階。',scene:'guard',
        lines:[
          ['你','守護者找得到方向了。我們照亮屋外那塊總踩不準的踏腳石。','roof'],
          ['旁白','小魔女爬下梯子，蹲著把剩下的砂放在石縫。風把帽子吹歪，她的手倒是比剛才穩。','witch'],
          ['夜空守護者','這裡我每次都會踩空。昨天還怪自己走太急。','guard'],
          ['旁白','守護者試了兩步，鞋底這回乾乾淨淨。小魔女把空罐舉起來晃了晃，終於不再等它掉東西。','roof'],
          ['星屑小魔女','下次妳回來，就從這裡數。只數一顆，應該不會算錯。','witch'],
          ['星屑小魔女','今晚最小的一顆星，在回家的第一級台階。','witch'],
        ],
      },
      notch:{
        label:'認得那個暗處',choice:'把星粉蓋起來，陪守護者記住這個空位',keepsake:'沒亮的地方不是弄丟了，是我們約好在這裡見。',scene:'starmark-ending',
        lines:[
          ['你','先不用決定怎麼用。跟著守護者走一遍，看看她認得的是哪裡。','roof'],
          ['旁白','小魔女把罐蓋旋緊，挪到守護者身旁。從瓦上另一頭看，三顆星連成的斜線慢慢出現了。','witch'],
          ['夜空守護者','就在那條斜線轉彎的地方。下次我看著它回來，妳不必守在屋頂。','guard'],
          ['旁白','兩人把提燈放得低了一點。小魔女原本伸著手想指，最後把手放回膝上，只用眼睛再數了一遍。','roof'],
          ['星屑小魔女','我今天有做完。回去我會把那顆應該沒亮的星，也畫進我的圖上。','witch'],
          ['星屑小魔女','沒亮的地方不是弄丟了，是我們約好在這裡見。','witch'],
        ],
      },
    },
  },
  moonGarden: {
    title:'一片葉子的兩個去處', card:STORY_CAT, partner:STORY_FROG, name:'月影貓靈', guest:'雨蛙',
    scenes:{
      garden:art('moonshadow-pawprint','微雨裡的瓶景'),
      cat:card(STORY_CAT,'月影貓靈'),
      pool:{art:'/art/observations/rain-frog.webp',label:'泉眼邊'},
      window:art('hollow-window-letter','生態小屋的屋簷'),
      'leaf-ferry-ending':cg('moon-leaf-ferry','第一趟葉船','月影貓靈俯身護住一艘葉船，雨蛙在長滿苔蘚的泉邊看它出發。','pool')
    },
    opening:[
      ['旁白','雨沒停。一片黃葉從古木落下，雨蛙伸出前腳，剛好按住它。','garden'],
      ['月影貓靈','撿到這麼完整的一片，妳要拿它做什麼？','cat'],
      ['雨蛙','本來沒想好。不過你們挪過瓶裡的東西，水滴走的路已經不一樣了。','pool'],
      ['旁白','她把燈轉向葉子。葉脈上那滴雨珠，往比較亮的一側滾了半格。','garden']
    ],
    routes:{
      spring:{
        label:'來回一趟的葉船', choice:'跟著牠到泉邊', scene:'leaf-ferry-ending',
        keepsake:'如果葉船回不來，我們就坐到對岸等它。',
        lines:[
          ['旁白','泉邊沒有屋簷。雨蛙把葉柄折成一道小欄杆，說這艘船至少不該弄濕乘客的腳。','pool'],
          ['月影貓靈','妳不是本來就不怕濕？','cat'],
          ['雨蛙','不是我坐。今天載的是這顆露珠。','pool'],
          ['你','先別推。妳看那滴雨快落下來了，等它來送船。','pool'],
          ['旁白','你們等到那一聲噗。葉船轉了個小圈，雨蛙沿著泉沿跟過去；她伸手替它擋了一下風，沒有碰水。','pool'],
          ['月影貓靈','它好像比我還會找路。出發以前，也沒說一定要回原處。','cat'],
          ['月影貓靈','如果葉船回不來，我們就坐到對岸等它。','cat']
        ]
      },
      eave:{
        label:'屋簷下的第二拍',choice:'跟著牠到屋簷下',scene:'window',
        keepsake:'下次雨太吵，留半片葉子給我就好。',
        lines:[
          ['旁白','小屋就在泉邊。屋簷同時滴著三股水，坐近了才知道它們每次都敲在同一塊石頭。','window'],
          ['雨蛙','我明明想叫第二聲，這裡每回都先替我叫掉了。','window'],
          ['月影貓靈','那借我一下葉子。不是拿來擋雨，是換一個地方讓雨落。','cat'],
          ['旁白','她把黃葉斜斜塞進石縫。右邊那滴落在葉尖，滑到旁邊的泥裡。只剩兩聲，第二聲比第一聲輕。','window'],
          ['你','這回聽見妳了。原來不是雨蛙變小聲。','window'],
          ['雨蛙','葉子再往我這裡挪一點。她的尾巴也一直被滴到。','window'],
          ['月影貓靈','下次雨太吵，留半片葉子給我就好。','cat']
        ]
      }
    }
  },
  dewFluteGarden: {
    title:'露珠裡的第一個音',card:'dewdrop_sprite',partner:'leaf_flute_pixie',name:'晨露精靈',guest:'葉笛精靈',
    scenes:{
      dawn:art('mist-brook-song','霧靄裡的泉岸'),
      dew:card('dewdrop_sprite','晨露精靈'),
      flute:card('leaf_flute_pixie','葉笛精靈'),
      lit:art('firefly-lantern','暖燈照得到的泉邊'),
      'dew-ending':cg('dew-first-note','葉尖的第一個音','葉笛精靈與晨露精靈守著蕨尖的一滴露水，在老樹根底下等它落下。','dawn'),
    },
    opening:[
      ['旁白','霧低得貼著水。葉笛精靈吹了第一個音，就有一滴露水從葉面掉下去。','dawn'],
      ['晨露精靈','剛剛那滴，我從蕨尖接了半天。','dew'],
      ['葉笛精靈','我以為吹輕一點，它就不會掉。下次我走遠一點？','flute'],
      ['晨露精靈','不用走。你看，還有一滴。這次換我決定什麼時候讓它落下來。','dew'],
    ],
    routes:{
      roots:{
        label:'樹根下的第一拍',choice:'到沒有燈的樹根下聽',keepsake:'今天的第一拍，是它自己落下來的。',scene:'dew-ending',
        lines:[
          ['旁白','泉邊的樹根還暗著。晨露精靈扶住蕨葉，讓你們靠近一點。','dawn'],
          ['葉笛精靈','看不清楚耶。妳點頭的時候，我也會錯過。','flute'],
          ['晨露精靈','那就不要看我。等你聽見水裡「啵」的一聲，再吹。','dew'],
          ['旁白','你聽見三個滴答，都太輕。第四聲從水裡響起，笛子只接了一個音。','dawn'],
          ['葉笛精靈','原來我不是第一個。下次可以也讓別人先開始嗎？','flute'],
          ['晨露精靈','今天的第一拍，是它自己落下來的。','dew'],
        ],
      },
      lamp:{
        label:'替暖光吹一聲',choice:'把葉尖轉到暖燈旁',keepsake:'燈照住了那一滴，沒照住也不要緊。',scene:'lit',
        lines:[
          ['旁白','暖燈照到泉沿。葉笛精靈沒有吹，只把葉片往上翹了翹。','lit'],
          ['晨露精靈','等一下。它把整盞燈都裝進去了，而且是倒著的。','dew'],
          ['旁白','葉笛精靈湊近了些。一聲短笛還沒吹完，露水先滾到他鼻尖上。','flute'],
          ['晨露精靈','這樣也算接住吧？只是接得有點出乎意料。','dew'],
          ['旁白','兩個人笑得又抖掉一滴。這一次，水裡映著兩張倒過來的笑臉。','lit'],
          ['葉笛精靈','燈照住了那一滴，沒照住也不要緊。','flute'],
        ],
      },
    },
  },
  mothGarden: {
    title:'今晚不只一顆星',card:'stardust_moth',partner:'nightfall_guardian',name:'星塵夜蛾',guest:'夜空守護者',
    scenes:{
      grove:art('moth-stardust','星夜裡的古木'),
      moth:card('stardust_moth','星塵夜蛾'),
      guardian:card('nightfall_guardian','夜空守護者'),
      lamp:art('firefly-lantern','暖燈旁的樹皮'),
      'mirror-ending':cg('moth-borrowed-star','泉裡的那顆星','夜空守護者坐在森林清泉旁，星塵夜蛾飛向水面倒映的一顆星。','grove'),
    },
    opening:[
      ['旁白','暖燈亮了。星塵夜蛾繞了三圈，停下來時，翅膀還抖個不停。','grove'],
      ['夜空守護者','剛才少一圈。每晚都飛四圈，你在找什麼嗎？','guardian'],
      ['旁白','小蛾用觸角碰碰玻璃，朝天空轉了半個身。它記得那顆星的位置，今晚卻被枝葉擋住。','moth'],
      ['夜空守護者','那我們不必一直仰著脖子。先看看燈照得到哪裡。','guardian'],
    ],
    routes:{
      lamp:{
        label:'借燈留個記號',choice:'看暖燈照亮的樹皮',keepsake:'那顆星不必每天都出來，才算在這裡。',scene:'lamp',
        lines:[
          ['旁白','暖燈旁沒有泉水，只有兩片樹皮。守護者把小瓶往旁邊放，正好留下三道亮斑。','lamp'],
          ['夜空守護者','你記得那顆星在哪個位置嗎？我借你這一格。','guardian'],
          ['旁白','星塵夜蛾落在第三道亮斑旁。守護者用白色小石子標住那個位置。','moth'],
          ['夜空守護者','明晚若還看不到，先來這裡坐一下也可以。','guardian'],
          ['旁白','這次夜蛾不用補飛第四圈。它把翅膀收起，前腳輕輕搭著石子。','lamp'],
          ['夜空守護者','那顆星不必每天都出來，才算在這裡。','guardian'],
        ],
      },
      mirror:{
        label:'朝水裡飛一次',choice:'到暖燈旁的泉眼看倒影',keepsake:'你要找的那顆星，從這裡看得見。',scene:'mirror-ending',
        lines:[
          ['旁白','暖燈剛好在泉邊。守護者用手擋住燈，水面上便剩下一個很小的亮點。','grove'],
          ['夜空守護者','站在這邊看，這道水沒有被樹枝遮住。','guardian'],
          ['旁白','星塵夜蛾貼近水面，又在翅尖碰到水以前往上拐。倒影也往另一邊飛了一下。','moth'],
          ['夜空守護者','嗯，你找的不是那一盞燈。剛才我猜錯了。','guardian'],
          ['旁白','她沒有急著把燈移回來。兩個影子在泉邊等，等水紋重新安靜。','grove'],
          ['夜空守護者','你要找的那顆星，從這裡看得見。','guardian'],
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
export const chaptersForCard=(card:string):CardStoryId[]=>STORY_IDS.filter(id=>{
  const pair=cardChapter(id);
  return pair.card===card||pair.partner===card;
});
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
