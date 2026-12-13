interface PostcardArt {
  slug: string;
  stamp: string;
  alt: string;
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
  }]
]);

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
    '<figure><img alt="' + art.alt + '" width="720" height="420" decoding="async"></figure></details>';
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
