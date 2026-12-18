interface PostcardArt {
  slug: string;
  stamp: string;
  alt: string;
  height?: number;
}

const illustrations = new Map<string, PostcardArt>([
  ['pc_hedgehog_moss', {
    slug: 'hedgehog-moss', stamp: '❧',
    alt: '古樹的盤根間，背上沾著苔蘚的小刺蝟伏在暖光裡。'
  }],
  ['pc_moth_stardust', {
    slug: 'moth-stardust', stamp: '✷',
    alt: '帶星點的藍紫夜蛾停在葉尖，微亮鱗粉沿草坡飄落。'
  }],
  ['pc_frost_clover_vow', {
    slug: 'frost-clover-vow', stamp: '❄',
    alt: '青綠三葉草探出霜地，葉尖承住一朵細小的冰晶。'
  }],
  ['pc_leaf_flute_tea', {
    slug: 'leaf-flute-tea', stamp: '♧',
    alt: '林間暖陽落在茶桌上，葉笛精靈吹奏，花冠小妖精跟著拍手。'
  }],
  ['pc_amber_hollow_secret', {
    slug: 'amber-hollow-secret', stamp: '◆',
    alt: '暮色下的古樹洞深處，一滴琥珀映著蜂蜜色的光。'
  }],
  ['pc_moonshadow_pawprint', {
    slug: 'moonshadow-pawprint', stamp: '❍',
    alt: '靛藍夜色裡，小屋簷下的一串銀色足印延伸向林間。'
  }],
  ['pc_firefly_lantern', {
    slug: 'firefly-lantern', stamp: '✦',
    alt: '雨夜森林裡的暖燈照著溪面，螢火蟲在倒影上畫出金色弧線。'
  }],
  ['pc_mist_brook_song', {
    slug: 'mist-brook-song', stamp: '≋',
    alt: '晨霧掩著蜿蜒的溪流，水面泛起銀色的漣漪。'
  }],
  ['pc_aurora_bottle_night', {
    slug: 'aurora-bottle-night', stamp: '✧',
    alt: '翡翠和紫羅蘭色的極光從玻璃瓶上方流過，瓶裡水岸被星光照亮。'
  }],
  ['pc_rain_frog_letter', { slug: 'rain-frog-letter', height: 576, stamp: '≋', alt: '雨蛙伏在積水的樹根旁，水面散開細小漣漪。' }],
  ['pc_hollow_window_letter', { slug: 'hollow-window-letter', height: 576, stamp: '❍', alt: '藍色暮雨裡，紫灰短毛、金色眼睛的月影貓蜷在樹洞暖窗旁。' }],
  ['pc_first_clear_puddle', { slug: 'first-clear-puddle', height: 576, stamp: '◇', alt: '晨光照入水窪，深色樹枝倒映在安靜的水中。' }],
  ['pc_snail_silver_road', { slug: 'snail-silver-road', height: 576, stamp: '❧', alt: '戴著露珠苔帽的綠殼小蝸穿過薄霧，銀白足跡延伸到水邊。' }],
  ['pc_bird_amber_post', { slug: 'bird-amber-post', height: 576, stamp: '✦', alt: '拾光雀銜著一片琥珀色葉子飛過黃昏樹冠。' }],
  ['pc_ray_airwater_post', { slug: 'ray-airwater-post', height: 576, stamp: '✧', alt: '青紫色星尾鰩穿過夜空，兩泓泉水間落下星點。' }],
  ['pc_glow_across_glass', { slug: 'glow-across-glass', height: 576, stamp: '✷', alt: '瓶底晨霧掩映著泉水，水裡倒映另一瓶的暖燈。' }],
  ['pc_tide_snail_letter', { slug: 'tide-snail-letter', height: 576, stamp: '◎', alt: '粉沙上的螺殼貼著一小片潮水，螺紋映出晨光。' }],
  ['pc_tide_egret_letter', { slug: 'tide-egret-letter', height: 576, stamp: '❧', alt: '蘆葦間的白鷺單腳站立，兩側各有一面淺水。' }],
  ['pc_tide_star_letter', { slug: 'tide-star-letter', height: 576, stamp: '✶', alt: '赭紅色海星伏在濕石與貝殼之間。' }],
  ['pc_tide_fox_letter', { slug: 'tide-fox-letter', height: 576, stamp: '◇', alt: '小狐蜷在淺灘的漂木旁，身邊有高蘆與貝殼。' }],
  ['pc_tide_moth_letter', { slug: 'tide-moth-letter', height: 576, stamp: '✷', alt: '金色潮蛾在低潮的暖燈旁飛舞，小池映出薄翼。' }],
  ['pc_tide_seahorse_letter', { slug: 'tide-seahorse-letter', height: 576, stamp: '≋', alt: '翡翠色海馬在搖動的藻葉中用尾巴鉤住細枝。' }],
  ['pc_tide_ray_letter', { slug: 'tide-ray-letter', height: 576, stamp: '✧', alt: '帶銀白斑點的潮鰩從三座水下小池上方掠過。' }],
  ['pc_tide_squid_letter', { slug: 'tide-squid-letter', height: 576, stamp: '◈', alt: '潮玻璃折出淡彩，小烏賊繞過兩叢深色海藻。' }]
]);

export function postcardIllustration(id: string): Readonly<PostcardArt> | undefined {
  return illustrations.get(id);
}

export function postcardArtMarkup(id: string, owned: boolean, open: boolean): string {
  const art = illustrations.get(id);
  if (!art) return '';
  if (!owned) {
    return '<p class="bg-postcard-seal"><span aria-hidden="true">' + art.stamp +
      '</span> 取得這張明信片後，可翻到插畫面</p>';
  }
  return '<details class="bg-postcard-art" data-postcard-art="' + id + '"' + (open ? ' open' : '') + '>' +
    '<summary><span class="bg-postcard-art-closed">✉ 翻看插畫面</span>' +
    '<span class="bg-postcard-art-open">↩ 翻回文字面</span></summary>' +
    '<figure><img alt="' + art.alt + '" width="720" height="' + (art.height ?? 420) + '" decoding="async"></figure></details>';
}

export function bindPostcardArt(section: HTMLElement, baseUrl = import.meta.env.BASE_URL): void {
  for (const details of section.querySelectorAll<HTMLDetailsElement>('[data-postcard-art]')) {
    const art = illustrations.get(details.dataset.postcardArt ?? '');
    const image = details.querySelector('img');
    if (!art || !image) continue;
    const reveal = () => {
      if (details.open && !image.hasAttribute('src')) {
        const stem = baseUrl + 'art/postcards/' + art.slug;
        image.onerror = () => {
          image.onerror = null;
          if (image.getAttribute('src') === stem + '.webp') image.src = stem + '.svg';
        };
        image.src = stem + '.webp';
      }
    };
    details.addEventListener('toggle', reveal);
    reveal();
  }
}
